const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const razorpayService = require('../services/razorpayService');
const { generateInvoicePdfBuffer } = require('../services/invoiceService');
const { emailTemplates, sendAdminAlert } = require('../services/emailService');
const { logAudit } = require('../services/auditService');

async function createPaymentOrder(req, res, next) {
  try {
    const { roomBookingId, trekBookingId, payAdvanceOnly = false } = req.body;
    if (!roomBookingId && !trekBookingId) {
      throw new AppError('Either roomBookingId or trekBookingId is required', 400);
    }

    let amountToPay = 0;
    let receipt = '';
    let notes = {};

    if (roomBookingId) {
      const booking = await prisma.roomBooking.findUnique({ where: { id: roomBookingId } });
      if (!booking) throw new AppError('Room booking not found', 404);
      const remaining = Math.max(0, Number(booking.totalAmount) - Number(booking.paidAmount));
      if (remaining <= 0) throw new AppError('This booking is already fully paid', 400);
      amountToPay = payAdvanceOnly && Number(booking.paidAmount) === 0 ? Number(booking.advanceAmount) : remaining;
      receipt = booking.bookingCode;
      notes = { type: 'HOMESTAY', bookingCode: booking.bookingCode };
    } else {
      const booking = await prisma.trekBooking.findUnique({ where: { id: trekBookingId } });
      if (!booking) throw new AppError('Trek booking not found', 404);
      const remaining = Math.max(0, Number(booking.totalAmount) - Number(booking.paidAmount));
      if (remaining <= 0) throw new AppError('This trek booking is already fully paid', 400);
      amountToPay = remaining;
      receipt = booking.bookingCode;
      notes = { type: 'TREK', bookingCode: booking.bookingCode };
    }

    const order = await razorpayService.createOrder({ amountInr: amountToPay, receipt, notes });

    const payment = await prisma.payment.create({
      data: {
        roomBookingId: roomBookingId || null,
        trekBookingId: trekBookingId || null,
        razorpayOrderId: order.orderId,
        amount: amountToPay,
        currency: 'INR',
        method: 'RAZORPAY',
        status: 'PENDING',
        isAdvance: Boolean(payAdvanceOnly),
      },
    });

    res.status(201).json({
      success: true,
      data: {
        paymentId: payment.id,
        orderId: order.orderId,
        amount: order.amount,
        amountInr: amountToPay,
        currency: order.currency,
        keyId: order.keyId,
        mode: order.mode,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, simulateTestSuccess } = req.body;
    if (!razorpay_order_id) throw new AppError('razorpay_order_id is required', 400);

    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId: razorpay_order_id },
      include: {
        roomBooking: { include: { room: true, invoice: true } },
        trekBooking: { include: { trek: true, invoice: true } },
      },
    });
    if (!payment) throw new AppError('Payment record not found', 404);
    if (payment.status === 'PAID') {
      return res.json({ success: true, message: 'Payment already verified', data: payment });
    }

    let effectivePaymentId = razorpay_payment_id;
    let effectiveSignature = razorpay_signature;

    // In TEST_SANDBOX mode, allow test checkout modal to request server-verified test payment completion
    if (simulateTestSuccess && razorpay_order_id.startsWith('order_test_')) {
      effectivePaymentId = effectivePaymentId || `pay_test_${Date.now()}`;
      effectiveSignature = razorpayService.generateSignature(razorpay_order_id, effectivePaymentId);
    }

    const isValid = razorpayService.verifyPaymentSignature(
      razorpay_order_id,
      effectivePaymentId,
      effectiveSignature
    );

    if (!isValid) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', failureReason: 'Invalid cryptographic signature' },
      });
      const email = payment.roomBooking?.guestEmail || payment.trekBooking?.contactEmail;
      const name = payment.roomBooking?.guestName || payment.trekBooking?.contactName;
      const code = payment.roomBooking?.bookingCode || payment.trekBooking?.bookingCode;
      if (email) emailTemplates.paymentFailed(email, name, code, 'Signature verification failed').catch(() => {});
      throw new AppError('Payment signature verification failed', 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.payment.update({
        where: { id: payment.id },
        data: {
          razorpayPaymentId: effectivePaymentId,
          razorpaySignature: effectiveSignature,
          status: 'PAID',
          paidAt: new Date(),
        },
      });

      if (payment.roomBookingId && payment.roomBooking) {
        const newPaid = Number(payment.roomBooking.paidAmount) + Number(payment.amount);
        const fullyPaid = newPaid >= Number(payment.roomBooking.totalAmount);
        await tx.roomBooking.update({
          where: { id: payment.roomBookingId },
          data: {
            paidAmount: newPaid,
            paymentStatus: fullyPaid ? 'PAID' : 'PARTIAL',
            status: fullyPaid ? 'PAID' : 'CONFIRMED',
          },
        });
        if (payment.roomBooking.invoice) {
          await tx.invoice.update({
            where: { id: payment.roomBooking.invoice.id },
            data: { paidAmount: newPaid, status: fullyPaid ? 'PAID' : 'PARTIAL' },
          });
        }
      }

      if (payment.trekBookingId && payment.trekBooking) {
        const newPaid = Number(payment.trekBooking.paidAmount) + Number(payment.amount);
        const fullyPaid = newPaid >= Number(payment.trekBooking.totalAmount);
        await tx.trekBooking.update({
          where: { id: payment.trekBookingId },
          data: {
            paidAmount: newPaid,
            paymentStatus: fullyPaid ? 'PAID' : 'PARTIAL',
            status: fullyPaid ? 'PAID' : 'CONFIRMED',
          },
        });
        if (payment.trekBooking.invoice) {
          await tx.invoice.update({
            where: { id: payment.trekBooking.invoice.id },
            data: { paidAmount: newPaid, status: fullyPaid ? 'PAID' : 'PARTIAL' },
          });
        }
      }

      return p;
    });

    const email = payment.roomBooking?.guestEmail || payment.trekBooking?.contactEmail;
    const name = payment.roomBooking?.guestName || payment.trekBooking?.contactName;
    const code = payment.roomBooking?.bookingCode || payment.trekBooking?.bookingCode;
    const userId = payment.roomBooking?.userId || payment.trekBooking?.userId;

    if (email) {
      emailTemplates.paymentSuccessful(email, name, code, payment.amount, userId).catch(() => {});
      sendAdminAlert(
        `Payment Received: ₹${Number(payment.amount).toLocaleString('en-IN')} (${code})`,
        `<p>Guest ${name} paid ₹${Number(payment.amount).toLocaleString('en-IN')} for ${code}.</p>`
      ).catch(() => {});
    }

    await logAudit({
      userId: req.user?.id || userId || null,
      action: 'PAYMENT_VERIFIED',
      entityType: 'Payment',
      entityId: updated.id,
      details: { orderId: razorpay_order_id, amount: Number(payment.amount) },
    });

    res.json({ success: true, message: 'Payment verified successfully', data: updated });
  } catch (err) {
    next(err);
  }
}

async function handleWebhook(req, res, next) {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = typeof req.rawBody === 'string' ? req.rawBody : JSON.stringify(req.body);
    if (!razorpayService.verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = req.body?.event;
    if (event === 'payment.captured') {
      const entity = req.body.payload?.payment?.entity;
      if (entity?.order_id) {
        await prisma.payment.updateMany({
          where: { razorpayOrderId: entity.order_id, status: 'PENDING' },
          data: { status: 'PAID', razorpayPaymentId: entity.id, paidAt: new Date(), gatewayResponse: entity },
        });
      }
    } else if (event === 'payment.failed') {
      const entity = req.body.payload?.payment?.entity;
      if (entity?.order_id) {
        await prisma.payment.updateMany({
          where: { razorpayOrderId: entity.order_id },
          data: { status: 'FAILED', failureReason: entity.error_description || 'Payment failed', gatewayResponse: entity },
        });
      }
    }

    res.json({ success: true, received: true });
  } catch (err) {
    next(err);
  }
}

async function issueRefund(req, res, next) {
  try {
    const { id } = req.params;
    const { amount, reason } = req.body;
    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment || payment.status !== 'PAID') {
      throw new AppError('Only verified PAID payments can be refunded', 400);
    }

    const refundAmount = Number(amount || payment.amount);
    if (refundAmount <= 0 || refundAmount > Number(payment.amount)) {
      throw new AppError('Invalid refund amount', 400);
    }

    const gatewayRes = await razorpayService.processRefund(payment.razorpayPaymentId, refundAmount);

    const refund = await prisma.$transaction(async (tx) => {
      const r = await tx.refund.create({
        data: {
          paymentId: payment.id,
          razorpayRefundId: gatewayRes.refundId,
          amount: refundAmount,
          reason: reason || 'Processed by administrator',
          status: gatewayRes.status,
          processedBy: req.user.fullName,
        },
      });
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: refundAmount >= Number(payment.amount) ? 'REFUNDED' : 'PARTIALLY_REFUNDED' },
      });
      return r;
    });

    await logAudit({ userId: req.user.id, action: 'REFUND_ISSUED', entityType: 'Refund', entityId: refund.id, details: { refundAmount, reason } });
    res.status(201).json({ success: true, message: 'Refund processed', data: refund });
  } catch (err) {
    next(err);
  }
}

async function getMyPayments(req, res, next) {
  try {
    const payments = await prisma.payment.findMany({
      where: {
        OR: [
          { roomBooking: { OR: [{ userId: req.user.id }, { guestEmail: req.user.email }] } },
          { trekBooking: { OR: [{ userId: req.user.id }, { contactEmail: req.user.email }] } },
        ],
      },
      include: {
        roomBooking: { select: { bookingCode: true, room: { select: { name: true } } } },
        trekBooking: { select: { bookingCode: true, trek: { select: { name: true } } } },
        refunds: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
}

async function downloadInvoicePdf(req, res, next) {
  try {
    const { id } = req.params;
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { roomBooking: true, trekBooking: true },
    });
    if (!invoice) throw new AppError('Invoice not found', 404);

    const canManageBilling =
      req.user.role === 'SUPER_ADMIN' ||
      req.user.permissions?.includes('bookings:manage') ||
      req.user.permissions?.includes('finance:manage');
    const isOwner =
      invoice.customerEmail === req.user.email ||
      invoice.roomBooking?.userId === req.user.id ||
      invoice.trekBooking?.userId === req.user.id;
    if (!canManageBilling && !isOwner) {
      throw new AppError('Access denied', 403);
    }

    const buffer = await generateInvoicePdfBuffer(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createPaymentOrder,
  verifyPayment,
  handleWebhook,
  issueRefund,
  getMyPayments,
  downloadInvoicePdf,
};

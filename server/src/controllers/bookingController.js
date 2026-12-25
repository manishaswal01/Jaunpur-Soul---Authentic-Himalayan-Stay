const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { generateBookingCode, generateInvoiceNumber, calculateNights } = require('../utils/helpers');
const { getEffectiveNightlyPrice, ACTIVE_BOOKING_STATUSES } = require('./roomController');
const { emailTemplates, sendAdminAlert } = require('../services/emailService');
const { logAudit } = require('../services/auditService');

async function createRoomBooking(req, res, next) {
  try {
    const {
      roomId,
      checkInDate,
      checkOutDate,
      adults,
      children,
      guestName,
      guestEmail,
      guestPhone,
      specialRequests,
      paymentMethod,
      guests = [],
    } = req.body;

    const start = new Date(checkInDate);
    const end = new Date(checkOutDate);
    const nights = calculateNights(start, end);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || nights < 1) {
      throw new AppError('Check-out date must be at least 1 night after check-in date', 400);
    }

    const settings = (await prisma.businessSettings.findUnique({ where: { id: 'default' } })) || {};
    const gstRate = settings.gstEnabled ? Number(settings.gstRatePercent || 12) : 0;
    const advancePct = Number(settings.advancePaymentPct || 30);

    // SERIALIZABLE TRANSACTION to strictly prevent double booking!
    const result = await prisma.$transaction(
      async (tx) => {
        const room = await tx.room.findUnique({
          where: { id: roomId },
          include: { category: true },
        });
        if (!room || !room.isActive) {
          throw new AppError('Selected room is not available', 404);
        }
        if (adults + children > room.maxOccupancy) {
          throw new AppError(`Room maximum occupancy is ${room.maxOccupancy} guests`, 400);
        }

        // Check overlapping active bookings inside transaction
        const conflicting = await tx.roomBooking.findFirst({
          where: {
            roomId,
            status: { in: ACTIVE_BOOKING_STATUSES },
            checkInDate: { lt: end },
            checkOutDate: { gt: start },
          },
        });

        if (conflicting) {
          throw new AppError(
            'This room is already booked for the selected dates. Please choose different dates or another room.',
            409
          );
        }

        const nightlyRate = await getEffectiveNightlyPrice(room, start);
        const subtotal = nightlyRate * nights;
        const taxAmount = Math.round((subtotal * gstRate) / 100);
        const totalAmount = subtotal + taxAmount;
        const advanceAmount = Math.round((totalAmount * advancePct) / 100);

        const bookingCode = generateBookingCode('JS-STAY');
        const initialStatus = paymentMethod === 'RAZORPAY' ? 'PAYMENT_PENDING' : 'PENDING';

        const booking = await tx.roomBooking.create({
          data: {
            bookingCode,
            userId: req.user?.id || null,
            roomId,
            checkInDate: start,
            checkOutDate: end,
            nights,
            adults,
            children,
            guestName: guestName.trim(),
            guestEmail: guestEmail.toLowerCase().trim(),
            guestPhone: guestPhone.trim(),
            specialRequests,
            subtotal,
            taxAmount,
            totalAmount,
            advanceAmount,
            paidAmount: 0,
            status: initialStatus,
            paymentStatus: 'PENDING',
            paymentMethod,
            guests: guests.length > 0 ? { create: guests } : undefined,
          },
          include: { room: { include: { category: true } }, guests: true },
        });

        const invoice = await tx.invoice.create({
          data: {
            invoiceNumber: generateInvoiceNumber(),
            roomBookingId: booking.id,
            customerName: booking.guestName,
            customerEmail: booking.guestEmail,
            customerPhone: booking.guestPhone,
            subtotal,
            taxRate: gstRate,
            taxAmount,
            totalAmount,
            paidAmount: 0,
            status: 'PENDING_PAYMENT',
          },
        });

        return { booking, invoice };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    emailTemplates.bookingReceived(result.booking, result.booking.room.name).catch(() => {});
    sendAdminAlert(
      `New Homestay Booking: ${result.booking.bookingCode}`,
      `<p><strong>Guest:</strong> ${result.booking.guestName} (${result.booking.guestPhone})<br/>
       <strong>Room:</strong> ${result.booking.room.name}<br/>
       <strong>Dates:</strong> ${start.toDateString()} – ${end.toDateString()} (${nights} nights)<br/>
       <strong>Total:</strong> ₹${Number(result.booking.totalAmount).toLocaleString('en-IN')}</p>`
    ).catch(() => {});

    await logAudit({
      userId: req.user?.id || null,
      action: 'ROOM_BOOKING_CREATED',
      entityType: 'RoomBooking',
      entityId: result.booking.id,
      details: { bookingCode: result.booking.bookingCode, roomId, nights },
    });

    res.status(201).json({
      success: true,
      message: 'Homestay booking created successfully',
      data: { ...result.booking, invoice: result.invoice },
    });
  } catch (err) {
    if (err.code === 'P2034') {
      return next(new AppError('Room was just booked by another guest. Please re-check availability.', 409));
    }
    next(err);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const bookings = await prisma.roomBooking.findMany({
      where: {
        OR: [{ userId: req.user.id }, { guestEmail: req.user.email }],
      },
      include: {
        room: { include: { category: true, images: { take: 1 } } },
        payments: true,
        invoice: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

async function getBookingById(req, res, next) {
  try {
    const { id } = req.params;
    const booking = await prisma.roomBooking.findUnique({
      where: { id },
      include: {
        room: { include: { category: true, images: true } },
        guests: true,
        payments: { include: { refunds: true } },
        invoice: true,
      },
    });
    if (!booking) throw new AppError('Booking not found', 404);

    // Ownership / permission check
    const canManageBookings =
      req.user.role === 'SUPER_ADMIN' || req.user.permissions?.includes('bookings:manage');
    const isOwner = booking.userId === req.user.id || booking.guestEmail === req.user.email;
    if (!canManageBookings && !isOwner) {
      throw new AppError('You do not have permission to view this booking', 403);
    }

    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
}

async function listAllBookings(req, res, next) {
  try {
    const { status, search, fromDate, toDate } = req.query;
    const where = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { bookingCode: { contains: search, mode: 'insensitive' } },
        { guestName: { contains: search, mode: 'insensitive' } },
        { guestEmail: { contains: search, mode: 'insensitive' } },
        { guestPhone: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (fromDate || toDate) {
      where.checkInDate = {};
      if (fromDate) where.checkInDate.gte = new Date(fromDate);
      if (toDate) where.checkInDate.lte = new Date(toDate);
    }

    const bookings = await prisma.roomBooking.findMany({
      where,
      include: {
        room: { include: { category: true } },
        payments: true,
        invoice: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    // Kitchen role only sees guest meal/stay counts & special requests (no phone/email/payment/invoice data)
    if (req.user.role === 'KITCHEN') {
      const kitchenRows = bookings.map((b) => ({
        id: b.id,
        bookingCode: b.bookingCode,
        guestName: b.guestName,
        adults: b.adults,
        children: b.children,
        checkInDate: b.checkInDate,
        checkOutDate: b.checkOutDate,
        nights: b.nights,
        specialRequests: b.specialRequests,
        status: b.status,
        room: b.room ? { name: b.room.name, roomNumber: b.room.roomNumber } : null,
      }));
      return res.json({ success: true, data: kitchenRows });
    }

    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

async function updateBookingStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, paymentStatus, cancellationReason, paidAmount } = req.body;

    const existing = await prisma.roomBooking.findUnique({
      where: { id },
      include: { room: true, invoice: true },
    });
    if (!existing) throw new AppError('Booking not found', 404);

    const data = {};
    if (status) {
      data.status = status;
      if (status === 'CHECKED_IN') data.checkedInAt = new Date();
      if (status === 'CHECKED_OUT') {
        data.checkedOutAt = new Date();
        // Automatically mark room DIRTY for housekeeping on check-out
        await prisma.room.update({ where: { id: existing.roomId }, data: { housekeepingStatus: 'DIRTY' } });
      }
      if (status === 'CANCELLED' || status === 'REJECTED') {
        data.cancelledAt = new Date();
        if (cancellationReason) data.cancellationReason = cancellationReason;
      }
    }
    if (paymentStatus) data.paymentStatus = paymentStatus;
    if (paidAmount !== undefined) data.paidAmount = Number(paidAmount);

    const updated = await prisma.roomBooking.update({
      where: { id },
      data,
      include: { room: true, invoice: true },
    });

    if (existing.invoice && (paymentStatus || paidAmount !== undefined)) {
      await prisma.invoice.update({
        where: { id: existing.invoice.id },
        data: {
          status: updated.paymentStatus,
          paidAmount: updated.paidAmount,
        },
      });
    }

    if (status === 'CONFIRMED') {
      emailTemplates.bookingConfirmed(updated, existing.room.name).catch(() => {});
    } else if (status === 'CANCELLED' || status === 'REJECTED') {
      emailTemplates.bookingCancelled(updated.guestEmail, updated.guestName, updated.bookingCode, cancellationReason, updated.userId).catch(() => {});
    }

    await logAudit({
      userId: req.user.id,
      action: `BOOKING_${status || 'UPDATED'}`,
      entityType: 'RoomBooking',
      entityId: id,
      details: { status, paymentStatus },
    });

    res.json({ success: true, message: 'Booking updated', data: updated });
  } catch (err) {
    next(err);
  }
}

async function requestCancellation(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const booking = await prisma.roomBooking.findUnique({ where: { id } });
    if (!booking) throw new AppError('Booking not found', 404);
    const canManageBookings =
      req.user.role === 'SUPER_ADMIN' || req.user.permissions?.includes('bookings:manage');
    const isOwner = booking.userId === req.user.id || booking.guestEmail === req.user.email;
    if (!canManageBookings && !isOwner) {
      throw new AppError('Access denied', 403);
    }
    if (['CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'].includes(booking.status)) {
      throw new AppError(`Cannot cancel booking in ${booking.status} state`, 400);
    }

    const updated = await prisma.roomBooking.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancellationReason: reason || 'Cancelled by guest',
        cancelledAt: new Date(),
      },
    });

    emailTemplates.bookingCancelled(updated.guestEmail, updated.guestName, updated.bookingCode, updated.cancellationReason, updated.userId).catch(() => {});
    sendAdminAlert(
      `Cancellation Request: ${updated.bookingCode}`,
      `<p>Guest ${updated.guestName} cancelled booking ${updated.bookingCode}. Reason: ${updated.cancellationReason}</p>`
    ).catch(() => {});

    res.json({ success: true, message: 'Booking cancelled successfully', data: updated });
  } catch (err) {
    next(err);
  }
}

async function exportBookingsCsv(req, res, next) {
  try {
    const bookings = await prisma.roomBooking.findMany({
      include: { room: true },
      orderBy: { createdAt: 'desc' },
    });
    const header = 'BookingCode,GuestName,Email,Phone,Room,CheckIn,CheckOut,Nights,TotalINR,PaidINR,Status,PaymentStatus\n';
    const rows = bookings
      .map((b) =>
        [
          b.bookingCode,
          `"${b.guestName}"`,
          b.guestEmail,
          b.guestPhone,
          `"${b.room.name}"`,
          new Date(b.checkInDate).toISOString().slice(0, 10),
          new Date(b.checkOutDate).toISOString().slice(0, 10),
          b.nights,
          Number(b.totalAmount),
          Number(b.paidAmount),
          b.status,
          b.paymentStatus,
        ].join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="jaunpur-soul-bookings.csv"');
    res.send(header + rows);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createRoomBooking,
  getMyBookings,
  getBookingById,
  listAllBookings,
  updateBookingStatus,
  requestCancellation,
  exportBookingsCsv,
};

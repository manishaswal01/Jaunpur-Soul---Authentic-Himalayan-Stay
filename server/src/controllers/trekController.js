const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { slugify, generateBookingCode, generateInvoiceNumber } = require('../utils/helpers');
const { emailTemplates, sendAdminAlert } = require('../services/emailService');
const { logAudit } = require('../services/auditService');

async function listTreks(req, res, next) {
  try {
    const { difficulty, includeInactive } = req.query;
    const where = {};
    if (includeInactive !== 'true') where.isActive = true;
    if (difficulty) where.difficulty = difficulty;

    const treks = await prisma.trek.findMany({
      where,
      include: {
        dates: {
          where: { isActive: true, startDate: { gte: new Date() } },
          include: { guide: true },
          orderBy: { startDate: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const formatted = treks.map((t) => ({
      ...t,
      dates: t.dates.map((d) => ({
        ...d,
        availableSlots: Math.max(0, d.maxParticipants - d.bookedSlots),
      })),
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    next(err);
  }
}

async function getTrekDetail(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const trek = await prisma.trek.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        dates: {
          where: { isActive: true },
          include: { guide: true },
          orderBy: { startDate: 'asc' },
        },
      },
    });
    if (!trek) throw new AppError('Trek not found', 404);

    res.json({
      success: true,
      data: {
        ...trek,
        dates: trek.dates.map((d) => ({
          ...d,
          availableSlots: Math.max(0, d.maxParticipants - d.bookedSlots),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createTrek(req, res, next) {
  try {
    const {
      name, tagline, description, difficulty, durationDays, durationLabel,
      distanceKm, startingPoint, endingPoint, maxGroupSize, minAge,
      pricePerPerson, coverImage, galleryImages, itinerary, inclusions, exclusions, equipment, isDemoContent,
    } = req.body;

    if (!name || !pricePerPerson || !startingPoint || !endingPoint) {
      throw new AppError('name, pricePerPerson, startingPoint, and endingPoint are required', 400);
    }

    const trek = await prisma.trek.create({
      data: {
        name: name.trim(),
        slug: `${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
        tagline,
        description: description || '',
        difficulty: difficulty || 'MODERATE',
        durationDays: Number(durationDays || 1),
        durationLabel: durationLabel || `${durationDays || 1} Day(s)`,
        distanceKm: distanceKm ? Number(distanceKm) : null,
        startingPoint,
        endingPoint,
        maxGroupSize: Number(maxGroupSize || 12),
        minAge: Number(minAge || 12),
        pricePerPerson: Number(pricePerPerson),
        coverImage: coverImage || '/images/trek-ridge.jpg',
        galleryImages: galleryImages || [],
        itinerary: itinerary || [],
        inclusions: inclusions || [],
        exclusions: exclusions || [],
        equipment: equipment || [],
        isDemoContent: Boolean(isDemoContent),
      },
    });

    await logAudit({ userId: req.user.id, action: 'TREK_CREATED', entityType: 'Trek', entityId: trek.id });
    res.status(201).json({ success: true, message: 'Trek created', data: trek });
  } catch (err) {
    next(err);
  }
}

async function updateTrek(req, res, next) {
  try {
    const { id } = req.params;
    const trek = await prisma.trek.update({
      where: { id },
      data: req.body,
    });
    await logAudit({ userId: req.user.id, action: 'TREK_UPDATED', entityType: 'Trek', entityId: id });
    res.json({ success: true, message: 'Trek updated', data: trek });
  } catch (err) {
    next(err);
  }
}

async function deleteTrek(req, res, next) {
  try {
    const { id } = req.params;
    const bookingsCount = await prisma.trekBooking.count({
      where: { trekId: id, status: { notIn: ['CANCELLED', 'REJECTED'] } },
    });
    if (bookingsCount > 0) {
      throw new AppError('Cannot delete trek with active bookings. Deactivate it instead.', 400);
    }
    await prisma.trek.delete({ where: { id } });
    res.json({ success: true, message: 'Trek deleted' });
  } catch (err) {
    next(err);
  }
}

async function addTrekDate(req, res, next) {
  try {
    const { id } = req.params;
    const { startDate, endDate, maxParticipants, guideId } = req.body;
    const trek = await prisma.trek.findUnique({ where: { id } });
    if (!trek) throw new AppError('Trek not found', 404);

    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date(start.getTime() + (trek.durationDays - 1) * 86400000);

    const td = await prisma.trekDate.create({
      data: {
        trekId: id,
        startDate: start,
        endDate: end,
        maxParticipants: Number(maxParticipants || trek.maxGroupSize),
        guideId: guideId || null,
      },
      include: { guide: true },
    });
    res.status(201).json({ success: true, data: td });
  } catch (err) {
    next(err);
  }
}

async function assignGuideOrUpdateProgress(req, res, next) {
  try {
    const { dateId } = req.params;
    const { guideId, progressStatus, progressNotes, maxParticipants, isActive } = req.body;

    const existing = await prisma.trekDate.findUnique({ where: { id: dateId } });
    if (!existing) throw new AppError('Trek date not found', 404);

    let data;
    if (req.user.role === 'TREK_GUIDE') {
      const myGuideId = req.user.staffProfile?.trekGuide?.id;
      if (!myGuideId || existing.guideId !== myGuideId) {
        throw new AppError('You can only update progress for your own assigned treks', 403);
      }
      data = {
        ...(progressStatus ? { progressStatus } : {}),
        ...(progressNotes !== undefined ? { progressNotes } : {}),
      };
    } else {
      data = {
        ...(guideId !== undefined ? { guideId: guideId || null } : {}),
        ...(progressStatus ? { progressStatus } : {}),
        ...(progressNotes !== undefined ? { progressNotes } : {}),
        ...(maxParticipants ? { maxParticipants: Number(maxParticipants) } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      };
    }

    const updated = await prisma.trekDate.update({
      where: { id: dateId },
      data,
      include: { guide: true, trek: true },
    });
    await logAudit({
      userId: req.user.id,
      action: 'TREK_DATE_UPDATED',
      entityType: 'TrekDate',
      entityId: dateId,
      details: data,
    });
    res.json({ success: true, message: 'Trek schedule updated', data: updated });
  } catch (err) {
    next(err);
  }
}

async function listGuides(req, res, next) {
  try {
    const guides = await prisma.trekGuide.findMany({
      include: {
        trekDates: {
          include: { trek: { select: { name: true } } },
          orderBy: { startDate: 'asc' },
        },
      },
      orderBy: { fullName: 'asc' },
    });
    res.json({ success: true, data: guides });
  } catch (err) {
    next(err);
  }
}

async function getMyAssignedTreks(req, res, next) {
  try {
    const guideId = req.user.staffProfile?.trekGuide?.id;
    if (!guideId && req.user.role === 'TREK_GUIDE') {
      return res.json({ success: true, data: [] });
    }
    const where = guideId ? { guideId } : {};
    const dates = await prisma.trekDate.findMany({
      where,
      include: {
        trek: true,
        guide: true,
        bookings: {
          where: { status: { notIn: ['CANCELLED', 'REJECTED'] } },
          include: { participants: true },
        },
      },
      orderBy: { startDate: 'asc' },
    });
    res.json({ success: true, data: dates });
  } catch (err) {
    next(err);
  }
}

// TREK BOOKING ENGINE with atomic capacity check
async function createTrekBooking(req, res, next) {
  try {
    const {
      trekId,
      trekDateId,
      participantCount,
      contactName,
      contactEmail,
      contactPhone,
      specialRequests,
      paymentMethod,
      participants,
    } = req.body;

    if (participants.length !== participantCount) {
      throw new AppError(`Please provide details for all ${participantCount} participant(s)`, 400);
    }

    const settings = (await prisma.businessSettings.findUnique({ where: { id: 'default' } })) || {};
    const gstRate = settings.gstEnabled ? Number(settings.gstRatePercent || 12) : 0;

    const result = await prisma.$transaction(
      async (tx) => {
        const trek = await tx.trek.findUnique({ where: { id: trekId } });
        if (!trek || !trek.isActive) throw new AppError('Trek package not found', 404);

        const trekDate = await tx.trekDate.findUnique({ where: { id: trekDateId } });
        if (!trekDate || !trekDate.isActive || trekDate.trekId !== trekId) {
          throw new AppError('Selected trekking date is invalid or unavailable', 404);
        }

        // Minimum age validation
        const underage = participants.find((p) => p.age < trek.minAge);
        if (underage) {
          throw new AppError(`Minimum age for this trek is ${trek.minAge} years (${underage.fullName} is ${underage.age})`, 400);
        }

        const remaining = trekDate.maxParticipants - trekDate.bookedSlots;
        if (participantCount > remaining) {
          throw new AppError(
            `Only ${remaining} slot(s) remaining for this trekking date. Requested: ${participantCount}.`,
            409
          );
        }

        await tx.trekDate.update({
          where: { id: trekDateId },
          data: { bookedSlots: { increment: participantCount } },
        });

        const subtotal = Number(trek.pricePerPerson) * participantCount;
        const taxAmount = Math.round((subtotal * gstRate) / 100);
        const totalAmount = subtotal + taxAmount;

        const booking = await tx.trekBooking.create({
          data: {
            bookingCode: generateBookingCode('JS-TREK'),
            userId: req.user?.id || null,
            trekId,
            trekDateId,
            participantCount,
            contactName: contactName.trim(),
            contactEmail: contactEmail.toLowerCase().trim(),
            contactPhone: contactPhone.trim(),
            specialRequests,
            subtotal,
            taxAmount,
            totalAmount,
            paidAmount: 0,
            status: paymentMethod === 'RAZORPAY' ? 'PAYMENT_PENDING' : 'PENDING',
            paymentStatus: 'PENDING',
            paymentMethod,
            participants: { create: participants },
          },
          include: { trek: true, trekDate: true, participants: true },
        });

        const invoice = await tx.invoice.create({
          data: {
            invoiceNumber: generateInvoiceNumber(),
            trekBookingId: booking.id,
            customerName: booking.contactName,
            customerEmail: booking.contactEmail,
            customerPhone: booking.contactPhone,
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

    emailTemplates.trekBookingConfirmation(result.booking, result.booking.trek.name, result.booking.trekDate.startDate).catch(() => {});
    sendAdminAlert(
      `New Trek Booking: ${result.booking.bookingCode}`,
      `<p><strong>Trek:</strong> ${result.booking.trek.name}<br/>
       <strong>Lead Guest:</strong> ${result.booking.contactName} (${result.booking.contactPhone})<br/>
       <strong>Participants:</strong> ${participantCount}<br/>
       <strong>Total:</strong> ₹${Number(result.booking.totalAmount).toLocaleString('en-IN')}</p>`
    ).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Trek booking created successfully',
      data: { ...result.booking, invoice: result.invoice },
    });
  } catch (err) {
    next(err);
  }
}

async function getMyTrekBookings(req, res, next) {
  try {
    const bookings = await prisma.trekBooking.findMany({
      where: { OR: [{ userId: req.user.id }, { contactEmail: req.user.email }] },
      include: { trek: true, trekDate: { include: { guide: true } }, participants: true, payments: true, invoice: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

async function listAllTrekBookings(req, res, next) {
  try {
    const bookings = await prisma.trekBooking.findMany({
      include: { trek: true, trekDate: { include: { guide: true } }, participants: true, payments: true, invoice: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

async function updateTrekBookingStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, cancellationReason } = req.body;
    const existing = await prisma.trekBooking.findUnique({ where: { id } });
    if (!existing) throw new AppError('Trek booking not found', 404);

    const canManageTreks =
      req.user.role === 'SUPER_ADMIN' || req.user.permissions?.includes('treks:manage');

    if (req.user.role === 'CUSTOMER') {
      const isOwner = existing.userId === req.user.id || existing.contactEmail === req.user.email;
      if (!isOwner) throw new AppError('Access denied', 403);
      if (status !== 'CANCELLED') {
        throw new AppError('Customers may only request cancellation of their own trek booking', 403);
      }
    } else if (!canManageTreks) {
      throw new AppError('Insufficient permissions (treks:manage)', 403);
    }

    const shouldReleaseSlots =
      (status === 'CANCELLED' || status === 'REJECTED') &&
      !['CANCELLED', 'REJECTED'].includes(existing.status);

    const updated = await prisma.$transaction(async (tx) => {
      if (shouldReleaseSlots) {
        await tx.trekDate.update({
          where: { id: existing.trekDateId },
          data: { bookedSlots: { decrement: existing.participantCount } },
        });
      }
      return tx.trekBooking.update({
        where: { id },
        data: {
          status,
          ...(status === 'CANCELLED' || status === 'REJECTED'
            ? { cancelledAt: new Date(), cancellationReason: cancellationReason || 'Cancelled' }
            : {}),
        },
        include: { trek: true, trekDate: true, participants: true },
      });
    });

    if (status === 'CANCELLED') {
      emailTemplates.bookingCancelled(updated.contactEmail, updated.contactName, updated.bookingCode, updated.cancellationReason, updated.userId).catch(() => {});
    }

    await logAudit({
      userId: req.user.id,
      action: `TREK_BOOKING_${status || 'UPDATED'}`,
      entityType: 'TrekBooking',
      entityId: id,
      details: { status },
    });

    res.json({ success: true, message: 'Trek booking status updated', data: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTreks,
  getTrekDetail,
  createTrek,
  updateTrek,
  deleteTrek,
  addTrekDate,
  assignGuideOrUpdateProgress,
  listGuides,
  getMyAssignedTreks,
  createTrekBooking,
  getMyTrekBookings,
  listAllTrekBookings,
  updateTrekBookingStatus,
};

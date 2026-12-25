const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { slugify, calculateNights } = require('../utils/helpers');
const { persistUploadedImage } = require('../middleware/upload');
const { logAudit } = require('../services/auditService');

const ACTIVE_BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'PAYMENT_PENDING', 'PAID', 'CHECKED_IN'];

async function getEffectiveNightlyPrice(room, checkInDate) {
  const seasonal = await prisma.seasonalPrice.findFirst({
    where: {
      roomId: room.id,
      isActive: true,
      startDate: { lte: checkInDate },
      endDate: { gte: checkInDate },
    },
    orderBy: { createdAt: 'desc' },
  });
  return seasonal ? Number(seasonal.pricePerNight) : Number(room.pricePerNight);
}

async function listRooms(req, res, next) {
  try {
    const { category, guests, includeInactive } = req.query;
    const where = {};
    if (includeInactive !== 'true') where.isActive = true;
    if (category) where.category = { slug: category };
    if (guests) where.maxOccupancy = { gte: parseInt(guests, 10) };

    const rooms = await prisma.room.findMany({
      where,
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        amenities: true,
        seasonalPrices: { where: { isActive: true } },
      },
      orderBy: { pricePerNight: 'asc' },
    });

    res.json({ success: true, data: rooms });
  } catch (err) {
    next(err);
  }
}

async function getRoomBySlugOrId(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const room = await prisma.room.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        amenities: true,
        seasonalPrices: { where: { isActive: true } },
      },
    });
    if (!room) throw new AppError('Room not found', 404);
    res.json({ success: true, data: room });
  } catch (err) {
    next(err);
  }
}

async function checkAvailability(req, res, next) {
  try {
    const { checkIn, checkOut, adults = 1, children = 0, category } = req.query;
    if (!checkIn || !checkOut) throw new AppError('checkIn and checkOut dates are required', 400);

    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const nights = calculateNights(start, end);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || nights < 1) {
      throw new AppError('Check-out date must be at least 1 night after check-in date', 400);
    }

    const totalGuests = parseInt(adults, 10) + parseInt(children, 10);

    const rooms = await prisma.room.findMany({
      where: {
        isActive: true,
        maxOccupancy: { gte: totalGuests },
        ...(category ? { category: { slug: category } } : {}),
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        amenities: true,
        seasonalPrices: { where: { isActive: true } },
        bookings: {
          where: {
            status: { in: ACTIVE_BOOKING_STATUSES },
            checkInDate: { lt: end },
            checkOutDate: { gt: start },
          },
          select: { id: true, checkInDate: true, checkOutDate: true, status: true },
        },
      },
      orderBy: { pricePerNight: 'asc' },
    });

    const settings = (await prisma.businessSettings.findUnique({ where: { id: 'default' } })) || {};
    const gstRate = settings.gstEnabled ? Number(settings.gstRatePercent || 12) : 0;

    const results = await Promise.all(
      rooms.map(async (room) => {
        const isAvailable = room.bookings.length === 0;
        const nightlyRate = await getEffectiveNightlyPrice(room, start);
        const subtotal = nightlyRate * nights;
        const taxAmount = Math.round((subtotal * gstRate) / 100);
        const totalAmount = subtotal + taxAmount;
        const { bookings, ...roomData } = room;
        return {
          ...roomData,
          isAvailable,
          pricing: {
            nightlyRate,
            nights,
            subtotal,
            gstRate,
            taxAmount,
            totalAmount,
            advanceAmount: Math.round((totalAmount * (settings.advancePaymentPct || 30)) / 100),
          },
        };
      })
    );

    res.json({
      success: true,
      data: {
        checkIn: start,
        checkOut: end,
        nights,
        totalGuests,
        availableCount: results.filter((r) => r.isAvailable).length,
        rooms: results,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listCategories(req, res, next) {
  try {
    const categories = await prisma.roomCategory.findMany({
      include: { _count: { select: { rooms: true } } },
      orderBy: { basePrice: 'asc' },
    });
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, description, basePrice, maxGuests } = req.body;
    if (!name || !basePrice) throw new AppError('Category name and basePrice are required', 400);
    const cat = await prisma.roomCategory.create({
      data: {
        name: name.trim(),
        slug: slugify(name),
        description,
        basePrice: Number(basePrice),
        maxGuests: Number(maxGuests || 2),
      },
    });
    res.status(201).json({ success: true, data: cat });
  } catch (err) {
    next(err);
  }
}

async function createRoom(req, res, next) {
  try {
    const {
      roomNumber,
      name,
      categoryId,
      description,
      bedConfiguration,
      maxAdults = 2,
      maxChildren = 1,
      maxOccupancy = 3,
      sizeSqFt,
      floor,
      viewType,
      pricePerNight,
      amenities = [],
      images = [],
    } = req.body;

    if (!roomNumber || !name || !categoryId || !pricePerNight) {
      throw new AppError('roomNumber, name, categoryId, and pricePerNight are required', 400);
    }

    const room = await prisma.room.create({
      data: {
        roomNumber: roomNumber.trim(),
        name: name.trim(),
        slug: `${slugify(name)}-${slugify(roomNumber)}`,
        categoryId,
        description: description || 'Authentic mountain room at Jaunpur Soul.',
        bedConfiguration: bedConfiguration || '1 Queen Bed',
        maxAdults: Number(maxAdults),
        maxChildren: Number(maxChildren),
        maxOccupancy: Number(maxOccupancy),
        sizeSqFt: sizeSqFt ? Number(sizeSqFt) : null,
        floor,
        viewType,
        pricePerNight: Number(pricePerNight),
        amenities: {
          create: (Array.isArray(amenities) ? amenities : []).map((a) => ({
            name: typeof a === 'string' ? a : a.name,
          })),
        },
        images: {
          create: (Array.isArray(images) ? images : []).map((img, idx) => ({
            url: typeof img === 'string' ? img : img.url,
            caption: img.caption || name,
            isPrimary: idx === 0,
            sortOrder: idx,
          })),
        },
      },
      include: { category: true, images: true, amenities: true },
    });

    await logAudit({ userId: req.user.id, action: 'ROOM_CREATED', entityType: 'Room', entityId: room.id, details: { roomNumber, name } });
    res.status(201).json({ success: true, message: 'Room created successfully', data: room });
  } catch (err) {
    next(err);
  }
}

async function updateRoom(req, res, next) {
  try {
    const { id } = req.params;
    const { amenities, images, seasonalPrices, ...fields } = req.body;

    const updateData = {};
    const allowed = [
      'roomNumber', 'name', 'categoryId', 'description', 'bedConfiguration',
      'maxAdults', 'maxChildren', 'maxOccupancy', 'sizeSqFt', 'floor',
      'viewType', 'pricePerNight', 'isActive', 'housekeepingStatus', 'housekeepingNote',
    ];
    for (const k of allowed) {
      if (fields[k] !== undefined) updateData[k] = fields[k];
    }

    if (Array.isArray(amenities)) {
      await prisma.roomAmenity.deleteMany({ where: { roomId: id } });
      updateData.amenities = {
        create: amenities.map((a) => ({ name: typeof a === 'string' ? a : a.name })),
      };
    }

    const updated = await prisma.room.update({
      where: { id },
      data: updateData,
      include: { category: true, images: true, amenities: true, seasonalPrices: true },
    });

    await logAudit({ userId: req.user.id, action: 'ROOM_UPDATED', entityType: 'Room', entityId: id });
    res.json({ success: true, message: 'Room updated', data: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteRoom(req, res, next) {
  try {
    const { id } = req.params;
    const activeBookings = await prisma.roomBooking.count({
      where: { roomId: id, status: { in: ACTIVE_BOOKING_STATUSES } },
    });
    if (activeBookings > 0) {
      throw new AppError('Cannot delete room with active bookings. Deactivate it instead.', 400);
    }
    await prisma.room.delete({ where: { id } });
    await logAudit({ userId: req.user.id, action: 'ROOM_DELETED', entityType: 'Room', entityId: id });
    res.json({ success: true, message: 'Room deleted' });
  } catch (err) {
    next(err);
  }
}

async function addRoomImage(req, res, next) {
  try {
    const { id } = req.params;
    const url = req.file ? await persistUploadedImage(req.file, 'jaunpur-soul/rooms') : req.body.url;
    if (!url) throw new AppError('Image file or URL is required', 400);

    const makePrimary = req.body.isPrimary === 'true' || req.body.isPrimary === true;
    if (makePrimary) {
      await prisma.roomImage.updateMany({ where: { roomId: id }, data: { isPrimary: false } });
    }

    const last = await prisma.roomImage.findFirst({ where: { roomId: id }, orderBy: { sortOrder: 'desc' } });
    const image = await prisma.roomImage.create({
      data: {
        roomId: id,
        url: url.trim(),
        caption: req.body.caption || '',
        isPrimary: makePrimary || !last,
        sortOrder: last ? last.sortOrder + 1 : 0,
      },
    });
    await logAudit({ userId: req.user.id, action: 'ROOM_IMAGE_ADDED', entityType: 'RoomImage', entityId: image.id });
    res.status(201).json({ success: true, data: image });
  } catch (err) {
    next(err);
  }
}

async function deleteRoomImage(req, res, next) {
  try {
    const { id, imageId } = req.params;
    const existing = await prisma.roomImage.findFirst({ where: { id: imageId, roomId: id } });
    if (!existing) throw new AppError('Room image not found', 404);
    await prisma.roomImage.delete({ where: { id: imageId } });
    if (existing.isPrimary) {
      const nextImg = await prisma.roomImage.findFirst({ where: { roomId: id }, orderBy: { sortOrder: 'asc' } });
      if (nextImg) {
        await prisma.roomImage.update({ where: { id: nextImg.id }, data: { isPrimary: true } });
      }
    }
    res.json({ success: true, message: 'Room image deleted' });
  } catch (err) {
    next(err);
  }
}

async function setPrimaryRoomImage(req, res, next) {
  try {
    const { id, imageId } = req.params;
    const existing = await prisma.roomImage.findFirst({ where: { id: imageId, roomId: id } });
    if (!existing) throw new AppError('Room image not found', 404);
    await prisma.$transaction([
      prisma.roomImage.updateMany({ where: { roomId: id }, data: { isPrimary: false } }),
      prisma.roomImage.update({ where: { id: imageId }, data: { isPrimary: true } }),
    ]);
    res.json({ success: true, message: 'Primary room photo updated' });
  } catch (err) {
    next(err);
  }
}

async function addSeasonalPrice(req, res, next) {
  try {
    const { id } = req.params;
    const { seasonName, startDate, endDate, pricePerNight } = req.body;
    const sp = await prisma.seasonalPrice.create({
      data: {
        roomId: id,
        seasonName,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        pricePerNight: Number(pricePerNight),
      },
    });
    res.status(201).json({ success: true, data: sp });
  } catch (err) {
    next(err);
  }
}

async function updateHousekeepingStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { housekeepingStatus, housekeepingNote } = req.body;
    const room = await prisma.room.update({
      where: { id },
      data: { housekeepingStatus, housekeepingNote },
    });
    await logAudit({
      userId: req.user.id,
      action: 'HOUSEKEEPING_UPDATED',
      entityType: 'Room',
      entityId: id,
      details: { housekeepingStatus, housekeepingNote },
    });
    res.json({ success: true, message: 'Housekeeping status updated', data: room });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listRooms,
  getRoomBySlugOrId,
  checkAvailability,
  listCategories,
  createCategory,
  createRoom,
  updateRoom,
  deleteRoom,
  addRoomImage,
  deleteRoomImage,
  setPrimaryRoomImage,
  addSeasonalPrice,
  updateHousekeepingStatus,
  getEffectiveNightlyPrice,
  ACTIVE_BOOKING_STATUSES,
};

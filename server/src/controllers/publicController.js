const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { generateBookingCode } = require('../utils/helpers');
const { persistUploadedImage } = require('../middleware/upload');
const { sendEmail, sendAdminAlert } = require('../services/emailService');

// EXPERIENCES
async function listExperiences(req, res, next) {
  try {
    const experiences = await prisma.experience.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ success: true, data: experiences });
  } catch (err) {
    next(err);
  }
}

async function bookExperience(req, res, next) {
  try {
    const { experienceId, scheduledDate, guestsCount, guestName, guestEmail, guestPhone, specialRequests } = req.body;
    const exp = await prisma.experience.findUnique({ where: { id: experienceId } });
    if (!exp || !exp.isActive) throw new AppError('Experience not found', 404);
    if (guestsCount > exp.maxGuests) throw new AppError(`Maximum ${exp.maxGuests} guests allowed`, 400);

    const totalAmount = Number(exp.pricePerPerson) * Number(guestsCount);
    const booking = await prisma.experienceBooking.create({
      data: {
        bookingCode: generateBookingCode('JS-EXP'),
        userId: req.user?.id || null,
        experienceId,
        scheduledDate: new Date(scheduledDate),
        guestsCount: Number(guestsCount),
        guestName: guestName.trim(),
        guestEmail: guestEmail.toLowerCase().trim(),
        guestPhone: guestPhone.trim(),
        specialRequests,
        totalAmount,
      },
      include: { experience: true },
    });

    sendEmail({
      to: booking.guestEmail,
      subject: `Experience Booking Received — ${booking.bookingCode}`,
      title: `Your ${exp.name} Request is Confirmed!`,
      htmlBody: `<p>Namaste ${booking.guestName}, we have reserved <strong>${exp.name}</strong> for ${guestsCount} guest(s) on ${new Date(scheduledDate).toDateString()}. Total: ₹${totalAmount.toLocaleString('en-IN')}.</p>`,
    }).catch(() => {});

    sendAdminAlert(
      `New Experience Booking: ${exp.name}`,
      `<p>${booking.guestName} (${booking.guestPhone}) booked ${exp.name} for ${guestsCount} guest(s) on ${new Date(scheduledDate).toDateString()}.</p>`
    ).catch(() => {});

    res.status(201).json({ success: true, message: 'Experience booked successfully', data: booking });
  } catch (err) {
    next(err);
  }
}

// GALLERY
async function listGallery(req, res, next) {
  try {
    const { category } = req.query;
    const images = await prisma.galleryImage.findMany({
      where: { isActive: true, ...(category && category !== 'ALL' ? { category } : {}) },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({ success: true, data: images });
  } catch (err) {
    next(err);
  }
}

async function addGalleryImage(req, res, next) {
  try {
    const url = req.file ? await persistUploadedImage(req.file, 'jaunpur-soul/gallery') : req.body.imageUrl;
    if (!url) throw new AppError('Image file or imageUrl is required', 400);
    const img = await prisma.galleryImage.create({
      data: {
        title: req.body.title || 'Jaunpur Soul Moment',
        category: req.body.category || 'HOMESTAY',
        imageUrl: url,
        caption: req.body.caption || '',
      },
    });
    res.status(201).json({ success: true, data: img });
  } catch (err) {
    next(err);
  }
}

async function deleteGalleryImage(req, res, next) {
  try {
    await prisma.galleryImage.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Gallery image removed' });
  } catch (err) {
    next(err);
  }
}

// REVIEWS
async function listReviews(req, res, next) {
  try {
    const canModerate =
      req.user &&
      (req.user.role === 'SUPER_ADMIN' || req.user.permissions?.includes('gallery:manage'));
    const includeAll = req.query.all === 'true' && canModerate;
    const reviews = await prisma.review.findMany({
      where: includeAll ? {} : { isApproved: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
}

async function createReview(req, res, next) {
  try {
    const review = await prisma.review.create({
      data: {
        userId: req.user?.id || null,
        ...req.body,
        isApproved: false,
      },
    });
    res.status(201).json({ success: true, message: 'Thank you! Your review will appear after moderation.', data: review });
  } catch (err) {
    next(err);
  }
}

async function approveReview(req, res, next) {
  try {
    const review = await prisma.review.update({
      where: { id: req.params.id },
      data: { isApproved: req.body.isApproved ?? true },
    });
    res.json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
}

// INQUIRIES (Reliable backend replacement for broken EmailJS Gmail 412)
async function createInquiry(req, res, next) {
  try {
    const { fullName, phone, email, experienceType, message } = req.body;
    const inquiry = await prisma.inquiry.create({
      data: { fullName, phone, email: email || null, experienceType, message: message || null },
    });

    await sendAdminAlert(
      `New Quick Inquiry (${experienceType}) — ${fullName}`,
      `<p><strong>Name:</strong> ${fullName}<br/>
       <strong>Phone:</strong> ${phone}<br/>
       <strong>Email:</strong> ${email || 'Not provided'}<br/>
       <strong>Interest:</strong> ${experienceType}<br/>
       <strong>Message:</strong> ${message || 'None'}</p>`
    );

    if (email) {
      await sendEmail({
        to: email,
        subject: 'We Received Your Inquiry — JAUNPUR SOUL',
        title: `Namaste ${fullName}!`,
        htmlBody: `<p>Thank you for reaching out to <strong>JAUNPUR SOUL</strong> regarding <strong>${experienceType}</strong>. Our hospitality team in Miriyagaon will contact you shortly on ${phone}.</p>`,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Inquiry received successfully! Our team will contact you shortly.',
      data: inquiry,
    });
  } catch (err) {
    next(err);
  }
}

async function listInquiries(req, res, next) {
  try {
    const inquiries = await prisma.inquiry.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ success: true, data: inquiries });
  } catch (err) {
    next(err);
  }
}

async function updateInquiryStatus(req, res, next) {
  try {
    const updated = await prisma.inquiry.update({
      where: { id: req.params.id },
      data: { status: req.body.status },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listExperiences,
  bookExperience,
  listGallery,
  addGalleryImage,
  deleteGalleryImage,
  listReviews,
  createReview,
  approveReview,
  createInquiry,
  listInquiries,
  updateInquiryStatus,
};

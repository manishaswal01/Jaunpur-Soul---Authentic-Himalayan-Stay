const express = require('express');
const router = express.Router();

const { authenticate, optionalAuth, requireRoles, requirePermission } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const { upload, uploadVideo } = require('../middleware/upload');
const schemas = require('../validators/schemas');

const authCtrl = require('../controllers/authController');
const roomCtrl = require('../controllers/roomController');
const bookingCtrl = require('../controllers/bookingController');
const trekCtrl = require('../controllers/trekController');
const paymentCtrl = require('../controllers/paymentController');
const adminCtrl = require('../controllers/adminController');
const publicCtrl = require('../controllers/publicController');
const mediaCtrl = require('../controllers/mediaController');

// Health
router.get('/health', (_req, res) => {
  res.json({ success: true, service: 'JAUNPUR SOUL API', timestamp: new Date().toISOString() });
});

// ========================
// AUTHENTICATION
// ========================
router.post('/auth/register', authLimiter, validate(schemas.registerSchema), authCtrl.register);
router.post('/auth/login', authLimiter, validate(schemas.loginSchema), authCtrl.login);
router.post('/auth/refresh', authCtrl.refresh);
router.post('/auth/logout', authCtrl.logout);
router.post('/auth/forgot-password', authLimiter, validate(schemas.forgotPasswordSchema), authCtrl.forgotPassword);
router.post('/auth/reset-password', authLimiter, validate(schemas.resetPasswordSchema), authCtrl.resetPassword);
router.get('/auth/me', authenticate, authCtrl.getMe);
router.put('/auth/profile', authenticate, authCtrl.updateProfile);
router.put('/auth/change-password', authenticate, validate(schemas.changePasswordSchema), authCtrl.changePassword);

// ========================
// ROOMS & AVAILABILITY
// ========================
router.get('/rooms', roomCtrl.listRooms);
router.get('/rooms/categories', roomCtrl.listCategories);
router.get('/rooms/availability', roomCtrl.checkAvailability);
router.get('/rooms/:idOrSlug', roomCtrl.getRoomBySlugOrId);
router.post('/rooms/categories', authenticate, requirePermission('rooms:write'), roomCtrl.createCategory);
router.post('/rooms', authenticate, requirePermission('rooms:write'), roomCtrl.createRoom);
router.put('/rooms/:id', authenticate, requirePermission('rooms:write'), roomCtrl.updateRoom);
router.delete('/rooms/:id', authenticate, requirePermission('rooms:write'), roomCtrl.deleteRoom);
router.post('/rooms/:id/images', authenticate, requirePermission('rooms:write'), upload.single('image'), roomCtrl.addRoomImage);
router.delete('/rooms/:id/images/:imageId', authenticate, requirePermission('rooms:write'), roomCtrl.deleteRoomImage);
router.patch('/rooms/:id/images/:imageId/primary', authenticate, requirePermission('rooms:write'), roomCtrl.setPrimaryRoomImage);
router.post('/rooms/:id/seasonal-prices', authenticate, requirePermission('rooms:write'), roomCtrl.addSeasonalPrice);
router.patch('/rooms/:id/housekeeping', authenticate, requirePermission('housekeeping:manage'), roomCtrl.updateHousekeepingStatus);

// ========================
// HOMESTAY BOOKINGS
// ========================
router.post('/bookings', optionalAuth, validate(schemas.roomBookingSchema), bookingCtrl.createRoomBooking);
router.get('/bookings/my', authenticate, bookingCtrl.getMyBookings);
router.get('/bookings/export/csv', authenticate, requirePermission('bookings:manage'), bookingCtrl.exportBookingsCsv);
router.get('/bookings', authenticate, requirePermission('bookings:read'), bookingCtrl.listAllBookings);
router.get('/bookings/:id', authenticate, bookingCtrl.getBookingById);
router.patch('/bookings/:id/status', authenticate, requirePermission('bookings:manage'), bookingCtrl.updateBookingStatus);
router.post('/bookings/:id/cancel', authenticate, bookingCtrl.requestCancellation);

// ========================
// TREKKING & TREK BOOKINGS
// ========================
router.get('/treks', trekCtrl.listTreks);
router.get('/treks/guides', authenticate, requirePermission('treks:read'), trekCtrl.listGuides);
router.get('/treks/my-assignments', authenticate, requirePermission('treks:guide'), trekCtrl.getMyAssignedTreks);
router.get('/treks/:idOrSlug', trekCtrl.getTrekDetail);
router.post('/treks', authenticate, requirePermission('treks:manage'), trekCtrl.createTrek);
router.put('/treks/:id', authenticate, requirePermission('treks:manage'), trekCtrl.updateTrek);
router.patch('/treks/:id/media', authenticate, requirePermission('gallery:manage'), mediaCtrl.updateTrekMedia);
router.delete('/treks/:id', authenticate, requirePermission('treks:manage'), trekCtrl.deleteTrek);
router.post('/treks/:id/dates', authenticate, requirePermission('treks:manage'), trekCtrl.addTrekDate);
router.patch('/treks/dates/:dateId', authenticate, requireRoles('SUPER_ADMIN', 'TREK_GUIDE'), trekCtrl.assignGuideOrUpdateProgress);

router.post('/trek-bookings', optionalAuth, validate(schemas.trekBookingSchema), trekCtrl.createTrekBooking);
router.get('/trek-bookings/my', authenticate, trekCtrl.getMyTrekBookings);
router.get('/trek-bookings', authenticate, requirePermission('treks:read'), trekCtrl.listAllTrekBookings);
router.patch('/trek-bookings/:id/status', authenticate, trekCtrl.updateTrekBookingStatus);

// ========================
// EXPERIENCES, GALLERY, REVIEWS, INQUIRIES
// ========================
router.get('/experiences', publicCtrl.listExperiences);
router.post('/experiences/book', optionalAuth, validate(schemas.experienceBookingSchema), publicCtrl.bookExperience);
router.patch('/experiences/:id/media', authenticate, requirePermission('gallery:manage'), upload.single('image'), mediaCtrl.updateExperienceMedia);

// MEDIA & VIDEO STUDIO (Banners, Videos, Generic Uploads)
router.get('/media/banners', mediaCtrl.listSiteBanners);
router.put('/media/banners/:key', authenticate, requirePermission('gallery:manage'), upload.single('image'), mediaCtrl.upsertSiteBanner);
router.get('/media/videos', mediaCtrl.listSiteVideos);
router.post('/media/videos', authenticate, requirePermission('gallery:manage'), mediaCtrl.createSiteVideo);
router.put('/media/videos/:id', authenticate, requirePermission('gallery:manage'), mediaCtrl.updateSiteVideo);
router.delete('/media/videos/:id', authenticate, requirePermission('gallery:manage'), mediaCtrl.deleteSiteVideo);
router.post('/media/upload-image', authenticate, requirePermission('gallery:manage'), upload.single('image'), mediaCtrl.uploadMediaImage);
router.post('/media/upload-video', authenticate, requirePermission('gallery:manage'), uploadVideo.single('video'), mediaCtrl.uploadMediaVideo);

router.get('/gallery', publicCtrl.listGallery);
router.post('/gallery', authenticate, requirePermission('gallery:manage'), upload.single('image'), publicCtrl.addGalleryImage);
router.delete('/gallery/:id', authenticate, requirePermission('gallery:manage'), publicCtrl.deleteGalleryImage);

router.get('/reviews', optionalAuth, publicCtrl.listReviews);
router.post('/reviews', optionalAuth, validate(schemas.reviewSchema), publicCtrl.createReview);
router.patch('/reviews/:id/approve', authenticate, requirePermission('gallery:manage'), publicCtrl.approveReview);

router.post('/inquiries', validate(schemas.inquirySchema), publicCtrl.createInquiry);
router.get('/inquiries', authenticate, requirePermission('bookings:manage'), publicCtrl.listInquiries);
router.patch('/inquiries/:id', authenticate, requirePermission('bookings:manage'), publicCtrl.updateInquiryStatus);

// ========================
// PAYMENTS & INVOICES
// ========================
router.post('/payments/order', optionalAuth, paymentCtrl.createPaymentOrder);
router.post('/payments/verify', optionalAuth, paymentCtrl.verifyPayment);
router.post('/payments/webhook', paymentCtrl.handleWebhook);
router.get('/payments/my', authenticate, paymentCtrl.getMyPayments);
router.post('/payments/:id/refund', authenticate, requirePermission('finance:manage'), paymentCtrl.issueRefund);
router.get('/invoices/:id/pdf', authenticate, paymentCtrl.downloadInvoicePdf);

// ========================
// ADMIN DASHBOARD, CUSTOMERS, STAFF, FINANCE, SETTINGS
// ========================
router.get('/admin/dashboard', authenticate, requirePermission('dashboard:view'), adminCtrl.getDashboardStats);
router.get('/admin/audit-logs', authenticate, requirePermission('dashboard:view'), adminCtrl.listAuditLogs);
router.get('/admin/customers', authenticate, requirePermission('customers:manage'), adminCtrl.listCustomers);
router.get('/admin/customers/:id', authenticate, requirePermission('customers:manage'), adminCtrl.getCustomerDetail);
router.patch('/admin/customers/:id/toggle', authenticate, requirePermission('customers:manage'), adminCtrl.toggleUserStatus);

router.get('/admin/staff', authenticate, requirePermission('staff:manage'), adminCtrl.listStaff);
router.post('/admin/staff', authenticate, requirePermission('staff:manage'), adminCtrl.createStaff);
router.patch('/admin/staff/:id', authenticate, requirePermission('staff:manage'), adminCtrl.updateStaffRole);

router.get('/admin/finance', authenticate, requirePermission('finance:manage'), adminCtrl.getFinanceOverview);
router.post('/admin/finance/expenses', authenticate, requirePermission('finance:manage'), validate(schemas.expenseSchema), adminCtrl.createExpense);
router.delete('/admin/finance/expenses/:id', authenticate, requirePermission('finance:manage'), adminCtrl.deleteExpense);
router.get('/admin/finance/report/pdf', authenticate, requirePermission('finance:manage'), adminCtrl.downloadFinancialReportPdf);

router.get('/settings', adminCtrl.getSettings);
router.put('/settings', authenticate, requirePermission('settings:manage'), adminCtrl.updateSettings);

module.exports = router;

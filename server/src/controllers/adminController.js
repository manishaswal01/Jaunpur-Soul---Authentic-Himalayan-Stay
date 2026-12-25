const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { generateFinancialReportPdfBuffer } = require('../services/invoiceService');
const { logAudit } = require('../services/auditService');

async function getDashboardStats(req, res, next) {
  try {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);

    const [
      paidPayments,
      totalRoomBookings,
      totalTrekBookings,
      todaysCheckIns,
      todaysCheckOuts,
      occupiedRooms,
      totalActiveRooms,
      pendingBookings,
      confirmedBookings,
      upcomingTreks,
      recentRoomBookings,
      recentTrekBookings,
      recentAudits,
    ] = await Promise.all([
      prisma.payment.findMany({ where: { status: 'PAID' }, select: { amount: true, paidAt: true, createdAt: true, roomBookingId: true, trekBookingId: true } }),
      prisma.roomBooking.count(),
      prisma.trekBooking.count(),
      prisma.roomBooking.count({ where: { checkInDate: { gte: startOfToday, lte: endOfToday }, status: { notIn: ['CANCELLED', 'REJECTED'] } } }),
      prisma.roomBooking.count({ where: { checkOutDate: { gte: startOfToday, lte: endOfToday }, status: { notIn: ['CANCELLED', 'REJECTED'] } } }),
      prisma.roomBooking.count({ where: { status: 'CHECKED_IN' } }),
      prisma.room.count({ where: { isActive: true } }),
      prisma.roomBooking.count({ where: { status: { in: ['PENDING', 'PAYMENT_PENDING'] } } }),
      prisma.roomBooking.count({ where: { status: { in: ['CONFIRMED', 'PAID'] } } }),
      prisma.trekDate.count({ where: { startDate: { gte: startOfToday }, isActive: true } }),
      prisma.roomBooking.findMany({ take: 6, orderBy: { createdAt: 'desc' }, include: { room: { select: { name: true } } } }),
      prisma.trekBooking.findMany({ take: 4, orderBy: { createdAt: 'desc' }, include: { trek: { select: { name: true } } } }),
      prisma.auditLog.findMany({ take: 10, orderBy: { createdAt: 'desc' }, include: { user: { select: { fullName: true } } } }),
    ]);

    const totalRevenue = paidPayments.reduce((acc, p) => acc + Number(p.amount), 0);

    // Build 6-month revenue chart from real DB payments
    const monthlyMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      monthlyMap[key] = { month: label, homestay: 0, trekking: 0, total: 0 };
    }

    for (const p of paidPayments) {
      const dt = new Date(p.paidAt || p.createdAt);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap[key]) {
        const amt = Number(p.amount);
        if (p.roomBookingId) monthlyMap[key].homestay += amt;
        if (p.trekBookingId) monthlyMap[key].trekking += amt;
        monthlyMap[key].total += amt;
      }
    }

    res.json({
      success: true,
      data: {
        kpis: {
          totalRevenue,
          totalBookings: totalRoomBookings + totalTrekBookings,
          totalRoomBookings,
          totalTrekBookings,
          todaysCheckIns,
          todaysCheckOuts,
          occupiedRooms,
          availableRooms: Math.max(0, totalActiveRooms - occupiedRooms),
          pendingBookings,
          confirmedBookings,
          upcomingTreks,
        },
        monthlyRevenue: Object.values(monthlyMap),
        recentRoomBookings,
        recentTrekBookings,
        recentActivities: recentAudits,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listAuditLogs(req, res, next) {
  try {
    const { category = 'ALL', page = 1, limit = 15 } = req.query;
    const take = Math.min(50, Math.max(1, Number(limit) || 15));
    const pageNum = Math.max(1, Number(page) || 1);
    const skip = (pageNum - 1) * take;

    const categoryMap = {
      BOOKINGS: { entityType: { in: ['RoomBooking', 'ExperienceBooking'] } },
      PAYMENTS: { entityType: { in: ['Payment', 'Refund', 'Invoice'] } },
      TREKS: { entityType: { in: ['Trek', 'TrekDate', 'TrekBooking'] } },
      MEDIA: { entityType: { in: ['SiteBanner', 'SiteVideo', 'RoomImage', 'Experience', 'GalleryImage'] } },
      STAFF: { entityType: { in: ['User'] } },
    };

    const where = category !== 'ALL' && categoryMap[category] ? categoryMap[category] : {};

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { user: { select: { fullName: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        logs,
        total,
        page: pageNum,
        totalPages: Math.max(1, Math.ceil(total / take)),
      },
    });
  } catch (err) {
    next(err);
  }
}

// CUSTOMER MANAGEMENT
async function listCustomers(req, res, next) {
  try {
    const { search } = req.query;
    const where = { role: { name: 'CUSTOMER' } };
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    const customers = await prisma.user.findMany({
      where,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        customerProfile: true,
        _count: { select: { roomBookings: true, trekBookings: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: customers });
  } catch (err) {
    next(err);
  }
}

async function getCustomerDetail(req, res, next) {
  try {
    const { id } = req.params;
    const customer = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, fullName: true, email: true, phone: true, isActive: true, createdAt: true,
        customerProfile: true,
        roomBookings: { include: { room: { select: { name: true } } }, orderBy: { createdAt: 'desc' } },
        trekBookings: { include: { trek: { select: { name: true } } }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) throw new AppError('Customer not found', 404);
    res.json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
}

async function toggleUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
    if (!user) throw new AppError('User not found', 404);
    if (user.role?.name !== 'CUSTOMER') {
      throw new AppError('Only customer accounts can be toggled from Customer Directory', 403);
    }
    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: { id: true, fullName: true, email: true, isActive: true },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// STAFF & RBAC MANAGEMENT
async function listStaff(req, res, next) {
  try {
    const staff = await prisma.user.findMany({
      where: { role: { name: { not: 'CUSTOMER' } } },
      select: {
        id: true, fullName: true, email: true, phone: true, isActive: true, createdAt: true,
        role: { select: { id: true, name: true, description: true } },
        staffProfile: { include: { trekGuide: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    const roles = await prisma.role.findMany({
      where: { name: { not: 'CUSTOMER' } },
      include: { permissions: { include: { permission: true } } },
    });
    res.json({ success: true, data: { staff, roles } });
  } catch (err) {
    next(err);
  }
}

async function createStaff(req, res, next) {
  try {
    const { fullName, email, phone, password, roleName, department, designation } = req.body;
    if (!fullName || !email || !password || !roleName) {
      throw new AppError('fullName, email, password, and roleName are required', 400);
    }
    if (roleName === 'ADMIN') {
      throw new AppError('ADMIN role has been removed. Use SUPER_ADMIN instead.', 400);
    }
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) throw new AppError('Invalid staff role', 400);

    const passwordHash = await bcrypt.hash(password, 12);
    const empCode = `JS-EMP-${Math.floor(100 + Math.random() * 900)}`;

    const user = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        email: email.toLowerCase().trim(),
        phone,
        passwordHash,
        isEmailVerified: true,
        roleId: role.id,
        staffProfile: {
          create: {
            employeeCode: empCode,
            department: department || roleName,
            designation: designation || roleName,
            ...(roleName === 'TREK_GUIDE'
              ? { trekGuide: { create: { fullName: fullName.trim(), phone: phone || '', email: email.toLowerCase().trim(), isVerified: false } } }
              : {}),
          },
        },
      },
      select: { id: true, fullName: true, email: true, phone: true, role: true, staffProfile: true },
    });

    await logAudit({ userId: req.user.id, action: 'STAFF_CREATED', entityType: 'User', entityId: user.id, details: { roleName } });
    res.status(201).json({ success: true, message: 'Staff member created', data: user });
  } catch (err) {
    next(err);
  }
}

async function updateStaffRole(req, res, next) {
  try {
    const { id } = req.params;
    const { roleName, isActive, department, designation } = req.body;
    const data = {};
    if (roleName) {
      if (roleName === 'ADMIN') {
        throw new AppError('ADMIN role has been removed. Use SUPER_ADMIN instead.', 400);
      }
      const role = await prisma.role.findUnique({ where: { name: roleName } });
      if (!role) throw new AppError('Invalid role', 400);
      data.roleId = role.id;
    }
    if (isActive !== undefined) data.isActive = isActive;

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, fullName: true, email: true, isActive: true, role: true },
    });
    if (department || designation) {
      await prisma.staffProfile.updateMany({
        where: { userId: id },
        data: { ...(department ? { department } : {}), ...(designation ? { designation } : {}) },
      });
    }
    res.json({ success: true, message: 'Staff updated', data: updated });
  } catch (err) {
    next(err);
  }
}

// FINANCE MANAGEMENT
async function getFinanceOverview(req, res, next) {
  try {
    const [payments, refunds, expenses] = await Promise.all([
      prisma.payment.findMany({
        include: {
          roomBooking: { select: { bookingCode: true, guestName: true } },
          trekBooking: { select: { bookingCode: true, contactName: true } },
          refunds: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.refund.findMany({ include: { payment: true }, orderBy: { createdAt: 'desc' } }),
      prisma.expense.findMany({ orderBy: { expenseDate: 'desc' } }),
    ]);

    const paidPayments = payments.filter((p) => p.status === 'PAID' || p.status === 'PARTIALLY_REFUNDED');
    const homestayRevenue = paidPayments.filter((p) => p.roomBookingId).reduce((s, p) => s + Number(p.amount), 0);
    const trekkingRevenue = paidPayments.filter((p) => p.trekBookingId).reduce((s, p) => s + Number(p.amount), 0);
    const totalRevenue = homestayRevenue + trekkingRevenue;
    const advancePaymentsTotal = paidPayments.filter((p) => p.isAdvance).reduce((s, p) => s + Number(p.amount), 0);
    const pendingPaymentsTotal = payments.filter((p) => p.status === 'PENDING').reduce((s, p) => s + Number(p.amount), 0);
    const totalRefunds = refunds.reduce((s, r) => s + Number(r.amount), 0);
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const netProfit = totalRevenue - totalRefunds - totalExpenses;

    res.json({
      success: true,
      data: {
        summary: {
          totalRevenue,
          homestayRevenue,
          trekkingRevenue,
          advancePaymentsTotal,
          pendingPaymentsTotal,
          totalRefunds,
          totalExpenses,
          netProfit,
        },
        payments,
        refunds,
        expenses,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createExpense(req, res, next) {
  try {
    const { title, category, amount, expenseDate, notes } = req.body;
    const expense = await prisma.expense.create({
      data: {
        title,
        category,
        amount: Number(amount),
        expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
        notes,
        recordedBy: req.user.fullName,
      },
    });
    res.status(201).json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
}

async function deleteExpense(req, res, next) {
  try {
    await prisma.expense.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
}

async function downloadFinancialReportPdf(req, res, next) {
  try {
    const [payments, refunds, expenses] = await Promise.all([
      prisma.payment.findMany({ where: { status: { in: ['PAID', 'PARTIALLY_REFUNDED'] } } }),
      prisma.refund.findMany(),
      prisma.expense.findMany(),
    ]);
    const homestayRevenue = payments.filter((p) => p.roomBookingId).reduce((s, p) => s + Number(p.amount), 0);
    const trekkingRevenue = payments.filter((p) => p.trekBookingId).reduce((s, p) => s + Number(p.amount), 0);
    const totalRevenue = homestayRevenue + trekkingRevenue;
    const totalRefunds = refunds.reduce((s, r) => s + Number(r.amount), 0);
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);

    const buffer = await generateFinancialReportPdfBuffer({
      totalRevenue,
      homestayRevenue,
      trekkingRevenue,
      totalRefunds,
      totalExpenses,
      netProfit: totalRevenue - totalRefunds - totalExpenses,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="jaunpur-soul-financial-report.pdf"');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

// BUSINESS SETTINGS
async function getSettings(req, res, next) {
  try {
    let settings = await prisma.businessSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await prisma.businessSettings.create({ data: { id: 'default' } });
    }
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { id, updatedAt, ...payload } = req.body;
    const settings = await prisma.businessSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...payload },
      update: payload,
    });
    await logAudit({ userId: req.user.id, action: 'SETTINGS_UPDATED', entityType: 'BusinessSettings', entityId: 'default' });
    res.json({ success: true, message: 'Business settings saved', data: settings });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardStats,
  listAuditLogs,
  listCustomers,
  getCustomerDetail,
  toggleUserStatus,
  listStaff,
  createStaff,
  updateStaffRole,
  getFinanceOverview,
  createExpense,
  deleteExpense,
  downloadFinancialReportPdf,
  getSettings,
  updateSettings,
};

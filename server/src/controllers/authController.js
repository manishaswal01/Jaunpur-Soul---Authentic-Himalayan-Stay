const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');
const { emailTemplates, sendAdminAlert } = require('../services/emailService');
const { logAudit } = require('../services/auditService');

function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role.name, email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function createRefreshToken(userId) {
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { token, userId, expiresAt } });
  return token;
}

function formatUserResponse(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role.name,
    permissions: user.role.permissions ? user.role.permissions.map((rp) => rp.permission.code) : [],
    customerProfile: user.customerProfile || null,
    staffProfile: user.staffProfile || null,
    createdAt: user.createdAt,
  };
}

async function register(req, res, next) {
  try {
    const { fullName, email, phone, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) throw new AppError('An account with this email already exists', 409);

    const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });
    if (!customerRole) throw new AppError('System roles not initialized. Please run database seed.', 500);

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        passwordHash,
        roleId: customerRole.id,
        customerProfile: { create: {} },
      },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        customerProfile: true,
      },
    });

    const accessToken = signAccessToken(user);
    const refreshToken = await createRefreshToken(user.id);

    emailTemplates.registrationConfirmation(user).catch(() => {});
    sendAdminAlert('New Customer Registration', `<p>${user.fullName} (${user.email}, ${user.phone}) registered.</p>`).catch(() => {});
    await logAudit({ userId: user.id, action: 'USER_REGISTERED', entityType: 'User', entityId: user.id, ipAddress: req.ip });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: formatUserResponse(user),
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        customerProfile: true,
        staffProfile: { include: { trekGuide: true } },
      },
    });

    if (!user) throw new AppError('Invalid email or password', 401);
    if (!user.isActive) throw new AppError('Your account has been deactivated. Contact support.', 403);

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new AppError('Invalid email or password', 401);

    const accessToken = signAccessToken(user);
    const refreshToken = await createRefreshToken(user.id);

    await logAudit({ userId: user.id, action: 'USER_LOGIN', entityType: 'User', entityId: user.id, ipAddress: req.ip });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: formatUserResponse(user),
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new AppError('Refresh token is required', 400);

    const stored = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: {
        user: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || !stored.user.isActive) {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    const accessToken = signAccessToken(stored.user);
    res.json({ success: true, data: { accessToken, user: formatUserResponse(stored.user) } });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body || {};
    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken },
        data: { revokedAt: new Date() },
      });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    let devToken = null;
    if (user) {
      const token = crypto.randomBytes(24).toString('hex');
      await prisma.passwordResetToken.create({
        data: { token, userId: user.id, expiresAt: new Date(Date.now() + 3600000) },
      });
      await emailTemplates.passwordReset(user, token);
      if (env.nodeEnv !== 'production') devToken = token;
    }
    res.json({
      success: true,
      message: 'If an account matches that email, a password reset link has been sent.',
      ...(devToken ? { devResetToken: devToken } : {}),
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    const resetRec = await prisma.passwordResetToken.findUnique({ where: { token } });
    if (!resetRec || resetRec.usedAt || resetRec.expiresAt < new Date()) {
      throw new AppError('Reset token is invalid or expired', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({ where: { id: resetRec.userId }, data: { passwordHash } }),
      prisma.passwordResetToken.update({ where: { id: resetRec.id }, data: { usedAt: new Date() } }),
    ]);

    res.json({ success: true, message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        customerProfile: true,
        staffProfile: { include: { trekGuide: true } },
      },
    });
    res.json({ success: true, data: formatUserResponse(user) });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { fullName, phone, address, city, state, country, emergencyContact, preferences } = req.body;
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(fullName ? { fullName: fullName.trim() } : {}),
        ...(phone ? { phone: phone.trim() } : {}),
        customerProfile: {
          upsert: {
            create: { address, city, state, country, emergencyContact, preferences },
            update: { address, city, state, country, emergencyContact, preferences },
          },
        },
      },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        customerProfile: true,
      },
    });
    res.json({ success: true, message: 'Profile updated', data: formatUserResponse(updated) });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new AppError('Current password is incorrect', 400);

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash } });
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  changePassword,
};

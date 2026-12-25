const prisma = require('../config/prisma');

async function logAudit({ userId, action, entityType, entityId = null, details = null, ipAddress = null }) {
  try {
    await prisma.auditLog.create({
      data: { userId, action, entityType, entityId, details, ipAddress },
    });
  } catch (err) {
    console.error('[AuditLog] Failed:', err.message);
  }
}

module.exports = { logAudit };

require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Checking Role table for legacy ADMIN role...');
  const superAdmins = await prisma.$queryRaw`
    SELECT id FROM "Role" WHERE name::text = 'SUPER_ADMIN' LIMIT 1
  `;
  const admins = await prisma.$queryRaw`
    SELECT id FROM "Role" WHERE name::text = 'ADMIN' LIMIT 1
  `;

  if (admins.length === 0) {
    console.log('✅ No legacy ADMIN role found in database.');
  } else {
    const adminRoleId = admins[0].id;
    if (superAdmins.length > 0) {
      const superAdminRoleId = superAdmins[0].id;
      const moved = await prisma.$executeRaw`
        UPDATE "User" SET "roleId" = ${superAdminRoleId} WHERE "roleId" = ${adminRoleId}
      `;
      console.log(`Moved ${moved} user(s) from ADMIN -> SUPER_ADMIN.`);
    }
    await prisma.$executeRaw`DELETE FROM "RolePermission" WHERE "roleId" = ${adminRoleId}`;
    await prisma.$executeRaw`DELETE FROM "Role" WHERE id = ${adminRoleId}`;
    console.log('✅ Deleted legacy ADMIN role row safely.');
  }

  const remaining = await prisma.$queryRaw`
    SELECT r.name::text AS role, COUNT(u.id)::int AS users
    FROM "Role" r
    LEFT JOIN "User" u ON u."roleId" = r.id
    GROUP BY r.name
    ORDER BY r.name
  `;
  console.log('=== Remaining Roles & User Counts ===');
  for (const row of remaining) {
    console.log(`  ${row.role}: ${row.users} user(s)`);
  }
}

main()
  .catch((e) => {
    console.error('Cleanup error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

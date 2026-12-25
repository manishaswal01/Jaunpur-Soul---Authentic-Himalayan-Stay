const app = require('./app');
const env = require('./config/env');
const prisma = require('./config/prisma');

async function start() {
  try {
    await prisma.$connect();
    console.log('✅ PostgreSQL connected via Prisma');
    app.listen(env.port, () => {
      console.log(`🏔️  JAUNPUR SOUL Server running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();

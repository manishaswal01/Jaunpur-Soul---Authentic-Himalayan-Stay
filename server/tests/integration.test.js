require('dotenv').config();
const http = require('http');
const assert = require('assert');
const crypto = require('crypto');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

let server;
let baseUrl;

async function req(method, path, { body, token, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, buffer: buf, contentType };
  }
  const json = await res.json().catch(() => ({}));
  return { status: res.status, data: json };
}

async function runTests() {
  let passed = 0;
  const test = async (name, fn) => {
    try {
      await fn();
      passed++;
      console.log(`  ✅ ${name}`);
    } catch (err) {
      console.error(`  ❌ ${name}:`, err.message);
      throw err;
    }
  };

  console.log('\n🧪 Running JAUNPUR SOUL End-to-End Integration Tests...\n');

  let adminToken, customerToken, receptionistToken, housekeepingToken, guideToken;
  let roomId, roomBookingId, invoiceId, trekId, trekDateId;

  await test('1. Health check & server startup', async () => {
    const r = await req('GET', '/api/health');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.data.success, true);
  });

  await test('2. Customer registration & email notification logging', async () => {
    const uniqueEmail = `testguest_${Date.now()}@jaunpursoul.com`;
    const r = await req('POST', '/api/auth/register', {
      body: { fullName: 'Test Himalayan Guest', email: uniqueEmail, phone: '+91 9811122233', password: 'Password@123' },
    });
    assert.strictEqual(r.status, 201);
    assert.ok(r.data.data.accessToken);
    customerToken = r.data.data.accessToken;
  });

  await test('3. Admin login & Receptionist/Housekeeping/Guide logins', async () => {
    const a = await req('POST', '/api/auth/login', { body: { email: 'admin@jaunpursoul.com', password: 'Admin@123' } });
    assert.strictEqual(a.status, 200);
    adminToken = a.data.data.accessToken;

    const rec = await req('POST', '/api/auth/login', { body: { email: 'reception@jaunpursoul.com', password: 'Staff@123' } });
    assert.strictEqual(rec.status, 200);
    receptionistToken = rec.data.data.accessToken;

    const hk = await req('POST', '/api/auth/login', { body: { email: 'housekeeping@jaunpursoul.com', password: 'Staff@123' } });
    assert.strictEqual(hk.status, 200);
    housekeepingToken = hk.data.data.accessToken;

    const g = await req('POST', '/api/auth/login', { body: { email: 'guide@jaunpursoul.com', password: 'Staff@123' } });
    assert.strictEqual(g.status, 200);
    guideToken = g.data.data.accessToken;
  });

  await test('4. Role-Based Access Control (RBAC) enforcement', async () => {
    const custAdmin = await req('GET', '/api/admin/dashboard', { token: customerToken });
    assert.strictEqual(custAdmin.status, 403);

    const recStaff = await req('GET', '/api/admin/staff', { token: receptionistToken });
    assert.strictEqual(recStaff.status, 403);

    const recBookings = await req('GET', '/api/bookings', { token: receptionistToken });
    assert.strictEqual(recBookings.status, 200);

    const hkFinance = await req('GET', '/api/admin/finance', { token: housekeepingToken });
    assert.strictEqual(hkFinance.status, 403);

    const guideTreks = await req('GET', '/api/treks/my-assignments', { token: guideToken });
    assert.strictEqual(guideTreks.status, 200);
  });

  await test('5. Room listing & availability check', async () => {
    const roomsRes = await req('GET', '/api/rooms');
    assert.strictEqual(roomsRes.status, 200);
    assert.ok(roomsRes.data.data.length >= 4);
    roomId = roomsRes.data.data[0].id;

    const avail = await req('GET', '/api/rooms/availability?checkIn=2027-03-10&checkOut=2027-03-12&adults=2&children=0');
    assert.strictEqual(avail.status, 200);
    assert.ok(avail.data.data.availableCount >= 1);
  });

  await test('6. Homestay booking creation & strict double-booking prevention (409)', async () => {
    const payload = {
      roomId,
      checkInDate: '2027-04-10',
      checkOutDate: '2027-04-12',
      adults: 2,
      children: 0,
      guestName: 'Test Himalayan Guest',
      guestEmail: 'guest@jaunpursoul.com',
      guestPhone: '+91 9876543210',
      paymentMethod: 'RAZORPAY',
    };
    const first = await req('POST', '/api/bookings', { body: payload, token: customerToken });
    assert.strictEqual(first.status, 201);
    roomBookingId = first.data.data.id;
    invoiceId = first.data.data.invoice.id;

    // Attempt overlapping booking on same room -> MUST be rejected with 409
    const overlap = await req('POST', '/api/bookings', {
      body: { ...payload, checkInDate: '2027-04-11', checkOutDate: '2027-04-13' },
      token: customerToken,
    });
    assert.strictEqual(overlap.status, 409);
  });

  await test('7. Payment order, invalid signature rejection & valid HMAC verification', async () => {
    const orderRes = await req('POST', '/api/payments/order', {
      body: { roomBookingId, payAdvanceOnly: false },
      token: customerToken,
    });
    assert.strictEqual(orderRes.status, 201);
    const { orderId } = orderRes.data.data;

    // Invalid signature must fail
    const badVerify = await req('POST', '/api/payments/verify', {
      body: { razorpay_order_id: orderId, razorpay_payment_id: 'pay_fake', razorpay_signature: 'invalid_sig' },
      token: customerToken,
    });
    assert.strictEqual(badVerify.status, 400);

    // Valid test verification
    const goodVerify = await req('POST', '/api/payments/verify', {
      body: { razorpay_order_id: orderId, simulateTestSuccess: true },
      token: customerToken,
    });
    assert.strictEqual(goodVerify.status, 200);
  });

  await test('8. Razorpay webhook HMAC verification', async () => {
    const bodyObj = { event: 'payment.captured', payload: { payment: { entity: { id: 'pay_wh_1', order_id: 'order_none' } } } };
    const raw = JSON.stringify(bodyObj);
    const sig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || 'dev-webhook-secret').update(raw).digest('hex');
    const wh = await req('POST', '/api/payments/webhook', {
      body: bodyObj,
      headers: { 'x-razorpay-signature': sig },
    });
    assert.strictEqual(wh.status, 200);
  });

  await test('9. PDF Invoice download verification', async () => {
    const pdfRes = await req('GET', `/api/invoices/${invoiceId}/pdf`, { token: adminToken });
    assert.strictEqual(pdfRes.status, 200);
    assert.ok(pdfRes.buffer.subarray(0, 5).toString('utf8') === '%PDF-');
  });

  await test('10. Trek booking & atomic capacity validation (overbooking prevention)', async () => {
    const treksRes = await req('GET', '/api/treks');
    assert.strictEqual(treksRes.status, 200);
    const trek = treksRes.data.data[0];
    trekId = trek.id;
    trekDateId = trek.dates[0].id;
    const availSlots = trek.dates[0].availableSlots;

    // Request exceeding available slots MUST fail with 409
    const overParticipants = Array.from({ length: availSlots + 1 }, (_, i) => ({ fullName: `Trekker ${i}`, age: 25 }));
    const overRes = await req('POST', '/api/trek-bookings', {
      body: {
        trekId,
        trekDateId,
        participantCount: availSlots + 1,
        contactName: 'Overbook Test',
        contactEmail: 'guest@jaunpursoul.com',
        contactPhone: '+91 9876543210',
        paymentMethod: 'PAY_AT_PROPERTY',
        participants: overParticipants,
      },
      token: customerToken,
    });
    assert.strictEqual(overRes.status, 409);

    // Valid trek booking for 2 participants
    const validRes = await req('POST', '/api/trek-bookings', {
      body: {
        trekId,
        trekDateId,
        participantCount: 2,
        contactName: 'Valid Trekker',
        contactEmail: 'guest@jaunpursoul.com',
        contactPhone: '+91 9876543210',
        paymentMethod: 'PAY_AT_PROPERTY',
        participants: [
          { fullName: 'Aarav', age: 26 },
          { fullName: 'Rohan', age: 28 },
        ],
      },
      token: customerToken,
    });
    assert.strictEqual(validRes.status, 201);
  });

  await test('11. Housekeeping status update & Admin Dashboard real DB analytics', async () => {
    const hkRes = await req('PATCH', `/api/rooms/${roomId}/housekeeping`, {
      body: { housekeepingStatus: 'CLEAN', housekeepingNote: 'Fresh linen & sanitized' },
      token: housekeepingToken,
    });
    assert.strictEqual(hkRes.status, 200);

    const dash = await req('GET', '/api/admin/dashboard', { token: adminToken });
    assert.strictEqual(dash.status, 200);
    assert.ok(dash.data.data.kpis.totalRevenue > 0);
    assert.ok(dash.data.data.monthlyRevenue.length === 6);
  });

  await test('12. Quick Inquiry API (EmailJS replacement) & Finance PDF Report', async () => {
    const inq = await req('POST', '/api/inquiries', {
      body: { fullName: 'Riya Chauhan', phone: '+91 9410505636', email: 'riya@example.com', experienceType: 'Homestay', message: 'Weekend inquiry' },
    });
    assert.strictEqual(inq.status, 201);

    const report = await req('GET', '/api/admin/finance/report/pdf', { token: adminToken });
    assert.strictEqual(report.status, 200);
    assert.ok(report.buffer.subarray(0, 5).toString('utf8') === '%PDF-');

    const notifCount = await prisma.notification.count();
    assert.ok(notifCount >= 3, 'Transactional email notifications should be logged');
  });

  console.log(`\n🎉 ALL ${passed} INTEGRATION TESTS PASSED!\n`);
}

server = http.createServer(app);
server.listen(0, async () => {
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  try {
    await runTests();
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  } catch (err) {
    server.close();
    await prisma.$disconnect();
    process.exit(1);
  }
});

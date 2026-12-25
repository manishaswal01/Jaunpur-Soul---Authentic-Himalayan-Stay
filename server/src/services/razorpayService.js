const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');

const hasLiveKeys = Boolean(
  env.razorpayKeyId &&
    env.razorpayKeySecret &&
    !env.razorpayKeyId.includes('your_') &&
    !env.razorpayKeySecret.includes('your_')
);

const razorpayClient = hasLiveKeys
  ? new Razorpay({ key_id: env.razorpayKeyId, key_secret: env.razorpayKeySecret })
  : null;

function getEffectiveSecret() {
  return hasLiveKeys ? env.razorpayKeySecret : 'dev_test_razorpay_secret_key';
}

async function createOrder({ amountInr, receipt, notes = {} }) {
  const amountPaise = Math.round(Number(amountInr) * 100);

  if (razorpayClient && !env.paymentTestMode) {
    const order = await razorpayClient.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.razorpayKeyId,
      mode: 'RAZORPAY_LIVE',
    };
  }

  // Sandbox / Test Mode: generates deterministic Razorpay-compatible order ID
  const orderId = `order_test_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  return {
    orderId,
    amount: amountPaise,
    currency: 'INR',
    keyId: hasLiveKeys ? env.razorpayKeyId : 'rzp_test_sandbox_mode',
    mode: 'TEST_SANDBOX',
  };
}

function generateSignature(orderId, paymentId) {
  return crypto
    .createHmac('sha256', getEffectiveSecret())
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

function verifyPaymentSignature(orderId, paymentId, signature) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = generateSignature(orderId, paymentId);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!rawBody || !signatureHeader) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signatureHeader), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function processRefund(razorpayPaymentId, amountInr) {
  if (razorpayClient && !env.paymentTestMode && razorpayPaymentId && !razorpayPaymentId.startsWith('pay_test_')) {
    const refund = await razorpayClient.payments.refund(razorpayPaymentId, {
      amount: Math.round(Number(amountInr) * 100),
    });
    return { refundId: refund.id, status: 'PROCESSED' };
  }
  return {
    refundId: `rfnd_test_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    status: 'PROCESSED',
  };
}

module.exports = {
  createOrder,
  generateSignature,
  verifyPaymentSignature,
  verifyWebhookSignature,
  processRefund,
  hasLiveKeys,
};

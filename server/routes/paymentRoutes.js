const crypto = require('crypto');
const express = require('express');
const Token = require('../models/Token');
const Payment = require('../models/Payment');
const AuditLog = require('../models/AuditLog');
const Requirement = require('../models/Requirement');
const { protect, requireDepartmentAccess } = require('../middleware/auth');
const { sanitizePublicToken } = require('../utils/queueHelpers');
const { expireStaleOnlineTokens } = require('../utils/ticketExpiry');

const router = express.Router();

function getEsewaConfig() {
  const mode = (process.env.ESEWA_MODE || 'local').toLowerCase() === 'uat' ? 'uat' : 'local';
  return {
    mode,
    productCode: process.env.ESEWA_PRODUCT_CODE || 'EPAYTEST',
    secretKey: process.env.ESEWA_SECRET_KEY || '8gBm/:&EnhH.1/q',
    formUrl: process.env.ESEWA_UAT_URL || 'https://rc-epay.esewa.com.np/api/epay/main/v2/form',
    statusUrl: process.env.ESEWA_STATUS_URL || 'https://rc-epay.esewa.com.np/api/epay/transaction/status/',
    sandbox: {
      id: process.env.ESEWA_SANDBOX_ID || '9800000001',
      password: process.env.ESEWA_SANDBOX_PASSWORD || 'Dao@1234',
      mpin: process.env.ESEWA_SANDBOX_MPIN || '1234',
      otp: process.env.ESEWA_SANDBOX_OTP || '123456'
    }
  };
}

function signEsewaMessage(message, secret) {
  return crypto.createHmac('sha256', secret).update(message).digest('base64');
}

function buildSignedMessage(payload, signedFieldNames) {
  return String(signedFieldNames || '')
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean)
    .map((f) => `${f}=${payload[f]}`)
    .join(',');
}

// GET /api/payments/config - Return active eSewa ePay v2 configuration mode
router.get('/config', (req, res) => {
  const cfg = getEsewaConfig();
  res.json({
    mode: cfg.mode,
    productCode: cfg.productCode,
    formUrl: cfg.formUrl
  });
});

// POST /api/payments/initiate - Generate official eSewa ePay v2 signed form payload
router.post('/initiate', async (req, res) => {
  try {
    await expireStaleOnlineTokens(req.app.get('io'));

    const { tokenId, bookingCode, category, departmentCode, payerName, payerPhone, preferredMode } = req.body;
    const cfg = getEsewaConfig();

    let tokenDoc = null;
    if (tokenId || bookingCode) {
      const query = tokenId
        ? { _id: tokenId }
        : { bookingCode: String(bookingCode).trim().toUpperCase() };
      tokenDoc = await Token.findOne(query);
    }

    if (!tokenDoc || !['WAITING', 'SERVING', 'RECALLED'].includes(tokenDoc.status)) {
      return res.status(400).json({
        error: 'An active booked ticket is required before making an online payment. Please book a ticket first.'
      });
    }
    if (tokenDoc.paymentStatus === 'PAID') {
      return res.status(409).json({
        error: `Ticket ${tokenDoc.tokenString} is already paid.`
      });
    }

    const resolvedCategory = category || tokenDoc?.category;
    if (!resolvedCategory) {
      return res.status(400).json({ error: 'Service category is required to initiate payment.' });
    }

    const reqDoc = await Requirement.findOne({ categoryKey: resolvedCategory });
    if (!reqDoc) return res.status(404).json({ error: 'Service category not found.' });

    const feeType = reqDoc.feeType || (Number(reqDoc.feeNpr || 0) === 0 ? 'FREE' : 'SERVICE_FEE');
    const amountNpr = Number(reqDoc.feeNpr || 0);
    if (amountNpr <= 0 || feeType === 'FREE' || feeType === 'VERIFY') {
      return res.status(400).json({ error: 'No online payable fee is required for this service category.' });
    }

    const resolvedDept = departmentCode || tokenDoc?.departmentCode || reqDoc.departmentCode || 'citizenship';
    const effectiveMode =
      preferredMode === 'uat' ? 'uat' : preferredMode === 'local' ? 'local' : cfg.mode;

    const shortCat = String(resolvedCategory).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    // eSewa ePay v2 allows alphanumeric and hyphen only in transaction_uuid
    const transactionUuid = `SQMS-${shortCat}-${Date.now()}-${crypto.randomInt(100, 999)}`;

    await Payment.create({
      transactionUuid,
      tokenId: tokenDoc?._id || undefined,
      tokenString: tokenDoc?.tokenString || '',
      bookingCode: tokenDoc?.bookingCode || '',
      payerName: String(payerName || tokenDoc?.citizenName || '').trim(),
      payerPhone: String(payerPhone || tokenDoc?.citizenPhone || '').trim(),
      departmentCode: resolvedDept,
      category: resolvedCategory,
      amountNpr,
      feeType,
      provider: effectiveMode === 'uat' ? 'ESEWA_UAT' : 'DEMO',
      status: 'INITIATED'
    });

    if (tokenDoc && tokenDoc.paymentStatus !== 'PAID') {
      tokenDoc.paymentStatus = 'PENDING';
      tokenDoc.payableAmountNpr = amountNpr;
      await tokenDoc.save();
    }

    const clientOrigin = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',')[0].trim();
    const totalAmount = String(amountNpr);
    const signedFieldNames = 'total_amount,transaction_uuid,product_code';
    const signature = signEsewaMessage(
      `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${cfg.productCode}`,
      cfg.secretKey
    );

    const fields = {
      amount: totalAmount,
      tax_amount: '0',
      total_amount: totalAmount,
      transaction_uuid: transactionUuid,
      product_code: cfg.productCode,
      product_service_charge: '0',
      product_delivery_charge: '0',
      success_url: `${clientOrigin}/checklist?esewa_status=success`,
      failure_url: `${clientOrigin}/checklist?esewa_status=failed&tx=${encodeURIComponent(transactionUuid)}`,
      signed_field_names: signedFieldNames,
      signature
    };

    return res.json({
      mode: effectiveMode === 'uat' ? 'ESEWA_UAT' : 'LOCAL_SANDBOX',
      transactionUuid,
      amountNpr,
      feeType,
      category: resolvedCategory,
      categoryTitle: reqDoc.categoryTitle,
      esewa: {
        formUrl: cfg.formUrl,
        fields
      },
      sandboxHint:
        process.env.NODE_ENV === 'production'
          ? undefined
          : {
              esewaId: cfg.sandbox.id,
              password: cfg.sandbox.password,
              mpin: cfg.sandbox.mpin,
              otp: cfg.sandbox.otp
            }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/payments/sandbox/authorize - Local eSewa ePay v2 Sandbox Simulator (verifies HMAC + custom credentials & signs Base64 callback)
router.post('/sandbox/authorize', async (req, res) => {
  try {
    const { fields, esewaId, credential, otp } = req.body;
    const cfg = getEsewaConfig();

    if (!fields || !fields.transaction_uuid || !fields.signature) {
      return res.status(400).json({ error: 'Missing eSewa ePay v2 signed form fields.' });
    }

    // 1. Verify incoming request HMAC-SHA256 signature (exact eSewa ePay v2 spec)
    const reqMsg = buildSignedMessage(fields, fields.signed_field_names || 'total_amount,transaction_uuid,product_code');
    const expectedReqSig = signEsewaMessage(reqMsg, cfg.secretKey);
    if (fields.signature !== expectedReqSig) {
      return res.status(400).json({ error: 'Invalid eSewa ePay v2 request signature (HMAC-SHA256 mismatch).' });
    }

    // 2. Verify custom sandbox credentials (eSewa ID + Password or MPIN + OTP)
    const cleanId = String(esewaId || '').trim();
    const cleanCred = String(credential || '').trim();
    const cleanOtp = String(otp || '').trim();

    if (cleanId !== cfg.sandbox.id) {
      return res.status(401).json({ error: `Invalid Sandbox eSewa ID. Use ${cfg.sandbox.id}.` });
    }
    if (cleanCred !== cfg.sandbox.password && cleanCred !== cfg.sandbox.mpin) {
      return res.status(401).json({ error: 'Invalid Sandbox Password / MPIN.' });
    }
    if (cleanOtp !== cfg.sandbox.otp) {
      return res.status(401).json({ error: `Invalid OTP token. Use ${cfg.sandbox.otp}.` });
    }

    const payment = await Payment.findOne({ transactionUuid: fields.transaction_uuid });
    if (!payment) return res.status(404).json({ error: 'Transaction not found.' });

    // 3. Build official eSewa ePay v2 callback JSON and sign with HMAC-SHA256
    const transactionCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const responseSignedFields = 'transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names';
    const responsePayload = {
      transaction_code: transactionCode,
      status: 'COMPLETE',
      total_amount: String(fields.total_amount),
      transaction_uuid: String(fields.transaction_uuid),
      product_code: String(fields.product_code),
      signed_field_names: responseSignedFields
    };
    const responseSig = signEsewaMessage(
      buildSignedMessage(responsePayload, responseSignedFields),
      cfg.secretKey
    );
    responsePayload.signature = responseSig;

    const encodedData = Buffer.from(JSON.stringify(responsePayload), 'utf8').toString('base64');

    return res.json({
      status: 'COMPLETE',
      transaction_code: transactionCode,
      data: encodedData
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/payments/status - Transaction Status Check API (mirrors eSewa ePay v2 /api/epay/transaction/status/)
router.get('/status', async (req, res) => {
  try {
    const { product_code, total_amount, transaction_uuid } = req.query;
    const cfg = getEsewaConfig();
    if (!transaction_uuid) {
      return res.status(400).json({ error: 'transaction_uuid is required' });
    }

    const payment = await Payment.findOne({ transactionUuid: String(transaction_uuid) });
    if (!payment) {
      return res.json({
        product_code: product_code || cfg.productCode,
        transaction_uuid,
        total_amount: Number(total_amount || 0),
        status: 'NOT_FOUND',
        ref_id: null
      });
    }

    return res.json({
      product_code: product_code || cfg.productCode,
      transaction_uuid: payment.transactionUuid,
      total_amount: payment.amountNpr,
      status: payment.status === 'PAID' ? 'COMPLETE' : payment.status === 'FAILED' ? 'CANCELED' : 'PENDING',
      ref_id: payment.gatewayRefId || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/payments/verify-esewa - Server-side HMAC + eSewa Status API verification
router.post('/verify-esewa', async (req, res) => {
  try {
    const { data, source } = req.body;
    const cfg = getEsewaConfig();
    if (!data) return res.status(400).json({ error: 'Missing eSewa callback data' });

    let decoded;
    try {
      decoded = JSON.parse(Buffer.from(String(data), 'base64').toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'Invalid eSewa Base64 payload encoding' });
    }

    // 1. Verify HMAC-SHA256 signature on callback payload
    const message = buildSignedMessage(decoded, decoded.signed_field_names);
    const expectedSig = signEsewaMessage(message, cfg.secretKey);
    if (!decoded.signature || decoded.signature !== expectedSig) {
      return res.status(400).json({ error: 'eSewa callback HMAC-SHA256 signature verification failed' });
    }
    if (decoded.status !== 'COMPLETE') {
      return res.status(400).json({ error: `Payment status is ${decoded.status || 'INCOMPLETE'}` });
    }

    const payment = await Payment.findOne({ transactionUuid: decoded.transaction_uuid });
    if (!payment) return res.status(404).json({ error: 'Payment transaction not found' });

    const paidAmount = Number(String(decoded.total_amount || '').replace(/,/g, ''));
    if (paidAmount !== Number(payment.amountNpr)) {
      return res.status(400).json({ error: 'Paid amount does not match expected service fee.' });
    }

    // 2. When verifying a live UAT redirect, also call eSewa's official server-to-server Status Check API
    let remoteStatusVerified = source === 'LOCAL_SANDBOX';
    if (!remoteStatusVerified && cfg.mode === 'uat') {
      try {
        const statusQuery = new URL(cfg.statusUrl);
        statusQuery.searchParams.set('product_code', decoded.product_code || cfg.productCode);
        statusQuery.searchParams.set('total_amount', String(payment.amountNpr));
        statusQuery.searchParams.set('transaction_uuid', payment.transactionUuid);
        const statusRes = await fetch(statusQuery.toString());
        if (statusRes.ok) {
          const statusJson = await statusRes.json();
          if (statusJson?.status !== 'COMPLETE') {
            return res.status(400).json({ error: `eSewa status check returned ${statusJson?.status || 'UNKNOWN'}` });
          }
          remoteStatusVerified = true;
        }
      } catch {
        // If rc-epay status endpoint is unreachable in UAT, rely on verified HMAC-SHA256 signature
      }
    }

    const tokenDoc = payment.tokenId ? await Token.findById(payment.tokenId) : null;

    if (payment.status !== 'PAID') {
      payment.status = 'PAID';
      payment.provider = source === 'LOCAL_SANDBOX' ? 'DEMO' : 'ESEWA_UAT';
      payment.gatewayRefId = decoded.transaction_code || decoded.transaction_uuid;
      payment.verifiedAt = new Date();
      await payment.save();

      if (tokenDoc) {
        tokenDoc.paymentStatus = 'PAID';
        tokenDoc.paymentMethod = 'ESEWA';
        tokenDoc.paymentRef = payment.gatewayRefId;
        await tokenDoc.save();
      }

      const tag = source === 'LOCAL_SANDBOX' ? 'eSewa Sandbox' : 'eSewa UAT';
      const log = await AuditLog.create({
        departmentCode: payment.departmentCode,
        counterNumber: payment.departmentCode === 'nid' ? 4 : 1,
        officerName: tag,
        action: 'PAYMENT_VERIFIED',
        tokenString: tokenDoc?.tokenString || payment.category,
        details: `[${tag}] Verified NPR ${payment.amountNpr} for ${payment.category} (Ref: ${payment.gatewayRefId})`,
        detailsNe: `[इसेवा] ${payment.category} को रु. ${payment.amountNpr} भुक्तानी प्रमाणित (Ref: ${payment.gatewayRefId})`
      });

      const io = req.app.get('io');
      if (io) {
        io.to('admin_global').emit('queue:updated', { departmentCode: payment.departmentCode });
        io.to('admin_global').emit('audit:new', log);
      }
    }

    res.json({
      verified: true,
      receiptId: payment.gatewayRefId,
      transactionUuid: payment.transactionUuid,
      amountNpr: payment.amountNpr,
      category: payment.category,
      provider: source === 'LOCAL_SANDBOX' ? 'eSewa ePay v2 (Local Sandbox)' : 'eSewa ePay v2 (UAT)',
      verifiedAt: payment.verifiedAt,
      token: tokenDoc ? sanitizePublicToken(tokenDoc) : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/payments/mark-counter-paid - Officer marks an UNPAID/PENDING ticket as paid at counter
router.post(
  '/mark-counter-paid',
  protect,
  requireDepartmentAccess((req) => req.body?.departmentCode || req.user?.department || 'citizenship'),
  async (req, res) => {
    try {
      const { tokenId } = req.body;
      if (!tokenId) return res.status(400).json({ error: 'tokenId is required' });

      const tokenDoc = await Token.findById(tokenId);
      if (!tokenDoc) return res.status(404).json({ error: 'Ticket not found' });

      const refId = `CTR-${crypto.randomInt(100000, 999999)}`;
      const amountNpr = Number(tokenDoc.payableAmountNpr || 0);

      await Payment.create({
        transactionUuid: `CTR-${tokenDoc.tokenString}-${Date.now()}`,
        tokenId: tokenDoc._id,
        tokenString: tokenDoc.tokenString,
        bookingCode: tokenDoc.bookingCode || '',
        departmentCode: tokenDoc.departmentCode,
        category: tokenDoc.category,
        amountNpr,
        provider: 'COUNTER',
        status: 'PAID',
        gatewayRefId: refId,
        verifiedAt: new Date()
      });

      tokenDoc.paymentStatus = 'PAID';
      tokenDoc.paymentMethod = 'COUNTER';
      tokenDoc.paymentRef = refId;
      await tokenDoc.save();

      const log = await AuditLog.create({
        departmentCode: tokenDoc.departmentCode,
        counterNumber: req.user?.desk || (tokenDoc.departmentCode === 'nid' ? 4 : 1),
        performedBy: req.user?.id,
        officerName: req.user?.name?.en || req.user?.username || 'Officer',
        action: 'PAYMENT_VERIFIED',
        tokenString: tokenDoc.tokenString,
        details: `[Counter] Marked NPR ${amountNpr} paid at counter for ${tokenDoc.tokenString} (Ref: ${refId})`,
        detailsNe: `[काउन्टर] ${tokenDoc.tokenStringNe} को रु. ${amountNpr} भुक्तानी प्राप्त`
      });

      const io = req.app.get('io');
      if (io) {
        io.to('admin_global').emit('queue:updated', { departmentCode: tokenDoc.departmentCode });
        io.to('admin_global').emit('audit:new', log);
      }

      res.json({ verified: true, receiptId: refId, token: sanitizePublicToken(tokenDoc) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;

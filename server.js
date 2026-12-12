require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

const MERCHANT_ID = process.env.FREEDOM_MERCHANT_ID || '';
const SECRET_KEY = process.env.FREEDOM_SECRET_KEY || '';
const TEST_MODE = process.env.FREEDOM_TEST_MODE || '1';
const BASE_URL = process.env.PUBLIC_BASE_URL || 'http://localhost:3000';

// Freedom Pay MD5 signature generator
function buildSignature(scriptName, params, secretKey) {
  const keys = Object.keys(params).filter(k => k !== 'pg_sig').sort();
  const values = keys.map(k => String(params[k]));
  const raw = [scriptName, ...values, secretKey].join(';');
  return crypto.createHash('md5').update(raw).digest('hex');
}

// 1. Initialize Freedom Pay payment
app.post('/api/freedompay/init', async (req, res) => {
  try {
    if (!MERCHANT_ID || !SECRET_KEY) {
      return res.status(400).json({
        ok: false,
        error: 'FREEDOM_MERCHANT_ID және FREEDOM_SECRET_KEY (.env ішінде) орнатылмаған.'
      });
    }

    const { orderId, amount, description, email, returnBaseUrl } = req.body;
    const clientBase = returnBaseUrl || BASE_URL;
    const salt = crypto.randomBytes(8).toString('hex');

    const params = {
      pg_merchant_id: String(MERCHANT_ID),
      pg_order_id: String(orderId),
      pg_amount: String(amount),
      pg_currency: 'KZT',
      pg_description: String(description || 'BiletHub билеті'),
      pg_user_email: String(email || ''),
      pg_testing_mode: String(TEST_MODE),
      pg_success_url: `${clientBase}?payment=success&order=${encodeURIComponent(orderId)}`,
      pg_failure_url: `${clientBase}?payment=fail&order=${encodeURIComponent(orderId)}`,
      pg_result_url: `${BASE_URL}/api/freedompay/result`,
      pg_salt: salt
    };
    params.pg_sig = buildSignature('init_payment.php', params, SECRET_KEY);

    const form = new URLSearchParams(params);
    const fpRes = await fetch('https://api.freedompay.kz/init_payment.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString()
    });
    const xml = await fpRes.text();

    const statusMatch = xml.match(/<pg_status>(.*?)<\/pg_status>/);
    const urlMatch = xml.match(/<pg_redirect_url>(.*?)<\/pg_redirect_url>/);
    const errMatch = xml.match(/<pg_error_description>(.*?)<\/pg_error_description>/);

    if (statusMatch && statusMatch[1] === 'ok' && urlMatch) {
      return res.json({ ok: true, redirectUrl: urlMatch[1] });
    }
    return res.status(400).json({
      ok: false,
      error: errMatch ? errMatch[1] : 'Freedom Pay қатесі қайтты'
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 2. Freedom Pay webhook (pg_result_url)
app.post('/api/freedompay/result', (req, res) => {
  const payload = req.body || {};
  const expectedSig = buildSignature('result', payload, SECRET_KEY);
  const status = payload.pg_sig === expectedSig ? 'ok' : 'error';
  const salt = crypto.randomBytes(6).toString('hex');
  const replyParams = { pg_status: status, pg_salt: salt };
  const replySig = buildSignature('result', replyParams, SECRET_KEY);

  res.set('Content-Type', 'application/xml');
  res.send(
    `<?xml version="1.0" encoding="utf-8"?>` +
    `<response><pg_status>${status}</pg_status><pg_salt>${salt}</pg_salt><pg_sig>${replySig}</pg_sig></response>`
  );
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`BiletHub Freedom Pay server running on port ${PORT}`));

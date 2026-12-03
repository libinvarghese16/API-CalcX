import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../../api/account-admin.mjs';

function response() { return { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(value) { this.body = value; return this; } }; }
test('HTTP endpoint rejects non-POST requests and never caches account data', async () => {
  const res = response(); await handler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 405); assert.match(res.headers['Cache-Control'], /no-store/);
});
test('HTTP endpoint rejects cross-origin requests before touching credentials', async () => {
  const previous = process.env.ACCOUNT_ADMIN_ENABLED;
  try {
    process.env.ACCOUNT_ADMIN_ENABLED = 'true';
    const res = response(); await handler({ method: 'POST', headers: { origin: 'https://attacker.example' } }, res);
    assert.equal(res.statusCode, 403);
  } finally { if (previous === undefined) delete process.env.ACCOUNT_ADMIN_ENABLED; else process.env.ACCOUNT_ADMIN_ENABLED = previous; }
});
test('feature is inactive until explicitly enabled; broken active setup must fail closed', async () => {
  const previous = process.env.ACCOUNT_ADMIN_ENABLED;
  try {
    delete process.env.ACCOUNT_ADMIN_ENABLED;
    const disabled = response(); await handler({ method: 'POST', headers: {} }, disabled);
    assert.equal(disabled.statusCode, 503); assert.equal(disabled.body.code, 'setup-required');
    process.env.ACCOUNT_ADMIN_ENABLED = 'true';
    const missing = response(); await handler({ method: 'POST', headers: {} }, missing);
    assert.equal(missing.statusCode, 503); assert.equal(missing.body.code, undefined);
  } finally { if (previous === undefined) delete process.env.ACCOUNT_ADMIN_ENABLED; else process.env.ACCOUNT_ADMIN_ENABLED = previous; }
});
test('the ApicalCX domains and the original Vercel address pass the origin check', async () => {
  const previous = { enabled: process.env.ACCOUNT_ADMIN_ENABLED, origins: process.env.ADMIN_ALLOWED_ORIGINS, account: process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT };
  try {
    process.env.ACCOUNT_ADMIN_ENABLED = 'true';
    process.env.ADMIN_ALLOWED_ORIGINS = 'https://api-calc-x-mobile.vercel.app';
    delete process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT;
    for (const origin of ['https://apicalcx.com', 'https://www.apicalcx.com', 'https://api-calc-x-mobile.vercel.app']) {
      const res = response(); await handler({ method: 'POST', headers: { origin } }, res);
      // Passing the origin check reaches the (deliberately missing) credential check.
      assert.equal(res.statusCode, 503, origin); assert.notEqual(res.body.error, 'Origin not allowed.');
    }
    for (const origin of ['https://apicalcx.com.evil.example', 'http://apicalcx.com', 'https://attacker.example']) {
      const res = response(); await handler({ method: 'POST', headers: { origin } }, res);
      assert.equal(res.statusCode, 403, origin);
    }
  } finally {
    for (const [key, name] of [['enabled', 'ACCOUNT_ADMIN_ENABLED'], ['origins', 'ADMIN_ALLOWED_ORIGINS'], ['account', 'FIREBASE_ADMIN_SERVICE_ACCOUNT']]) {
      if (previous[key] === undefined) delete process.env[name]; else process.env[name] = previous[key];
    }
  }
});

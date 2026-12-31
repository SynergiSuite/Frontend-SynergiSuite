const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const Module = require('node:module');

const filename = require.resolve('../src/lib/rate-limit.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const loaded = new Module(filename, module);
loaded._compile(compiled, filename);
const { parseRetryAfter, reportRateLimit, dismissRateLimit, getRateLimitNotice, subscribeToRateLimit } = loaded.exports;

test('Retry-After supports seconds, HTTP dates, past dates, and unknown waits', () => {
  const now = Date.parse('2026-01-01T00:00:00Z');
  assert.equal(parseRetryAfter(' 30 ', now), now + 30_000);
  assert.equal(parseRetryAfter('Thu, 01 Jan 2026 00:01:00 GMT', now), now + 60_000);
  assert.equal(parseRetryAfter('Wed, 31 Dec 2025 23:59:00 GMT', now), now);
  assert.equal(parseRetryAfter('0', now), now);
  for (const value of [null, '', 'invalid', '-1', '1.5', 'Infinity', '9'.repeat(400)]) {
    assert.equal(parseRetryAfter(value, now), null);
  }
});

test('concurrent limits share a notice, preserve the longest wait, and leave response bodies readable', async () => {
  dismissRateLimit();
  let updates = 0;
  const unsubscribe = subscribeToRateLimit(() => updates++);
  const response = new Response(JSON.stringify({ statusCode: 429, message: 'Too Many Requests' }), {
    status: 429, headers: { 'Retry-After': '120' },
  });
  reportRateLimit(response);
  const deadline = getRateLimitNotice().retryAt;
  assert.ok(deadline >= Date.now() + 119_000);
  reportRateLimit(new Response(null, { status: 429, headers: { 'Retry-After': '1' } }));
  reportRateLimit(new Response(null, { status: 429 }));
  assert.equal(getRateLimitNotice().retryAt, deadline);
  assert.deepEqual(await response.json(), { statusCode: 429, message: 'Too Many Requests' });
  dismissRateLimit();
  assert.equal(getRateLimitNotice(), null);
  assert.equal(updates, 4);
  unsubscribe();
  reportRateLimit(new Response(null, { status: 429 }));
  assert.deepEqual(getRateLimitNotice(), { retryAt: null });
  assert.equal(updates, 4);
  dismissRateLimit();
});

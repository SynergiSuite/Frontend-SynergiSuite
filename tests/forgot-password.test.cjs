const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

function loadTypeScript(relativePath, dependencies = {}) {
  const filename = require.resolve(relativePath);
  const loaded = new Module(filename, module);
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  const originalRequire = loaded.require.bind(loaded);
  loaded.require = (name) => name in dependencies ? dependencies[name] : originalRequire(name);
  loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, filename);
  return loaded.exports;
}

const proxy = loadTypeScript('../src/app/api/_backend-proxy.ts');
const { POST } = loadTypeScript('../src/app/api/auth/forgot-password/route.ts', {
  '../../_backend-proxy': proxy,
});

function request(body) {
  return new Request('http://localhost/api/auth/forgot-password', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
  });
}

test('recovery rejects missing, invalid, and malformed emails before calling the backend', async () => {
  const originalFetch = global.fetch;
  global.fetch = () => { throw new Error('Invalid input must not reach the backend'); };
  try {
    for (const body of ['{}', '{', 'null', JSON.stringify({ email: 'invalid' })]) {
      const response = await POST(request(body));
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { message: 'Please enter a valid email address.' });
    }
  } finally { global.fetch = originalFetch; }
});

test('recovery forwards only the trimmed email to the confirmed backend endpoint', async () => {
  const originalFetch = global.fetch;
  const originalBase = process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
  const originalSecret = process.env.CLIENT_SECRET;
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL = 'https://backend.example/';
  process.env.CLIENT_SECRET = 'test-only';
  global.fetch = async (url, init) => {
    assert.equal(url, 'https://backend.example/user/request-forgot-password');
    assert.equal(init.method, 'POST');
    assert.deepEqual(JSON.parse(init.body), { email: 'user@example.com' });
    assert.equal(init.headers.has('Authorization'), false);
    return new Response(null, { status: 204 });
  };
  try {
    const response = await POST(request(JSON.stringify({ email: ' user@example.com ', password: 'must-not-forward' })));
    assert.equal(response.status, 204);
  } finally {
    global.fetch = originalFetch;
    if (originalBase === undefined) delete process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
    else process.env.NEXT_PUBLIC_BACKEND_BASE_URL = originalBase;
    if (originalSecret === undefined) delete process.env.CLIENT_SECRET;
    else process.env.CLIENT_SECRET = originalSecret;
  }
});

test('recovery preserves backend rate limits and Retry-After', async () => {
  const originalFetch = global.fetch;
  const originalBase = process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
  const originalSecret = process.env.CLIENT_SECRET;
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL = 'https://backend.example';
  process.env.CLIENT_SECRET = 'test-only';
  global.fetch = async () => new Response(JSON.stringify({ statusCode: 429, message: 'Too Many Requests' }), {
    status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
  });
  try {
    const response = await POST(request(JSON.stringify({ email: 'user@example.com' })));
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('Retry-After'), '60');
    assert.equal((await response.json()).statusCode, 429);
  } finally {
    global.fetch = originalFetch;
    if (originalBase === undefined) delete process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
    else process.env.NEXT_PUBLIC_BACKEND_BASE_URL = originalBase;
    if (originalSecret === undefined) delete process.env.CLIENT_SECRET;
    else process.env.CLIENT_SECRET = originalSecret;
  }
});

const { POST: verifyCode } = loadTypeScript('../src/app/api/auth/forgot-password/verify/route.ts', {
  '../../../_backend-proxy': proxy,
});

test('code verification rejects malformed codes without contacting the backend', async () => {
  const originalFetch = global.fetch;
  global.fetch = () => { throw new Error('Invalid codes must not reach the backend'); };
  try {
    for (const otp of ['', '12345', '1234567', '12a456', 123456, null]) {
      const response = await verifyCode(request(JSON.stringify({ email: 'user@example.com', otp })));
      assert.equal(response.status, 400);
    }
  } finally { global.fetch = originalFetch; }
});

test('verification forwards email and otp and preserves a rejected code response', async () => {
  const originalFetch = global.fetch;
  const originalBase = process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
  const originalSecret = process.env.CLIENT_SECRET;
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL = 'https://backend.example';
  process.env.CLIENT_SECRET = 'test-only';
  global.fetch = async (url, init) => {
    assert.equal(url, 'https://backend.example/auth/forgot-password');
    assert.equal(init.method, 'POST');
    assert.deepEqual(JSON.parse(init.body), { email: 'user@example.com', otp: '123456' });
    assert.equal(init.headers.has('Authorization'), false);
    return new Response(JSON.stringify({ message: 'Code expired.' }), { status: 400 });
  };
  try {
    const response = await verifyCode(request(JSON.stringify({ email: ' user@example.com ', otp: '123456', unrelated: true })));
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { message: 'Code expired.' });
  } finally {
    global.fetch = originalFetch;
    if (originalBase === undefined) delete process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
    else process.env.NEXT_PUBLIC_BACKEND_BASE_URL = originalBase;
    if (originalSecret === undefined) delete process.env.CLIENT_SECRET;
    else process.env.CLIENT_SECRET = originalSecret;
  }
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const Module = require('node:module');

const filename = require.resolve('../src/lib/auth-errors.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const loaded = new Module(filename, module);
loaded._compile(compiled, filename);
const { getAuthErrorMessage, readAuthResponse } = loaded.exports;
const fallback = 'Please try again.';

test('events, serialized objects, and nested objects never reach form error text', () => {
  for (const value of [new Event('error'), new Error('[object Event]'), { message: 'Error: [object Event]' }, { message: {} }, { message: { type: 'error' } }, null, undefined, '', '  ']) {
    assert.equal(getAuthErrorMessage(value, fallback), fallback);
  }
  assert.equal(getAuthErrorMessage(new Error('Check your connection.'), fallback), 'Check your connection.');
  assert.equal(getAuthErrorMessage({ message: ['Email is required.', { type: 'error' }, '[object Object]', 'Password is required.'] }, fallback), 'Email is required. Password is required.');
});

test('invalid credentials produce useful feedback regardless of the response body', async () => {
  for (const body of [JSON.stringify({ message: 'Error: [object Event]' }), JSON.stringify({ message: { type: 'error' } }), '', '<html>Unauthorized</html>']) {
    await assert.rejects(readAuthResponse(new Response(body, { status: 401 }), fallback, 'signin'), {
      message: 'The email or password is incorrect. Please try again.',
    });
  }
});

test('other auth errors retain readable validation and handle malformed responses', async () => {
  await assert.rejects(readAuthResponse(new Response(JSON.stringify({ message: ['Password must have 8 characters.'] }), { status: 400 }), fallback, 'signup'), { message: 'Password must have 8 characters.' });
  await assert.rejects(readAuthResponse(new Response('{', { status: 400 }), fallback, 'signin'), { message: fallback });
  await assert.rejects(readAuthResponse(new Response('', { status: 429 }), fallback, 'signin'), { message: 'Too many attempts. Please wait before trying again.' });
  await assert.rejects(readAuthResponse(new Response('internal details', { status: 500 }), fallback, 'signin'), { message: 'We could not reach the sign-in service. Please try again shortly.' });
});

test('successful JSON passes through and invalid success bodies fail cleanly', async () => {
  const body = { access_token: 'test-token', verified: true };
  assert.deepEqual(await readAuthResponse(new Response(JSON.stringify(body)), fallback, 'signin'), body);
  await assert.rejects(readAuthResponse(new Response('not json'), fallback, 'signin'), { message: fallback });
});

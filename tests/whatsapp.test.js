import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker/index.js';

const origin = 'https://www.usmothclass.com';
const env = {
  TURNSTILE_SECRET_KEY: 'test-secret',
  WHATSAPP_JOIN_LINK: 'https://chat.whatsapp.com/TestOnlyInvite?mode=testing',
};
const valid = { success: true, hostname: 'www.usmothclass.com', action: 'whatsapp_join' };

function request({ method = 'POST', headers, body = '{"token":"test-token"}', config = env } = {}) {
  return worker.fetch(new Request(origin + '/api/whatsapp', {
    method,
    headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: method === 'GET' ? undefined : body,
  }), config);
}

test('requests outside the WhatsApp endpoint use the static assets binding', async () => {
  for (const path of ['/', '/_astro/image.webp', '/api/whatsapp-other', '/missing']) {
    const req = new Request(origin + path);
    const asset = new Response('asset', { status: path === '/missing' ? 404 : 200 });
    const ASSETS = { fetch(input) {
      assert.equal(input, req);
      return asset;
    } };
    assert.equal(await worker.fetch(req, { ASSETS }), asset);
  }
});

async function expectDenied(response, code) {
  assert.equal(response.status, code);
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  assert.equal(response.headers.get('Location'), null);
  assert.deepEqual(await response.json(), {});
}

test('invalid requests and misconfigured invites fail before contacting Turnstile', async t => {
  const verify = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected fetch'); });
  await expectDenied(await request({ method: 'GET' }), 405);
  await expectDenied(await request({ headers: { Origin: 'https://other.example' } }), 403);
  await expectDenied(await request({ headers: { 'Content-Type': 'text/plain' } }), 415);
  await expectDenied(await request({ headers: { 'Content-Length': '5000' } }), 413);
  for (const body of ['{', 'null', '{}', '{"token":1}', '{"token":" "}', JSON.stringify({token:'a'.repeat(2049)})]) {
    await expectDenied(await request({ body }), 400);
  }
  await expectDenied(await request({ config: { ...env, TURNSTILE_SECRET_KEY: '' } }), 503);
  for (const link of ['', 'https://chat.whatsapp.com/', 'https://chat.whatsapp.com.example.org/abc',
    'http://chat.whatsapp.com/abc', 'https://user@chat.whatsapp.com/join']) {
    await expectDenied(await request({ config: { ...env, WHATSAPP_JOIN_LINK: link } }), 503);
  }
  assert.equal(verify.mock.callCount(), 0);
});

test('a successful check must match both the requested host and join action', async t => {
  for (const result of [
    { ...valid, success: false }, { ...valid, hostname: 'other.example' },
    { ...valid, action: 'contact' }, { success: true }, { ...valid, success: 'true' },
  ]) {
    const verify = t.mock.method(globalThis, 'fetch', async () => Response.json(result));
    await expectDenied(await request(), 403);
    verify.mock.restore();
  }
});

test('verification outages never return an invite', async t => {
  for (const failure of [
    async () => { throw new Error('network failure'); },
    async () => new Response('bad response'),
    async () => Response.json(valid, { status: 503 }),
  ]) {
    const verify = t.mock.method(globalThis, 'fetch', failure);
    await expectDenied(await request(), 503);
    verify.mock.restore();
  }
});

test('only a fresh, server-verified token releases the invite', async t => {
  const verify = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(options.method, 'POST');
    assert.deepEqual(Object.fromEntries(options.body), {
      secret: env.TURNSTILE_SECRET_KEY, response: 'test-token', remoteip: '192.0.2.1',
    });
    return Response.json(verify.mock.callCount() === 0 ? valid :
      { success: false, 'error-codes': ['timeout-or-duplicate'] });
  });
  const options = { headers: { 'CF-Connecting-IP': '192.0.2.1' } };
  const response = await request(options);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  assert.deepEqual(await response.json(), { invite: env.WHATSAPP_JOIN_LINK });
  await expectDenied(await request(options), 403);
  assert.equal(verify.mock.callCount(), 2);
});

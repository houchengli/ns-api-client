import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { createRequire } from 'node:module';
import test from 'node:test';
import * as sdk from 'ns-api-client';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const config = {
  accountId: 'TEST_SB1',
  clientId: 'test-client',
  certificateId: 'test-cert',
  privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  maxRetries: 0,
};

// Exercise the installed dependency's auth, routing and parsing without an account.
async function withResponses(responses, run) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  let tokenRequests = 0;
  globalThis.fetch = async (url, init) => {
    if (url.endsWith('/services/rest/auth/oauth2/v1/token')) {
      tokenRequests++;
      return Response.json({ access_token: 'test-token', expires_in: 3600 });
    }
    const response = responses[requests.length];
    requests.push({ url: new URL(url), ...init });
    assert.ok(response, `Unexpected request: ${init.method} ${url}`);
    return response;
  };
  try {
    await run(new sdk.NetSuiteClient(config), requests, () => tokenRequests);
    assert.equal(requests.length, responses.length);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('queryOne requests just one row and returns null for an empty page', async () => {
  const row = { id: '42' };
  const sql = 'SELECT id FROM customer ORDER BY id';
  await withResponses([Response.json({ items: [row] }), Response.json({ items: [] })], async (ns, requests) => {
    assert.deepEqual(await ns.suiteql.queryOne(sql), row);
    assert.equal(await ns.suiteql.queryOne(sql), null);
    for (const req of requests) {
      assert.equal(req.url.pathname + req.url.search, '/services/rest/query/v1/suiteql?limit=1');
      assert.equal(req.method, 'POST');
      assert.deepEqual(JSON.parse(req.body), { q: sql });
    }
  });
});

test('transform returns the target ID and mutation headers after an empty 204', async () => {
  const location = 'https://test-sb1.suitetalk.api.netsuite.com/services/rest/record/v1/invoice/91';
  const headers = {
    Location: location,
    'X-N-OperationId': 'op1',
    'X-NetSuite-JobId': 'job1',
    'X-NetSuite-PropertyValidation': 'field1,field2',
  };
  await withResponses([new Response(null, { status: 204, headers })], async (ns, requests) => {
    const data = { memo: 'test invoice' };
    const result = await ns.record.transform({ fromType: 'salesOrder', fromId: '42', toType: 'invoice', data });
    assert.equal(requests[0].method, 'POST');
    assert.equal(requests[0].url.pathname, '/services/rest/record/v1/salesOrder/42/!transform/invoice');
    assert.deepEqual(JSON.parse(requests[0].body), data);
    assert.deepEqual(result, {
      id: '91', location, success: true, operationId: 'op1', jobId: 'job1', propertyValidation: ['field1', 'field2'],
    });
  });
});

test('transform handles optional data, missing Location, and invalid path segments', async () => {
  const input = { fromType: 'salesOrder', fromId: 'eid:A/B', toType: 'invoice' };
  await withResponses([Response.json({ id: 7 }), new Response(null, { status: 204 })], async (ns, requests) => {
    await assert.rejects(ns.record.transform({ ...input, fromId: '' }), TypeError);
    await assert.rejects(ns.record.transform({ ...input, toType: '..' }), TypeError);
    assert.deepEqual(await ns.record.transform(input), { id: '7', location: '', success: true });
    assert.equal(requests[0].body, undefined);
    assert.equal(requests[0].url.pathname, '/services/rest/record/v1/salesOrder/eid%3AA%2FB/!transform/invoice');
    assert.deepEqual(await ns.record.transform(input), { id: '', location: '', success: true });
  });
});

test('queryOne, transform and requestRaw propagate public error classes', async () => {
  const responses = Array.from({ length: 3 }, () => new Response(null, { status: 404 }));
  await withResponses(responses, async ns => {
    await assert.rejects(ns.suiteql.queryOne('SELECT id FROM customer'), sdk.NetSuiteNotFoundError);
    await assert.rejects(ns.record.transform({ fromType: 'salesOrder', fromId: '1', toType: 'invoice' }), sdk.NetSuiteNotFoundError);
    await assert.rejects(ns.http.requestRaw('/missing', 'GET'), sdk.NetSuiteNotFoundError);
  });
});

test('raw requests, RESTlets and metadata share the per-scope token cache', async () => {
  const responses = [
    new Response('plain text', { headers: { 'X-Example': 'raw' } }),
    Response.json({ ok: true }), Response.json({}), Response.json({ id: '42' }),
  ];
  await withResponses(responses, async (ns, requests, tokenCount) => {
    const raw = await ns.http.requestRaw('/example', 'GET', { headers: { Accept: 'text/plain' } });
    assert.equal(raw.body, 'plain text');
    assert.equal(raw.statusCode, 200);
    assert.equal(raw.headers['x-example'], 'raw');
    const restlet = await ns.restlet.callRaw({ scriptId: '100', deployId: '1', method: 'GET', queryParams: { action: 'lookup' } });
    assert.deepEqual(restlet.body, { ok: true });
    assert.equal(requests[1].url.hostname, 'test-sb1.restlets.api.netsuite.com');
    assert.equal(requests[1].url.searchParams.get('action'), 'lookup');
    await ns.metadata.get({ select: 'customer', format: 'jsonschema' });
    assert.equal(requests[2].headers.Accept, 'application/schema+json');
    assert.equal(requests[2].url.searchParams.get('select'), 'customer');
    await ns.record.get('customer', '42', { fields: 'email' });
    assert.equal(requests[3].url.searchParams.get('fields'), 'email');
    assert.equal(tokenCount(), 2);
    assert.ok(ns.auth.getTokenExpiration() > Date.now());
    ns.auth.clearTokenCache('restlets');
    assert.equal(ns.auth.hasValidToken('restlets'), false);
    assert.equal(ns.auth.hasValidToken(), true);
  });
});

test('batch and async SuiteQL return resumable AsyncJob instances', async () => {
  const location = 'https://test-sb1.suitetalk.api.netsuite.com/services/rest/async/v1/job/17';
  const accepted = () => new Response(null, { status: 202, headers: { location } });
  const responses = [accepted(), Response.json({ id: '17', completed: true }), accepted()];
  await withResponses(responses, async (ns, requests) => {
    const job = await ns.batch.update('customer', [{ id: '42', companyName: 'Acme' }], {
      parallel: true, idempotencyKey: 'submission-17',
    });
    assert.ok(job instanceof sdk.AsyncJob);
    assert.equal(job.id, '17');
    assert.equal(requests[0].headers['X-NetSuite-idempotency-key'], 'submission-17');
    assert.match(requests[0].headers.Prefer, /parallel/);
    assert.equal((await ns.batch.attachJob(job.location).status()).completed, true);
    assert.equal(requests[1].url.href, location);
    assert.ok(await ns.suiteql.queryAsync('SELECT id FROM customer') instanceof sdk.AsyncJob);
    assert.match(requests[2].headers.Prefer, /transient/);
  });
});

test('ESM and CommonJS each expose the facade and matching public classes', () => {
  const require = createRequire(import.meta.url);
  const cjs = require('ns-api-client');
  assert.deepEqual(Object.keys(cjs).sort(), Object.keys(sdk).sort());
  for (const entry of [sdk, cjs]) {
    const ns = new entry.NetSuiteClient(config);
    assert.deepEqual(Object.keys(ns).sort(), ['auth', 'batch', 'http', 'metadata', 'record', 'restlet', 'suiteql']);
    assert.ok(ns.batch.attachJob('17') instanceof entry.AsyncJob);
    assert.ok(new entry.NetSuiteNotFoundError('missing') instanceof entry.NetSuiteError);
  }
});

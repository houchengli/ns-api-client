// 评审示例，仅做类型检查。发布后从包名 ns-api-client 导入。
import {
  createNetSuite, ConsoleLogger, NetSuiteIdempotencyError, NetSuiteValidationError,
  type Customer, type Job, type SdkOptions,
} from './public-api.js';

export async function example(accountId: string, credentials: SdkOptions['credentials']) {
  const ns = createNetSuite({
    accountId, credentials, logger: new ConsoleLogger('ERP'),
    http: { timeoutMs: 30_000, retry: { maxRetries: 2 } },
  });
  const customers = ns.records.of('customer');
  const refs = await customers.list({ limit: 20, q: 'isinactive IS false' });
  const first = refs.items[0];
  if (first) {
    const customer = await customers.get({ id: first.id });
    console.log(customer.companyName);
    const projected = await customers.get<Pick<Customer, 'email'>>({ id: first.id, fields: 'email' });
    console.log(projected.email);
  }
  const notes = ns.records.of<{ name: string }>('customrecord_note');
  console.log((await notes.get({ id: '123' })).name);
  try {
    await customers.upsert({ externalId: 'C-42', data: { companyName: 'Acme' } });
  } catch (error) {
    if (!(error instanceof NetSuiteValidationError)) throw error;
    console.error(error.errorDetails);
  }

  type Row = { id: string; companyname: string | null };
  const sql = 'SELECT id, companyname FROM customer ORDER BY id';
  const page = await ns.suiteql.query<Row>({ sql, limit: 50, offset: 0 });
  const queryJob = await ns.suiteql.submit<Row>({ sql, limit: 50 });
  const outcome = await queryJob.wait();
  console.log(page.count, outcome.results[0]?.result?.items);

  let job: Job;
  try {
    job = await ns.batch.update({
      recordType: 'customer', items: [{ id: '42', companyName: 'Acme' }],
      parallel: true, idempotencyKey: 'customer-sync-42-revision-3',
    });
  } catch (error) {
    if (!(error instanceof NetSuiteIdempotencyError) || !error.location) throw error;
    job = ns.jobs.attach(error.location);
  }
  const status = await job.status();
  console.log(job.id, status.completed);
  const result = await job.wait({ pollInterval: 2000, timeout: 300000 });
  for (const item of result.results) {
    if (!item.success) console.error(item.taskId, item.error?.message);
  }

  const response = await ns.restlets.callRaw<{ ok: boolean }>({
    scriptId: '100', deployId: '1', method: 'POST',
    queryParams: { mode: 'sync' }, body: { id: '42' },
  });
  console.log(response.status, response.body.ok);
  await ns.metadata.get({ select: 'customer', format: 'jsonschema' });
  await ns.http.requestRaw({
    endpoint: '/services/rest/record/v1/customer/42', method: 'GET',
    baseHost: 'suitetalk', scope: 'rest_webservices', headers: { Accept: 'application/json' },
  });
  console.log(ns.auth.hasValidToken('restlets'), ns.auth.expiresAt('restlets'));
  ns.auth.clear('restlets');
}

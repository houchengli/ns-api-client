import type { NetSuiteClient as UpstreamClient } from '@brokenrubik/netsuite-sdk';

export function createBatchModule(client: UpstreamClient) {
  return {
    create: client.batchCreate.bind(client),
    update: client.batchUpdate.bind(client),
    delete: client.batchDelete.bind(client),
    upsert: client.batchUpsert.bind(client),
    get: client.batchGet.bind(client),
    attachJob: client.attachJob.bind(client),
  };
}

import type { NetSuiteClient as UpstreamClient } from '@brokenrubik/netsuite-sdk';

export function createHttpModule(client: UpstreamClient) {
  return {
    request: client.request.bind(client),
    requestRaw: client.requestRaw.bind(client),
  };
}

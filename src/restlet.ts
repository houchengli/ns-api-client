import type { NetSuiteClient as UpstreamClient } from '@brokenrubik/netsuite-sdk';

export function createRestletModule(client: UpstreamClient) {
  return {
    call: client.callRestlet.bind(client),
    callRaw: client.callRestletRaw.bind(client),
  };
}

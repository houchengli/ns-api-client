import type { NetSuiteClient as UpstreamClient } from '@brokenrubik/netsuite-sdk';

export function createMetadataModule(client: UpstreamClient) {
  return {
    get: client.getMetadata.bind(client),
  };
}

import type { NetSuiteClient as UpstreamClient } from '@brokenrubik/netsuite-sdk';

export function createAuthModule(client: UpstreamClient) {
  return {
    hasValidToken: client.hasValidToken.bind(client),
    getTokenExpiration: client.getTokenExpiration.bind(client),
    clearTokenCache: client.clearTokenCache.bind(client),
  };
}

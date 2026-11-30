import type { NetSuiteClient as UpstreamClient } from '@brokenrubik/netsuite-sdk';

export function createSuiteqlModule(client: UpstreamClient) {
  return {
    query: client.suiteql.bind(client),
    queryAll: client.suiteqlAll.bind(client),
    queryAsync: client.suiteqlAsync.bind(client),
    /** Request the first row, or return null when the query has no matches. */
    async queryOne<Row = unknown>(sql: string): Promise<Row | null> {
      const page = await client.suiteql<Row>(sql, { limit: 1 });
      return page.items[0] ?? null;
    },
  };
}

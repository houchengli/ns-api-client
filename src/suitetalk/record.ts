import type { FullResponse, MutationResult, NetSuiteClient as UpstreamClient } from '@brokenrubik/netsuite-sdk';

export interface TransformOptions {
  /** Source record type, such as 'salesOrder'. */
  fromType: string;
  /** ID of the record to transform. */
  fromId: string;
  /** Target record type, such as 'invoice'. */
  toType: string;
  /** Optional field values for the new record. */
  data?: object;
}

function pathSegment(value: string, name: string): string {
  if (!value?.trim() || value === '.' || value === '..') {
    throw new TypeError(`${name} must be a non-empty record path segment`);
  }
  return encodeURIComponent(value);
}

function transformResult({ headers, body }: FullResponse<unknown>): MutationResult {
  const location = headers.location ?? '';
  const path = location.split(/[?#]/, 1)[0] ?? '';
  const result: MutationResult = {
    success: true,
    location,
    id: path.replace(/\/+$/, '').split('/').pop() ?? '',
  };

  if (!result.id && body && typeof body === 'object' && 'id' in body) {
    if (typeof body.id === 'string' || typeof body.id === 'number') result.id = String(body.id);
  }

  const operationId = headers['x-n-operationid'];
  const jobId = headers['x-netsuite-jobid'];
  const validation = headers['x-netsuite-propertyvalidation'];
  if (operationId) result.operationId = operationId;
  if (jobId) result.jobId = jobId;
  if (validation) result.propertyValidation = validation.split(',');
  return result;
}

export function createRecordModule(client: UpstreamClient) {
  return {
    get: client.getRecord.bind(client),
    list: client.listRecords.bind(client),
    listAll: client.listAllRecords.bind(client),
    create: client.createRecord.bind(client),
    update: client.updateRecord.bind(client),
    delete: client.deleteRecord.bind(client),
    upsert: client.upsertRecord.bind(client),
    /** Create a target record from a source record using the client's HTTP retry settings. */
    async transform({ fromType, fromId, toType, data }: TransformOptions): Promise<MutationResult> {
      const source = pathSegment(fromType, 'fromType');
      const id = pathSegment(fromId, 'fromId');
      const target = pathSegment(toType, 'toType');
      const endpoint = `/services/rest/record/v1/${source}/${id}/!transform/${target}`;
      const response = await client.requestRaw(endpoint, 'POST', { body: data });
      return transformResult(response);
    },
  };
}

import { NetSuiteClient as UpstreamClient, type NetSuiteClientOptions } from '@brokenrubik/netsuite-sdk';
import { createRecordModule } from './modules/record.js';
import { createSuiteqlModule } from './modules/suiteql.js';
import { createRestletModule } from './modules/restlet.js';
import { createBatchModule } from './modules/batch.js';
import { createMetadataModule } from './modules/metadata.js';
import { createHttpModule } from './modules/http.js';
import { createAuthModule } from './modules/auth.js';

export class NetSuiteClient {
  readonly record;
  readonly suiteql;
  readonly restlet;
  readonly batch;
  readonly metadata;
  readonly http;
  readonly auth;

  constructor(config: NetSuiteClientOptions) {
    const upstream = new UpstreamClient(config);
    this.record = createRecordModule(upstream);
    this.suiteql = createSuiteqlModule(upstream);
    this.restlet = createRestletModule(upstream);
    this.batch = createBatchModule(upstream);
    this.metadata = createMetadataModule(upstream);
    this.http = createHttpModule(upstream);
    this.auth = createAuthModule(upstream);
  }
}

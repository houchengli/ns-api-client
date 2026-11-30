import { NetSuiteClient as UpstreamClient, type NetSuiteClientOptions } from '@brokenrubik/netsuite-sdk';
import { createRecordModule } from './suitetalk/record.js';
import { createSuiteqlModule } from './suitetalk/suiteql.js';
import { createRestletModule } from './restlet.js';
import { createBatchModule } from './suitetalk/batch.js';
import { createMetadataModule } from './suitetalk/metadata.js';
import { createHttpModule } from './http.js';
import { createAuthModule } from './auth.js';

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

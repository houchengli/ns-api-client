/** 第一阶段评审契约。独立于底层包，无可执行代码。 */
import type { Account, Classification, Contact, Currency, Customer, Department, Employee, InventoryItem, Invoice, Location, PurchaseOrder, SalesOrder, Subsidiary, Vendor, VendorBill } from './models.js';
export * from './models.js';
export * from './values.js';
import type {
  AuthScope, HttpMethod, Logger, RequestOptions, FullResponse, GetRecordOptions, RecordRef,
  ListRecordsOptions, CreateRecordOptions, UpdateRecordOptions, UpsertRecordOptions, MutationResult,
  PaginatedResponse, SuiteQLOptions, RestletOptions, MetadataOptions, BatchSubmitOptions, BatchGetOptions,
  BatchMutationItem, BatchWaitOptions, AsyncJobStatus, AsyncTaskList, AsyncTaskStatus, BatchWaitResult
} from './values.js';

export interface SdkOptions {
  accountId: string;
  credentials: { clientId: string; certificateId: string; privateKey: string };
  auth?: { tokenExpiryMarginMs?: number };
  http?: { timeoutMs?: number; retry?: {
    maxRetries?: number; initialDelayMs?: number; maxDelayMs?: number; multiplier?: number;
  } };
  logger?: Logger;
}

export interface RecordTypes {
  account: Account; classification: Classification; contact: Contact; currency: Currency;
  customer: Customer; department: Department; employee: Employee; inventoryItem: InventoryItem;
  invoice: Invoice; location: Location; purchaseOrder: PurchaseOrder; salesOrder: SalesOrder;
  subsidiary: Subsidiary; vendor: Vendor; vendorBill: VendorBill;
}
export interface Records {
  of<K extends keyof RecordTypes>(recordType: K): RecordResource<RecordTypes[K]>;
  of<Model = unknown>(recordType: string): RecordResource<Model>;
}
export interface RecordResource<Model> {
  get<T = Model>(input: { id: string } & GetRecordOptions & { fields?: undefined; simpleEnumFormat?: false }): Promise<T>;
  get<T = unknown>(input: { id: string } & GetRecordOptions): Promise<T>;
  list(options?: ListRecordsOptions): Promise<PaginatedResponse<RecordRef>>;
  listAll(options?: Pick<ListRecordsOptions, 'q'>): Promise<RecordRef[]>;
  create(input: { data: unknown } & CreateRecordOptions): Promise<MutationResult>;
  update(input: { id: string; data: unknown } & UpdateRecordOptions): Promise<MutationResult>;
  upsert(input: { externalId: string; data: unknown } & UpsertRecordOptions): Promise<MutationResult>;
  delete(input: { id: string }): Promise<MutationResult>;
}
export interface SuiteQL {
  query<Row = unknown>(input: { sql: string } & SuiteQLOptions): Promise<PaginatedResponse<Row>>;
  queryAll<Row = unknown>(input: { sql: string }): Promise<Row[]>;
  submit<Row = unknown>(input: { sql: string } & SuiteQLOptions): Promise<Job<PaginatedResponse<Row>>>;
}
export interface Restlets {
  call<T = unknown>(input: RestletOptions): Promise<T>;
  callRaw<T = unknown>(input: RestletOptions): Promise<FullResponse<T>>;
}
export interface Metadata {
  get<T = unknown>(input?: MetadataOptions): Promise<T>;
}
export type HttpRequest = RequestOptions & { endpoint: string; method: HttpMethod; body?: unknown };
export interface Http {
  request<T = unknown>(input: HttpRequest): Promise<T>;
  requestRaw<T = unknown>(input: HttpRequest): Promise<FullResponse<T>>;
}
export interface Auth {
  hasValidToken(scope?: AuthScope): boolean;
  expiresAt(scope?: AuthScope): number | null;
  clear(scope?: AuthScope): void;
}
export interface Batch {
  create(input: BatchSubmitOptions & { recordType: string; items: unknown[] }): Promise<Job>;
  update(input: BatchSubmitOptions & { recordType: string; items: BatchMutationItem[] }): Promise<Job>;
  upsert(input: BatchSubmitOptions & { recordType: string; items: BatchMutationItem[] }): Promise<Job>;
  delete(input: BatchSubmitOptions & { recordType: string; ids: string[] }): Promise<Job>;
  get<T = unknown>(input: BatchGetOptions & { recordType: string; ids: string[] }): Promise<Job<T>>;
}
export interface Job<Item = unknown> {
  readonly id: string;
  readonly location: string;
  status(): Promise<AsyncJobStatus>;
  tasks(): Promise<AsyncTaskList>;
  taskStatus(taskId: string): Promise<AsyncTaskStatus>;
  taskResult<T = Item>(taskId: string): Promise<T>;
  wait<T = Item>(options?: BatchWaitOptions): Promise<BatchWaitResult<T>>;
}
export interface Jobs {
  attach<T = unknown>(idOrLocation: string): Job<T>;
}
export interface NetSuite {
  readonly records: Records;
  readonly suiteql: SuiteQL;
  readonly restlets: Restlets;
  readonly metadata: Metadata;
  readonly batch: Batch;
  readonly jobs: Jobs;
  readonly http: Http;
  readonly auth: Auth;
}
export declare function createNetSuite(options: SdkOptions): NetSuite;

// 供已有自定义作业传输的高级调用者使用。非成功响应由传输拒绝。
export interface JobTransport {
  request(endpoint: string, method: HttpMethod, options?: RequestOptions & { body?: unknown; rawResponse?: boolean }):
    Promise<{ status: number; statusText: string; headers: Record<string, string>; body: string }>;
}
export declare function createJob<T = unknown>(input: {
  transport: JobTransport; id: string; location: string; logger?: Logger;
}): Job<T>;

// 评审用结构契约。字段据 @brokenrubik/netsuite-sdk 0.6.0 (ISC) 整理。
export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE' | 'HEAD' | 'OPTIONS';

export type AuthScope = 'rest_webservices' | 'restlets' | 'suite_analytics';

export interface Link {
    rel: string;
    href: string;
}

export interface PaginatedResponse<T = unknown> {
    items: T[];
    count: number;
    hasMore: boolean;
    offset: number;
    totalResults: number;
    links?: Link[];
}

export interface Logger {
    debug(message: string, data?: Record<string, unknown>): void;
    info(message: string, data?: Record<string, unknown>): void;
    warn(message: string, data?: Record<string, unknown>): void;
    error(message: string, error?: Error | Record<string, unknown>): void;
}

export interface RequestOptions {
    headers?: Record<string, string>;
    baseHost?: 'suitetalk' | 'restlets';
    scope?: AuthScope;
}

export interface FullResponse<T = unknown> {
    status: number;
    statusCode: number;
    statusText: string;
    headers: Record<string, string>;
    body: T;
}

export interface GetRecordOptions {
    expandSubResources?: boolean;
    simpleEnumFormat?: boolean;
    fields?: string;
}

export interface RecordRef {
    id: string;
    links: Link[];
}

export interface ListRecordsOptions {
    limit?: number;
    offset?: number;
    q?: string;
}

export interface CreateRecordOptions {
    replace?: string;
}

export interface UpdateRecordOptions {
    replace?: string;
    replaceSelectedFields?: boolean;
}

export interface UpsertRecordOptions {
    replace?: string;
}

export interface MutationResult {
    id: string;
    location: string;
    success: boolean;
    operationId?: string;
    jobId?: string;
    propertyValidation?: string[];
}

export interface SuiteQLOptions {
    limit?: number;
    offset?: number;
}

export interface RestletOptions {
    scriptId: string;
    deployId: string;
    method: HttpMethod;
    body?: unknown;
    queryParams?: Record<string, string>;
    headers?: Record<string, string>;
}

export type MetadataFormat = 'json' | 'openapi3' | 'jsonschema';

export interface MetadataOptions {
    select?: string;
    format?: MetadataFormat;
}

export interface NetSuiteErrorDetail {
    detail: string;
    errorCode: string;
    errorPath?: string;
    urlPath?: string;
    errorHeader?: string;
    errorQueryParam?: string;
}

export declare class NetSuiteError extends Error {
    readonly status: number;
    readonly statusCode: number;
    readonly body?: Record<string, unknown>;
    constructor(message: string, status: number, body?: Record<string, unknown>);
}

export declare class NetSuiteAuthError extends NetSuiteError {
    constructor(message: string, status?: number, body?: Record<string, unknown>);
}

export declare class NetSuiteValidationError extends NetSuiteError {
    readonly errorDetails: NetSuiteErrorDetail[];
    readonly errorCode?: string;
    readonly errorPath?: string;
    constructor(message: string, status: number, errorDetails: NetSuiteErrorDetail[], body?: Record<string, unknown>);
}

export declare class NetSuiteNotFoundError extends NetSuiteError {
    constructor(message: string, body?: Record<string, unknown>);
}

export declare class NetSuiteRateLimitError extends NetSuiteError {
    constructor(message: string, body?: Record<string, unknown>);
}

export declare class NetSuiteTimeoutError extends NetSuiteError {
    constructor(message: string, timeoutMs: number);
}

export declare class NetSuiteIdempotencyError extends NetSuiteError {
    readonly jobId: string;
    readonly location: string;
    constructor(message: string, status: number, jobId: string, location: string, body?: Record<string, unknown>);
}

export interface BatchSubmitOptions {
    parallel?: boolean;
    idempotencyKey?: string;
}

export interface BatchGetOptions extends BatchSubmitOptions {
    expandSubResources?: boolean;
    fields?: string;
}

export interface BatchMutationItem {
    id?: string;
    externalId?: string;
    [field: string]: unknown;
}

export interface BatchWaitOptions {
    pollInterval?: number;
    timeout?: number;
    signal?: AbortSignal;
}

export interface AsyncTaskRef {
    id?: string;
    links?: Link[];
}

export interface AsyncTaskList {
    count: number;
    items: AsyncTaskRef[];
    links?: Link[];
}

export interface AsyncJobStatus {
    id: string;
    completed: boolean;
    progress: string;
    startTime?: string;
    endTime?: string;
    links?: Link[];
}

export interface AsyncTaskStatus {
    id: string;
    completed: boolean;
    progress: string;
    startTime?: string;
    endTime?: string;
    links?: Link[];
}

export interface BatchItemResult<T = unknown> {
    taskId: string;
    success: boolean;
    progress: string;
    result?: T;
    recordId?: string;
    location?: string;
    error?: NetSuiteError;
}

export interface BatchWaitResult<T = unknown> {
    jobId: string;
    succeeded: number;
    failed: number;
    results: BatchItemResult<T>[];
}

export declare class ConsoleLogger implements Logger {
    private prefix;
    constructor(prefix?: string);
    debug(message: string, data?: Record<string, unknown>): void;
    info(message: string, data?: Record<string, unknown>): void;
    warn(message: string, data?: Record<string, unknown>): void;
    error(message: string, error?: Error | Record<string, unknown>): void;
}

export declare class NoopLogger implements Logger {
    debug(message?: string, data?: Record<string, unknown>): void;
    info(message?: string, data?: Record<string, unknown>): void;
    warn(message?: string, data?: Record<string, unknown>): void;
    error(message?: string, error?: Error | Record<string, unknown>): void;
}

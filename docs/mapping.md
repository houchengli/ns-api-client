# 从 0.6.0 迁移到拟议 API

以下以 `ns = createNetSuite(config)`、`r = ns.records.of(type)` 为上下文。花括号内是同一输入对象，问号表示可省略。未改名的字段保持上游类型、可选性和默认行为。所有异步操作返回 Promise；表内给出成功值。同步工厂、缓存管理及作业恢复另列。

| 上游客户端方法 | 新调用 | 成功值 |
|---|---|---|
| getRecord(type,id,opts?) | r.get({id, fields?, expandSubResources?, simpleEnumFormat?}) | 已知类型推导 Model；投影或自定义形状可指定 T |
| listRecords(type,opts?) | r.list({limit?, offset?, q?}) | `PaginatedResponse<RecordRef>` |
| listAllRecords(type,opts?) | r.listAll({q?}) | RecordRef[] |
| createRecord(type,data,opts?) | r.create({data, replace?}) | MutationResult |
| updateRecord(type,id,data,opts?) | r.update({id, data, replace?, replaceSelectedFields?}) | MutationResult |
| deleteRecord(type,id) | r.delete({id}) | MutationResult |
| upsertRecord(type,externalId,data,opts?) | r.upsert({externalId, data, replace?}) | MutationResult |
| suiteql(query,opts?) | `ns.suiteql.query<Row>({sql, limit?, offset?})` | `PaginatedResponse<Row>` |
| suiteqlAll(query) | `ns.suiteql.queryAll<Row>({sql})` | Row[] |
| suiteqlAsync(query,opts?) | `ns.suiteql.submit<Row>({sql, limit?, offset?})` | `Job<PaginatedResponse<Row>>` |
| callRestlet(opts) | `ns.restlets.call<T>({scriptId, deployId, method, body?, queryParams?, headers?})` | T |
| callRestletRaw(opts) | `ns.restlets.callRaw<T>(同上)` | `FullResponse<T>` |
| getMetadata(opts?) | `ns.metadata.get<T>({select?, format?})` | T |
| batchCreate(type,items,opts?) | ns.batch.create({recordType, items, parallel?, idempotencyKey?}) | Job |
| batchUpsert(type,items,opts?) | ns.batch.upsert({recordType, items, parallel?, idempotencyKey?}) | Job |
| batchUpdate(type,items,opts?) | ns.batch.update({recordType, items, parallel?, idempotencyKey?}) | Job |
| batchDelete(type,ids,opts?) | ns.batch.delete({recordType, ids, parallel?, idempotencyKey?}) | Job |
| batchGet(type,ids,opts?) | `ns.batch.get<T>({recordType, ids, parallel?, idempotencyKey?, expandSubResources?, fields?})` | `Job<T>` |
| attachJob(idOrLocation) | `ns.jobs.attach<T>(idOrLocation)` | `Job<T>，同步` |
| request(endpoint,method,opts?) | `ns.http.request<T>({endpoint, method, body?, headers?, baseHost?, scope?})` | T |
| requestRaw(endpoint,method,opts?) | `ns.http.requestRaw<T>(同上)` | `FullResponse<T>` |
| hasValidToken(scope?) | ns.auth.hasValidToken(scope?) | boolean，同步 |
| getTokenExpiration(scope?) | ns.auth.expiresAt(scope?) | number（epoch ms）或 null，同步 |
| clearTokenCache(scope?) | ns.auth.clear(scope?) | void，同步；省略清除所有 scope |

## 构造与配置

`new NetSuiteClient(options)` → `createNetSuite(config)`。仅必填凭据参与初始校验；创建客户端时不访问网络。

| 原键 | 新路径 | 默认值或含义 |
|---|---|---|
| accountId | accountId | 必填，生产或 sandbox 账户 |
| clientId | credentials.clientId | 必填，OAuth 客户端 |
| certificateId | credentials.certificateId | 必填，证书 |
| privateKey | credentials.privateKey | 必填，PEM 内容 |
| tokenExpiryMargin | auth.tokenExpiryMarginMs | 60000 |
| requestTimeout | http.timeoutMs | 30000 |
| maxRetries | http.retry.maxRetries | 3，给 0 可关闭 |
| initialRetryDelay | http.retry.initialDelayMs | 1000 |
| maxRetryDelay | http.retry.maxDelayMs | 60000 |
| backoffMultiplier | http.retry.multiplier | 2 |
| logger | logger | NoopLogger，可传四方法的 Logger 或 ConsoleLogger(prefix?) |

## 作业与公共类

| 上游成员 | 新调用或属性 | 语义 |
|---|---|---|
| new AsyncJob(httpClient,id,location,logger?) | createJob({transport,id,location,logger?}) | 独立构造；一般业务可直接 attach 或使用提交返回的句柄 |
| AsyncJob.id / location | job.id / job.location | 只读，可持久化 |
| status() | job.status() | AsyncJobStatus，整个作业是否完成 |
| tasks() | job.tasks() | AsyncTaskList，包含任务引用 |
| taskStatus(taskId) | job.taskStatus(taskId) | AsyncTaskStatus |
| `taskResult<T>(taskId)` | `job.taskResult<T>(taskId)` | T，失败抛异常 |
| `wait<T>(options?)` | `job.wait<T>({pollInterval?, timeout?, signal?})` | `BatchWaitResult<T>，两个时间均为毫秒；沿用旧字段名` |
| ConsoleLogger / NoopLogger | 同名本地类，构造器与 debug/info/warn/error | 保留前缀、静默与可注入日志器 |
| 七种 NetSuite*Error 类 | 同名本地类与公开构造器 | 保留所有公开字段、参数与继承关系，增加翻译时的 cause |

两个 `Raw` 公共方法均已解析 body；JobTransport 中的原始 HTTP 文本仅服务高级作业构造器。完整 DTO、模型、选项、枚举联合及根符号的一对一关系见 [导出映射](exports.md) 与 [声明入口](public-api.d.ts)。

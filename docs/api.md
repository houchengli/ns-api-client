# ns-api-client API 参考

适用于 `ns-api-client@0.1.0`，底层依赖为 `@brokenrubik/netsuite-sdk@0.6.0`。安装、凭据准备和首次查询见 [README](../README.md)。

| 模块 | 公开方法 |
|---|---|
| [ns.record](#record) · 记录 | `get`、`list`、`listAll`、`create`、`update`、`delete`、`upsert`、`transform` |
| [ns.suiteql](#suiteql) · 查询 | `query`、`queryAll`、`queryOne`、`queryAsync` |
| [ns.restlet](#restlet) · 脚本调用 | `call`、`callRaw` |
| [ns.batch](#batch) · 批量操作 | `create`、`update`、`delete`、`upsert`、`get`、`attachJob` |
| [ns.metadata](#metadata) · 元数据 | `get` |
| [ns.http](#http) · 底层 HTTP | `request`、`requestRaw` |
| [ns.auth](#auth) · Token 缓存 | `hasValidToken`、`getTokenExpiration`、`clearTokenCache` |

还可直接查阅 [客户端配置](#config)、[异步作业](#jobs) 和 [异常处理](#errors)。

各表示例中的 `ns` 为已创建的客户端，`Customer` 等类型从 `ns-api-client` 导入。“结果”是 `await` 后的类型，同步方法单独标出。`T` 和 `Row` 默认为 `unknown`，显式泛型应与实际返回字段一致。`options?` 可整体省略；RESTlet 的 `options` 必填。

<a id="record"></a>

## ns.record · 记录操作

| 公开调用 | 用途与参数 | 结果 | 底层方法 |
|---|---|---|---|
| `ns.record.get<T>(type, id, options?)` | 按 ID 读取记录。可选 `fields`（逗号分隔）、`expandSubResources`、`simpleEnumFormat` | `T` | `getRecord` |
| `ns.record.list(type, options?)` | 获取一页记录引用。可选 `q` 过滤条件、`limit`、`offset` | `PaginatedResponse<RecordRef>` | `listRecords` |
| `ns.record.listAll(type, options?)` | 自动翻页，汇总全部记录引用。可选 `q` | `RecordRef[]` | `listAllRecords` |
| `ns.record.create(type, data, options?)` | 创建记录。可用 `replace` 指定要替换的子列表 | `MutationResult` | `createRecord` |
| `ns.record.update(type, id, data, options?)` | 更新记录。可选 `replace`、`replaceSelectedFields` | `MutationResult` | `updateRecord` |
| `ns.record.delete(type, id)` | 删除指定记录 | `MutationResult` | `deleteRecord` |
| `ns.record.upsert(type, externalId, data, options?)` | 按 External ID 创建或更新。可选 `replace` | `MutationResult` | `upsertRecord` |
| `ns.record.transform({ fromType, fromId, toType, data? })` | 将来源记录转换为目标记录。可用 `data` 设置目标字段 | `MutationResult` | 复用 `requestRaw` |

**记录选项**

| 适用方法 | 字段与类型 | 用途与省略行为 |
|---|---|---|
| `get` | `fields?: string` | 只取指定的记录主体字段，如 `'companyName,email'`。省略时使用标准记录响应。与 `expandSubResources: true` 互斥。 |
| `get` | `expandSubResources?: boolean` | 传 `true` 展开子列表和子记录；默认子列表折叠为链接。 |
| `get` | `simpleEnumFormat?: boolean` | 传 `true` 将枚举值返回为字符串；默认使用含 ID 和显示名的枚举对象。 |
| `list`、`listAll` | `q?: string` | NetSuite 记录过滤表达式，如 `'isinactive IS false'`。省略时不附加过滤条件。 |
| `list` | `limit?: number`、`offset?: number` | 每页条数和跳过的条数。省略时 SDK 不发送对应参数；底层声明标注默认值为 1000 和 0。每页最多 1000 条，offset 须为 limit 的整数倍。`listAll` 自行翻页，只接受 `q`。 |
| `create`、`update`、`upsert` | `replace?: string` | 要整体替换的子列表名，多个用逗号分隔。例如 `{ replace: 'item' }` 用提交的行替换整个 item 子列表。省略时沿用默认合并行为。 |
| `update` | `replaceSelectedFields?: boolean` | 传 `true` 启用 NetSuite 的选定字段替换语义，允许将 `replace` 指定的主体字段作为替换目标；省略时执行普通 PATCH。 |

`type` 与 ID 均为字符串，支持自定义记录类型。`TransformOptions` 中的 `fromType`、`fromId`、`toType` 必填，`data?: object` 可包含目标记录字段。列表的每项只含 `id` 和 `links`。写操作返回 `success`、`id`、`location`，以及响应中可用的 `operationId`、`jobId`、`propertyValidation`。服务端未提供 ID 时，`id` 可为空字符串。

```ts
const customer = await ns.record.get<Pick<Customer, 'email'>>('customer', '42', { fields: 'email' });
const invoice = await ns.record.transform({
  fromType: 'salesOrder', fromId: '123', toType: 'invoice', data: { memo: '按订单开票' },
});
```

转换使用 `POST /services/rest/record/v1/{fromType}/{fromId}/!transform/{toType}`。支持的来源和目标组合由 NetSuite 决定，成功时可返回 204，封装从响应头整理目标记录信息。转换沿用客户端的重试配置；连接中断且提交结果不明时，再次提交可能创建第二条记录。[Oracle 记录转换说明](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157901123882.html)

<a id="suiteql"></a>

## ns.suiteql · SuiteQL 查询

| 公开调用 | 用途与参数 | 结果 | 底层方法 |
|---|---|---|---|
| `ns.suiteql.query<Row>(sql, options?)` | 执行 SQL，返回一页。可选 `limit`、`offset` | `PaginatedResponse<Row>` | `suiteql` |
| `ns.suiteql.queryAll<Row>(sql)` | 自动翻页并合并结果，沿用底层 100000 行上限 | `Row[]` | `suiteqlAll` |
| `ns.suiteql.queryOne<Row>(sql)` | 只请求一行，无匹配时返回 null。需要确定顺序时在 SQL 指定 ORDER BY | `Row` 或 `null` | 调用一次 `suiteql(sql, { limit: 1 })` |
| `ns.suiteql.queryAsync(sql, options?)` | 提交异步查询。可选 `limit`、`offset`，作业结果为所请求的一页，读取方式见 [AsyncJob](#jobs) | `AsyncJob` | `suiteqlAsync` |

**分页选项**

`query` 和 `queryAsync` 共用 `SuiteQLOptions`。例如 `{ limit: 50, offset: 100 }` 读取第 3 页。两个字段均为可选的 `number`，分别表示本页最大行数和跳过的行数。省略时 SDK 不发送对应参数，底层声明标注默认值为 1000 和 0；单页最多 1000 行，offset 须为 limit 的整数倍。`queryAll` 自行翻页，`queryOne` 固定请求一行。

<a id="restlet"></a>

## ns.restlet · RESTlet 调用

| 公开调用 | 用途与参数 | 结果 | 底层方法 |
|---|---|---|---|
| `ns.restlet.call<T>(options)` | 调用 RESTlet，读取响应体 | `T` | `callRestlet` |
| `ns.restlet.callRaw<T>(options)` | 调用同一 RESTlet，同时读取状态和响应头 | `FullResponse<T>` | `callRestletRaw` |

**调用选项**

`call` 和 `callRaw` 共用 `RestletOptions`，主机与 OAuth scope 由 SDK 自动选择。

| 字段与类型 | 用途与省略行为 |
|---|---|
| `scriptId: string` | 必填，RESTlet 脚本 ID，对应 URL 的 `script`。 |
| `deployId: string` | 必填，脚本部署 ID，对应 URL 的 `deploy`。 |
| `method: HttpMethod` | 必填，选择部署所支持的 HTTP 方法，例如 `'GET'` 或 `'POST'`。 |
| `queryParams?: Record<string, string>` | 额外的 URL 查询参数，如 `{ action: 'search' }`，由 SDK 编码。省略时 URL 仅含脚本和部署参数。 |
| `body?: unknown` | 请求负载，提供后按 JSON 序列化。省略时无请求体；RESTlet 的 GET、HEAD、OPTIONS 会忽略此字段。 |
| `headers?: Record<string, string>` | 自定义请求头。省略时使用 SDK 的默认认证头和 JSON 内容类型。 |

<a id="batch"></a>

## ns.batch · 批量操作

| 公开调用 | 用途与参数 | 结果 | 底层方法 |
|---|---|---|---|
| `ns.batch.create(type, items, options?)` | 批量创建，`items` 为记录数据数组 | `AsyncJob` | `batchCreate` |
| `ns.batch.update(type, items, options?)` | 批量更新，每项携带 `id` 或 `externalId` 及待更新字段 | `AsyncJob` | `batchUpdate` |
| `ns.batch.delete(type, ids, options?)` | 批量删除，`ids` 为字符串数组 | `AsyncJob` | `batchDelete` |
| `ns.batch.upsert(type, items, options?)` | 批量创建或更新，每项携带 `id` 或 `externalId` | `AsyncJob` | `batchUpsert` |
| `ns.batch.get(type, ids, options?)` | 批量读取指定 ID 的记录，可额外指定 `fields`、`expandSubResources` | `AsyncJob` | `batchGet` |
| `ns.batch.attachJob(idOrLocation)` | 用作业 ID 或完整 Location URL 恢复句柄，也适用于异步 SuiteQL | `AsyncJob`（同步） | `attachJob` |

**提交选项**

每次提交 1–100 项。`create/update/delete/upsert` 使用 `BatchSubmitOptions`；`get` 使用 `BatchGetOptions`，在相同提交选项上增加两项读取设置。

| 适用方法 | 字段与类型 | 用途与省略行为 |
|---|---|---|
| 五个提交方法 | `parallel?: boolean` | 默认顺序处理。各项相互独立时可传 `true`，请求 NetSuite 并行处理。 |
| 五个提交方法 | `idempotencyKey?: string` | 一次逻辑提交使用一个键（例如 UUID），重试同一批时复用该键。省略时 SDK 不发送幂等键。重复提交返回幂等异常时，可用其中的作业 Location 恢复轮询。 |
| `get` | `fields?: string` | 以逗号分隔要取的主体字段。省略时读取常规记录内容。与 `expandSubResources: true` 互斥。 |
| `get` | `expandSubResources?: boolean` | 传 `true` 展开每条记录的子资源，默认不展开。 |

<a id="jobs"></a>

### AsyncJob · 状态与结果

批处理或异步 SuiteQL 提交成功后，调用者可以保存只读的 `job.id` 或 `job.location`，稍后恢复。以下方法由同一个作业句柄提供。

| 公开调用 | 用途 | 结果 |
|---|---|---|
| `job.status()` | 查询整个作业是否已完成 | `AsyncJobStatus` |
| `job.tasks()` | 列出作业中的任务引用 | `AsyncTaskList` |
| `job.taskStatus(taskId)` | 查询单个任务的状态 | `AsyncTaskStatus` |
| `job.taskResult<T>(taskId)` | 读取单个任务的结果，任务失败时抛错 | `T` |
| `job.wait<T>(options?)` | 轮询至完成并收集逐项结果 | `BatchWaitResult<T>` |

**等待选项**（`BatchWaitOptions`）控制调用方如何等待已提交的作业。

| 字段与类型 | 用途与省略行为 |
|---|---|
| `pollInterval?: number` | 两轮轮询之间的等待毫秒数，默认 2000。 |
| `timeout?: number` | 本次等待的超时阈值，单位毫秒，默认 300000。底层在一轮结束且仍有待处理任务时检查，可抛出 `NetSuiteTimeoutError`。 |
| `signal?: AbortSignal` | 可传 `controller.signal`，通过 `controller.abort()` 停止本地轮询。省略时没有外部取消信号。已提交的作业继续在服务端执行。 |

```ts
const job = await ns.batch.update('customer', [{ id: '42', companyName: 'Acme' }]);
const { succeeded, failed, results } = await job.wait();
for (const item of results) {
  if (!item.success) console.error(item.taskId, item.error?.message);
}
```

<a id="metadata"></a>

## ns.metadata · 元数据

| 公开调用 | 用途与参数 | 结果 | 底层方法 |
|---|---|---|---|
| `ns.metadata.get<T>(options?)` | 获取元数据目录，可用 `select` 指定记录类型。`format` 可选 `json`（默认）、`openapi3`、`jsonschema` | `T` | `getMetadata` |

**目录选项**（`MetadataOptions`）可整体省略。例：`ns.metadata.get({ select: 'customer', format: 'jsonschema' })`。

| 字段与类型 | 用途与省略行为 |
|---|---|
| `select?: string` | 指定要查询元数据的记录类型，如 `'customer'`。省略时请求完整目录。 |
| `format?: MetadataFormat` | 默认 `'json'`，用于浏览目录；`'openapi3'` 获取接口描述；`'jsonschema'` 获取字段结构。SDK 据此设置 Accept 请求头。 |

<a id="http"></a>

## ns.http · 底层 HTTP 请求

| 公开调用 | 用途与参数 | 结果 | 底层方法 |
|---|---|---|---|
| `ns.http.request<T>(endpoint, method, options?)` | 向 NetSuite 端点发送请求，读取响应体 | `T` | `request` |
| `ns.http.requestRaw<T>(endpoint, method, options?)` | 发送同样的请求，同时读取状态、响应头和已解析的响应体 | `FullResponse<T>` | `requestRaw` |

`endpoint` 可为相对路径或应用控制的完整 URL。底层会附带账户的 Bearer Token。`method` 支持 GET、POST、PATCH、PUT、DELETE、HEAD、OPTIONS。

**请求选项**

`request` 和 `requestRaw` 共用 `RequestOptions & { body?: unknown }`。

| 字段与类型 | 用途与省略行为 |
|---|---|
| `body?: unknown` | 提供后按 JSON 序列化；省略时无请求体。GET、HEAD 应省略。 |
| `headers?: Record<string, string>` | 附加请求头，如 `{ Accept: 'application/schema+json' }`。省略时使用默认 JSON 内容类型和认证头。 |
| `baseHost?: 'suitetalk' \| 'restlets'` | 指定拼接相对路径时使用的主机，默认 `'suitetalk'`。完整 URL 直接使用其自身主机。 |
| `scope?: AuthScope` | 指定取 Token 的 OAuth scope。省略时根据 `baseHost` 选择：`suitetalk` 对应 `rest_webservices`，`restlets` 对应 `restlets`。使用完整 URL 时依然按此规则选择 scope。 |

```ts
const response = await ns.http.requestRaw<Customer>('/services/rest/record/v1/customer/42', 'GET');
console.log(response.status, response.headers['content-type'], response.body.companyName);
```

`FullResponse<T>` 含 `status`、`statusCode`（同 status）、`statusText`、小写键名的 `headers` 和 `body`。有效 JSON 会解析，其他文本保留为字符串，空响应体为 `{}`。非成功 HTTP 状态抛出底层异常。

<a id="auth"></a>

## ns.auth · 认证与 Token 缓存

| 公开调用 | 用途与参数 | 同步返回值 | 底层方法 |
|---|---|---|---|
| `ns.auth.hasValidToken(scope?)` | 检查指定 scope 的本地缓存是否有效 | `boolean` | `hasValidToken` |
| `ns.auth.getTokenExpiration(scope?)` | 读取缓存到期时间（已扣除提前刷新量），无缓存时返回 null | 毫秒时间戳或 `null` | `getTokenExpiration` |
| `ns.auth.clearTokenCache(scope?)` | 清除指定 scope 的缓存；省略参数时清除全部 scope | `void` | `clearTokenCache` |

三个 Auth 方法直接接收可选的 `scope` 字符串，例如 `ns.auth.clearTokenCache('restlets')`。`AuthScope` 可选 `rest_webservices`、`restlets`、`suite_analytics`。前两个查询默认使用 `rest_webservices`。业务请求按需获取 Token。

<a id="config"></a>

## 客户端配置

构造签名为 `new NetSuiteClient(config: NetSuiteClientOptions)`。客户端在首次请求时按 scope 获取 Token。

| 必填字段 | 传入值（均为字符串） |
|---|---|
| `accountId` | NetSuite 账户 ID，例如沙箱账户的 `1234567_SB1`。 |
| `clientId` | Integration Record 的 OAuth 2.0 Client ID。 |
| `certificateId` | 账户中与该应用及角色关联的 M2M 证书 ID。 |
| `privateKey` | 与上传证书配对的 PEM 私钥文本。从文件配置时先读取内容。 |

下列时间和次数配置均为 `number`，日志器类型为 `ILogger`。

| 可选配置 | 默认值 | 用途 |
|---|---|---|
| `requestTimeout` | 30000 ms | 每次数据请求等待响应头的超时。换 Token、读取响应体和重试退避均在该计时范围之外，总耗时可以更长。 |
| `tokenExpiryMargin` | 60000 ms | Token 缓存提前过期量 |
| `maxRetries` | 3 | 可重试错误的最大重试次数 |
| `initialRetryDelay` | 1000 ms | 初始退避间隔 |
| `maxRetryDelay` | 60000 ms | 加抖动前的退避上限 |
| `backoffMultiplier` | 2 | 退避倍率 |
| `logger` | `NoopLogger` | 可传 `ConsoleLogger(prefix?)` 实例或实现 `ILogger` 的日志器 |

<a id="errors"></a>

## 异常处理

HTTP 和 RESTlet 的 Raw 方法也会在非成功响应时抛错。业务请求中的 NetSuite 错误继承自 `NetSuiteError`，可读取 `status`、`message` 和可选的 `body`。客户端与错误类应通过相同的模块入口导入，以便使用 `instanceof`。

| 错误类 | 常用处理 |
|---|---|
| `NetSuiteAuthError` | 检查凭据、scope 和角色权限。 |
| `NetSuiteValidationError` | 查看 `errorDetails` 中的字段路径和错误码。 |
| `NetSuiteNotFoundError` | 核对端点、记录类型和 ID。 |
| `NetSuiteRateLimitError` | 检查并发量及客户端的重试配置。 |
| `NetSuiteTimeoutError` | 区分单次请求超时和作业等待超时。 |
| `NetSuiteIdempotencyError` | 批量提交重复且有 `location` 时，可调用 `ns.batch.attachJob(error.location)` 恢复原作业。 |

本地参数校验也可能抛出普通 `Error` 或 `TypeError`。批处理的单项错误见 `job.wait()` 返回的 `results[i].error`。

## 类型与实现

源码按 NetSuite 服务归类。`src/suitetalk/` 包含记录、元数据、SuiteQL 查询和批量异步作业；`src/restlet.ts` 负责调用已部署的 SuiteScript。通用 HTTP 和 Token 缓存分别位于 `src/http.ts` 和 `src/auth.ts`，由 `src/client.ts` 统一装配。

记录模型（如 `Customer`）、`TransformOptions`、`PaginatedResponse<Row>`、`MutationResult`、`FullResponse<T>` 及 `BatchWaitResult<T>` 均可从包根入口导入。使用内置日志时可传入 `new ConsoleLogger('ERP')`，默认使用 `NoopLogger`。

七个模块共享一个底层客户端。上表列出了 24 个委托方法的对应关系；`queryOne` 复用分页查询，`transform` 复用 HTTP 请求。新增能力可以在所属模块内组合已有调用，保持调用方的接口稳定。

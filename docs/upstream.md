# 安装包 0.6.0 的能力与行为

核对依据为 [包清单](../node_modules/@brokenrubik/netsuite-sdk/package.json)、[随包 README](../node_modules/@brokenrubik/netsuite-sdk/README.md)、[ESM 声明](../node_modules/@brokenrubik/netsuite-sdk/dist/esm/index.d.ts)、[可执行实现](../node_modules/@brokenrubik/netsuite-sdk/dist/esm/index.js) 及其同目录 source map。包仅导出根路径，ESM 与 CJS 的类型声明逐字节一致。声明 SHA-256 为 `1bf28c01f0bbdac0c31d270c80b1354830265837df9633f75279e018871775b3`，tarball 完整性见 [lockfile](../package-lock.json)。下表中的文件名是 source map 内的原始源路径。

| 源位置 | 可观察行为 |
|---|---|
| client.ts、auth/jwt.ts、auth/token-manager.ts、utils/url.ts | 四项必填字符串检查；前三项去首尾空格，私钥原文签名。账户名构造主机时转小写并把下划线换成连字符。M2M 在首次用到对应 scope 时，以 client_credentials 表单换令牌。JWT 使用 PS256、证书 ID 作 kid、clientId 作 iss、token URL 作 aud、有效期一小时。每客户端按 scope 缓存；服务未给 expires_in 时取 3600 秒。缓存到期时间已经扣除提前刷新量，过期条目未清除时仍可读到旧时间戳。 |
| http/http-client.ts、http/retry.ts | 支持相对端点及绝对 HTTP(S) URL。默认 SuiteTalk，RESTlet 主机自动选择 restlets scope，可显式覆盖。附 Bearer、默认 JSON、允许自定义头，定义了 body 即 JSON.stringify。普通请求返回解析后的 body；Raw 额外保留小写响应头、状态、状态文本与 statusCode 别名。空白 body 得到 {}，有效 JSON 可为任意 JSON 值，其余返回字符串。失败都走异常。 |
| http/retry.ts | 默认一次首发加三次重试。匹配 429/502/503/504 或错误消息含 ECONNRESET、ETIMEDOUT、ECONNREFUSED、Could not connect；500 自身不触发重试。延迟先按初始间隔、倍率和上限计算，再加约 ±10% 抖动。数据请求的 fetch 失败通常包装成含 Could not connect 的错误；AbortError 转超时。 |
| operations/records.ts | 单条 GET 支持 fields、expandSubResources、simpleEnumFormat。列表只给 id/links 引用；全量列表以 1000 为首批大小，依 hasMore 和 next.href 翻页。允许自定义 recordType。POST 创建，PATCH 更新，DELETE 删除，PUT 按外部 ID upsert（可传已有 eid: 前缀）。replace 接受逗号分隔的子列表名，更新还支持 replaceSelectedFields。 |
| http/response-parser.ts | 四种单条写操作统一从 Location 取 location 和末段 id；缺 id 时尝试 JSON body.id。均无值时保留空串。success 据 2xx，附带 x-n-operationid、x-netsuite-jobid、按逗号拆分的 x-netsuite-propertyvalidation。 |
| operations/suiteql.ts | POST {q: sql}，同步带 Prefer: transient。单页可设 limit、offset。全量以 1000 递增，hasMore 为假、短页或累计达到 100000 时停止，结果聚合在内存。异步提交带 respond-async, transient，每个作业一个查询，结果是所请求的一页，继续取页需再次查询。 |
| operations/restlets.ts | scriptId、deployId 映射为 script、deploy；queryParams 逐项追加并编码。接受所有 HttpMethod、自定义头和 body；GET、HEAD、OPTIONS 忽略 body。call 与 callRaw 共用请求逻辑。 |
| operations/metadata.ts | GET metadata-catalog，可给 select（字符串）；默认 json，也支持 openapi3 和 jsonschema。Accept 分别为 application/json、application/swagger+json、application/schema+json。 |
| operations/batch.ts | 五种操作每次 1–100 项。create/update/upsert 提交 {items} 和 collection 媒体类型。后两者逐项检查 id 或 externalId。delete/get 以逗号串传 ids，get 固定 expandRecords=true，可再选展开或投影。均支持 parallel 与 idempotencyKey；分别映射至 Prefer 的 batch-processing 指令和 X-NetSuite-idempotency-key。无隐式拆批。 |
| operations/async-job.ts | 提交从 Location 提取 job ID；缺失时抛错。可持久化 ID 或 URL，attach 本身无 I/O。status 一次查询作业，tasks 取任务集合；taskStatus 与 taskResult 独立，取结果总带 Prefer: transient。wait 先列任务，优先取任务 id，再从 links 解析，依列表顺序组装结果。轮询未完成项并逐项收集，成功依据任务 progress，保留可用的 Location、记录 ID、结果或结构化错误。 |
| logger/* | 默认 NoopLogger 静默；ConsoleLogger 默认前缀 NetSuiteSDK，可指定 prefix，提供 debug/info/warn/error。可注入自定义 ILogger。 |
| dist/esm/index.d.ts | 15 种完整记录模型，另含 SalesOrderItem 行模型、5 种 Ns 基础结构。引用、分页返回、折叠/展开子列表、字段 null 和可选属性均按安装声明核对。所有字段见 [记录声明稿](models.d.ts)。 |

## 异常分派

| 触发条件 | 实际结果 |
|---|---|
| 换 token 的 HTTP 非成功响应；业务请求 401/403 | NetSuiteAuthError，保留状态；换 token 会提取 error_description |
| HTTP 400 且详情含 SSS_REQUEST_LIMIT_EXCEEDED；普通 429 | NetSuiteRateLimitError，status 固定为 429，因此前者也参与重试 |
| 详情含 IDEMPOTENCY_ERROR | NetSuiteIdempotencyError，携带原状态、location、jobId，后两者可为空串；识别依据是详情，非限定 409 |
| 400 且有其他非空 o:errorDetails | NetSuiteValidationError，保留数组和首项的 errorCode/errorPath，并支持 urlPath、errorHeader、errorQueryParam |
| 404；其余错误响应（含无详情的 400） | 分别为 NetSuiteNotFoundError、NetSuiteError。可解析对象保留为 body |
| 数据请求中止超时或等待作业超时 | NetSuiteTimeoutError，status=0；构造器接受 timeoutMs，实例没有该同名字段 |
| 本地参数校验、签名、部分 token/读取/解析失败、wait 中止 | 可能产生普通 Error、库异常或 signal.reason，并非全部经过结构化解析 |

每种错误的构造参数、继承关系、可选属性及日志方法签名见 [公共值契约](values.d.ts)。内部 TokenManager、HttpClient、RawResponse、重试与 JWT 函数没有根导出。AsyncJob 有公开构造器，但所需的 HttpClient 类型没有独立导出。

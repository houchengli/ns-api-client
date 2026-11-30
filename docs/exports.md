# 根入口导出逐项核对

基线为安装包 0.6.0 的条件导出。映射右栏均属于拟议包根入口；同名结构的完整字段、可空性、泛型默认值及错误构造签名见 [数据与异常](values.d.ts) 和 [记录模型](models.d.ts)。作业和客户端构造改用工厂。

| 上游符号 | 形态 | 新 SDK |
|---|---|---|
| `HttpMethod` | 类型 | `HttpMethod` |
| `AuthScope` | 类型 | `AuthScope` |
| `Link` | 类型 | `Link` |
| `PaginatedResponse` | 类型 | `PaginatedResponse` |
| `NetSuiteClientOptions` | 类型 | `SdkOptions` |
| `ILogger` | 类型 | `Logger` |
| `RequestOptions` | 类型 | `RequestOptions` |
| `FullResponse` | 类型 | `FullResponse` |
| `GetRecordOptions` | 类型 | `GetRecordOptions` |
| `RecordRef` | 类型 | `RecordRef` |
| `ListRecordsOptions` | 类型 | `ListRecordsOptions` |
| `CreateRecordOptions` | 类型 | `CreateRecordOptions` |
| `UpdateRecordOptions` | 类型 | `UpdateRecordOptions` |
| `UpsertRecordOptions` | 类型 | `UpsertRecordOptions` |
| `MutationResult` | 类型 | `MutationResult` |
| `SuiteQLOptions` | 类型 | `SuiteQLOptions` |
| `RestletOptions` | 类型 | `RestletOptions` |
| `MetadataFormat` | 类型 | `MetadataFormat` |
| `MetadataOptions` | 类型 | `MetadataOptions` |
| `NetSuiteErrorDetail` | 类型 | `NetSuiteErrorDetail` |
| `NetSuiteError` | 运行时类 | `NetSuiteError` |
| `NetSuiteAuthError` | 运行时类 | `NetSuiteAuthError` |
| `NetSuiteValidationError` | 运行时类 | `NetSuiteValidationError` |
| `NetSuiteNotFoundError` | 运行时类 | `NetSuiteNotFoundError` |
| `NetSuiteRateLimitError` | 运行时类 | `NetSuiteRateLimitError` |
| `NetSuiteTimeoutError` | 运行时类 | `NetSuiteTimeoutError` |
| `NetSuiteIdempotencyError` | 运行时类 | `NetSuiteIdempotencyError` |
| `BatchSubmitOptions` | 类型 | `BatchSubmitOptions` |
| `BatchGetOptions` | 类型 | `BatchGetOptions` |
| `BatchMutationItem` | 类型 | `BatchMutationItem` |
| `BatchWaitOptions` | 类型 | `BatchWaitOptions` |
| `AsyncTaskRef` | 类型 | `AsyncTaskRef` |
| `AsyncTaskList` | 类型 | `AsyncTaskList` |
| `AsyncJobStatus` | 类型 | `AsyncJobStatus` |
| `AsyncTaskStatus` | 类型 | `AsyncTaskStatus` |
| `BatchItemResult` | 类型 | `BatchItemResult` |
| `BatchWaitResult` | 类型 | `BatchWaitResult` |
| `AsyncJob` | 运行时类 | `Job / createJob` |
| `NetSuiteClient` | 运行时类 | `createNetSuite / NetSuite` |
| `ConsoleLogger` | 运行时类 | `ConsoleLogger` |
| `NoopLogger` | 运行时类 | `NoopLogger` |
| `NsLink` | 类型 | `NsLink` |
| `NsRef` | 类型 | `NsRef` |
| `NsSublist` | 类型 | `NsSublist` |
| `NsRefLink` | 类型 | `NsRefLink` |
| `NsRecord` | 类型 | `NsRecord` |
| `Customer` | 类型 | `Customer` |
| `SalesOrderItem` | 类型 | `SalesOrderItem` |
| `SalesOrder` | 类型 | `SalesOrder` |
| `Invoice` | 类型 | `Invoice` |
| `Vendor` | 类型 | `Vendor` |
| `Employee` | 类型 | `Employee` |
| `InventoryItem` | 类型 | `InventoryItem` |
| `Contact` | 类型 | `Contact` |
| `Subsidiary` | 类型 | `Subsidiary` |
| `VendorBill` | 类型 | `VendorBill` |
| `PurchaseOrder` | 类型 | `PurchaseOrder` |
| `Department` | 类型 | `Department` |
| `Classification` | 类型 | `Classification` |
| `Location` | 类型 | `Location` |
| `Account` | 类型 | `Account` |
| `Currency` | 类型 | `Currency` |

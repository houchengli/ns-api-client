# 组合方式与实现边界

`createNetSuite(options)` 每次创建一个底层客户端。返回对象仅组织模块；记录资源绑定 recordType，作业句柄绑定一次提交，以便调用者在多次操作间复用上下文。SuiteQL 与批量操作共享 jobs 模块。普通请求返回 body，显式 Raw 调用返回完整信封。数据层使用公开的结构类型，运行时错误类属于本包。

## 目录与依赖方向

```text
package.json / package-lock.json / tsconfig.json
src/index.ts                 已建，空入口
docs/                        已建，评审契约、示例与分析

计划在设计确认后增加
src/create-netsuite.ts        配置翻译、装配一次客户端
src/modules/                 records、suiteql、restlets、metadata、batch、jobs、http、auth
src/types/                   models、options、results
src/errors.ts                本包错误及 cause
src/logging.ts               Logger 与两种日志器
src/adapters/brokenrubik/     唯一可导入第三方的运行时边界
test/                        公共调用路径、适配契约与双入口消费测试
```

模块依赖本包类型与窄操作接口。适配层将命名参数还原为上游签名，复用其分页、批处理、令牌、错误解析和轮询；每个模块共享同一个实例。替换依赖时由新适配器满足相同的签名和行为测试，无需为业务层暴露原客户端或 deep import。字段级声明保留结构兼容性，发布时从本包构建独立类型；升级时对照新版本的导出与模型字段做差异审查。

错误边界覆盖同步工厂、模块 Promise、Job 方法及 wait 的每个 results[i].error。七个本地错误类保留原构造签名和 instanceof 层次，复制 message、status/statusCode、body 及专属字段；翻译时以 cause 串接原异常。普通异常归入基类（无 HTTP 状态用 0），调用方提供的取消原因原样传播。状态 0 还可能表示连接失败，应通过错误类判断超时。默认透传底层的缓存与重试策略，避免二次重试。ConsoleLogger、NoopLogger 可内部组合底层实例。

上游作业通常由提交或 attach 返回。高级入口 createJob 接受显式 transport/id/location/logger，保留公开构造器的独立使用场景。transport.request 返回原始文本、小写响应头，对失败抛错；适配器须将本包错误翻译回上游对应类，供 collectResult 判定，再在对外边界恢复。0.6.0 的构造参数带有私有配置产生的名义类型，实际作业只调用 request。若需类型断言，限制在这个构造适配点，并以结构签名对照和独立传输测试守住该假设。常规 attach 直接委托上游。

## 第二阶段值得先验证的边界

1. fields 会改变返回形状；README 说明与 expandSubResources 同用会被服务拒绝。simpleEnumFormat 也可能改变字段形状。契约对这两种读取默认返回 unknown，可用显式泛型描述投影。列表始终返回引用；写入允许自定义字段和 unknown，避免把只读记录模型误作必填写入模板。
2. 超时定时器在取得响应头后清除，token fetch 和 body 读取没有同一硬截止时间。wait 默认每 2000 ms 轮询、300000 ms 超时；先取任务清单，逐项请求之间检查取消，未完成的一轮之后才检查 deadline。取消不会撤销服务端作业，也不会中止在途 HTTP。任务枚举、状态请求和未知异常仍可能使整个 wait 拒绝。应分别测试单项失败、全局失败、已取消以及轮询中取消。
3. 自动重试也覆盖写入；网络断开可能发生在服务端已处理之后。对可恢复的批提交保留调用方提供的幂等键与重复作业的 Location，调用方可决定 attach。令牌缓存没有并发换取合并，401/403 不会触发自动刷新；必要时显式 clear。
4. http 支持绝对端点且自动附 Bearer。调用方应使用受信的账户端点；列表翻页也依赖服务返回的 next 链接。调试级日志可含 SQL 与 URL。保留这些高级能力，并在发布说明中写清凭据与日志边界。
5. 本地测试优先验证所有选项（含 0、false、空响应）、非 JSON、错误详情、列表 next 链接、SuiteQL 短页、批次边界和恢复。用伪造的 fetch 响应运行适配契约，再用授权的 sandbox 做互操作测试。独立检查 ESM/CJS 的错误 instanceof；同进程混用两个独立构建时须验证或共享同一运行时实现。
6. 发布走 npm ci、npm test、npm pack 并在干净消费项目分别 import/require、检查声明，再发布已定名的包。当前仅验证脚手架；项目名称可用性、发布身份和真实账户行为留到发布或联调时核实。

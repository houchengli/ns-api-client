# ns-api-client

面向 Node.js 的 TypeScript NetSuite SDK。一个 `NetSuiteClient` 可以读写记录、执行 SuiteQL、调用 RESTlet、提交批量作业，以及访问元数据和底层 HTTP。七个模块共享认证、Token 缓存和重试配置。[完整 API 与选项](docs/api.md)

## 安装

需要 Node.js 18 或更高版本。包提供 ESM、CommonJS 入口及 TypeScript 类型声明。

### 从 GitHub 仓库安装

代码推送到 GitHub 后，在业务项目中运行以下命令，将 `OWNER`、仓库名和引用替换为实际值。示例使用版本标签，也可以指定提交 SHA。

```sh
npm install "git+https://github.com/OWNER/ns-api-client.git#v0.1.0"
```

npm 会在打包 Git 依赖时运行 `prepare`，生成 `dist/`。私有仓库需要给安装环境配置读取权限。如果 npm 报 `EALLOWGIT`，可在安装命令中加 `--allow-git=root`，允许当前项目直接声明的 Git 依赖。

### 从本地安装

在 SDK 仓库根目录安装依赖并生成可安装的包。

```sh
npm install
npm pack
```

`npm pack` 会自动构建并生成 `ns-api-client-0.1.0.tgz`。进入业务项目，按实际文件位置调整路径：

```sh
npm install ../ns-api-client/ns-api-client-0.1.0.tgz
```

## 第一次查询

先在 NetSuite 配置 OAuth 2.0 Client Credentials（M2M），并为应用关联证书和有权读取客户记录的角色。示例从运行环境读取以下四项；这些变量名由示例约定，SDK 本身通过构造参数接收配置。

| 环境变量 | 内容 |
|---|---|
| `NETSUITE_ACCOUNT_ID` | 账户 ID，包括沙箱后缀（如适用） |
| `NETSUITE_CLIENT_ID` | Integration Record 的 Client ID |
| `NETSUITE_CERTIFICATE_ID` | M2M 证书 ID |
| `NETSUITE_PRIVATE_KEY_FILE` | 与证书配对的 PEM 私钥文件路径 |

在已安装本包的业务项目中，将以下代码保存为 `quickstart.mjs`，然后运行 `node quickstart.mjs`。此示例只读取按 ID 排序的第一条客户记录。

```js
import { readFileSync } from 'node:fs';
import { NetSuiteClient } from 'ns-api-client';

const ns = new NetSuiteClient({
  accountId: process.env.NETSUITE_ACCOUNT_ID,
  clientId: process.env.NETSUITE_CLIENT_ID,
  certificateId: process.env.NETSUITE_CERTIFICATE_ID,
  privateKey: readFileSync(process.env.NETSUITE_PRIVATE_KEY_FILE, 'utf8'),
});

const row = await ns.suiteql.queryOne('SELECT id, companyname FROM customer ORDER BY id');
console.log(row ?? '没有匹配的客户');
```

CommonJS 项目可使用 `const { NetSuiteClient } = require('ns-api-client')`，并在异步函数中调用查询。建议在同一业务进程内复用客户端，以复用各 scope 的 Token。

## 常见用法

**按条件列出客户，再读取需要的字段。** `record.list` 每项返回 `id` 和链接。用 `get` 可读取某条记录的详情；如果需要一次取得多条记录的多个字段，可直接在 SuiteQL 中选择对应列。

```ts
import type { Customer } from 'ns-api-client';

const page = await ns.record.list('customer', { q: 'isinactive IS false', limit: 20 });
const first = page.items[0];
if (first) {
  const customer = await ns.record.get<Pick<Customer, 'email'>>(
    'customer', first.id, { fields: 'email' },
  );
  console.log(customer.email);
}
```

**直接访问 NetSuite 端点。** 使用 `ns.http.request()` 获取响应体；需要状态码和响应头时使用 `requestRaw()`。RESTlet 同样提供 `call()` 和 `callRaw()`。

```ts
const response = await ns.http.requestRaw('/services/rest/record/v1/metadata-catalog', 'GET');
console.log(response.status, response.headers['content-type']);
```

| 我想做什么 | 查阅 |
|---|---|
| 读写记录，按 External ID 更新，或将销售订单转换为发票 | [Record](docs/api.md#record) |
| 查询一行、一页、全部结果，或提交异步 SQL | [SuiteQL](docs/api.md#suiteql) |
| 调用已部署的脚本 | [RESTlet](docs/api.md#restlet) |
| 批量提交，查看逐项结果，或恢复已有作业 | [Batch](docs/api.md#batch) · [AsyncJob](docs/api.md#jobs) |
| 获取 JSON Schema，或直接请求端点 | [Metadata](docs/api.md#metadata) · [HTTP](docs/api.md#http) |
| 管理 Token、调整超时与重试、识别异常 | [Auth](docs/api.md#auth) · [配置](docs/api.md#config) · [错误](docs/api.md#errors) |

## 本地开发

在仓库根目录运行：

| 命令 | 用途 |
|---|---|
| `npm run typecheck` | 检查 TypeScript 源码 |
| `npm test` | 依次执行类型检查、构建和基于模拟 HTTP 响应的测试，无需 NetSuite 凭据 |
| `npm run build` | 在 `dist/` 生成 ESM、CommonJS 和类型声明 |
| `npm pack` | 构建本地安装包，供业务项目验证 |

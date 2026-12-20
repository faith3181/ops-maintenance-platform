# 维保平台（@local/dsh-ping-bundle）

DSH 的维保平台接入插件。Host 侧保存登录会话、调用文档中确认的查询接口与工单受控写接口、向其他插件提供共享 `maintenancePlatform` 服务；Web 侧注册“维保平台”侧栏面板（顶部模块标签页：平台概览 / 设备管理 / 工单管理 / 报警管理 / 报警统计 / 配置登录）、面板内未处理报警通知区块、后台管理风格筛选/卡片/表格/分页、对话内工单分组表格与操作按钮。除工单接单/处理/完成/放弃外，其余能力保持只读。

## 使用

1. 在侧栏打开 **维保平台**。
2. 在面板顶部配置 **平台 Base URL**（默认 `http://api.v1.cxon-iot.cn/api/v1/chsSystem`）、**报警通知轮询间隔**（默认 60 秒，允许 15–3600 秒）与是否开启通知轮询；平台配置只保存在本插件面板和本机凭据记录中，不进入 DSH 全局设置。
3. 输入账号和密码，点击 **登录**。登录成功后缓存并保存 Token，自动加载设备概览、设备台账、工单、计划与报警数据。
4. 设备台账保留原有分页、状态筛选；每条设备可展开 **说明书** 区域，仅展示设备记录里的 `documentList` / `imageIds` 等元数据，不自动下载文件。
5. 面板采用后台管理风格模块标签页（平台概览 / 设备管理 / 工单管理 / 报警管理 / 报警统计 / 配置登录），各模块统一筛选栏、卡片、表格与分页样式（共 X 条、每页条数、页码、上一页/下一页、跳页）；筛选栏按容器宽度自适应为一行、两列、三列或单列等满行布局，搜索图标与输入框垂直居中，避免空白过多和错位；工单管理提供参与人/负责人、状态、开始/结束日期、工单号/设备名称筛选与重置，表格包含工单号、设备、类型、创建人、进度、负责人、描述省略显示、创建时间、紧急程度与操作列；批建工单入口暂未开放并禁用。平台连接与登录配置独立放在最后的“配置登录”标签页。
6. 工单列表与对话内工单卡片按状态分组展示工单：对话内工具结果通过 DSH keyed slot `tool.call.toolview`（按工具名注册，而非模型文本）渲染分组表格，组标题形如 `待处理 (2 条)`、`待接单 (1 条)`，列为 工单号、创建时间、设备、类型、紧急度、描述、操作；设备按平台展示风格显示 `deviceId · deviceShowName/deviceName`，空字段使用 `—`；类型 0..4 映射为 定时/变量/手动/报警/报修，紧急度 0/1/2 映射为 一般/重要/紧急，不向用户显示原始数字。每行按 `woStatus` 显示操作按钮：`0 待处理` 查看、添加对话、处理（蓝）、放弃（红）；`1 待接单` 查看、添加对话、接单（绿）、放弃（红）；`2 处理中` 查看、添加对话、处理、完成、放弃；`3 已完成`/`4 已放弃` 查看、添加对话；无工单号时操作列显示 `—`。面板工单表格与对话卡片共用同一状态操作集与共享 `workOrderStore`；写操作成功后按 Host 回查的 `workOrder` 更新 Store，面板与所有对话卡片同步刷新并按最新状态重新分组。
7. **接单 / 处理 / 完成 / 放弃** 均调用同源 Host RPC `POST /ops-maintenance/workorder/action`（不通过自然语言工具调用）：请求期间按钮禁用并显示“处理中…”防止重复提交。接单提交 `{action:'receive',id}`（Host 使用 `mcWorkOrderUpdateReceive` / 平台 `GET /mc/mcWorkOrder/updateReceive`）；处理在弹窗中填写描述、`upLoadCode`，并可从 `/workorders/mounts?woId=` 加载的配件中可选勾选（提交 `mountList` 项 `{mountId,mountNum,mountStatus,mountTotal}`，数量须为非负整数），对应 `mcWorkOrderUpdateDeal` / `POST /mc/mcWorkOrder/updateDeal`；完成在二次确认弹窗后提交 `{action:'finish',id}`，对应 `mcWorkOrderUpdateFinish` / `GET /mc/mcWorkOrder/updateFinish`；放弃必须二次确认后提交 `{action:'giveUp',id,confirmed:true}`，对应 `mcWorkOrderUpdateGiveUp` / `GET /mc/mcWorkOrder/updateGiveUp`（Host 同样拒绝未确认的放弃请求且不调用平台）。写后 Host 调用平台 `getDetail` 回查并返回最新工单；错误展示可读 `code/msg`，`20202` 提示重新登录，`22002` 明确提示且不自动重试。**查看** 打开详情弹窗并调用 Host HTTP API `/workorders/detail`、`/workorders/deal-process`、`/workorders/process`、`/workorders/mounts`。计划列表点击 **详情** 查看计划信息；报警趋势与 Top15 位于报警统计标签页。
8. **报警管理** 提供 **报警点位** 与 **报警历史** 双视图，支持设备、状态、级别、时间、区域等筛选；**报警统计** 提供报警趋势、报警类别 Top15、报警设备 Top15 基础展示；查询失败时明确提示，不伪造数据。页面标注“以平台响应为准”。
9. 面板内 **未处理报警通知** 区块只展示当前账号为第一推送人的未处理报警：先调用 `alarmRecord/findPage`（`alarmStatus=0`），再分页调用 `alarmConfig/findPage`（`hasPushPerson=1`）按 `firstPersonPhone` 与当前账号匹配设备/点位配置进行筛选；保留手动“刷新通知”，轮询仅在面板可见且通知开启时运行，页面不可见时暂停。对话区不再注册报警通知组件。
10. 登录失效（业务码 `20202`）时清除本地缓存 Token 并提示重新登录；工单操作遇到 `20202` 时提示重新登录且不伪造状态；登录过于频繁（业务码 `22002`）时直接提示，不会自动重试。
11. **连接测试**、**退出登录** 行为保持不变；退出仅清理本机会话，不调用远端写接口。

## 对话内工单卡片与工具输出

- **工具输出结构**：`mcWorkOrderFindPage` 的 `execute` 仍返回规范 `{ code, msg, data? }` 并保留平台完整分页数据供 Host 内部使用，但模型可见的 `output.render` 仅返回精简摘要（查询成功、总数、分页、各状态条数，并明确提示模型只输出简短摘要、不要复述整张表格；若客户端未显示卡片须如实说明而不是声称已显示），不把整页记录塞入模型上下文；失败只返回 `code/msg`。`output.presentationMeta` 持久化客户端展示所需的结构化数据 `{ kind: 'workOrderFindPage', code, msg, summary, query, page, groups, records }`：`summary` 含 `total/current/pages/size/recordCount/counts`，`groups[]` 按状态分组并带中文 `label`（待处理/待接单/处理中/已完成/已放弃）与 `records`，顶层 `records` 为同一批精简记录；每条保留 `id、projectName、deviceId、deviceShowName、deviceName、woType、woStatus、urgencyDegree、createName、createTime、principal、description、lastDealProcessDescription` 等字段（不含其余平台冗余字段）。`mcWorkOrderGetDetail` 与 `mcWorkOrderUpdateReceive/GiveUp/Deal/Finish` 同样返回精简模型摘要，并通过 `presentationMeta` 提供 `kind: 'workOrderGetDetail' | 'workOrderAction'` 的 `summary`、单条 `record` 与 `records[]`、`action`、`beforeStatus`/`afterStatus`、`requestId` 等。
- **官方对话渲染 API 与注册**：按 DSH 0.3.0-rc.2 的官方机制，`ui-tool` 在 Chat 的 `tool-call` 节点通过 keyed slot `tool.call.toolview` 派发按 wire 工具名注册的视图；`ui-chat` 的 `conversation.chat.turnTail`（list/session）在所有已完成 Turn 的操作行前渲染功能尾部卡片。由于默认折叠的“已完成/已调用工具”过程区会隐藏 `tool.call.toolview` 卡片，本插件同时注册：在 `tool.call.toolview` 注册 `mcWorkOrderFindPage`、`mcWorkOrderGetDetail`、`mcWorkOrderUpdateReceive`、`mcWorkOrderUpdateGiveUp`、`mcWorkOrderUpdateDeal`、`mcWorkOrderUpdateFinish` 六个视图，并在 `conversation.chat.turnTail` 注册 `id: ops-maintenance-workorders` 入口，从当前 `useChat` 快照读取该 Turn 内已落定的工单工具结果并直接渲染内嵌卡片（`data-testid="maintenance-workorder-turn-tail"`），从而无需展开折叠区即可在消息流中看到和操作工单卡片。`ui-action-cards` 是模型在答案中声明 `action-card` 区块的独立可选功能（Host action-cards 服务 + `ctx.actionCards.register`），不是工具结果卡片 API，本插件不使用。`package.json` 的 `dsh.client.inject` 已补齐 `@deepseek-ai/dsh-client-ui-tool`、`@deepseek-ai/dsh-client-ui-chat`、`@deepseek-ai/dsh-client-ui-conversation`、`@deepseek-ai/dsh-client-ui-session`（及对应 devDependencies）。
- **卡片回放、刷新与失败回退**：卡片先按日志持久化的 `presentationMeta` 离线回放渲染分组表格（兼容旧日志的 JSON 回退解析）；`tool.call.toolview` 实例通过 Host HTTP API `GET /maintenance-platform/api/workorders?...`（使用元数据中的 query 筛选与分页参数）拉取最新完整列表并回填共享 `workOrderStore`，工具栏“刷新”按钮可再次拉取。写操作成功后 Host 已回查 `getDetail`，客户端把返回的 `workOrder` upsert 到 Store，所有卡片与面板据此重新分组与刷新。若元数据缺失或无法解析，卡片显示明确错误“工单卡片数据缺失或格式无法识别，未渲染交互卡片”；若客户端工具视图未注册，模型输出约定要求如实说明客户端未渲染并引导打开“维保平台”面板，而不是声称已显示卡片。
- **共享 Store**：`workOrderStore` 保存工单记录（`upsert`/`resolve`/`get`）、按工单锁（请求期间防重复提交）、登录失效通知，以及按 `sessionId` 的当前选中工单映射（`selectForSession`/`getSelectedForSession`）；对话卡片根节点带 `data-selected-workorder-id` 并显示“当前会话已选工单”徽标。
- **添加对话（引用与上下文记录）**：在当前会话输入框通过 DSH 公开的 `inputActions.insertQuote(text, summary)` 插入工单引用；`QuoteSummary` 的 `label` 为“工单引用”，`title` 为 `工单号 · 标题/描述`，`detail` 为 `设备 · 状态 · 类型`，`body` 为描述；引用文本包含工单号、项目、设备、类型、状态、紧急度、负责人、创建时间、描述以及“后续追问默认针对工单 {id}。”，不伪造系统消息、不自动发送。若输入框不可插入 quote，则回退 `inputActions.insertText`，再回退共享的当前会话草稿预填（`ctx.conversation.input.requestDraftInitialization(binding, { prompt, whenDraftExists: 'append' })`）或面板既有 `ctx.uiWorkspace.startSession(undefined, { prompt, whenDraftExists: 'append' })`；同时插件在 `workOrderStore` 记录当前会话选中的 `workOrderId`，用于同会话后续追问默认指向该工单并跨卡片/面板同步。DSH 公开输入 API 提供 quote/summary、纯文本与草稿预填，但未提供第三方自定义上下文附件类型，因此本插件采用“引用式输入框预填 + 插件会话上下文记录”的兼容实现。
- **卡片 HTTP API（同源，需 DSH 登录；业务失败返回 `code/msg`）**：`GET /maintenance-platform/api/workorders?pageNo=&pageSize=&queryType=&startTime=&endTime=&woIdOrProjectName=&woType=&woStatus=`（完整分页工单，供卡片刷新与拉取完整列表）、`GET /workorders/detail?id=`、`GET /workorders/deal-process?woId=`、`GET /workorders/process?id=`、`GET /workorders/mounts?woId=`（查看与处理弹窗）；写操作统一走 `POST /ops-maintenance/workorder/action`。

## 工具

以下工具注册在会话的 `tools` 服务中，与面板共用同一登录会话。每个工具返回统一的 `{ code, msg, data? }`；参数错误、未登录、认证失效、网络故障或平台错误都通过可读的 `code` / `msg` 返回，不抛出未处理异常。

| 工具 | 方法与路径 |
| --- | --- |
| `deviceInfoFindPage` | `POST /dev/deviceInfo/findPage` |
| `deviceInfoFindNum` | `POST /dev/deviceInfo/findNum` |
| `deviceInfoFindDeviceList` | `GET /dev/deviceInfo/findDeviceList` |
| `sysUserFindPrincipalList` | `GET /system/user/findPrincipalList` |
| `alarmRegionFindTree` | `GET /alarm/alarmRegion/findTree` |
| `mcWorkOrderFindPage` | `POST /mc/mcWorkOrder/findPage` |
| `mcWorkOrderGetDetail` | `GET /mc/mcWorkOrder/getDetail` |
| `mcWorkOrderFindDealProcessList` | `GET /mc/mcWorkOrder/findDealProcessList` |
| `mcWorkOrderFindProcessList` | `GET /mc/mcWorkOrder/findProcessList` |
| `mcWorkOrderFindWoMountList` | `GET /mc/mcWorkOrder/findWoMountList` |
| `mcWorkOrderUpdateReceive` | `GET /mc/mcWorkOrder/updateReceive`（仅 `woStatus=1`） |
| `mcWorkOrderUpdateGiveUp` | `GET /mc/mcWorkOrder/updateGiveUp`（仅 `woStatus=0/1/2`，强制 `confirmed=true`） |
| `mcWorkOrderUpdateDeal` | `POST /mc/mcWorkOrder/updateDeal`（仅 `woStatus=0/2`） |
| `mcWorkOrderUpdateFinish` | `GET /mc/mcWorkOrder/updateFinish`（仅 `woStatus=2`） |
| `mcPlanFindPage` | `POST /mc/mcPlan/findPage` |
| `mcPlanGetDetail` | `GET /mc/mcPlan/getDetail` |
| `alarmConfigFindPage` | `POST /alarm/alarmConfig/findPage` |
| `alarmRecordFindPage` | `POST /alarm/alarmRecord/findPage` |
| `alarmRecordFindAlarmTrend` | `POST /alarm/alarmRecord/findAlarmTrend` |
| `alarmRecordFindNumGroupByAlarmType` | `POST /alarm/alarmRecord/findNumGroupByAlarmType` |
| `alarmRecordFindNumGroupByAlarmDevice` | `POST /alarm/alarmRecord/findNumGroupByAlarmDevice` |

原有 `ping` 工具保留为运行时连通性自检。工单写工具在 Host 侧先校验登录态、当前 `woStatus` 与确认参数，调用平台后回查 `getDetail`，返回最新工单详情、`requestId` 与本地审计记录；平台返回 `20202` 时清除 Token 并提示重新登录。其余工具只读，不包含删除设备、关闭计划、确认报警、导入配置或文件下载逻辑。

## Host 工单 RPC 与审计

- `POST /ops-maintenance/workorder/action`（同源、需要 DSH 登录；Host 同时校验维保平台 Token）：
  - 请求体：`{ action: 'receive' | 'deal' | 'finish' | 'giveUp', id, requestId?, confirmed?, upLoadCode?, description?, mountList? }`；
  - `giveUp` 必须 `confirmed: true`，否则返回 `code=400` 且不请求平台；
  - Host 校验工单当前状态：接单仅允许 `1`，处理仅允许 `0/2`，完成仅允许 `2`，放弃仅允许 `0/1/2`；
  - 成功后返回 `{ action, requestId, beforeStatus, afterStatus, workOrder, platformData?, audit }`；同一 `requestId` 在短时间内重复提交只执行一次写请求；
  - `20202` 返回认证失效；未登录平台返回 `401`。
- 本地审计写入 `$DSH_HOME/storages/ops-maintenance-platform/workorder-audit.jsonl`（JSONL，每行包含 `time`、`action`、`workOrderId`、`result`、`requestId`，并记录前后状态与错误码）；审计文件不含账号密码或 Token。

## 共享 Host 服务（`maintenancePlatform`）

Host 入口在 `index.js` 中通过 `ctx.provide('maintenancePlatform', createMaintenancePlatformService(service))` 暴露冻结的 Cordis 服务，服务定义位于 `src/platform-service.js`。所有方法返回统一的 `{ code, msg, data? }`（成功时 `code=200`）；失败只返回可读 `code`/`msg`，不包含密码、Token、请求上下文或本机绝对路径。

### 消费方式与登录态事件

- **可选依赖（推荐需要降级时使用）**：通过 `ctx.get('maintenancePlatform')` 在调用时解析；服务不存在时返回 `undefined`，消费插件仍可启动并提供本地能力。`@local/dsh-docs-bundle` 按此方式接入，未加载维保插件或未登录时禁用平台下载并提示，本地文档与知识库保持可用。
- **必需依赖**：`inject: ['maintenancePlatform']` 会让消费插件等待提供方；仅在缺少该服务时消费插件无需运行时降级的情况下使用。
- **登录态变化事件**：
  - `onAuthChange(listener)`（别名：`onAuthChanged`、`subscribeAuth`、`onAuthStateChange`）：监听器收到 `getPublicState()` 快照（不含 Token/密码），返回取消订阅函数；登录、退出、认证失效（20202 清除 Token）、Base URL 变更时触发。
  - Cordis 事件：`ctx.on('maintenance-platform/auth-change', listener)` / `ctx.emit('maintenance-platform/auth-change', snapshot)` 同时发出同一公开快照。

### 账号与登录态

| 方法 | 参数 | 返回 |
| --- | --- | --- |
| `isAuthenticated()` | 无 | `boolean`：当前状态为 `authenticated` 且缓存 Token 非空 |
| `getAccount()` | 无 | `null`，或脱敏信息 `{ accountMasked, userName?, companyName?, roleName? }`（不含账号密码、Token） |
| `getAuthState()` | 无 | `{ authenticated: boolean, status: 'authenticated' \| 'anonymous' \| 'expired', account: object \| null, baseUrl: string, notificationIntervalSec: number, notificationsEnabled: boolean }` |
| `getPublicState()` | 无 | 浏览器安全状态：`{ baseUrl, status, hasSavedCredentials, tokenCached, logoutPending, notificationIntervalSec, notificationsEnabled, userName?, companyName?, roleName?, signedInAt?, accountMasked? }` |
| `onAuthChange(listener)` / `onAuthChanged(listener)` | `(state: PublicState) => void` | 取消订阅函数 `() => void` |

### 文件下载与设备查询

| 方法 | 参数 | 返回 `data` |
| --- | --- | --- |
| `downloadFile(id, options?)` | `id`: 正整数或纯数字字符串；`options.signal?`: `AbortSignal` | `{ id: string, filename?: string, contentType: string, contentDisposition: string, size: number, bytes: Buffer }`。请求 `GET {chsFileupload}/fileInfo/download?id=...`（由已保存 Base URL 推导同源 `/chsFileupload` 服务），携带 Bearer Token；拒绝跟随重定向；文件上限 100 MB；`20202` 清除本地 Token 并返回认证失效。`bytes` 仅在 Host 内使用，消费方不得原样返回浏览器或模型。 |
| `findDevicePage(args, options?)` | 与 `deviceInfoFindPage` 请求体一致：`{ pageNo: 正整数, pageSize: 1..1000, deviceName?, deviceStatus?: 0\|1\|2, isStop?: 0\|1, productId?, projectId?, boxId?, deviceImei?, isProjectType?: 0\|1 }`；`options.signal?` | 分页对象 `{ records: DeviceRecord[], total, size, current, pages }`，设备记录字段沿用平台（如 `id`、`deviceName`、`deviceShowName`、`deviceStatus`、`projectName` 等） |
| `findDeviceDetail(input, options?)` | 正整数/纯数字字符串设备 `id`，或 `{ id?: 正整数/纯数字字符串, deviceName?: string }`（二者至少其一） | 单个设备记录（按 `deviceInfoFindPage` 分页扫描匹配 id 或设备名称）；未找到返回 `code=404, msg='未找到匹配的设备'` |
| `findDeviceList(args)`、`findDeviceNum(args)`、`findPrincipalList(args)`、`findAlarmRegionTree(args)` | 分别对应 `deviceInfoFindDeviceList`、`deviceInfoFindNum`、`sysUserFindPrincipalList`、`alarmRegionFindTree` 工具参数 | 对应平台只读接口的 `data` |

### 工单、计划、报警只读与工单写方法

- 只读：`findWorkOrderPage(args)`、`getWorkOrderDetail(args)`、`findWorkOrderDealProcessList(args)`、`findWorkOrderProcessList(args)`、`findWorkOrderMountList(args)`、`findPlanPage(args)`、`getPlanDetail(args)`、`findAlarmConfigPage(args)`、`findAlarmRecordPage(args)`、`findAlarmTrend(args)`、`findAlarmTypeTop15(args)`、`findAlarmDeviceTop15(args)`、`findUnhandledPushAlarms(options?)`；参数与对应的 `mcWorkOrder*` / `mcPlan*` / `alarm*` 工具一致（见上表工具与 `src/tools.js`）。
- 工单写：`executeWorkOrderAction(args)`（`args` 含 `action: 'receive' | 'deal' | 'finish' | 'giveUp'`、`id`、`requestId?`、`confirmed?`、`upLoadCode?`、`description?`、`mountList?`，执行前校验当前 `woStatus`，`giveUp` 必须 `confirmed: true`，写后回查 `getDetail` 并写本地审计）；以及直接映射 `mcWorkOrderUpdateReceive`、`mcWorkOrderUpdateGiveUp`、`mcWorkOrderUpdateDeal`、`mcWorkOrderUpdateFinish`。

### 统一错误码

| `code` | 含义 | 行为 |
| --- | --- | --- |
| `200` | 成功 | `msg` 通常为 `success` 或平台提示，`data` 存在 |
| `400` | 参数校验失败 | 不请求平台（`downloadFile` 的非法 id 返回 `400`） |
| `401` | 尚未登录 | 提示先在“维保平台”面板登录 |
| `20202` | 认证失效 | 清除本地缓存 Token 并持久化过期状态，通过登录态事件通知，消息提示重新登录；不自动重试 |
| `22002` | 登录操作过于频繁 | 仅在登录时返回明确提示，不自动重试、不写入凭据 |
| `404` | 查询无结果 | 如 `findDeviceDetail` 未找到匹配设备 |
| `502` | 网络/传输/响应异常 | 包含可读原因（超时、取消、拒绝重定向、`网络错误 <code>`、响应无法解析等），不含 Token/密码 |
| `500` | Host 未预期异常 | 返回通用失败消息，不泄露请求细节 |
| 其他平台业务码 | 平台返回的业务错误 | 原样保留 `code` 并返回可读 `msg` |

## 安全与范围

- 账号、密码与 Token 仅通过 DSH `credentials` 服务的记录（`dsh-ping-bundle/maintenance-session`）保存，不进入插件配置、仓库文件、工具返回值、HTTP 状态响应或日志。浏览器只收到脱敏账号、登录状态和通知配置。
- 请求不跟随重定向；Base URL 只接受不含内嵌账号、查询串或锚点的 `http(s)` 绝对地址。默认地址为 HTTP 明文，使用真实账号时应改用 HTTPS 或受控专网。
- 文件下载只通过共享 Host 服务提供，面板设备说明书仅展示元数据，不自动下载；工单写操作仅限接单、处理、完成、放弃（放弃强制二次确认），其余浏览器面板能力保持只读，不提供删除设备、关闭计划或确认报警。
- 报警通知轮询失败时保留明确的错误提示，不生成伪造报警记录；页面不可见或通知关闭时不轮询。

## 验证说明

自动化测试使用模拟平台验证请求路径、字段、Token 缓存、认证失效、登录限流、退出清理失败重试、响应体读取超时、只读工具、工单写操作状态校验、写后回查、确认参数、重复请求幂等、本地审计、通知过滤/配置、文件下载与共享服务接口，以及工单工具的紧凑模型摘要与 `presentationMeta`（`summary`/`groups`/`records`、字段白名单、筛选 query、分组计数与标签、错误/写入元数据）；真实 profile + 模拟模型/平台浏览器联调验证聊天消息流无需展开折叠工具详情即可直接显示 `conversation.chat.turnTail` 内嵌工单分组卡片，并验证查看详情、接单、放弃（含取消不写入与二次确认）、处理（含配件）、完成（二次确认）、添加对话引用、20202 重登提示与面板同步；真实平台的写操作验证需在可接受的测试工单上进行。

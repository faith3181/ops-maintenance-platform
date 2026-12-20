/** Model-facing tools over the maintenance platform API. */

const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['code', 'msg'],
  properties: {
    code: { type: 'integer' },
    msg: { type: 'string' },
    data: {},
  },
}

const WORK_ORDER_STATUS_LABELS = Object.freeze({
  0: '待处理',
  1: '待接单',
  2: '处理中',
  3: '已完成',
  4: '已放弃',
})
const WORK_ORDER_STATUS_ORDER = Object.freeze([0, 1, 2, 3, 4])
const WORK_ORDER_TYPE_LABELS = Object.freeze({
  0: '定时',
  1: '变量',
  2: '手动',
  3: '报警',
  4: '报修',
})
const WORK_ORDER_URGENCY_LABELS = Object.freeze({
  0: '一般',
  1: '重要',
  2: '紧急',
})
const WORK_ORDER_ACTION_LABELS = Object.freeze({
  receive: '接单',
  deal: '处理',
  finish: '完成',
  giveUp: '放弃',
})
const WORK_ORDER_COMPACT_FIELDS = Object.freeze([
  'id', 'projectName', 'deviceId', 'deviceShowName', 'deviceName',
  'woType', 'woStatus', 'urgencyDegree', 'createName', 'createTime',
  'principal', 'description', 'lastDealProcessDescription',
])
const WORK_ORDER_QUERY_FIELDS = Object.freeze([
  'pageNo', 'pageSize', 'queryType', 'woType', 'woStatus',
  'startTime', 'endTime', 'woIdOrProjectName',
])

function renderResult(_args, value) {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
}

function asObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : undefined
}

function resultSummary(value) {
  const payload = asObject(value)
  const code = payload !== undefined && Number.isInteger(payload.code) ? payload.code : 502
  const msg = payload !== undefined && typeof payload.msg === 'string' && payload.msg !== ''
    ? payload.msg
    : '响应格式异常'
  return { code, msg }
}

function normalizeWorkOrderStatus(value) {
  if (Number.isInteger(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.trim())
    if (Number.isInteger(parsed)) return parsed
  }
  return undefined
}

function compactWorkOrder(value) {
  const record = asObject(value)
  if (record === undefined) return null
  const compact = {}
  for (const key of WORK_ORDER_COMPACT_FIELDS) {
    if (record[key] !== undefined) compact[key] = record[key]
  }
  return Object.keys(compact).length === 0 ? null : compact
}

function compactWorkOrderQuery(args) {
  const input = asObject(args)
  const query = {}
  if (input === undefined) return query
  for (const key of WORK_ORDER_QUERY_FIELDS) {
    if (input[key] !== undefined) query[key] = input[key]
  }
  return query
}

function buildWorkOrderGroups(records) {
  const groups = WORK_ORDER_STATUS_ORDER.map(status => ({ status, count: 0, records: [] }))
  const other = []
  for (const record of records) {
    const status = normalizeWorkOrderStatus(record.woStatus)
    const group = groups.find(candidate => candidate.status === status)
    if (group === undefined) other.push(record)
    else {
      group.records.push(record)
      group.count += 1
    }
  }
  const nonEmpty = groups.filter(group => group.count > 0)
  if (other.length > 0) nonEmpty.push({ status: null, count: other.length, records: other })
  return nonEmpty
}

function workOrderStatusLabel(value) {
  const status = normalizeWorkOrderStatus(value)
  return status !== undefined && Object.hasOwn(WORK_ORDER_STATUS_LABELS, status)
    ? WORK_ORDER_STATUS_LABELS[status]
    : '未知状态'
}

function workOrderTypeLabel(value) {
  const type = normalizeWorkOrderStatus(value)
  return type !== undefined && Object.hasOwn(WORK_ORDER_TYPE_LABELS, type)
    ? WORK_ORDER_TYPE_LABELS[type]
    : '未知类型'
}

function workOrderUrgencyLabel(value) {
  const urgency = normalizeWorkOrderStatus(value)
  return urgency !== undefined && Object.hasOwn(WORK_ORDER_URGENCY_LABELS, urgency)
    ? WORK_ORDER_URGENCY_LABELS[urgency]
    : '未知紧急度'
}

function workOrderDeviceText(record) {
  const deviceId = record.deviceId
  const deviceName = record.deviceShowName ?? record.deviceName
  const idText = deviceId === null || deviceId === undefined || deviceId === '' ? '—' : String(deviceId)
  const nameText = deviceName === null || deviceName === undefined || deviceName === '' ? '—' : String(deviceName)
  if (idText === '—' && nameText === '—') return '—'
  return `${idText} · ${nameText}`
}

function workOrderSummaryLines(record) {
  const lines = [
    `工单号：${record.id ?? '—'}`,
    `状态：${workOrderStatusLabel(record.woStatus)}`,
    `类型：${workOrderTypeLabel(record.woType)}`,
    `紧急度：${workOrderUrgencyLabel(record.urgencyDegree)}`,
    `设备：${workOrderDeviceText(record)}`,
    `项目：${record.projectName ?? '—'}`,
    `负责人：${record.principal ?? '—'}`,
    `创建人：${record.createName ?? '—'}`,
    `创建时间：${record.createTime ?? '—'}`,
    `描述：${record.description ?? '—'}`,
  ]
  if (record.lastDealProcessDescription !== undefined
    && record.lastDealProcessDescription !== null
    && record.lastDealProcessDescription !== '') {
    lines.push(`最后处理：${record.lastDealProcessDescription}`)
  }
  return lines
}

function renderWorkOrderFindPage(_args, value) {
  const { code, msg } = resultSummary(value)
  if (code !== 200) return [{ type: 'text', text: `工单查询失败：code=${code}，msg=${msg}` }]
  const data = asObject(asObject(value)?.data) ?? {}
  const records = Array.isArray(data.records) ? data.records : []
  const counts = Object.fromEntries(WORK_ORDER_STATUS_ORDER.map(status => [status, 0]))
  let otherCount = 0
  for (const record of records) {
    if (asObject(record) === undefined) continue
    const status = normalizeWorkOrderStatus(record.woStatus)
    if (status !== undefined && Object.hasOwn(counts, status)) counts[status] += 1
    else otherCount += 1
  }
  const total = Number.isFinite(Number(data.total)) ? Number(data.total) : records.length
  const current = Number.isFinite(Number(data.current)) ? Number(data.current) : 1
  const pages = Number.isFinite(Number(data.pages)) ? Number(data.pages) : 1
  const groupText = WORK_ORDER_STATUS_ORDER
    .map(status => `${WORK_ORDER_STATUS_LABELS[status]} ${counts[status]} 条`)
    .concat(otherCount > 0 ? [`其他 ${otherCount} 条`] : [])
    .join('、')
  const text = [
    `工单查询成功（code=200）：共 ${total} 条，第 ${current}/${pages} 页，本页 ${records.length} 条。`,
    `状态分组：${groupText}。`,
    '完整分组记录已保存在工具结果的客户端展示元数据中，由对话内工单卡片视图渲染；模型只输出简短摘要，不要生成或复述整张工单表格。',
    '若对话内未出现可交互工单卡片，请如实说明客户端工具视图未渲染，并提示用户打开“维保平台”面板或重新加载插件，不要声称卡片已显示。',
  ].join('\n')
  return [{ type: 'text', text }]
}

function workOrderFindPagePresentationMeta(args, value) {
  const { code, msg } = resultSummary(value)
  const query = compactWorkOrderQuery(args)
  if (code !== 200) {
    return { kind: 'workOrderFindPage', code, msg, summary: null, query, page: null, groups: [], records: [] }
  }
  const data = asObject(asObject(value)?.data) ?? {}
  const sourceRecords = Array.isArray(data.records) ? data.records : []
  const records = []
  for (const item of sourceRecords) {
    const compact = compactWorkOrder(item)
    if (compact !== null) records.push(compact)
  }
  const size = Number.isFinite(Number(data.size)) ? Number(data.size) : (records.length > 0 ? records.length : 10)
  const page = {
    total: Number.isFinite(Number(data.total)) ? Number(data.total) : records.length,
    size,
    current: Number.isFinite(Number(data.current)) ? Number(data.current) : 1,
    pages: Number.isFinite(Number(data.pages)) ? Number(data.pages) : 1,
  }
  const counts = Object.fromEntries(WORK_ORDER_STATUS_ORDER.map(status => [status, 0]))
  let otherCount = 0
  for (const record of records) {
    const status = normalizeWorkOrderStatus(record.woStatus)
    if (status !== undefined && Object.hasOwn(counts, status)) counts[status] += 1
    else otherCount += 1
  }
  const groups = buildWorkOrderGroups(records).map(group => ({
    ...group,
    label: group.status === null ? '未知状态' : WORK_ORDER_STATUS_LABELS[group.status],
  }))
  return {
    kind: 'workOrderFindPage',
    code,
    msg,
    summary: {
      total: page.total,
      current: page.current,
      pages: page.pages,
      size: page.size,
      recordCount: records.length,
      counts,
      ...otherCount > 0 ? { otherCount } : {},
    },
    query,
    page,
    groups,
    records,
  }
}

function renderWorkOrderGetDetail(_args, value) {
  const { code, msg } = resultSummary(value)
  if (code !== 200) return [{ type: 'text', text: `工单详情查询失败：code=${code}，msg=${msg}` }]
  const record = compactWorkOrder(asObject(value)?.data)
  if (record === null) return [{ type: 'text', text: `工单详情查询失败：code=${code}，msg=${msg}（缺少工单数据）` }]
  return [{ type: 'text', text: ['工单详情（code=200）', ...workOrderSummaryLines(record)].join('\n') }]
}

function workOrderGetDetailPresentationMeta(args, value) {
  const { code, msg } = resultSummary(value)
  const record = code === 200 ? compactWorkOrder(asObject(value)?.data) : null
  const id = record?.id ?? (asObject(args)?.id ?? null)
  const summary = record === null
    ? null
    : {
        id: record.id ?? id,
        woStatus: record.woStatus ?? null,
        woType: record.woType ?? null,
        urgencyDegree: record.urgencyDegree ?? null,
      }
  return {
    kind: 'workOrderGetDetail',
    code,
    msg,
    id,
    summary,
    record,
    records: record === null ? [] : [record],
  }
}

function renderWorkOrderActionResult(action, value, args) {
  const { code, msg } = resultSummary(value)
  const label = WORK_ORDER_ACTION_LABELS[action] ?? action
  if (code !== 200) return [{ type: 'text', text: `工单操作失败（${label}）：code=${code}，msg=${msg}` }]
  const data = asObject(asObject(value)?.data) ?? {}
  const record = asObject(data.workOrder) ?? {}
  const id = record.id ?? asObject(args)?.id ?? '—'
  const before = workOrderStatusLabel(data.beforeStatus)
  const after = workOrderStatusLabel(data.afterStatus)
  const transition = Number.isInteger(data.beforeStatus) && Number.isInteger(data.afterStatus)
    ? `（${before} → ${after}）`
    : ''
  const lines = [`工单操作成功：${label} · ${id}${transition}，已按回查结果更新最新工单详情。`]
  if (typeof data.requestId === 'string' && data.requestId !== '') lines.push(`requestId：${data.requestId}`)
  return [{ type: 'text', text: lines.join('\n') }]
}

function workOrderActionPresentationMeta(action, args, value) {
  const { code, msg } = resultSummary(value)
  const data = code === 200 ? (asObject(asObject(value)?.data) ?? {}) : {}
  const record = code === 200 ? compactWorkOrder(data.workOrder) : null
  const input = asObject(args)
  const id = record?.id ?? input?.id ?? null
  const beforeStatus = Number.isInteger(data.beforeStatus) ? data.beforeStatus : null
  const afterStatus = Number.isInteger(data.afterStatus) ? data.afterStatus : null
  const resultAction = typeof data.action === 'string' ? data.action : action
  const requestId = typeof data.requestId === 'string' ? data.requestId : null
  return {
    kind: 'workOrderAction',
    action: resultAction,
    code,
    msg,
    id,
    beforeStatus,
    afterStatus,
    requestId,
    summary: { id, action: resultAction, beforeStatus, afterStatus, requestId },
    record,
    records: record === null ? [] : [record],
  }
}

function createOutput(overrides = {}) {
  const output = {
    schema: OUTPUT_SCHEMA,
    render: typeof overrides.render === 'function' ? overrides.render : renderResult,
  }
  if (typeof overrides.presentationMeta === 'function') {
    output.presentationMeta = overrides.presentationMeta
  }
  return output
}

function workOrderActionOutput(action) {
  return {
    render: (args, value) => renderWorkOrderActionResult(action, value, args),
    presentationMeta: (args, value) => workOrderActionPresentationMeta(action, args, value),
  }
}

function readOnlyTool(name, description, parameters, run, output = undefined) {
  return {
    name,
    description,
    parameters,
    output: createOutput(output),
    host: 'independent',
    isConcurrencySafe: () => true,
    presentCall: () => ({ card: 'generic', title: name, kind: 'read' }),
    async execute(args, exec) {
      try {
        return await run(args, { signal: exec?.signal })
      } catch {
        return { code: 500, msg: '请求处理失败，请稍后重试' }
      }
    },
  }
}

function writeTool(name, description, parameters, run, kind = 'execute', output = undefined) {
  return {
    name,
    description,
    parameters,
    output: createOutput(output),
    host: 'independent',
    isConcurrencySafe: () => false,
    presentCall: () => ({ card: 'generic', title: name, kind }),
    async execute(args, exec) {
      try {
        return await run(args, { signal: exec?.signal })
      } catch {
        return { code: 500, msg: '请求处理失败，请稍后重试' }
      }
    },
  }
}

const PAGINATION = {
  pageNo: {
    type: 'integer',
    description: '页码，正整数，从 1 开始（必填）。',
  },
  pageSize: {
    type: 'integer',
    description: '每页条数，正整数，插件上限为 1000（必填）。',
  },
}

/**
 * Build tool definitions with their own closures over the shared service.
 * Every expected failure (validation, not signed in, expiry, rate limit,
 * transport, malformed platform reply) returns { code, msg } instead of throwing.
 */
export function createToolDefinitions(service) {
  return [
    readOnlyTool(
      'deviceInfoFindPage',
      '只读：分页查询维保平台设备（POST /dev/deviceInfo/findPage），不会新增、修改或删除设备。'
        + 'pageNo、pageSize 必填；可选按设备状态（0 离线/1 在线/2 断线）、启停（0 启用/1 停用）、'
        + '产品/项目/网关、设备名称、IMEI、游离或项目设备筛选。'
        + '成功返回 code=200，data 为分页对象：{ records, total, size, current, pages }。'
        + 'records[] 常用字段：id、deviceShowName、deviceName、deviceStatus、projectName、boxName、'
        + 'lastOnlineTime、isStop、productId、customType、companyName、createTime、updateTime 等。'
        + '失败时返回可读的 code/msg（例如 20202 登录失效、22002 登录频繁）；不会抛出未处理异常。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['pageNo', 'pageSize'],
        properties: {
          ...PAGINATION,
          deviceStatus: {
            type: 'integer',
            enum: [0, 1, 2],
            description: '设备状态：0 离线、1 在线、2 断线。',
          },
          isStop: {
            type: 'integer',
            enum: [0, 1],
            description: '启停状态：0 启用、1 停用。',
          },
          productId: {
            type: 'integer',
            description: '所属产品 ID。',
          },
          projectId: {
            type: 'integer',
            description: '所属项目 ID。',
          },
          boxId: {
            type: 'integer',
            description: '关联网关 ID；不传查询全部设备，传则只查询该网关关联的设备。',
          },
          deviceName: {
            type: 'string',
            description: '设备名称筛选。',
          },
          deviceImei: {
            type: 'string',
            description: '设备 IMEI 筛选。',
          },
          isProjectType: {
            type: 'integer',
            enum: [0, 1],
            description: '设备归属：0 游离设备、1 项目设备。',
          },
        },
      },
      (args, options) => service.deviceInfoFindPage(args, options),
    ),

    readOnlyTool(
      'deviceInfoFindNum',
      '只读：查询维保平台设备数量统计（POST /dev/deviceInfo/findNum）。无分页参数，请求体全部字段可选。'
        + '成功返回 code=200，data={ totalNum, onlineNum, activeNum }，分别是设备总数、在线设备数、激活设备数。'
        + '可按产品、设备状态（0 离线/1 在线/2 断线）、启停、设备名称、IMEI、游离/项目、项目、网关筛选。'
        + '注意：本接口 OpenAPI 把 productId、projectId、boxId 定义为字符串。'
        + '失败返回可读 code/msg，不抛未处理异常。',
      {
        type: 'object',
        additionalProperties: false,
        properties: {
          productId: { type: 'string', description: '所属产品 id（接口定义为字符串）。' },
          deviceStatus: {
            type: 'integer',
            enum: [0, 1, 2],
            description: '设备状态：0 离线、1 在线、2 断线。',
          },
          isStop: {
            type: 'integer',
            enum: [0, 1],
            description: '启停状态：0 启用、1 停用。',
          },
          deviceName: { type: 'string', description: '设备名称。' },
          deviceImei: { type: 'string', description: '设备 IMEI。' },
          isProjectType: {
            type: 'integer',
            enum: [0, 1],
            description: '设备归属：0 游离设备、1 项目设备。',
          },
          projectId: { type: 'string', description: '所属项目 id（接口定义为字符串）。' },
          boxId: { type: 'string', description: '关联网关 id（接口定义为字符串）。' },
        },
      },
      (args, options) => service.deviceInfoFindNum(args, options),
    ),

    readOnlyTool(
      'deviceInfoFindDeviceList',
      '只读：查询维保平台网关设备列表（GET /dev/deviceInfo/findDeviceList），无分页。'
        + '可选 query 参数 projectId（整数）按项目过滤。'
        + '成功返回 code=200，data 为数组，每项 { id, deviceName, projectName, deviceStatus, nodeType }。'
        + '失败返回可读 code/msg，不抛未处理异常。',
      {
        type: 'object',
        additionalProperties: false,
        properties: {
          projectId: { type: 'integer', description: '项目 id，可选；不传查询全部网关设备。' },
        },
      },
      (args, options) => service.deviceInfoFindDeviceList(args, options),
    ),

    readOnlyTool(
      'sysUserFindPrincipalList',
      '只读：查询可指派为维保工单负责人的用户列表（GET /system/user/findPrincipalList）。无请求参数。'
        + '成功返回 code=200，data 为用户数组（不是单个对象），每项 { userId, userName }。'
        + '失败返回可读 code/msg，不抛未处理异常。',
      {
        type: 'object',
        additionalProperties: false,
        properties: {},
      },
      (args, options) => service.sysUserFindPrincipalList(args, options),
    ),

    readOnlyTool(
      'alarmRegionFindTree',
      '只读：查询维保平台报警区域树（GET /alarm/alarmRegion/findTree）。该接口未定义可确认的筛选参数，本工具不接受参数。'
        + '成功返回 code=200，data 为树节点数组；每个节点可含 id、alarmRegionName、parentId、'
        + 'companyId、companyName、departmentId、departmentName、children（递归子节点数组）、createTime。'
        + '失败返回可读 code/msg，不抛未处理异常。',
      {
        type: 'object',
        additionalProperties: false,
        properties: {},
      },
      (args, options) => service.alarmRegionFindTree(args, options),
    ),

    readOnlyTool(
      'mcWorkOrderFindPage',
      '只读：分页查询维保平台工单（POST /mc/mcWorkOrder/findPage），不会接单、处理、完成、放弃或关闭工单。'
        + 'pageNo、pageSize 必填；可选 queryType（0 我负责/1 我创建）、起止时间、工单号或项目名、'
        + 'woType（0 定时/1 变量/2 手动/3 报警/4 报修）、woStatus（0 待处理/1 待接单/2 处理中/3 已完成/4 已放弃）。'
        + '成功返回 code=200，data 为分页对象 { records, total, size, current, pages }；records[] 常用字段：'
        + 'id（工单号）、projectName、woType、createName、createTime、woStatus、principal、urgencyDegree、'
        + 'description、dealCode、deviceId、deviceShowName。完整分组数据通过 presentationMeta 的 summary/groups/records 随工具结果保存，供客户端 tool.call.toolview 与 turnTail 工单卡片渲染；模型上下文只接收总数、分页与各状态条数的精简摘要，不要生成或复述整张工单表格。'
        + '若客户端未显示交互卡片，需如实说明并提示用户打开“维保平台”面板。失败返回可读 code/msg，不抛未处理异常。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['pageNo', 'pageSize'],
        properties: {
          ...PAGINATION,
          queryType: {
            type: 'integer',
            enum: [0, 1],
            description: '查询范围：0 我负责、1 我创建。',
          },
          startTime: { type: 'string', description: '开始时间筛选。' },
          endTime: { type: 'string', description: '结束时间筛选。' },
          woIdOrProjectName: { type: 'string', description: '工单号或项目名称。' },
          woType: {
            type: 'integer',
            enum: [0, 1, 2, 3, 4],
            description: '工单类型：0 定时、1 变量、2 手动、3 报警、4 报修。',
          },
          woStatus: {
            type: 'integer',
            enum: [0, 1, 2, 3, 4],
            description: '工单状态：0 待处理、1 待接单、2 处理中、3 已完成、4 已放弃。',
          },
        },
      },
      (args, options) => service.mcWorkOrderFindPage(args, options),
      {
        render: renderWorkOrderFindPage,
        presentationMeta: workOrderFindPagePresentationMeta,
      },
    ),

    readOnlyTool(
      'mcWorkOrderGetDetail',
      '只读：根据工单号查询工单详情（GET /mc/mcWorkOrder/getDetail），不会修改工单。id 必填。'
        + '成功返回 code=200，data 含 id、projectName、woType、createName、createTime、woStatus、principal、'
        + 'urgencyDegree、description、lastDealProcessDescription 等字段。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['id'],
        properties: {
          id: { type: 'string', description: '工单号（工单 id）。' },
        },
      },
      (args, options) => service.mcWorkOrderGetDetail(args, options),
      {
        render: renderWorkOrderGetDetail,
        presentationMeta: workOrderGetDetailPresentationMeta,
      },
    ),

    readOnlyTool(
      'mcWorkOrderFindDealProcessList',
      '只读：查询工单关联的处理记录（GET /mc/mcWorkOrder/findDealProcessList）。woId 必填；'
        + 'type 可选：不传查全部，传 0 查询 10 条。成功返回记录数组，含 dealTime、dealPersonName、'
        + 'dealNode（0 报修/1 派单/2 接单/3 处理/4 完成/5 放弃）、description、picList。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['woId'],
        properties: {
          woId: { type: 'string', description: '工单 id。' },
          type: { type: 'integer', description: '可选：不传查全部，传 0 查询 10 条。' },
        },
      },
      (args, options) => service.mcWorkOrderFindDealProcessList(args, options),
    ),

    readOnlyTool(
      'mcWorkOrderFindProcessList',
      '只读：查询工单关联的流程节点（GET /mc/mcWorkOrder/findProcessList）。id 必填。'
        + '成功返回流程节点数组，含 dealTime、dealPersonName、dealNode（1 派单/2 接单/3 处理/4 完成/5 放弃）、description。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['id'],
        properties: {
          id: { type: 'string', description: '工单 id。' },
        },
      },
      (args, options) => service.mcWorkOrderFindProcessList(args, options),
    ),

    readOnlyTool(
      'mcWorkOrderFindWoMountList',
      '只读：查询工单关联的配件列表（GET /mc/mcWorkOrder/findWoMountList）。woId 必填。'
        + '成功返回配件数组，含 mountingsNo、mountingsName、mountingsType、unit、price、priceUnit、brand、'
        + 'mountNum、mountStatus（0 保养/1 更换）、mountTotal。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['woId'],
        properties: {
          woId: { type: 'string', description: '工单 id。' },
        },
      },
      (args, options) => service.mcWorkOrderFindWoMountList(args, options),
    ),

    writeTool(
      'mcWorkOrderUpdateReceive',
      '写操作：接单（GET /mc/mcWorkOrder/updateReceive），仅允许 woStatus=1（待接单）且已登录时执行。'
        + 'id 必填（工单号）。成功后服务端会回查 getDetail，返回 code=200、data.workOrder（最新工单详情）、'
        + 'data.beforeStatus、data.afterStatus、data.requestId 与本地审计信息；失败返回可读 code/msg（20202 表示登录失效）。'
        + '不会自动重放，不会修改其他工单。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['id'],
        properties: {
          id: { type: 'string', description: '工单号（工单 id）。' },
        },
      },
      (args, options) => service.mcWorkOrderUpdateReceive(args, options),
      'execute',
      workOrderActionOutput('receive'),
    ),

    writeTool(
      'mcWorkOrderUpdateGiveUp',
      '重点写操作：放弃工单（GET /mc/mcWorkOrder/updateGiveUp），仅允许 woStatus=0/1/2 且已登录时执行。'
        + 'id 必填（工单号），confirmed 必须为 true（表示用户已完成二次确认并明确同意放弃）；'
        + 'Host 会拒绝未确认请求且不调用平台。成功后服务端回查 getDetail 返回最新 data.workOrder/状态与审计信息。'
        + '该操作不可自动重放；失败返回可读 code/msg（20202 表示登录失效）。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'confirmed'],
        properties: {
          id: { type: 'string', description: '工单号（工单 id）。' },
          confirmed: {
            type: 'boolean',
            description: '必须为 true，表示用户已确认放弃该工单；未确认或为 false 时 Host 拒绝执行。',
          },
        },
      },
      (args, options) => service.mcWorkOrderUpdateGiveUp(args, options),
      'delete',
      workOrderActionOutput('giveUp'),
    ),

    writeTool(
      'mcWorkOrderUpdateDeal',
      '写操作：处理工单（POST /mc/mcWorkOrder/updateDeal），仅允许 woStatus=0（待处理）或 2（处理中）且已登录时执行。'
        + 'id、upLoadCode 必填；upLoadCode：0 上传图片、1 不上传；description 可选（处理结果描述）；'
        + 'mountList 可选（关联配件数组，元素 { mountId, mountNum, mountStatus(0保养/1更换), mountTotal }）。'
        + '成功后服务端回查 getDetail 返回最新 data.workOrder/状态、data.platformData（流程 id）与审计信息；'
        + '失败返回可读 code/msg（20202 表示登录失效）。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'upLoadCode'],
        properties: {
          id: { type: 'string', description: '工单号（工单 id）。' },
          upLoadCode: {
            type: 'integer',
            enum: [0, 1],
            description: '是否上传图片：0 上传图片、1 不上传。',
          },
          description: { type: 'string', description: '处理结果描述（可选）。' },
          mountList: {
            type: 'array',
            description: '关联配件列表（可选）。',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['mountId', 'mountNum', 'mountStatus', 'mountTotal'],
              properties: {
                mountId: { type: 'integer', description: '配件 id。' },
                mountNum: { type: 'integer', description: '配件数量。' },
                mountStatus: { type: 'integer', enum: [0, 1], description: '配件状态：0 保养、1 更换。' },
                mountTotal: { type: 'number', description: '小计。' },
              },
            },
          },
        },
      },
      (args, options) => service.mcWorkOrderUpdateDeal(args, options),
      'execute',
      workOrderActionOutput('deal'),
    ),

    writeTool(
      'mcWorkOrderUpdateFinish',
      '写操作：完成工单（GET /mc/mcWorkOrder/updateFinish），仅允许 woStatus=2（处理中）且已登录时执行。'
        + 'id 必填（工单号）。成功后服务端回查 getDetail 返回最新 data.workOrder/状态与审计信息；'
        + '失败返回可读 code/msg（20202 表示登录失效）。不会自动重放。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['id'],
        properties: {
          id: { type: 'string', description: '工单号（工单 id）。' },
        },
      },
      (args, options) => service.mcWorkOrderUpdateFinish(args, options),
      'execute',
      workOrderActionOutput('finish'),
    ),

    readOnlyTool(
      'mcPlanFindPage',
      '只读：分页查询维保计划（POST /mc/mcPlan/findPage），不会新增、修改、删除或关闭计划。'
        + 'pageNo、pageSize 必填；可选 planStatus（0 待执行/1 执行中/2 已完成/3 已关闭）、起止时间、'
        + '计划编号或负责人 idOrPrincipal、计划主键 id。成功返回分页对象；失败返回可读 code/msg。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['pageNo', 'pageSize'],
        properties: {
          ...PAGINATION,
          planStatus: {
            type: 'integer',
            enum: [0, 1, 2, 3],
            description: '计划进度：0 待执行、1 执行中、2 已完成、3 已关闭。',
          },
          startTime: { type: 'string', description: '开始时间筛选。' },
          endTime: { type: 'string', description: '结束时间筛选。' },
          idOrPrincipal: { type: 'string', description: '计划编号或负责人。' },
          id: { type: 'string', description: '计划编号。' },
        },
      },
      (args, options) => service.mcPlanFindPage(args, options),
    ),

    readOnlyTool(
      'mcPlanGetDetail',
      '只读：查询维保计划详情（GET /mc/mcPlan/getDetail）。id 必填；triggerType 可选（0 变量/1 时间/2 报警）。'
        + '成功返回 principal、firstTime、varName、triggerIntervalUnit、triggerInterval、description、'
        + 'advanceNoticeTimeUnit、triggerType、alarmName、urgencyDegree、triggerPeriod、startTime、endTime 等字段。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['id'],
        properties: {
          id: { type: 'string', description: '计划编号。' },
          triggerType: { type: 'string', enum: ['0', '1', '2'], description: '触发类型：0 变量、1 时间、2 报警。' },
        },
      },
      (args, options) => service.mcPlanGetDetail(args, options),
    ),

    readOnlyTool(
      'alarmConfigFindPage',
      '只读：分页查询报警点位配置（POST /alarm/alarmConfig/findPage），不会新增、修改、删除或导入配置。'
        + 'pageNo、pageSize 必填；可选 alarmLevel（0 高级/1 中级/2 低级）、alarmType、alarmRegionId、'
        + 'deviceId、hasPushPerson（0 无/1 有）。成功返回分页对象，记录含设备、数据点、阈值数组、推送人、报警死区等。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['pageNo', 'pageSize'],
        properties: {
          ...PAGINATION,
          alarmLevel: {
            type: 'integer',
            enum: [0, 1, 2],
            description: '报警级别：0 高级、1 中级、2 低级。',
          },
          alarmType: { type: 'string', description: '报警类别（alarmTypeCode 对应的值）。' },
          alarmRegionId: { type: 'integer', description: '报警区域 id。' },
          deviceId: { type: 'integer', description: '设备 id。' },
          hasPushPerson: {
            type: 'integer',
            enum: [0, 1],
            description: '有无推送人：0 无、1 有。',
          },
        },
      },
      (args, options) => service.alarmConfigFindPage(args, options),
    ),

    readOnlyTool(
      'alarmRecordFindPage',
      '只读：分页查询报警历史记录（POST /alarm/alarmRecord/findPage），不会确认真假报警或修改记录。'
        + 'pageNo、pageSize 必填；可选 alarmLevel（0 高级/1 中级/2 低级/3 断线）、alarmType、alarmRegionId、'
        + 'alarmStatus（0 未处理/1 已处理）、起止时间、boxId、deviceName、记录 id。'
        + '成功返回分页对象；失败返回可读 code/msg。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['pageNo', 'pageSize'],
        properties: {
          ...PAGINATION,
          alarmLevel: {
            type: 'integer',
            enum: [0, 1, 2, 3],
            description: '报警级别：0 高级、1 中级、2 低级、3 断线。',
          },
          alarmType: { type: 'string', description: '报警类别（alarmTypeCode 对应的值）。' },
          alarmRegionId: { type: 'integer', description: '报警区域 id。' },
          alarmStatus: {
            type: 'integer',
            enum: [0, 1],
            description: '报警状态：0 未处理、1 已处理。',
          },
          startTime: { type: 'string', description: '开始时间。' },
          endTime: { type: 'string', description: '结束时间。' },
          boxId: { type: 'integer', description: '网关 id。' },
          deviceName: { type: 'string', description: '设备名称。' },
          id: { type: 'integer', description: '报警记录 id。' },
        },
      },
      (args, options) => service.alarmRecordFindPage(args, options),
    ),

    readOnlyTool(
      'alarmRecordFindAlarmTrend',
      '只读：查询报警趋势分析（POST /alarm/alarmRecord/findAlarmTrend）。startTime、endTime 必填。'
        + '平台响应以实际返回为准（分页/趋势数据）。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['startTime', 'endTime'],
        properties: {
          startTime: { type: 'string', description: '开始时间。' },
          endTime: { type: 'string', description: '结束时间。' },
        },
      },
      (args, options) => service.alarmRecordFindAlarmTrend(args, options),
    ),

    readOnlyTool(
      'alarmRecordFindNumGroupByAlarmType',
      '只读：查询报警类别 Top15 统计（POST /alarm/alarmRecord/findNumGroupByAlarmType）。'
        + 'startTime、endTime 必填；alarmRegionId 可选。成功返回 data.xAxis、data.series、data.records 等平台字段。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['startTime', 'endTime'],
        properties: {
          startTime: { type: 'string', description: '开始时间。' },
          endTime: { type: 'string', description: '结束时间。' },
          alarmRegionId: { type: 'integer', description: '报警区域 id（可选）。' },
        },
      },
      (args, options) => service.alarmRecordFindNumGroupByAlarmType(args, options),
    ),

    readOnlyTool(
      'alarmRecordFindNumGroupByAlarmDevice',
      '只读：查询报警设备 Top15 统计（POST /alarm/alarmRecord/findNumGroupByAlarmDevice）。'
        + 'startTime、endTime 必填。成功返回 data.xAxis、data.series、data.records 等平台字段。',
      {
        type: 'object',
        additionalProperties: false,
        required: ['startTime', 'endTime'],
        properties: {
          startTime: { type: 'string', description: '开始时间。' },
          endTime: { type: 'string', description: '结束时间。' },
        },
      },
      (args, options) => service.alarmRecordFindNumGroupByAlarmDevice(args, options),
    ),
  ]
}

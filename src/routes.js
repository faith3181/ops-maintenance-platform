/** Authenticated same-origin JSON bridge between the Client panel and the Host service. */

export const API_PREFIX = '/maintenance-platform/api'
export const WORKORDER_ACTION_PATH = '/ops-maintenance/workorder/action'

const MAX_BODY_BYTES = 16 * 1024
const MAX_ACTION_BODY_BYTES = 64 * 1024

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.writableEnded || res.destroyed) return
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'Pragma': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  })
  res.end(body)
}

async function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  const contentType = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (contentType !== 'application/json') {
    throw new HttpError(415, '请求体必须使用 application/json')
  }
  const declaredLength = Number(req.headers['content-length'])
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new HttpError(413, '请求体过大')
  }
  const chunks = []
  let total = 0
  try {
    for await (const chunk of req) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      total += bytes.length
      if (total > maxBytes) throw new HttpError(413, '请求体过大')
      chunks.push(bytes)
    }
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, '读取请求体失败')
  }
  if (total === 0) return {}
  let parsed
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, '请求体不是有效的 JSON')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, '请求体必须为 JSON 对象')
  }
  return parsed
}

function queryOptionalInteger(search, key, { min, max, allowed } = {}) {
  const raw = search.get(key)
  if (raw === null) return undefined
  const trimmed = raw.trim()
  if (trimmed === '') return undefined
  if (!/^-?\d+$/.test(trimmed)) throw new HttpError(400, `${key} 必须为整数`)
  const value = Number(trimmed)
  if (!Number.isSafeInteger(value)) throw new HttpError(400, `${key} 超出整数范围`)
  if (min !== undefined && value < min) throw new HttpError(400, `${key} 不能小于 ${min}`)
  if (max !== undefined && value > max) throw new HttpError(400, `${key} 不能大于 ${max}`)
  if (allowed !== undefined && !allowed.includes(value)) {
    throw new HttpError(400, `${key} 只能为 ${allowed.join('、')}`)
  }
  return value
}

function queryInteger(search, key, fallback) {
  const value = queryOptionalInteger(search, key)
  return value === undefined ? fallback : value
}

function queryText(search, key) {
  const raw = search.get(key)
  if (raw === null) return undefined
  const trimmed = raw.trim()
  return trimmed === '' ? undefined : trimmed
}

function requireQueryText(search, key) {
  const value = queryText(search, key)
  if (value === undefined) throw new HttpError(400, `${key} 不能为空`)
  return value
}

function workOrderArgs(search) {
  const args = {
    pageNo: queryInteger(search, 'pageNo', 1),
    pageSize: queryInteger(search, 'pageSize', 10),
  }
  const integerFilters = ['queryType', 'woType', 'woStatus']
  for (const key of integerFilters) {
    const value = queryOptionalInteger(search, key)
    if (value !== undefined) args[key] = value
  }
  for (const key of ['startTime', 'endTime', 'woIdOrProjectName']) {
    const value = queryText(search, key)
    if (value !== undefined) args[key] = value
  }
  return args
}

function planArgs(search) {
  const args = {
    pageNo: queryInteger(search, 'pageNo', 1),
    pageSize: queryInteger(search, 'pageSize', 10),
  }
  const planStatus = queryOptionalInteger(search, 'planStatus', { allowed: [0, 1, 2, 3] })
  if (planStatus !== undefined) args.planStatus = planStatus
  for (const key of ['startTime', 'endTime', 'idOrPrincipal', 'id']) {
    const value = queryText(search, key)
    if (value !== undefined) args[key] = value
  }
  return args
}

function alarmConfigArgs(search) {
  const args = {
    pageNo: queryInteger(search, 'pageNo', 1),
    pageSize: queryInteger(search, 'pageSize', 10),
  }
  const alarmLevel = queryOptionalInteger(search, 'alarmLevel', { allowed: [0, 1, 2] })
  if (alarmLevel !== undefined) args.alarmLevel = alarmLevel
  for (const key of ['alarmRegionId', 'deviceId']) {
    const value = queryOptionalInteger(search, key, { min: 0 })
    if (value !== undefined) args[key] = value
  }
  const hasPushPerson = queryOptionalInteger(search, 'hasPushPerson', { allowed: [0, 1] })
  if (hasPushPerson !== undefined) args.hasPushPerson = hasPushPerson
  const alarmType = queryText(search, 'alarmType')
  if (alarmType !== undefined) args.alarmType = alarmType
  return args
}

function alarmRecordArgs(search) {
  const args = {
    pageNo: queryInteger(search, 'pageNo', 1),
    pageSize: queryInteger(search, 'pageSize', 10),
  }
  const alarmLevel = queryOptionalInteger(search, 'alarmLevel', { allowed: [0, 1, 2, 3] })
  if (alarmLevel !== undefined) args.alarmLevel = alarmLevel
  const alarmStatus = queryOptionalInteger(search, 'alarmStatus', { allowed: [0, 1] })
  if (alarmStatus !== undefined) args.alarmStatus = alarmStatus
  for (const key of ['alarmRegionId', 'boxId', 'id']) {
    const value = queryOptionalInteger(search, key, { min: 0 })
    if (value !== undefined) args[key] = value
  }
  for (const key of ['alarmType', 'deviceName', 'startTime', 'endTime']) {
    const value = queryText(search, key)
    if (value !== undefined) args[key] = value
  }
  return args
}

/**
 * @param {import('./service.js').MaintenanceService} service
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>}
 */
export function createApiHandler(service) {
  return async function handle(req, res) {
    try {
      const url = new URL(req.url ?? '/', 'http://dsh.invalid')
      if (!url.pathname.startsWith(API_PREFIX)) {
        sendJson(res, 404, { code: 404, msg: '未找到接口' })
        return
      }
      const route = url.pathname.slice(API_PREFIX.length) || '/'
      const search = url.searchParams

      if (req.method === 'GET') {
        if (route === '/state') {
          sendJson(res, 200, { code: 200, msg: 'success', data: service.getPublicState() })
          return
        }
        if (route === '/devices') {
          const args = {
            pageNo: queryInteger(search, 'pageNo', 1),
            pageSize: queryInteger(search, 'pageSize', 10),
          }
          const deviceName = queryText(search, 'deviceName')
          if (deviceName !== undefined) args.deviceName = deviceName
          const statusRaw = search.get('deviceStatus')
          if (statusRaw !== null && statusRaw !== '') args.deviceStatus = queryInteger(search, 'deviceStatus')
          const stats = await service.deviceInfoFindNum({})
          if (stats.code !== 200) {
            sendJson(res, 200, stats)
            return
          }
          const page = await service.deviceInfoFindPage(args)
          if (page.code !== 200) {
            sendJson(res, 200, page)
            return
          }
          sendJson(res, 200, {
            code: 200,
            msg: 'success',
            data: { stats: stats.data, page: page.data },
          })
          return
        }
        if (route === '/workorders') {
          sendJson(res, 200, await service.mcWorkOrderFindPage(workOrderArgs(search)))
          return
        }
        if (route === '/workorders/detail') {
          sendJson(res, 200, await service.mcWorkOrderGetDetail({ id: requireQueryText(search, 'id') }))
          return
        }
        if (route === '/workorders/deal-process') {
          const args = { woId: requireQueryText(search, 'woId') }
          const type = queryOptionalInteger(search, 'type', { min: 0 })
          if (type !== undefined) args.type = type
          sendJson(res, 200, await service.mcWorkOrderFindDealProcessList(args))
          return
        }
        if (route === '/workorders/process') {
          sendJson(res, 200, await service.mcWorkOrderFindProcessList({ id: requireQueryText(search, 'id') }))
          return
        }
        if (route === '/workorders/mounts') {
          sendJson(res, 200, await service.mcWorkOrderFindWoMountList({ woId: requireQueryText(search, 'woId') }))
          return
        }
        if (route === '/plans') {
          sendJson(res, 200, await service.mcPlanFindPage(planArgs(search)))
          return
        }
        if (route === '/plans/detail') {
          const args = { id: requireQueryText(search, 'id') }
          const triggerType = queryText(search, 'triggerType')
          if (triggerType !== undefined) args.triggerType = triggerType
          sendJson(res, 200, await service.mcPlanGetDetail(args))
          return
        }
        if (route === '/alarm-regions') {
          sendJson(res, 200, await service.alarmRegionFindTree({}))
          return
        }
        if (route === '/alarms/configs') {
          sendJson(res, 200, await service.alarmConfigFindPage(alarmConfigArgs(search)))
          return
        }
        if (route === '/alarms/records') {
          sendJson(res, 200, await service.alarmRecordFindPage(alarmRecordArgs(search)))
          return
        }
        if (route === '/alarms/trend') {
          sendJson(res, 200, await service.alarmRecordFindAlarmTrend({
            startTime: requireQueryText(search, 'startTime'),
            endTime: requireQueryText(search, 'endTime'),
          }))
          return
        }
        if (route === '/alarms/type-top15') {
          const args = {
            startTime: requireQueryText(search, 'startTime'),
            endTime: requireQueryText(search, 'endTime'),
          }
          const alarmRegionId = queryOptionalInteger(search, 'alarmRegionId', { min: 0 })
          if (alarmRegionId !== undefined) args.alarmRegionId = alarmRegionId
          sendJson(res, 200, await service.alarmRecordFindNumGroupByAlarmType(args))
          return
        }
        if (route === '/alarms/device-top15') {
          sendJson(res, 200, await service.alarmRecordFindNumGroupByAlarmDevice({
            startTime: requireQueryText(search, 'startTime'),
            endTime: requireQueryText(search, 'endTime'),
          }))
          return
        }
        if (route === '/alarms/notifications') {
          sendJson(res, 200, await service.findUnhandledPushAlarms())
          return
        }
        sendJson(res, 404, { code: 404, msg: '未找到接口' })
        return
      }

      if (req.method !== 'POST') {
        sendJson(res, 405, { code: 405, msg: '仅支持 GET 或 POST' }, { Allow: 'GET, POST' })
        return
      }
      if (req.headers['sec-fetch-site'] === 'cross-site') {
        throw new HttpError(403, '拒绝跨站请求')
      }
      if (route === '/config') {
        const body = await readJsonBody(req)
        sendJson(res, 200, await service.saveBaseUrl(body.baseUrl))
        return
      }
      if (route === '/notification-config') {
        const body = await readJsonBody(req)
        sendJson(res, 200, await service.saveNotificationSettings(body))
        return
      }
      if (route === '/login') {
        const body = await readJsonBody(req)
        const result = await service.login(body.account, body.password)
        sendJson(res, 200, result)
        return
      }
      if (route === '/logout') {
        await readJsonBody(req)
        sendJson(res, 200, await service.logout())
        return
      }
      if (route === '/test') {
        await readJsonBody(req)
        sendJson(res, 200, await service.testConnection())
        return
      }
      sendJson(res, 404, { code: 404, msg: '未找到接口' })
    } catch (error) {
      if (error instanceof HttpError) {
        sendJson(res, error.status, { code: error.status, msg: error.message })
        return
      }
      // Never include error objects here: transport or validation details can
      // contain request context, and this bridge must stay free of secrets.
      sendJson(res, 500, { code: 500, msg: '本地服务处理失败，请稍后再试' })
    }
  }
}

/**
 * Same-origin authenticated Host RPC for work-order card actions.
 * The service validates login state, current woStatus, confirmation, writes
 * through the platform API, reads the latest detail back, and audits locally.
 * @param {import('./service.js').MaintenanceService} service
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>}
 */
export function createWorkOrderActionHandler(service) {
  return async function handle(req, res) {
    try {
      const url = new URL(req.url ?? '/', 'http://dsh.invalid')
      if (url.pathname !== WORKORDER_ACTION_PATH) {
        sendJson(res, 404, { code: 404, msg: '未找到接口' })
        return
      }
      if (req.method !== 'POST') {
        sendJson(res, 405, { code: 405, msg: '仅支持 POST' }, { Allow: 'POST' })
        return
      }
      if (req.headers['sec-fetch-site'] === 'cross-site') {
        throw new HttpError(403, '拒绝跨站请求')
      }
      const body = await readJsonBody(req, MAX_ACTION_BODY_BYTES)
      const result = await service.executeWorkOrderAction(body)
      sendJson(res, 200, result)
    } catch (error) {
      if (error instanceof HttpError) {
        sendJson(res, error.status, { code: error.status, msg: error.message })
        return
      }
      // Never include error objects here: transport or validation details can
      // contain request context, and this bridge must stay free of secrets.
      sendJson(res, 500, { code: 500, msg: '本地服务处理失败，请稍后再试' })
    }
  }
}

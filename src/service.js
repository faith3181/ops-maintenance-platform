/**
 * Maintenance platform access for the Host half of the bundle.
 *
 * Login material persists through ctx.credentials records; work-order action
 * audit records are append-only local JSONL lines containing no secrets.
 * Secrets are never put in plugin configuration, returned to the browser, or
 * written to diagnostics.
 */

import { randomUUID } from 'node:crypto'
import { appendFile, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const DEFAULT_BASE_URL = 'http://api.v1.cxon-iot.cn/api/v1/chsSystem'
export const CREDENTIAL_KEY = 'dsh-ping-bundle/maintenance-session'
export const DEFAULT_NOTIFICATION_INTERVAL_SEC = 60
export const MIN_NOTIFICATION_INTERVAL_SEC = 15
export const MAX_NOTIFICATION_INTERVAL_SEC = 3600

const DEFAULT_TIMEOUT_MS = 15_000
const MAX_PAGE_SIZE = 1_000
const MAX_FILE_BYTES = 100 * 1024 * 1024
const MAX_MOUNT_LIST_ITEMS = 100
const PROCESSED_REQUEST_TTL_MS = 5 * 60 * 1000

export const WORK_ORDER_ACTION_RULES = Object.freeze({
  receive: Object.freeze({
    label: '接单',
    allowedStatuses: Object.freeze([1]),
    method: 'GET',
    path: '/mc/mcWorkOrder/updateReceive',
    booleanResult: true,
  }),
  deal: Object.freeze({
    label: '处理',
    allowedStatuses: Object.freeze([0, 2]),
    method: 'POST',
    path: '/mc/mcWorkOrder/updateDeal',
    booleanResult: false,
  }),
  finish: Object.freeze({
    label: '完成',
    allowedStatuses: Object.freeze([2]),
    method: 'GET',
    path: '/mc/mcWorkOrder/updateFinish',
    booleanResult: true,
  }),
  giveUp: Object.freeze({
    label: '放弃',
    allowedStatuses: Object.freeze([0, 1, 2]),
    method: 'GET',
    path: '/mc/mcWorkOrder/updateGiveUp',
    booleanResult: true,
    confirmed: true,
  }),
})

const WORK_ORDER_STATUS_LABELS = Object.freeze({
  0: '待处理',
  1: '待接单',
  2: '处理中',
  3: '已完成',
  4: '已放弃',
})

function workOrderStatusLabel(status) {
  return WORK_ORDER_STATUS_LABELS[status] ?? `未知状态（${String(status)}）`
}

function normalizeWorkOrderAction(raw) {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (trimmed === '') return undefined
  if (Object.hasOwn(WORK_ORDER_ACTION_RULES, trimmed)) return trimmed
  const lower = trimmed.toLowerCase()
  if (lower === 'giveup') return 'giveUp'
  if (Object.hasOwn(WORK_ORDER_ACTION_RULES, lower)) return lower
  return undefined
}

function defaultAuditPath() {
  const configured = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  const home = configured !== '' ? configured : join(homedir(), '.dsh')
  return join(home, 'storages', 'ops-maintenance-platform', 'workorder-audit.jsonl')
}

class InputError extends Error {}

function failure(code, msg) {
  return { code, msg }
}

/**
 * Derive the chsFileupload service base URL from the configured business
 * base URL. The documented default ends in /chsSystem; custom deployments
 * keep the same sibling-path convention.
 */
export function fileBaseUrlFrom(baseUrl) {
  const parsed = new URL(baseUrl)
  const path = parsed.pathname.replace(/\/+$/, '')
  if (path.endsWith('/chsSystem')) {
    parsed.pathname = `${path.slice(0, -'/chsSystem'.length)}/chsFileupload`
  } else {
    const slash = path.lastIndexOf('/')
    parsed.pathname = `${slash >= 0 ? path.slice(0, slash) : ''}/chsFileupload`
  }
  return parsed.toString().replace(/\/+$/, '')
}

function parseContentDispositionFilename(value) {
  if (typeof value !== 'string' || value === '') return undefined
  const extended = /filename\*\s*=\s*([^']*)'[^']*'([^;]+)/i.exec(value)
  if (extended !== null) {
    try {
      return decodeURIComponent(extended[2].trim().replace(/^"|"$/g, ''))
    } catch {
      return extended[2].trim().replace(/^"|"$/g, '')
    }
  }
  const plain = /filename\s*=\s*(?:"([^"]+)"|([^;]+))/i.exec(value)
  return plain === null ? undefined : (plain[1] ?? plain[2]).trim()
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Accept only an absolute HTTP(S) base URL with no embedded credentials,
 * query, or fragment. Redirects are refused by the transport so credentials
 * are never forwarded to a location supplied by the platform response.
 */
export function normalizeBaseUrl(raw) {
  if (typeof raw !== 'string') throw new InputError('baseUrl 必须为字符串')
  const trimmed = raw.trim()
  if (trimmed === '') throw new InputError('Base URL 不能为空')
  if (trimmed.length > 2048) throw new InputError('Base URL 过长')
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new InputError('Base URL 不是有效的绝对地址')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new InputError('Base URL 仅支持 http:// 或 https://')
  }
  if (parsed.username !== '' || parsed.password !== '') {
    throw new InputError('Base URL 不能包含账号或密码')
  }
  if (parsed.search !== '' || parsed.hash !== '') {
    throw new InputError('Base URL 不能包含查询参数或锚点')
  }
  return parsed.toString().replace(/\/+$/, '')
}

function maskAccount(account) {
  const chars = Array.from(account)
  if (chars.length <= 2) return '••••'
  if (chars.length <= 6) return `${chars[0]}•••${chars[chars.length - 1]}`
  return `${chars.slice(0, 3).join('')}****${chars.slice(-4).join('')}`
}

function readOptionalInteger(input, key, { min, max, allowed } = {}) {
  const raw = input[key]
  if (raw === undefined || raw === null) return undefined
  if (!Number.isInteger(raw)) throw new InputError(`${key} 必须为整数`)
  if (min !== undefined && raw < min) throw new InputError(`${key} 必须不小于 ${min}`)
  if (max !== undefined && raw > max) throw new InputError(`${key} 不能大于 ${max}`)
  if (allowed !== undefined && !allowed.includes(raw)) {
    throw new InputError(`${key} 只能为 ${allowed.join('、')}`)
  }
  return raw
}

function readRequiredInteger(input, key, options) {
  const value = readOptionalInteger(input, key, options)
  if (value === undefined) throw new InputError(`${key} 为必填整数`)
  return value
}

function readOptionalString(input, key, { max = 512 } = {}) {
  const raw = input[key]
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'string') throw new InputError(`${key} 必须为字符串`)
  const value = raw.trim()
  if (value === '') return undefined
  if (value.length > max) throw new InputError(`${key} 长度不能超过 ${max}`)
  return value
}

function readRequiredString(input, key, { max = 512 } = {}) {
  const value = readOptionalString(input, key, { max })
  if (value === undefined) throw new InputError(`${key} 不能为空`)
  return value
}

function readOptionalEnumString(input, key, allowed) {
  const raw = input[key]
  if (raw === undefined || raw === null || raw === '') return undefined
  if (typeof raw === 'string') {
    const value = raw.trim()
    if (allowed.includes(value)) return value
  } else if (typeof raw === 'number' && Number.isInteger(raw) && allowed.includes(String(raw))) {
    return String(raw)
  }
  throw new InputError(`${key} 只能为 ${allowed.join('、')}`)
}

function readRequestId(input) {
  const raw = input.requestId
  if (raw === undefined || raw === null || raw === '') return randomUUID()
  if (typeof raw !== 'string') throw new InputError('requestId 必须为字符串')
  const value = raw.trim()
  if (value.length === 0 || value.length > 128 || !/^[A-Za-z0-9_.:-]+$/.test(value)) {
    throw new InputError('requestId 格式无效')
  }
  return value
}

function readMountList(input) {
  const raw = input.mountList
  if (raw === undefined || raw === null) return undefined
  if (!Array.isArray(raw)) throw new InputError('mountList 必须为数组')
  if (raw.length > MAX_MOUNT_LIST_ITEMS) throw new InputError(`mountList 最多包含 ${MAX_MOUNT_LIST_ITEMS} 项`)
  return raw.map((item, index) => {
    if (!isRecord(item)) throw new InputError(`mountList[${index}] 必须为对象`)
    const mountId = readRequiredInteger(item, 'mountId', { min: 0 })
    const mountNum = readRequiredInteger(item, 'mountNum', { min: 0 })
    const mountStatus = readRequiredInteger(item, 'mountStatus', { allowed: [0, 1] })
    const rawTotal = item.mountTotal
    if (typeof rawTotal !== 'number' || !Number.isFinite(rawTotal) || rawTotal < 0) {
      throw new InputError(`mountList[${index}].mountTotal 必须为非负数字`)
    }
    return { mountId, mountNum, mountStatus, mountTotal: rawTotal }
  })
}

function requireInputObject(value) {
  if (value === undefined || value === null) return {}
  if (!isRecord(value)) throw new InputError('参数必须为 JSON 对象')
  return value
}

function loginUser(data) {
  const user = {}
  for (const key of ['userName', 'companyName', 'roleName']) {
    if (typeof data[key] === 'string' && data[key].trim() !== '') user[key] = data[key].trim()
  }
  return user
}

export class MaintenanceService {
  /**
   * @param {object} ctx Host context providing credentials.
   * @param {object} [options] Test seams for fetch, timeout, clock and storage.
   */
  constructor(ctx, options = {}) {
    this.ctx = ctx
    this.credentials = options.credentials ?? ctx.credentials
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    this.now = options.now ?? (() => new Date())
    this.state = {
      baseUrl: DEFAULT_BASE_URL,
      status: 'anonymous',
      user: {},
    }
    this.notificationIntervalSec = DEFAULT_NOTIFICATION_INTERVAL_SEC
    this.notificationsEnabled = true
    this.authListeners = new Set()
    this.generation = 0
    this.logoutPending = false
    this.queue = Promise.resolve()
    this.auditPath = options.auditPath === false ? null : (options.auditPath ?? defaultAuditPath())
    this.auditWriter = typeof options.auditWriter === 'function' ? options.auditWriter : null
    this.auditQueue = Promise.resolve()
    this.processedRequests = new Map()
  }

  /** Load a previously cached token and preferences. A corrupt record is ignored. */
  async init() {
    try {
      const record = await this.credentials.readRecord(CREDENTIAL_KEY)
      this.state = this.#hydrate(record)
      this.#hydratePreferences(record)
      this.logoutPending = false
    } catch {
      this.state = { baseUrl: DEFAULT_BASE_URL, status: 'anonymous', user: {} }
      this.notificationIntervalSec = DEFAULT_NOTIFICATION_INTERVAL_SEC
      this.notificationsEnabled = true
      this.logoutPending = false
    }
  }

  #hydratePreferences(record) {
    this.notificationIntervalSec = DEFAULT_NOTIFICATION_INTERVAL_SEC
    this.notificationsEnabled = true
    if (!isRecord(record) || !isRecord(record.payload)) return
    const payload = record.payload
    if (Number.isInteger(payload.notificationIntervalSec)
      && payload.notificationIntervalSec >= MIN_NOTIFICATION_INTERVAL_SEC
      && payload.notificationIntervalSec <= MAX_NOTIFICATION_INTERVAL_SEC) {
      this.notificationIntervalSec = payload.notificationIntervalSec
    }
    if (typeof payload.notificationsEnabled === 'boolean') {
      this.notificationsEnabled = payload.notificationsEnabled
    }
  }

  isAuthenticated() {
    return this.state.status === 'authenticated'
      && typeof this.state.token === 'string'
      && this.state.token !== ''
  }

  getAccount() {
    if (this.state.status === 'anonymous') return null
    if (typeof this.state.account !== 'string' || this.state.account === '') return null
    return {
      accountMasked: maskAccount(this.state.account),
      userName: this.state.user?.userName,
      companyName: this.state.user?.companyName,
      roleName: this.state.user?.roleName,
    }
  }

  getAuthState() {
    return {
      authenticated: this.isAuthenticated(),
      status: this.state.status,
      account: this.getAccount(),
      baseUrl: this.state.baseUrl,
      notificationIntervalSec: this.notificationIntervalSec,
      notificationsEnabled: this.notificationsEnabled,
    }
  }

  /**
   * Subscribe to public sign-in state changes. The listener receives the same
   * secret-free public state exposed to the panel.
   * @param listener callback invoked after login, logout, expiry, or base URL changes
   * @returns disposer removing the listener
   */
  onAuthChange(listener) {
    if (typeof listener !== 'function') throw new TypeError('onAuthChange listener must be a function')
    this.authListeners.add(listener)
    return () => { this.authListeners.delete(listener) }
  }

  #notifyAuthChange() {
    const snapshot = this.getPublicState()
    for (const listener of [...this.authListeners]) {
      try {
        listener(snapshot)
      } catch (_subscriberError) {
        // A subscriber failure must not break login state transitions.
      }
    }
    if (typeof this.ctx?.emit === 'function') {
      this.ctx.emit('maintenance-platform/auth-change', snapshot)
    }
  }

  #hydrate(record) {
    const fallback = { baseUrl: DEFAULT_BASE_URL, status: 'anonymous', user: {} }
    if (!isRecord(record) || record.kind !== 'grant' || !isRecord(record.payload)) return fallback
    const payload = record.payload
    let baseUrl = DEFAULT_BASE_URL
    if (typeof payload.baseUrl === 'string') {
      try {
        baseUrl = normalizeBaseUrl(payload.baseUrl)
      } catch {
        baseUrl = DEFAULT_BASE_URL
      }
    }
    const hasCredentials = typeof payload.account === 'string' && payload.account.length > 0
      && typeof payload.password === 'string' && payload.password.length > 0
    const hasToken = typeof payload.token === 'string' && payload.token.length > 0
      && payload.tokenState !== 'expired' && payload.tokenState !== 'anonymous'
    const user = {}
    if (isRecord(payload.user)) {
      for (const key of ['userName', 'companyName', 'roleName']) {
        if (typeof payload.user[key] === 'string') user[key] = payload.user[key]
      }
    }
    if (hasToken) {
      return {
        baseUrl,
        status: 'authenticated',
        token: payload.token,
        account: typeof payload.account === 'string' ? payload.account : undefined,
        password: typeof payload.password === 'string' ? payload.password : undefined,
        user,
        signedInAt: typeof payload.signedInAt === 'string' ? payload.signedInAt : undefined,
      }
    }
    if ((payload.tokenState === 'expired' || payload.tokenState === 'authenticated') && hasCredentials) {
      return {
        baseUrl,
        status: 'expired',
        account: payload.account,
        password: payload.password,
        user,
      }
    }
    return { baseUrl, status: 'anonymous', user: {} }
  }

  #recordFor(state) {
    const payload = {
      version: 1,
      baseUrl: state.baseUrl,
      tokenState: state.status,
      notificationIntervalSec: this.notificationIntervalSec,
      notificationsEnabled: this.notificationsEnabled,
    }
    if (state.status !== 'anonymous') {
      if (typeof state.account === 'string') payload.account = state.account
      if (typeof state.password === 'string') payload.password = state.password
      if (Object.keys(state.user ?? {}).length > 0) payload.user = { ...state.user }
    }
    if (state.status === 'authenticated') {
      payload.token = state.token
      if (state.signedInAt !== undefined) payload.signedInAt = state.signedInAt
    }
    return { kind: 'grant', payload }
  }

  async #persist(state) {
    try {
      await this.credentials.modifyRecord(CREDENTIAL_KEY, async () => this.#recordFor(state))
    } catch {
      throw new Error('credential store write failed')
    }
  }

  #enqueue(work) {
    const run = this.queue.then(work, work)
    this.queue = run.then(() => undefined, () => undefined)
    return run
  }

  /** Browser-safe state: never contains the account, password or token. */
  getPublicState() {
    const { state } = this
    const result = {
      baseUrl: state.baseUrl,
      status: state.status,
      hasSavedCredentials: state.status !== 'anonymous' && Boolean(state.account && state.password),
      tokenCached: state.status === 'authenticated' && Boolean(state.token),
      logoutPending: this.logoutPending,
      notificationIntervalSec: this.notificationIntervalSec,
      notificationsEnabled: this.notificationsEnabled,
      userName: state.user?.userName,
      companyName: state.user?.companyName,
      roleName: state.user?.roleName,
      signedInAt: state.signedInAt,
    }
    if (state.status !== 'anonymous' && typeof state.account === 'string') {
      result.accountMasked = maskAccount(state.account)
    }
    return result
  }

  #networkReason(error, timedOut, signal) {
    if (timedOut) return `请求超时（${this.timeoutMs} ms）`
    if (signal?.aborted) return '请求已取消'
    if (error?.cause?.message === 'unexpected redirect') return '已拒绝跟随平台重定向'
    const code = error?.cause?.code ?? error?.code
    return typeof code === 'string' && code !== '' ? `网络错误 ${code}` : '网络错误'
  }

  async #fetchRaw(url, { method = 'GET', headers = {}, body, signal } = {}) {
    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, this.timeoutMs)
    const forwardAbort = () => controller.abort()
    if (signal !== undefined) {
      if (signal.aborted) controller.abort()
      else signal.addEventListener('abort', forwardAbort, { once: true })
    }
    const cleanup = () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', forwardAbort)
    }
    try {
      const response = await this.fetchImpl(url, {
        method,
        headers,
        body,
        redirect: 'error',
        signal: controller.signal,
      })
      // The caller owns cleanup after consuming (or cancelling) the body, so
      // the same deadline also covers a response that stalls mid-body.
      return { ok: true, response, abort: { timedOut: () => timedOut, cleanup } }
    } catch (error) {
      cleanup()
      return { ok: false, failure: failure(502, `无法连接维保平台：${this.#networkReason(error, timedOut, signal)}`) }
    }
  }

  async #requestJson(url, init, signal) {
    const fetched = await this.#fetchRaw(url, { ...init, signal })
    if (!fetched.ok) return fetched
    const { response } = fetched
    try {
      let text
      try {
        text = await response.text()
      } catch (error) {
        const reason = this.#networkReason(error, fetched.abort.timedOut(), signal)
        return { ok: false, failure: failure(502, `读取维保平台响应失败：${reason}`) }
      }
      let payload
      try {
        payload = JSON.parse(text)
      } catch {
        return { ok: false, failure: failure(502, `维保平台返回了无法解析的响应（HTTP ${response.status}）`) }
      }
      return { ok: true, status: response.status, payload }
    } finally {
      fetched.abort.cleanup()
    }
  }

  async #invalidateToken(failedToken) {
    return this.#enqueue(async () => {
      if (this.state.token !== failedToken) return
      const next = { ...this.state, status: 'expired', token: undefined, signedInAt: undefined }
      this.state = next
      try {
        await this.#persist(next)
      } catch (_persistError) {
        // The in-memory token is invalid regardless of whether the expired
        // marker reached disk. No secret is included in the response.
      }
      this.#notifyAuthChange()
    })
  }

  #expiredFailure(platformMessage, includePlatformMessage) {
    const base = '登录已失效，请重新登录（已清除本地 Token）'
    return failure(20202, includePlatformMessage && platformMessage !== ''
      ? `${base}；平台提示：${platformMessage}`
      : base)
  }

  #authFailure() {
    if (this.state.status === 'expired') return this.#expiredFailure('', false)
    if (this.state.status !== 'authenticated'
      || typeof this.state.token !== 'string' || this.state.token === '') {
      return failure(401, '尚未登录，请先在“维保平台”面板中登录')
    }
    return null
  }

  #appendAudit(entry) {
    const record = {
      time: this.now().toISOString(),
      action: entry.action,
      workOrderId: entry.workOrderId,
      result: entry.result,
      requestId: entry.requestId,
    }
    if (entry.beforeStatus !== undefined) record.beforeStatus = entry.beforeStatus
    if (entry.afterStatus !== undefined) record.afterStatus = entry.afterStatus
    if (entry.code !== undefined) record.code = entry.code
    if (entry.msg !== undefined && entry.msg !== '') record.msg = entry.msg
    const write = async () => {
      try {
        if (this.auditWriter !== null) {
          await this.auditWriter({ ...record })
          return { recorded: true, record }
        }
        if (this.auditPath === null) return { recorded: false, record }
        await mkdir(dirname(this.auditPath), { recursive: true })
        await appendFile(this.auditPath, `${JSON.stringify(record)}\n`, 'utf8')
        return { recorded: true, record }
      } catch {
        return { recorded: false, record }
      }
    }
    const run = this.auditQueue.then(write, write)
    this.auditQueue = run.then(() => undefined, () => undefined)
    return run
  }

  async #business(method, path, { body, query, signal } = {}) {
    const authFailure = this.#authFailure()
    if (authFailure !== null) return authFailure
    const token = this.state.token
    let url = `${this.state.baseUrl}${path}`
    if (query !== undefined) {
      const search = new URLSearchParams()
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) search.set(key, String(value))
      }
      const queryString = search.toString()
      if (queryString !== '') url += `?${queryString}`
    }
    const headers = { Accept: 'application/json', Authorization: `Bearer ${token}` }
    let payloadText
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      payloadText = JSON.stringify(body)
    }
    const reply = await this.#requestJson(url, { method, headers, body: payloadText }, signal)
    if (!reply.ok) return reply.failure
    const { payload } = reply
    if (!isRecord(payload) || !Number.isInteger(payload.code)) {
      return failure(502, `维保平台返回了无法识别的响应（HTTP ${reply.status}）`)
    }
    const platformMessage = typeof payload.msg === 'string' ? payload.msg : ''
    if (payload.code === 200) {
      if (!Object.hasOwn(payload, 'data')) return failure(502, '维保平台响应缺少 data 字段')
      return { code: 200, msg: platformMessage || 'success', data: payload.data }
    }
    if (payload.code === 20202) {
      await this.#invalidateToken(token)
      return this.#expiredFailure(platformMessage, true)
    }
    return failure(payload.code, platformMessage || `维保平台请求失败（业务码 ${payload.code}）`)
  }

  /** Persist a new base URL. Changing it clears all saved login material. */
  async saveBaseUrl(raw) {
    let nextBaseUrl
    try {
      nextBaseUrl = normalizeBaseUrl(raw)
    } catch (error) {
      return failure(400, error instanceof InputError ? error.message : 'Base URL 无效')
    }
    return this.#enqueue(async () => {
      if (nextBaseUrl === this.state.baseUrl) {
        return { code: 200, msg: 'Base URL 未变化', data: this.getPublicState() }
      }
      const next = { baseUrl: nextBaseUrl, status: 'anonymous', user: {} }
      try {
        await this.#persist(next)
      } catch {
        return failure(500, '无法保存 Base URL：本机凭据存储写入失败')
      }
      this.state = next
      this.logoutPending = false
      this.generation++
      this.#notifyAuthChange()
      return { code: 200, msg: 'Base URL 已保存，已清除原有登录状态', data: this.getPublicState() }
    })
  }

  /** Persist notification polling preferences without changing sign-in state. */
  async saveNotificationSettings(args) {
    let input
    try {
      input = requireInputObject(args)
    } catch (error) {
      return failure(400, error instanceof InputError ? error.message : '参数必须为 JSON 对象')
    }
    let nextInterval = this.notificationIntervalSec
    let nextEnabled = this.notificationsEnabled
    if (input.intervalSec !== undefined && input.intervalSec !== null) {
      if (!Number.isInteger(input.intervalSec)
        || input.intervalSec < MIN_NOTIFICATION_INTERVAL_SEC
        || input.intervalSec > MAX_NOTIFICATION_INTERVAL_SEC) {
        return failure(400, `通知轮询间隔必须为 ${MIN_NOTIFICATION_INTERVAL_SEC}-${MAX_NOTIFICATION_INTERVAL_SEC} 秒的整数`)
      }
      nextInterval = input.intervalSec
    }
    if (input.enabled !== undefined && input.enabled !== null) {
      if (typeof input.enabled !== 'boolean') return failure(400, 'enabled 必须为布尔值')
      nextEnabled = input.enabled
    }
    return this.#enqueue(async () => {
      const previousInterval = this.notificationIntervalSec
      const previousEnabled = this.notificationsEnabled
      this.notificationIntervalSec = nextInterval
      this.notificationsEnabled = nextEnabled
      try {
        await this.#persist(this.state)
      } catch {
        this.notificationIntervalSec = previousInterval
        this.notificationsEnabled = previousEnabled
        return failure(500, '无法保存通知配置：本机凭据存储写入失败')
      }
      return { code: 200, msg: '通知配置已保存', data: this.getPublicState() }
    })
  }

  /**
   * Sign in using only { account, pass }. If both inputs are blank, reuse the
   * already saved account and password (for example after a 20202 expiry).
   */
  async login(accountInput, passwordInput, options = {}) {
    let account
    let password
    const accountBlank = accountInput === undefined || accountInput === null || accountInput === ''
    const passwordBlank = passwordInput === undefined || passwordInput === null || passwordInput === ''
    if (accountBlank && passwordBlank) {
      if (typeof this.state.account !== 'string' || typeof this.state.password !== 'string') {
        return failure(400, '请输入账号和密码')
      }
      account = this.state.account
      password = this.state.password
    } else {
      if (!accountBlank && typeof accountInput !== 'string') return failure(400, 'account 必须为字符串')
      if (!passwordBlank && typeof passwordInput !== 'string') return failure(400, 'pass 必须为字符串')
      account = typeof accountInput === 'string' ? accountInput.trim() : ''
      password = typeof passwordInput === 'string' ? passwordInput : ''
      if (account === '' || password === '') return failure(400, '请输入完整的账号和密码')
      if (account.length > 256) return failure(400, '账号长度过长')
      if (password.length > 1024) return failure(400, '密码长度过长')
    }

    const requestBaseUrl = this.state.baseUrl
    const generation = this.generation
    const reply = await this.#requestJson(`${requestBaseUrl}/sys/sysAccount/login`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ account, pass: password }),
    }, options.signal)
    if (!reply.ok) return reply.failure
    const { payload } = reply
    if (!isRecord(payload) || !Number.isInteger(payload.code)) {
      return failure(502, `维保平台返回了无法识别的登录响应（HTTP ${reply.status}）`)
    }
    const platformMessage = typeof payload.msg === 'string' ? payload.msg : ''
    if (payload.code === 22002) {
      return failure(22002, platformMessage === ''
        ? '登录操作过于频繁，请稍后再试；插件不会自动重试'
        : `登录操作过于频繁，请稍后再试；插件不会自动重试（平台提示：${platformMessage}）`)
    }
    if (payload.code !== 200) {
      return failure(payload.code, platformMessage || `登录失败（业务码 ${payload.code}）`)
    }
    if (!isRecord(payload.data) || typeof payload.data.token !== 'string'
      || payload.data.token === '' || payload.data.token.length > 8192
      || /[\r\n]/.test(payload.data.token)) {
      return failure(502, '平台登录响应未包含有效 token')
    }
    const next = {
      baseUrl: requestBaseUrl,
      status: 'authenticated',
      account,
      password,
      token: payload.data.token,
      user: loginUser(payload.data),
      signedInAt: this.now().toISOString(),
    }
    return this.#enqueue(async () => {
      if (this.generation !== generation || this.state.baseUrl !== requestBaseUrl) {
        return failure(409, '平台地址或登录状态已变更，请重新登录')
      }
      try {
        await this.#persist(next)
      } catch {
        return failure(500, '登录成功，但无法保存本机登录状态')
      }
      this.state = next
      this.logoutPending = false
      this.#notifyAuthChange()
      return { code: 200, msg: '登录成功', data: this.getPublicState() }
    })
  }

  /** Local logout. The documented API exposes no logout endpoint. */
  async logout() {
    return this.#enqueue(async () => {
      this.generation++
      const next = { baseUrl: this.state.baseUrl, status: 'anonymous', user: {} }
      this.state = next
      try {
        await this.#persist(next)
      } catch {
        this.logoutPending = true
        this.#notifyAuthChange()
        return failure(500, '当前会话已退出，但本机凭据尚未完全清除，请重试退出登录')
      }
      this.logoutPending = false
      this.#notifyAuthChange()
      return { code: 200, msg: '已退出登录，本机保存的账号、密码和 Token 已清除', data: this.getPublicState() }
    })
  }

  /** Test reachability, and validate the cached token when one is present. */
  async testConnection(options = {}) {
    if (this.state.status === 'authenticated' && typeof this.state.token === 'string') {
      const result = await this.deviceInfoFindNum({}, options)
      if (result.code === 200) {
        return {
          code: 200,
          msg: '连接正常，登录状态有效',
          data: { reachable: true, authenticated: true, stats: result.data },
        }
      }
      return result
    }
    const fetched = await this.#fetchRaw(this.state.baseUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: options.signal,
    })
    if (!fetched.ok) return fetched.failure
    try {
      await fetched.response.body?.cancel()
    } catch (_cancelError) {
      // The HTTP response itself is the only fact this probe needs.
    } finally {
      fetched.abort.cleanup()
    }
    return {
      code: 200,
      msg: `服务可达（HTTP ${fetched.response.status}），尚未登录`,
      data: { reachable: true, authenticated: false, httpStatus: fetched.response.status },
    }
  }

  async #validated(work) {
    try {
      return await work()
    } catch (error) {
      if (error instanceof InputError) return failure(400, error.message)
      return failure(500, '请求处理失败，请稍后重试')
    }
  }

  /** POST /dev/deviceInfo/findPage */
  async deviceInfoFindPage(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {
        pageNo: readRequiredInteger(input, 'pageNo', { min: 1 }),
        pageSize: readRequiredInteger(input, 'pageSize', { min: 1, max: MAX_PAGE_SIZE }),
      }
      const integerFields = {
        productId: { min: 0 },
        deviceStatus: { allowed: [0, 1, 2] },
        isStop: { allowed: [0, 1] },
        isProjectType: { allowed: [0, 1] },
        projectId: { min: 0 },
        boxId: { min: 0 },
      }
      for (const [key, rules] of Object.entries(integerFields)) {
        const value = readOptionalInteger(input, key, rules)
        if (value !== undefined) body[key] = value
      }
      for (const key of ['deviceImei', 'deviceName']) {
        const value = readOptionalString(input, key, { max: 256 })
        if (value !== undefined) body[key] = value
      }
      return this.#business('POST', '/dev/deviceInfo/findPage', { body, signal: options.signal })
    })
  }

  /** POST /dev/deviceInfo/findNum */
  async deviceInfoFindNum(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {}
      for (const key of ['productId', 'projectId', 'boxId']) {
        const value = readOptionalString(input, key, { max: 128 })
        if (value !== undefined) body[key] = value
      }
      for (const key of ['deviceStatus', 'isStop', 'isProjectType']) {
        const allowed = key === 'deviceStatus' ? [0, 1, 2] : [0, 1]
        const value = readOptionalInteger(input, key, { allowed })
        if (value !== undefined) body[key] = value
      }
      for (const key of ['deviceName', 'deviceImei']) {
        const value = readOptionalString(input, key, { max: 256 })
        if (value !== undefined) body[key] = value
      }
      return this.#business('POST', '/dev/deviceInfo/findNum', { body, signal: options.signal })
    })
  }

  /** GET /dev/deviceInfo/findDeviceList */
  async deviceInfoFindDeviceList(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const query = {}
      const projectId = readOptionalInteger(input, 'projectId', { min: 0 })
      if (projectId !== undefined) query.projectId = projectId
      return this.#business('GET', '/dev/deviceInfo/findDeviceList', { query, signal: options.signal })
    })
  }

  /** GET /system/user/findPrincipalList */
  async sysUserFindPrincipalList(args, options = {}) {
    return this.#validated(async () => {
      requireInputObject(args)
      return this.#business('GET', '/system/user/findPrincipalList', { signal: options.signal })
    })
  }

  /** GET /alarm/alarmRegion/findTree */
  async alarmRegionFindTree(args, options = {}) {
    return this.#validated(async () => {
      requireInputObject(args)
      return this.#business('GET', '/alarm/alarmRegion/findTree', { signal: options.signal })
    })
  }

  /** POST /mc/mcWorkOrder/findPage */
  async mcWorkOrderFindPage(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {
        pageNo: readRequiredInteger(input, 'pageNo', { min: 1 }),
        pageSize: readRequiredInteger(input, 'pageSize', { min: 1, max: MAX_PAGE_SIZE }),
      }
      const queryType = readOptionalInteger(input, 'queryType', { allowed: [0, 1] })
      if (queryType !== undefined) body.queryType = queryType
      const woType = readOptionalInteger(input, 'woType', { allowed: [0, 1, 2, 3, 4] })
      if (woType !== undefined) body.woType = woType
      const woStatus = readOptionalInteger(input, 'woStatus', { allowed: [0, 1, 2, 3, 4] })
      if (woStatus !== undefined) body.woStatus = woStatus
      for (const key of ['startTime', 'endTime', 'woIdOrProjectName']) {
        const value = readOptionalString(input, key, { max: 512 })
        if (value !== undefined) body[key] = value
      }
      return this.#business('POST', '/mc/mcWorkOrder/findPage', { body, signal: options.signal })
    })
  }

  /** GET /mc/mcWorkOrder/getDetail */
  async mcWorkOrderGetDetail(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const id = readRequiredString(input, 'id', { max: 128 })
      return this.#business('GET', '/mc/mcWorkOrder/getDetail', { query: { id }, signal: options.signal })
    })
  }

  /** GET /mc/mcWorkOrder/findDealProcessList */
  async mcWorkOrderFindDealProcessList(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const query = { woId: readRequiredString(input, 'woId', { max: 128 }) }
      const type = readOptionalInteger(input, 'type', { min: 0 })
      if (type !== undefined) query.type = type
      return this.#business('GET', '/mc/mcWorkOrder/findDealProcessList', { query, signal: options.signal })
    })
  }

  /** GET /mc/mcWorkOrder/findProcessList */
  async mcWorkOrderFindProcessList(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const id = readRequiredString(input, 'id', { max: 128 })
      return this.#business('GET', '/mc/mcWorkOrder/findProcessList', { query: { id }, signal: options.signal })
    })
  }

  /** GET /mc/mcWorkOrder/findWoMountList */
  async mcWorkOrderFindWoMountList(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const woId = readRequiredString(input, 'woId', { max: 128 })
      return this.#business('GET', '/mc/mcWorkOrder/findWoMountList', { query: { woId }, signal: options.signal })
    })
  }

  #pruneProcessedRequests() {
    const cutoff = this.now().getTime() - PROCESSED_REQUEST_TTL_MS
    for (const [key, entry] of this.processedRequests) {
      if (entry.at <= cutoff) this.processedRequests.delete(key)
    }
  }

  async #executeWorkOrderAction({ action, rule, id, requestId, dealPayload }, options = {}) {
    const baseAudit = { action, workOrderId: id, requestId }
    const fail = async (code, msg, details = {}) => {
      await this.#appendAudit({ ...baseAudit, result: 'failure', code, msg, ...details })
      return failure(code, msg)
    }
    const before = await this.mcWorkOrderGetDetail({ id }, options)
    if (before.code !== 200) return fail(before.code, before.msg)
    const current = isRecord(before.data) ? before.data : {}
    const beforeStatus = Number.isInteger(current.woStatus) ? current.woStatus : undefined
    if (beforeStatus === undefined) return fail(502, '平台返回的工单详情缺少有效的 woStatus')
    if (!rule.allowedStatuses.includes(beforeStatus)) {
      return fail(
        409,
        `当前工单状态为${workOrderStatusLabel(beforeStatus)}（woStatus=${beforeStatus}），不允许执行“${rule.label}”操作`,
        { beforeStatus },
      )
    }
    let writeResult
    if (rule.method === 'GET') {
      writeResult = await this.#business('GET', rule.path, { query: { id }, signal: options.signal })
    } else {
      writeResult = await this.#business('POST', rule.path, { body: dealPayload, signal: options.signal })
    }
    if (writeResult.code !== 200) return fail(writeResult.code, writeResult.msg, { beforeStatus })
    if (rule.booleanResult && writeResult.data === false) {
      return fail(409, '平台未确认操作成功（data=false）', { beforeStatus })
    }
    const after = await this.mcWorkOrderGetDetail({ id }, options)
    if (after.code !== 200) {
      const msg = `工单操作已提交，但回查详情失败：${after.msg}`
      const audit = await this.#appendAudit({
        ...baseAudit, result: 'failure', code: after.code, msg, beforeStatus,
      })
      return {
        code: after.code,
        msg,
        data: {
          action, requestId, beforeStatus, writeSucceeded: true,
          audit: { recorded: audit.recorded, record: audit.record },
        },
      }
    }
    const afterData = isRecord(after.data) ? after.data : {}
    const afterStatus = Number.isInteger(afterData.woStatus) ? afterData.woStatus : undefined
    if (afterStatus === undefined) {
      const msg = '工单操作已提交，但回查详情缺少有效的 woStatus'
      const audit = await this.#appendAudit({
        ...baseAudit, result: 'failure', code: 502, msg, beforeStatus,
      })
      return {
        code: 502,
        msg,
        data: {
          action, requestId, beforeStatus, writeSucceeded: true,
          audit: { recorded: audit.recorded, record: audit.record },
        },
      }
    }
    const audit = await this.#appendAudit({
      ...baseAudit, result: 'success', code: 200, msg: writeResult.msg || 'success', beforeStatus, afterStatus,
    })
    return {
      code: 200,
      msg: writeResult.msg || 'success',
      data: {
        action,
        requestId,
        beforeStatus,
        afterStatus,
        workOrder: afterData,
        platformData: writeResult.data,
        audit: { recorded: audit.recorded, record: audit.record },
      },
    }
  }

  async #performWorkOrderAction(input, options = {}) {
    const authFailure = this.#authFailure()
    if (authFailure !== null) return authFailure
    const id = readRequiredString(input, 'id', { max: 128 })
    const requestId = readRequestId(input)
    const rawAction = readRequiredString(input, 'action', { max: 32 })
    const action = normalizeWorkOrderAction(rawAction)
    const baseAudit = { action: action ?? rawAction, workOrderId: id, requestId }
    const fail = async (code, msg) => {
      await this.#appendAudit({ ...baseAudit, result: 'failure', code, msg })
      return failure(code, msg)
    }
    if (action === undefined) return fail(400, `不支持的工单操作：${rawAction}`)
    const rule = WORK_ORDER_ACTION_RULES[action]
    let dealPayload
    try {
      if (rule.confirmed === true && input.confirmed !== true) {
        throw new InputError('放弃工单必须二次确认：confirmed 必须为 true')
      }
      if (action === 'deal') {
        const upLoadCode = readRequiredInteger(input, 'upLoadCode', { allowed: [0, 1] })
        const description = readOptionalString(input, 'description', { max: 4000 })
        const mountList = readMountList(input)
        dealPayload = { id, upLoadCode }
        if (description !== undefined) dealPayload.description = description
        if (mountList !== undefined) dealPayload.mountList = mountList
      }
    } catch (error) {
      if (error instanceof InputError) return fail(400, error.message)
      throw error
    }
    this.#pruneProcessedRequests()
    const key = `${action}:${id}:${requestId}`
    const existing = this.processedRequests.get(key)
    if (existing !== undefined) return existing.promise
    const promise = this.#executeWorkOrderAction({ action, rule, id, requestId, dealPayload }, options)
    this.processedRequests.set(key, { at: this.now().getTime(), promise })
    return promise
  }

  /**
   * Execute one validated work-order write action and read the latest detail back.
   * Every action mutates platform state; giveUp additionally requires confirmed=true.
   * @param args action, id, requestId, confirmed, upLoadCode, description, mountList
   * @param options Optional request options such as signal
   * @returns uniform result with the read-back workOrder and audit record
   */
  async executeWorkOrderAction(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      return this.#performWorkOrderAction(input, options)
    })
  }

  /** POST/GET platform action: 接单 then read back detail. */
  async mcWorkOrderUpdateReceive(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      return this.#performWorkOrderAction({ ...input, action: 'receive' }, options)
    })
  }

  /** POST/GET platform action: 放弃 (requires confirmed=true) then read back detail. */
  async mcWorkOrderUpdateGiveUp(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      return this.#performWorkOrderAction({ ...input, action: 'giveUp' }, options)
    })
  }

  /** POST /mc/mcWorkOrder/updateDeal then read back detail. */
  async mcWorkOrderUpdateDeal(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      return this.#performWorkOrderAction({ ...input, action: 'deal' }, options)
    })
  }

  /** POST/GET platform action: 完成 then read back detail. */
  async mcWorkOrderUpdateFinish(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      return this.#performWorkOrderAction({ ...input, action: 'finish' }, options)
    })
  }

  /** POST /mc/mcPlan/findPage */
  async mcPlanFindPage(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {
        pageNo: readRequiredInteger(input, 'pageNo', { min: 1 }),
        pageSize: readRequiredInteger(input, 'pageSize', { min: 1, max: MAX_PAGE_SIZE }),
      }
      const planStatus = readOptionalInteger(input, 'planStatus', { allowed: [0, 1, 2, 3] })
      if (planStatus !== undefined) body.planStatus = planStatus
      for (const key of ['startTime', 'endTime', 'idOrPrincipal', 'id']) {
        const value = readOptionalString(input, key, { max: key === 'id' ? 128 : 512 })
        if (value !== undefined) body[key] = value
      }
      return this.#business('POST', '/mc/mcPlan/findPage', { body, signal: options.signal })
    })
  }

  /** GET /mc/mcPlan/getDetail */
  async mcPlanGetDetail(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const query = { id: readRequiredString(input, 'id', { max: 128 }) }
      const triggerType = readOptionalEnumString(input, 'triggerType', ['0', '1', '2'])
      if (triggerType !== undefined) query.triggerType = triggerType
      return this.#business('GET', '/mc/mcPlan/getDetail', { query, signal: options.signal })
    })
  }

  /** POST /alarm/alarmConfig/findPage */
  async alarmConfigFindPage(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {
        pageNo: readRequiredInteger(input, 'pageNo', { min: 1 }),
        pageSize: readRequiredInteger(input, 'pageSize', { min: 1, max: MAX_PAGE_SIZE }),
      }
      const alarmLevel = readOptionalInteger(input, 'alarmLevel', { allowed: [0, 1, 2] })
      if (alarmLevel !== undefined) body.alarmLevel = alarmLevel
      const alarmType = readOptionalString(input, 'alarmType', { max: 128 })
      if (alarmType !== undefined) body.alarmType = alarmType
      for (const key of ['alarmRegionId', 'deviceId']) {
        const value = readOptionalInteger(input, key, { min: 0 })
        if (value !== undefined) body[key] = value
      }
      const hasPushPerson = readOptionalInteger(input, 'hasPushPerson', { allowed: [0, 1] })
      if (hasPushPerson !== undefined) body.hasPushPerson = hasPushPerson
      return this.#business('POST', '/alarm/alarmConfig/findPage', { body, signal: options.signal })
    })
  }

  /** POST /alarm/alarmRecord/findPage */
  async alarmRecordFindPage(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {
        pageNo: readRequiredInteger(input, 'pageNo', { min: 1 }),
        pageSize: readRequiredInteger(input, 'pageSize', { min: 1, max: MAX_PAGE_SIZE }),
      }
      const alarmLevel = readOptionalInteger(input, 'alarmLevel', { allowed: [0, 1, 2, 3] })
      if (alarmLevel !== undefined) body.alarmLevel = alarmLevel
      const alarmStatus = readOptionalInteger(input, 'alarmStatus', { allowed: [0, 1] })
      if (alarmStatus !== undefined) body.alarmStatus = alarmStatus
      for (const key of ['alarmRegionId', 'boxId', 'id']) {
        const value = readOptionalInteger(input, key, { min: 0 })
        if (value !== undefined) body[key] = value
      }
      for (const key of ['alarmType', 'deviceName']) {
        const value = readOptionalString(input, key, { max: key === 'deviceName' ? 256 : 128 })
        if (value !== undefined) body[key] = value
      }
      for (const key of ['startTime', 'endTime']) {
        const value = readOptionalString(input, key, { max: 128 })
        if (value !== undefined) body[key] = value
      }
      return this.#business('POST', '/alarm/alarmRecord/findPage', { body, signal: options.signal })
    })
  }

  /** POST /alarm/alarmRecord/findAlarmTrend */
  async alarmRecordFindAlarmTrend(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {
        startTime: readRequiredString(input, 'startTime', { max: 128 }),
        endTime: readRequiredString(input, 'endTime', { max: 128 }),
      }
      return this.#business('POST', '/alarm/alarmRecord/findAlarmTrend', { body, signal: options.signal })
    })
  }

  /** POST /alarm/alarmRecord/findNumGroupByAlarmType */
  async alarmRecordFindNumGroupByAlarmType(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {
        startTime: readRequiredString(input, 'startTime', { max: 128 }),
        endTime: readRequiredString(input, 'endTime', { max: 128 }),
      }
      const alarmRegionId = readOptionalInteger(input, 'alarmRegionId', { min: 0 })
      if (alarmRegionId !== undefined) body.alarmRegionId = alarmRegionId
      return this.#business('POST', '/alarm/alarmRecord/findNumGroupByAlarmType', { body, signal: options.signal })
    })
  }

  /** POST /alarm/alarmRecord/findNumGroupByAlarmDevice */
  async alarmRecordFindNumGroupByAlarmDevice(args, options = {}) {
    return this.#validated(async () => {
      const input = requireInputObject(args)
      const body = {
        startTime: readRequiredString(input, 'startTime', { max: 128 }),
        endTime: readRequiredString(input, 'endTime', { max: 128 }),
      }
      return this.#business('POST', '/alarm/alarmRecord/findNumGroupByAlarmDevice', { body, signal: options.signal })
    })
  }

  /** Internal read-only device lookup by id or exact name for shared Host consumers. */
  async findDeviceDetail(input, options = {}) {
    return this.#validated(async () => {
      let deviceId
      let deviceName
      if (typeof input === 'number' || (typeof input === 'string' && /^\d+$/.test(input.trim()))) {
        const value = typeof input === 'number' ? input : Number(input.trim())
        if (!Number.isSafeInteger(value) || value <= 0) throw new InputError('id 必须为正整数')
        deviceId = value
      } else {
        const object = requireInputObject(input)
        if (object.id !== undefined && object.id !== null && object.id !== '') {
          const value = typeof object.id === 'number' ? object.id : (/^\d+$/.test(String(object.id).trim()) ? Number(String(object.id).trim()) : NaN)
          if (!Number.isSafeInteger(value) || value <= 0) throw new InputError('id 必须为正整数')
          deviceId = value
        }
        deviceName = readOptionalString(object, 'deviceName', { max: 256 })
        if (deviceId === undefined && deviceName === undefined) throw new InputError('id 不能为空')
      }
      let pageNo = 1
      let pages = 1
      while (pageNo <= pages && pageNo <= 100) {
        const args = { pageNo, pageSize: MAX_PAGE_SIZE }
        if (deviceName !== undefined) args.deviceName = deviceName
        const result = await this.deviceInfoFindPage(args, options)
        if (result.code !== 200) return result
        const records = Array.isArray(result.data?.records) ? result.data.records : []
        const found = records.find((record) => {
          if (!isRecord(record)) return false
          if (deviceId !== undefined) return Number(record.id) === deviceId
          return record.deviceName === deviceName || record.deviceShowName === deviceName
        })
        if (found !== undefined) return { code: 200, msg: 'success', data: found }
        pages = Number.isInteger(result.data?.pages) ? result.data.pages : 1
        if (records.length === 0) break
        pageNo++
      }
      return failure(404, '未找到匹配的设备')
    })
  }

  /** GET /fileInfo/download on the chsFileupload service. */
  async downloadFile(id, options = {}) {
    return this.#validated(async () => {
      let fileId
      if (typeof id === 'number') {
        fileId = id
      } else if (typeof id === 'string' && /^\d+$/.test(id.trim())) {
        fileId = Number(id.trim())
      }
      if (!Number.isSafeInteger(fileId) || fileId <= 0) throw new InputError('id 必须为正整数')
      if (this.state.status === 'expired') return this.#expiredFailure('', false)
      const token = this.state.token
      if (this.state.status !== 'authenticated' || typeof token !== 'string' || token === '') {
        return failure(401, '尚未登录，请先在“维保平台”面板中登录')
      }
      const url = `${fileBaseUrlFrom(this.state.baseUrl)}/fileInfo/download?id=${encodeURIComponent(String(fileId))}`
      const fetched = await this.#fetchRaw(url, {
        method: 'GET',
        headers: { Accept: '*/*', Authorization: `Bearer ${token}` },
        signal: options.signal,
      })
      if (!fetched.ok) return fetched.failure
      const { response } = fetched
      try {
        if (!response.ok) {
          let payload
          try {
            payload = JSON.parse(await response.text())
          } catch (_nonJsonError) {
            payload = undefined
          }
          if (isRecord(payload) && payload.code === 20202) {
            await this.#invalidateToken(token)
            return this.#expiredFailure(typeof payload.msg === 'string' ? payload.msg : '', true)
          }
          if (isRecord(payload) && Number.isInteger(payload.code)) {
            return failure(payload.code, typeof payload.msg === 'string' && payload.msg !== ''
              ? payload.msg
              : `文件下载失败（业务码 ${payload.code}）`)
          }
          return failure(502, `文件下载失败（HTTP ${response.status}）`)
        }
        const contentType = response.headers.get('content-type') ?? ''
        if (contentType.toLowerCase().includes('application/json')) {
          let payload
          try {
            payload = JSON.parse(await response.text())
          } catch (_nonJsonError) {
            payload = undefined
          }
          if (isRecord(payload) && payload.code === 20202) {
            await this.#invalidateToken(token)
            return this.#expiredFailure(typeof payload.msg === 'string' ? payload.msg : '', true)
          }
          if (isRecord(payload) && Number.isInteger(payload.code) && payload.code !== 200) {
            return failure(payload.code, typeof payload.msg === 'string' && payload.msg !== ''
              ? payload.msg
              : `文件下载失败（业务码 ${payload.code}）`)
          }
          return failure(502, '文件下载响应不是文件流')
        }
        const declaredLength = Number(response.headers.get('content-length'))
        if (Number.isFinite(declaredLength) && declaredLength > MAX_FILE_BYTES) {
          return failure(413, '文件过大，已拒绝下载')
        }
        const buffer = await response.arrayBuffer()
        if (buffer.byteLength > MAX_FILE_BYTES) return failure(413, '文件过大，已拒绝下载')
        const contentDisposition = response.headers.get('content-disposition') ?? ''
        const filename = parseContentDispositionFilename(contentDisposition)
        return {
          code: 200,
          msg: 'success',
          data: {
            id: String(fileId),
            filename,
            contentType,
            contentDisposition,
            size: buffer.byteLength,
            bytes: Buffer.from(buffer),
          },
        }
      } catch (error) {
        return failure(502, `读取文件响应失败：${this.#networkReason(error, fetched.abort.timedOut(), options.signal)}`)
      } finally {
        fetched.abort.cleanup()
      }
    })
  }

  /** Query unhandled alarms whose alarm configuration names the current account as first push person. */
  async findUnhandledPushAlarms(options = {}) {
    const account = typeof this.state.account === 'string' ? this.state.account.trim() : ''
    const alarmsResult = await this.alarmRecordFindPage({ pageNo: 1, pageSize: 100, alarmStatus: 0 }, options)
    if (alarmsResult.code !== 200) return alarmsResult
    const rawRecords = Array.isArray(alarmsResult.data?.records) ? alarmsResult.data.records : []

    const configs = []
    let pageNo = 1
    let pages = 1
    while (pageNo <= pages && pageNo <= 50) {
      const configResult = await this.alarmConfigFindPage({
        pageNo,
        pageSize: MAX_PAGE_SIZE,
        hasPushPerson: 1,
      }, options)
      if (configResult.code !== 200) return configResult
      const pageRecords = Array.isArray(configResult.data?.records) ? configResult.data.records : []
      configs.push(...pageRecords)
      pages = Number.isInteger(configResult.data?.pages) ? configResult.data.pages : 1
      if (pageRecords.length === 0) break
      pageNo++
    }

    const firstPersonByDeviceId = new Map()
    const firstPersonByDeviceName = new Map()
    for (const config of configs) {
      if (!isRecord(config)) continue
      const firstPersonPhone = typeof config.firstPersonPhone === 'string' ? config.firstPersonPhone.trim() : ''
      if (account === '' || firstPersonPhone === '' || firstPersonPhone !== account) continue
      const identifier = typeof config.varIdentifier === 'string' ? config.varIdentifier : ''
      if (config.deviceId !== undefined && config.deviceId !== null) {
        firstPersonByDeviceId.set(`${config.deviceId}::${identifier}`, config)
      }
      if (typeof config.deviceName === 'string' && config.deviceName !== '') {
        firstPersonByDeviceName.set(`${config.deviceName}::${identifier}`, config)
      }
    }

    const records = rawRecords.filter((record) => {
      if (!isRecord(record)) return false
      if (record.alarmStatus !== undefined && record.alarmStatus !== 0) return false
      const identifier = typeof record.varIdentifier === 'string' ? record.varIdentifier : ''
      if (record.deviceId !== undefined && record.deviceId !== null
        && firstPersonByDeviceId.has(`${record.deviceId}::${identifier}`)) {
        return true
      }
      return typeof record.deviceName === 'string'
        && firstPersonByDeviceName.has(`${record.deviceName}::${identifier}`)
    })

    return {
      code: 200,
      msg: 'success',
      data: {
        records,
        total: records.length,
        sourceTotal: Number.isInteger(alarmsResult.data?.total) ? alarmsResult.data.total : rawRecords.length,
      },
    }
  }
}

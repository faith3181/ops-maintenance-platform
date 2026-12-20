import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  API_PREFIX,
  WORKORDER_ACTION_PATH,
  createApiHandler,
  createWorkOrderActionHandler,
} from '../src/routes.js'
import {
  CREDENTIAL_KEY,
  DEFAULT_BASE_URL,
  DEFAULT_NOTIFICATION_INTERVAL_SEC,
  MaintenanceService,
  fileBaseUrlFrom,
} from '../src/service.js'
import { createMaintenancePlatformService } from '../src/platform-service.js'
import { createToolDefinitions } from '../src/tools.js'

const ACCOUNT = '13800001234'
const PASSWORD = 'fixture-pass-not-real'
const TOKEN = 'mock-token-7f3a9c2e'

class MemoryCredentials {
  constructor() {
    this.records = new Map()
    this.writes = 0
    this.failWrites = 0
    this.audits = []
  }

  async readRecord(key) {
    assert.equal(key, CREDENTIAL_KEY)
    return this.records.has(key) ? structuredClone(this.records.get(key)) : undefined
  }

  async modifyRecord(key, mutate) {
    assert.equal(key, CREDENTIAL_KEY)
    const current = this.records.has(key) ? structuredClone(this.records.get(key)) : undefined
    const next = await mutate(current)
    if (next !== undefined) {
      if (this.failWrites > 0) {
        this.failWrites--
        throw new Error('simulated credential store write failure')
      }
      this.records.set(key, structuredClone(next))
      this.writes++
    }
    return this.records.has(key) ? structuredClone(this.records.get(key)) : undefined
  }

  payload() {
    return this.records.get(CREDENTIAL_KEY)?.payload
  }
}

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve(server.address().port))
  })
}

function close(server) {
  return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
}

async function startMockPlatform() {
  const workOrders = new Map([
    ['WO-0001', {
      id: 'WO-0001', deviceId: 7, deviceShowName: '演示水泵', projectName: '演示项目',
      woType: 2, createName: '演示创建人', createTime: '2026-12-17 10:00:00', woStatus: 0,
      principal: '张工', urgencyDegree: 1, description: '只读演示工单', lastDealProcessDescription: '等待处理',
    }],
    ['WO-RECEIVE', {
      id: 'WO-RECEIVE', deviceId: 7, deviceShowName: '演示水泵', projectName: '演示项目',
      woType: 2, createName: '演示创建人', createTime: '2026-12-17 10:00:00', woStatus: 1,
      principal: '张工', urgencyDegree: 1, description: '待接单演示工单', lastDealProcessDescription: '',
    }],
    ['WO-PROGRESS', {
      id: 'WO-PROGRESS', deviceId: 7, deviceShowName: '演示水泵', projectName: '演示项目',
      woType: 2, createName: '演示创建人', createTime: '2026-12-17 10:00:00', woStatus: 2,
      principal: '张工', urgencyDegree: 1, description: '处理中演示工单', lastDealProcessDescription: '',
    }],
    ['WO-DONE', {
      id: 'WO-DONE', deviceId: 7, deviceShowName: '演示水泵', projectName: '演示项目',
      woType: 2, createName: '演示创建人', createTime: '2026-12-17 10:00:00', woStatus: 3,
      principal: '张工', urgencyDegree: 1, description: '已完成演示工单', lastDealProcessDescription: '',
    }],
    ['WO-GIVEUP', {
      id: 'WO-GIVEUP', deviceId: 7, deviceShowName: '演示水泵', projectName: '演示项目',
      woType: 2, createName: '演示创建人', createTime: '2026-12-17 10:00:00', woStatus: 0,
      principal: '张工', urgencyDegree: 1, description: '放弃演示工单', lastDealProcessDescription: '',
    }],
    ['WO-GIVEUP2', {
      id: 'WO-GIVEUP2', deviceId: 7, deviceShowName: '演示水泵', projectName: '演示项目',
      woType: 2, createName: '演示创建人', createTime: '2026-12-17 10:00:00', woStatus: 1,
      principal: '张工', urgencyDegree: 1, description: '未确认放弃演示工单', lastDealProcessDescription: '',
    }],
  ])
  const state = {
    validToken: TOKEN,
    expireNext: 0,
    expireOnWrite: false,
    rateLimitNext: false,
    loginCalls: 0,
    requests: [],
    malformed: false,
    stallResponseBody: false,
    delayMs: 0,
    workOrders,
    failWrite: null,
  }
  const server = http.createServer(async (req, res) => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const raw = Buffer.concat(chunks).toString('utf8')
    const url = new URL(req.url, 'http://127.0.0.1')
    const record = {
      method: req.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      headers: req.headers,
      rawBody: raw,
      body: raw === '' ? undefined : JSON.parse(raw),
    }
    state.requests.push(record)
    const send = (payload, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(payload))
    }
    if (state.delayMs > 0) await new Promise(resolve => setTimeout(resolve, state.delayMs))
    if (state.malformed) {
      res.writeHead(200, { 'Content-Type': 'text/plain' })
      res.end('not-json')
      return
    }
    if (state.stallResponseBody) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.write('{"code":200,"msg":"success",')
      return
    }
    const route = url.pathname.replace(/^\/api\/v1\/chsSystem/, '')
    if (route === '/sys/sysAccount/login' && req.method === 'POST') {
      state.loginCalls++
      if (state.rateLimitNext) {
        send({ code: 22002, msg: '登录操作过于频繁', data: null })
        return
      }
      if (record.body?.account !== ACCOUNT || record.body?.pass !== PASSWORD) {
        send({ code: 401, msg: '账号或密码错误', data: null })
        return
      }
      send({
        code: 200,
        msg: 'success',
        data: {
          id: 10001,
          userId: 20001,
          account: ACCOUNT,
          ...(state.omitToken ? {} : { token: state.validToken }),
          userName: '联调用户',
          companyName: '联调公司',
          roleName: '维保员',
          userPhone: 'should-not-be-persisted-as-user-metadata',
        },
      })
      return
    }
    if (req.headers.authorization !== `Bearer ${state.validToken}` || state.expireNext > 0) {
      if (state.expireNext > 0) state.expireNext--
      send({ code: 20202, msg: '认证失效', data: null })
      return
    }
    if (url.pathname === '/api/v1/chsFileupload/fileInfo/download' && req.method === 'GET') {
      const body = Buffer.from('%PDF-demo')
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="manual.pdf"',
        'Content-Length': String(body.length),
      })
      res.end(body)
      return
    }
    if (route === '/dev/deviceInfo/findPage' && req.method === 'POST') {
      send({
        code: 200,
        msg: 'success',
        data: {
          size: record.body.pageSize,
          current: record.body.pageNo,
          total: 1,
          pages: 1,
          records: [{
            id: 7,
            deviceShowName: '演示水泵',
            deviceName: 'demo-pump-01',
            deviceStatus: 1,
            projectName: '演示项目',
            boxName: '演示网关',
            lastOnlineTime: '2026-12-17 23:00:00',
          }],
        },
      })
      return
    }
    if (route === '/dev/deviceInfo/findNum' && req.method === 'POST') {
      send({ code: 200, msg: 'success', data: { totalNum: 3, onlineNum: 2, activeNum: 1 } })
      return
    }
    if (route === '/dev/deviceInfo/findDeviceList' && req.method === 'GET') {
      send({
        code: 200,
        msg: 'success',
        data: [{ id: 9, deviceName: 'gateway-01', projectName: '演示项目', deviceStatus: 1, nodeType: 1 }],
      })
      return
    }
    if (route === '/system/user/findPrincipalList' && req.method === 'GET') {
      send({ code: 200, msg: 'success', data: [{ userId: 3, userName: '张工' }] })
      return
    }
    if (route === '/alarm/alarmRegion/findTree' && req.method === 'GET') {
      send({
        code: 200,
        msg: 'success',
        data: [{ id: 1, alarmRegionName: '华东', parentId: 0, children: [{ id: 2, alarmRegionName: '样板间', parentId: 1, children: [] }] }],
      })
      return
    }
    if (route === '/mc/mcWorkOrder/findPage' && req.method === 'POST') {
      send({
        code: 200,
        msg: 'success',
        data: {
          size: record.body.pageSize,
          current: record.body.pageNo,
          total: 1,
          pages: 1,
          records: [{ id: 'WO-0001', projectName: '演示项目', woStatus: 0, woType: 2, description: '只读演示工单' }],
        },
      })
      return
    }
    if (route === '/mc/mcWorkOrder/getDetail' && req.method === 'GET') {
      const order = state.workOrders.get(record.query.id)
      if (order === undefined) {
        send({ code: 404, msg: '工单不存在', data: null })
        return
      }
      send({ code: 200, msg: 'success', data: { ...order } })
      return
    }
    if (route === '/mc/mcWorkOrder/updateReceive' && req.method === 'GET') {
      if (state.expireOnWrite) {
        state.expireOnWrite = false
        send({ code: 20202, msg: '认证失效', data: null })
        return
      }
      if (state.failWrite !== null) {
        const failure = state.failWrite
        state.failWrite = null
        send({ code: failure.code, msg: failure.msg, data: null })
        return
      }
      const order = state.workOrders.get(record.query.id)
      if (order === undefined) { send({ code: 404, msg: '工单不存在', data: null }); return }
      if (order.woStatus !== 1) { send({ code: 400, msg: '当前状态不允许接单', data: null }); return }
      order.woStatus = 0
      order.lastDealProcessDescription = '已接单'
      send({ code: 200, msg: 'success', data: true })
      return
    }
    if (route === '/mc/mcWorkOrder/updateFinish' && req.method === 'GET') {
      if (state.expireOnWrite) {
        state.expireOnWrite = false
        send({ code: 20202, msg: '认证失效', data: null })
        return
      }
      if (state.failWrite !== null) {
        const failure = state.failWrite
        state.failWrite = null
        send({ code: failure.code, msg: failure.msg, data: null })
        return
      }
      const order = state.workOrders.get(record.query.id)
      if (order === undefined) { send({ code: 404, msg: '工单不存在', data: null }); return }
      if (order.woStatus !== 2) { send({ code: 400, msg: '当前状态不允许完成', data: null }); return }
      order.woStatus = 3
      order.lastDealProcessDescription = '已完成'
      send({ code: 200, msg: 'success', data: true })
      return
    }
    if (route === '/mc/mcWorkOrder/updateGiveUp' && req.method === 'GET') {
      if (state.expireOnWrite) {
        state.expireOnWrite = false
        send({ code: 20202, msg: '认证失效', data: null })
        return
      }
      if (state.failWrite !== null) {
        const failure = state.failWrite
        state.failWrite = null
        send({ code: failure.code, msg: failure.msg, data: null })
        return
      }
      const order = state.workOrders.get(record.query.id)
      if (order === undefined) { send({ code: 404, msg: '工单不存在', data: null }); return }
      if (![0, 1, 2].includes(order.woStatus)) {
        send({ code: 400, msg: '当前状态不允许放弃', data: null })
        return
      }
      order.woStatus = 4
      order.lastDealProcessDescription = '已放弃'
      send({ code: 200, msg: 'success', data: true })
      return
    }
    if (route === '/mc/mcWorkOrder/updateDeal' && req.method === 'POST') {
      if (state.expireOnWrite) {
        state.expireOnWrite = false
        send({ code: 20202, msg: '认证失效', data: null })
        return
      }
      if (state.failWrite !== null) {
        const failure = state.failWrite
        state.failWrite = null
        send({ code: failure.code, msg: failure.msg, data: null })
        return
      }
      const order = state.workOrders.get(record.body.id)
      if (order === undefined) { send({ code: 404, msg: '工单不存在', data: null }); return }
      if (![0, 2].includes(order.woStatus)) {
        send({ code: 400, msg: '当前状态不允许处理', data: null })
        return
      }
      order.woStatus = 2
      order.lastDealProcessDescription = record.body.description ?? ''
      send({ code: 200, msg: 'success', data: 777 })
      return
    }
    if (route === '/mc/mcWorkOrder/findDealProcessList' && req.method === 'GET') {
      send({
        code: 200,
        msg: 'success',
        data: [{
          id: 1,
          dealTime: '2026-12-17 10:05:00',
          dealPersonName: '李工',
          dealNode: 3,
          description: '已检查现场',
          picList: ['pic-1'],
        }],
      })
      return
    }
    if (route === '/mc/mcWorkOrder/findProcessList' && req.method === 'GET') {
      send({
        code: 200,
        msg: 'success',
        data: [{ dealTime: '2026-12-17 10:05:00', dealPersonName: '李工', dealNode: 3, description: '处理中' }],
      })
      return
    }
    if (route === '/mc/mcWorkOrder/findWoMountList' && req.method === 'GET') {
      send({
        code: 200,
        msg: 'success',
        data: [{
          id: 5,
          mountingsNo: 'MT-001',
          mountingsName: '密封圈',
          mountingsType: 'DN25',
          unit: '个',
          price: 12.5,
          priceUnit: '元',
          brand: '演示品牌',
          mountNum: 2,
          mountStatus: 1,
          mountTotal: 25,
        }],
      })
      return
    }
    if (route === '/mc/mcPlan/findPage' && req.method === 'POST') {
      send({
        code: 200,
        msg: 'success',
        data: {
          size: record.body.pageSize,
          current: record.body.pageNo,
          total: 1,
          pages: 1,
          records: [{
            id: 'PLAN-0001',
            projectName: '演示项目',
            triggerType: 1,
            triggerRelateId: 10,
            planStatus: 0,
            planProcess: '待执行',
            principal: '张工',
            description: '季度保养',
            createTime: '2026-12-17 09:00:00',
            operateType: 1,
            deviceShowName: '演示水泵',
          }],
        },
      })
      return
    }
    if (route === '/mc/mcPlan/getDetail' && req.method === 'GET') {
      send({
        code: 200,
        msg: 'success',
        data: {
          principal: '张工',
          firstTime: '2026-12-18 09:00:00',
          varName: '累计运行时间',
          triggerIntervalUnit: 0,
          triggerInterval: 30,
          description: '季度保养',
          advanceNoticeTimeUnit: 0,
          triggerType: 1,
          alarmName: '',
          urgencyDegree: 1,
          triggerPeriod: 1,
          startTime: '2026-12-18 09:00:00',
          endTime: '2026-12-31 09:00:00',
        },
      })
      return
    }
    if (route === '/alarm/alarmConfig/findPage' && req.method === 'POST') {
      send({
        code: 200,
        msg: 'success',
        data: {
          size: record.body.pageSize,
          current: record.body.pageNo,
          total: 2,
          pages: 1,
          records: [{
            id: 11,
            deviceName: '演示水泵',
            deviceId: 7,
            varIdentifier: 'temp',
            varName: '温度',
            array: [{
              id: 111,
              alarmLevel: 0,
              alarmTypeCode: 1,
              alarmType: '超高限',
              triggerCondition: 0,
              thresholdValue: '80',
              alarmRegionId: 1,
              alarmRegionName: '华东',
              alarmDelayTime: 5,
            }],
            alarmDeathValue: 2,
            firstPersonName: '张工',
            firstPersonPhone: '13800001234',
            firstPersonTime: 5,
            secondPersonName: '',
            secondPersonPhone: '',
            secondPersonTime: 0,
            thirdPersonName: '',
            thirdPersonPhone: '',
            thirdPersonTime: 0,
            isOfflineConfig: 0,
          }, {
            id: 12,
            deviceName: '其他设备',
            deviceId: 8,
            varIdentifier: 'pressure',
            varName: '压力',
            array: [],
            alarmDeathValue: 0,
            firstPersonName: '李工',
            firstPersonPhone: '13900000000',
            firstPersonTime: 5,
            secondPersonName: '',
            secondPersonPhone: '',
            secondPersonTime: 0,
            thirdPersonName: '',
            thirdPersonPhone: '',
            thirdPersonTime: 0,
            isOfflineConfig: 0,
          }],
        },
      })
      return
    }
    if (route === '/alarm/alarmRecord/findPage' && req.method === 'POST') {
      send({
        code: 200,
        msg: 'success',
        data: {
          size: record.body.pageSize,
          current: record.body.pageNo,
          total: 4,
          pages: 1,
          records: [
            {
              id: 21,
              deviceName: '演示水泵',
              deviceId: 7,
              varIdentifier: 'temp',
              varName: '温度',
              alarmLevel: 0,
              alarmTypeCode: 1,
              alarmType: '超高限',
              triggerCondition: 0,
              thresholdValue: '80',
              alarmRegionId: 1,
              alarmRegionName: '华东',
              alarmDelayTime: 5,
              alarmDeathValue: 2,
              alarmStatus: 0,
              alarmValue: 95,
              createTime: '2026-12-17 23:10:00',
              description: '',
              workOrderCreateTime: '',
              workOrderCreateName: '',
              workOrderId: '',
              isTrue: '0',
              isPushPerson: 1,
              projectNumber: 'P-1',
              messageId: 9001,
            },
            {
              id: 22,
              deviceName: '其他设备',
              deviceId: 8,
              varIdentifier: 'pressure',
              varName: '压力',
              alarmLevel: 1,
              alarmTypeCode: 2,
              alarmType: '超低限',
              alarmStatus: 0,
              alarmValue: 1,
              createTime: '2026-12-17 23:20:00',
              isPushPerson: 1,
            },
            {
              id: 23,
              deviceName: '演示水泵',
              deviceId: 7,
              varIdentifier: 'temp',
              varName: '温度',
              alarmLevel: 0,
              alarmTypeCode: 1,
              alarmType: '超高限',
              alarmStatus: 1,
              alarmValue: 90,
              createTime: '2026-12-17 22:00:00',
              isPushPerson: 1,
            },
            {
              id: 24,
              deviceName: '演示水泵',
              deviceId: 7,
              varIdentifier: 'temp',
              varName: '温度',
              alarmLevel: 0,
              alarmTypeCode: 1,
              alarmType: '超高限',
              alarmStatus: 0,
              alarmValue: 92,
              createTime: '2026-12-17 23:15:00',
              isPushPerson: 0,
            },
          ],
        },
      })
      return
    }
    if (route === '/alarm/alarmRecord/findAlarmTrend' && req.method === 'POST') {
      send({
        code: 200,
        msg: 'success',
        data: {
          records: [
            { id: 21, createTime: '2026-12-17 23:10:00', alarmType: '超高限', deviceName: '演示水泵' },
          ],
          total: 1,
          size: 10,
          current: 1,
          pages: 1,
        },
      })
      return
    }
    if (route === '/alarm/alarmRecord/findNumGroupByAlarmType' && req.method === 'POST') {
      send({
        code: 200,
        msg: 'success',
        data: {
          xAxis: ['超高限', '超低限'],
          series: [{ name: '数量', data: [3, 1] }],
          records: [],
          total: 0,
          size: 10,
          current: 1,
          pages: 0,
        },
      })
      return
    }
    if (route === '/alarm/alarmRecord/findNumGroupByAlarmDevice' && req.method === 'POST') {
      send({
        code: 200,
        msg: 'success',
        data: {
          xAxis: ['演示水泵'],
          series: [{ name: '数量', data: [3] }],
          records: [],
          total: 0,
          size: 10,
          current: 1,
          pages: 0,
        },
      })
      return
    }
    send({ code: 404, msg: '模拟平台未定义该路由', data: null }, 404)
  })
  const port = await listen(server)
  return {
    state,
    baseUrl: `http://127.0.0.1:${port}/api/v1/chsSystem`,
    userCalls: () => state.requests.filter(request => !request.path.endsWith('/sys/sysAccount/login')),
    close: () => close(server),
  }
}

function makeService(mock, credentials = new MemoryCredentials(), options = {}) {
  const auditWriter = Object.hasOwn(options, 'auditWriter')
    ? options.auditWriter
    : async record => { credentials.audits.push(record) }
  const service = new MaintenanceService({}, {
    credentials,
    fetchImpl: globalThis.fetch,
    timeoutMs: 2_000,
    now: () => new Date('2026-12-17T16:00:00.000Z'),
    ...options,
    auditWriter,
  })
  return { service, credentials }
}

async function authenticatedService(mock) {
  const credentials = new MemoryCredentials()
  const { service } = makeService(mock, credentials)
  await service.init()
  await service.saveBaseUrl(mock.baseUrl)
  const login = await service.login(ACCOUNT, PASSWORD)
  assert.equal(login.code, 200)
  assert.equal(mock.state.loginCalls, 1)
  return { service, credentials }
}

test('anonymous service exposes no secrets and refuses read tools without calling the platform', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = makeService(mock)
    await service.init()
    const publicState = service.getPublicState()
    assert.deepEqual(publicState, {
      baseUrl: DEFAULT_BASE_URL,
      status: 'anonymous',
      hasSavedCredentials: false,
      tokenCached: false,
      logoutPending: false,
      notificationIntervalSec: DEFAULT_NOTIFICATION_INTERVAL_SEC,
      notificationsEnabled: true,
      userName: undefined,
      companyName: undefined,
      roleName: undefined,
      signedInAt: undefined,
    })
    assert.equal('token' in publicState, false)
    assert.equal('password' in publicState, false)
    assert.equal('account' in publicState, false)

    const tools = createToolDefinitions(service)
    assert.deepEqual(tools.map(tool => tool.name), [
      'deviceInfoFindPage',
      'deviceInfoFindNum',
      'deviceInfoFindDeviceList',
      'sysUserFindPrincipalList',
      'alarmRegionFindTree',
      'mcWorkOrderFindPage',
      'mcWorkOrderGetDetail',
      'mcWorkOrderFindDealProcessList',
      'mcWorkOrderFindProcessList',
      'mcWorkOrderFindWoMountList',
      'mcWorkOrderUpdateReceive',
      'mcWorkOrderUpdateGiveUp',
      'mcWorkOrderUpdateDeal',
      'mcWorkOrderUpdateFinish',
      'mcPlanFindPage',
      'mcPlanGetDetail',
      'alarmConfigFindPage',
      'alarmRecordFindPage',
      'alarmRecordFindAlarmTrend',
      'alarmRecordFindNumGroupByAlarmType',
      'alarmRecordFindNumGroupByAlarmDevice',
    ])
    const validArgs = {
      deviceInfoFindPage: { pageNo: 1, pageSize: 10 },
      deviceInfoFindNum: {},
      deviceInfoFindDeviceList: {},
      sysUserFindPrincipalList: {},
      alarmRegionFindTree: {},
      mcWorkOrderFindPage: { pageNo: 1, pageSize: 10 },
      mcWorkOrderGetDetail: { id: 'WO-0001' },
      mcWorkOrderFindDealProcessList: { woId: 'WO-0001' },
      mcWorkOrderFindProcessList: { id: 'WO-0001' },
      mcWorkOrderFindWoMountList: { woId: 'WO-0001' },
      mcWorkOrderUpdateReceive: { id: 'WO-RECEIVE' },
      mcWorkOrderUpdateGiveUp: { id: 'WO-GIVEUP', confirmed: true },
      mcWorkOrderUpdateDeal: { id: 'WO-0001', upLoadCode: 1 },
      mcWorkOrderUpdateFinish: { id: 'WO-PROGRESS' },
      mcPlanFindPage: { pageNo: 1, pageSize: 10 },
      mcPlanGetDetail: { id: 'PLAN-0001' },
      alarmConfigFindPage: { pageNo: 1, pageSize: 10 },
      alarmRecordFindPage: { pageNo: 1, pageSize: 10 },
      alarmRecordFindAlarmTrend: { startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59' },
      alarmRecordFindNumGroupByAlarmType: { startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59' },
      alarmRecordFindNumGroupByAlarmDevice: { startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59' },
    }
    const writeNames = new Set([
      'mcWorkOrderUpdateReceive', 'mcWorkOrderUpdateGiveUp', 'mcWorkOrderUpdateDeal', 'mcWorkOrderUpdateFinish',
    ])
    for (const tool of tools) {
      assert.equal(tool.host, 'independent')
      assert.equal(tool.isConcurrencySafe({}), !writeNames.has(tool.name))
      assert.equal(tool.presentCall({}).kind, writeNames.has(tool.name) ? (tool.name === 'mcWorkOrderUpdateGiveUp' ? 'delete' : 'execute') : 'read')
      const result = await tool.execute(validArgs[tool.name], { signal: new AbortController().signal })
      assert.equal(result.code, 401, `${tool.name} should require login`)
      assert.match(result.msg, /尚未登录/)
    }
    const missingPages = await tools[0].execute({}, { signal: new AbortController().signal })
    assert.equal(missingPages.code, 400)
    assert.match(missingPages.msg, /pageNo/)
    assert.equal(mock.state.requests.length, 0)
    assert.equal(credentials.writes, 0)
  } finally {
    await mock.close()
  }
})

test('login uses only {account, pass}, caches token, persists credentials and never returns secrets', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = makeService(mock)
    await service.init()
    assert.equal((await service.saveBaseUrl(mock.baseUrl)).code, 200)

    const wrong = await service.login(ACCOUNT, 'wrong-password')
    assert.equal(wrong.code, 401)
    assert.match(wrong.msg, /账号或密码错误/)
    assert.equal(credentials.payload().tokenState, 'anonymous')
    assert.equal(credentials.writes, 1, 'only the base URL was written after saveBaseUrl')
    assert.equal(mock.state.loginCalls, 1)

    const success = await service.login(ACCOUNT, PASSWORD)
    assert.equal(success.code, 200)
    assert.equal(success.msg, '登录成功')
    assert.equal(success.data.status, 'authenticated')
    assert.equal(success.data.tokenCached, true)
    assert.equal(success.data.hasSavedCredentials, true)
    assert.equal(success.data.accountMasked, '138****1234')
    assert.equal(success.data.userName, '联调用户')
    assert.equal(success.data.companyName, '联调公司')
    assert.equal(success.data.roleName, '维保员')
    const serializedReply = JSON.stringify(success)
    for (const secret of [ACCOUNT, PASSWORD, TOKEN]) assert.equal(serializedReply.includes(secret), false)
    assert.equal('token' in success.data, false)
    assert.equal('password' in success.data, false)
    assert.equal('account' in success.data, false)

    const loginRequest = mock.state.requests.at(-1)
    assert.equal(loginRequest.method, 'POST')
    assert.equal(loginRequest.path, '/api/v1/chsSystem/sys/sysAccount/login')
    assert.deepEqual(Object.keys(loginRequest.body).sort(), ['account', 'pass'])
    assert.deepEqual(loginRequest.body, { account: ACCOUNT, pass: PASSWORD })
    assert.equal(loginRequest.headers.authorization, undefined)
    assert.equal('verificationcode' in loginRequest.body, false)
    assert.equal(loginRequest.headers.captchauuid, undefined)

    const saved = credentials.payload()
    assert.equal(saved.baseUrl, mock.baseUrl)
    assert.equal(saved.tokenState, 'authenticated')
    assert.equal(saved.token, TOKEN)
    assert.equal(saved.account, ACCOUNT)
    assert.equal(saved.password, PASSWORD)
    assert.deepEqual(saved.user, { userName: '联调用户', companyName: '联调公司', roleName: '维保员' })
    assert.equal(saved.signedInAt, '2026-12-17T16:00:00.000Z')
    assert.equal('userPhone' in saved.user, false)
    assert.equal(JSON.stringify(service.getPublicState()).includes(TOKEN), false)
    assert.equal(JSON.stringify(service.getPublicState()).includes(PASSWORD), false)
    const loginsAfterSuccess = mock.state.loginCalls

    // Reloading the plugin hydrates the cached token without logging in again.
    const restored = makeService(mock, credentials).service
    await restored.init()
    assert.equal(restored.getPublicState().status, 'authenticated')
    assert.equal(restored.getPublicState().tokenCached, true)
    const firstRead = await restored.deviceInfoFindDeviceList({})
    assert.equal(firstRead.code, 200)
    assert.equal(mock.state.loginCalls, loginsAfterSuccess)
  } finally {
    await mock.close()
  }
})

test('all six read tools call documented methods, paths and body shapes with the cached bearer token', async () => {
  const mock = await startMockPlatform()
  const originalFetch = globalThis.fetch
  try {
    const { service } = await authenticatedService(mock)
    const tools = Object.fromEntries(createToolDefinitions(service).map(tool => [tool.name, tool]))
    const exec = { signal: new AbortController().signal }

    const page = await tools.deviceInfoFindPage.execute({
      pageNo: 2,
      pageSize: 20,
      deviceStatus: 1,
      isStop: 0,
      isProjectType: 1,
      projectId: 42,
      boxId: 7,
      productId: 9,
      deviceName: '演示水泵',
      deviceImei: 'imei-demo',
    }, exec)
    assert.equal(page.code, 200)
    assert.equal(page.data.total, 1)
    assert.equal(page.data.records[0].deviceShowName, '演示水泵')
    let request = mock.state.requests.at(-1)
    assert.equal(request.method, 'POST')
    assert.equal(request.path, '/api/v1/chsSystem/dev/deviceInfo/findPage')
    assert.equal(request.headers.authorization, `Bearer ${TOKEN}`)
    assert.deepEqual(request.body, {
      pageNo: 2, pageSize: 20, productId: 9, deviceStatus: 1, isStop: 0,
      isProjectType: 1, projectId: 42, boxId: 7, deviceImei: 'imei-demo', deviceName: '演示水泵',
    })

    const num = await tools.deviceInfoFindNum.execute({
      productId: '9', projectId: '42', boxId: '7', deviceStatus: 2, isStop: 1,
      isProjectType: 0, deviceName: '演示水泵', deviceImei: 'imei-demo',
    }, exec)
    assert.equal(num.code, 200)
    assert.deepEqual(num.data, { totalNum: 3, onlineNum: 2, activeNum: 1 })
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'POST')
    assert.equal(request.path, '/api/v1/chsSystem/dev/deviceInfo/findNum')
    assert.deepEqual(request.body, {
      productId: '9', projectId: '42', boxId: '7', deviceStatus: 2, isStop: 1,
      isProjectType: 0, deviceName: '演示水泵', deviceImei: 'imei-demo',
    })

    const gateways = await tools.deviceInfoFindDeviceList.execute({ projectId: 42 }, exec)
    assert.equal(gateways.code, 200)
    assert.equal(gateways.data[0].deviceName, 'gateway-01')
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'GET')
    assert.equal(request.path, '/api/v1/chsSystem/dev/deviceInfo/findDeviceList')
    assert.deepEqual(request.query, { projectId: '42' })
    assert.equal(request.body, undefined)

    const principals = await tools.sysUserFindPrincipalList.execute({}, exec)
    assert.equal(principals.code, 200)
    assert.deepEqual(principals.data, [{ userId: 3, userName: '张工' }])
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'GET')
    assert.equal(request.path, '/api/v1/chsSystem/system/user/findPrincipalList')
    assert.equal(request.body, undefined)

    const regions = await tools.alarmRegionFindTree.execute({}, exec)
    assert.equal(regions.code, 200)
    assert.equal(regions.data[0].children[0].alarmRegionName, '样板间')
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'GET')
    assert.equal(request.path, '/api/v1/chsSystem/alarm/alarmRegion/findTree')
    assert.equal(request.body, undefined)

    const orders = await tools.mcWorkOrderFindPage.execute({
      pageNo: 1,
      pageSize: 10,
      queryType: 1,
      woType: 2,
      woStatus: 0,
      startTime: '2026-12-01 00:00:00',
      endTime: '2026-12-17 23:59:59',
      woIdOrProjectName: 'WO-0001',
    }, exec)
    assert.equal(orders.code, 200)
    assert.equal(orders.data.records[0].id, 'WO-0001')
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'POST')
    assert.equal(request.path, '/api/v1/chsSystem/mc/mcWorkOrder/findPage')
    assert.deepEqual(request.body, {
      pageNo: 1, pageSize: 10, queryType: 1, woType: 2, woStatus: 0,
      startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59', woIdOrProjectName: 'WO-0001',
    })

    assert.equal(mock.state.loginCalls, 1, 'business calls reuse the cached token')
    assert.equal(mock.userCalls().length, 6)
    const rendered = tools.deviceInfoFindPage.output.render({}, page)
    assert.match(rendered[0].text, /"code": 200/)
    assert.match(rendered[0].text, /演示水泵/)
  } finally {
    globalThis.fetch = originalFetch
    await mock.close()
  }
})

test('input validation returns readable code/msg and never throws from tools', async () => {
  const mock = await startMockPlatform()
  try {
    const { service } = await authenticatedService(mock)
    const tools = Object.fromEntries(createToolDefinitions(service).map(tool => [tool.name, tool]))
    const exec = { signal: new AbortController().signal }
    const before = mock.state.requests.length
    const cases = [
      ['deviceInfoFindPage', { pageNo: 0, pageSize: 10 }, /pageNo/],
      ['deviceInfoFindPage', { pageNo: 1, pageSize: 10, deviceStatus: 3 }, /deviceStatus/],
      ['deviceInfoFindNum', { productId: 9 }, /productId/],
      ['deviceInfoFindDeviceList', { projectId: '42' }, /projectId/],
      ['mcWorkOrderFindPage', { pageNo: 1, pageSize: 10, woStatus: 9 }, /woStatus/],
      ['mcWorkOrderFindPage', 'not-an-object', /JSON 对象/],
    ]
    for (const [name, args, pattern] of cases) {
      const result = await tools[name].execute(args, exec)
      assert.equal(result.code, 400, `${name} should report validation failure`)
      assert.match(result.msg, pattern)
    }
    assert.equal(mock.state.requests.length, before, 'validation failures do not reach the platform')
  } finally {
    await mock.close()
  }
})

test('20202 clears the cached token and prompts login; saved credentials can sign in again', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    mock.state.expireNext = 1
    const expired = await service.deviceInfoFindNum({})
    assert.equal(expired.code, 20202)
    assert.match(expired.msg, /登录已失效，请重新登录/)
    assert.match(expired.msg, /认证失效/)
    assert.equal(service.getPublicState().status, 'expired')
    assert.equal(service.getPublicState().tokenCached, false)
    assert.equal(service.getPublicState().hasSavedCredentials, true)
    assert.equal(JSON.stringify(service.getPublicState()).includes(TOKEN), false)
    assert.equal(credentials.payload().tokenState, 'expired')
    assert.equal('token' in credentials.payload(), false)
    assert.equal(credentials.payload().account, ACCOUNT)

    const callsAfterExpiry = mock.state.requests.length
    const again = await service.deviceInfoFindPage({ pageNo: 1, pageSize: 10 })
    assert.equal(again.code, 20202)
    assert.match(again.msg, /登录已失效/)
    assert.equal(mock.state.requests.length, callsAfterExpiry, 'expired token is not reused')

    const relogin = await service.login(undefined, undefined)
    assert.equal(relogin.code, 200)
    assert.equal(relogin.data.status, 'authenticated')
    assert.equal(mock.state.loginCalls, 2)
    const loginRequest = mock.state.requests.at(-1)
    assert.deepEqual(loginRequest.body, { account: ACCOUNT, pass: PASSWORD })
    assert.equal((await service.deviceInfoFindNum({})).code, 200)
    assert.equal(mock.state.loginCalls, 2)
  } finally {
    await mock.close()
  }
})

test('22002 is reported as readable rate limiting without retries or token persistence', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = makeService(mock)
    await service.init()
    await service.saveBaseUrl(mock.baseUrl)
    mock.state.rateLimitNext = true
    const limited = await service.login(ACCOUNT, PASSWORD)
    assert.equal(limited.code, 22002)
    assert.match(limited.msg, /登录操作过于频繁，请稍后再试/)
    assert.match(limited.msg, /登录操作过于频繁/)
    assert.match(limited.msg, /不会自动重试/)
    assert.equal(mock.state.loginCalls, 1, 'no automatic retry storm')
    assert.equal(service.getPublicState().status, 'anonymous')
    assert.equal(service.getPublicState().tokenCached, false)
    assert.equal(credentials.payload().tokenState, 'anonymous')
    assert.equal('token' in credentials.payload(), false)
    assert.equal('account' in credentials.payload(), false)
  } finally {
    await mock.close()
  }
})

test('credential cleanup failure stays retryable and retry removes saved secrets', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    const requestsBeforeLogout = mock.state.requests.length
    credentials.failWrites = 1
    const failed = await service.logout()
    assert.equal(failed.code, 500)
    assert.match(failed.msg, /尚未完全清除/)
    assert.equal(service.getPublicState().status, 'anonymous')
    assert.equal(service.getPublicState().tokenCached, false)
    assert.equal(service.getPublicState().logoutPending, true)
    assert.equal((await service.deviceInfoFindNum({})).code, 401, 'in-memory token is no longer usable')
    assert.equal(credentials.payload().tokenState, 'authenticated', 'the simulated disk failure left the old record')
    assert.equal(mock.state.loginCalls, 1)

    const retried = await service.logout()
    assert.equal(retried.code, 200)
    assert.equal(retried.data.status, 'anonymous')
    assert.equal(retried.data.logoutPending, false)
    assert.equal(retried.data.hasSavedCredentials, false)
    assert.deepEqual(Object.keys(credentials.payload()).sort(), [
      'baseUrl', 'notificationIntervalSec', 'notificationsEnabled', 'tokenState', 'version',
    ])
    assert.equal(JSON.stringify(retried).includes(TOKEN), false)
    assert.equal(mock.state.requests.length, requestsBeforeLogout, 'both logout attempts stay local')
  } finally {
    await mock.close()
  }
})

test('logout removes saved account, password and token but keeps base URL; base URL changes also clear secrets', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    const loggedOut = await service.logout()
    assert.equal(loggedOut.code, 200)
    assert.equal(loggedOut.data.status, 'anonymous')
    assert.equal(loggedOut.data.hasSavedCredentials, false)
    assert.equal(loggedOut.data.tokenCached, false)
    assert.equal('accountMasked' in loggedOut.data, false)
    const serialized = JSON.stringify(loggedOut)
    for (const secret of [ACCOUNT, PASSWORD, TOKEN]) assert.equal(serialized.includes(secret), false)
    assert.deepEqual(Object.keys(credentials.payload()).sort(), [
      'baseUrl', 'notificationIntervalSec', 'notificationsEnabled', 'tokenState', 'version',
    ])
    assert.equal(credentials.payload().baseUrl, mock.baseUrl)
    assert.equal(credentials.payload().tokenState, 'anonymous')
    assert.equal((await service.deviceInfoFindDeviceList({})).code, 401)
    assert.equal(mock.state.requests.length, 1, 'logout is local and no business request is made')
    assert.equal((await service.login('', '')).code, 400)

    await service.login(ACCOUNT, PASSWORD)
    const previousOriginRequests = mock.state.requests.length
    assert.equal((await service.saveBaseUrl('ftp://example.invalid/api')).code, 400)
    assert.equal((await service.saveBaseUrl('https://user:pass@example.invalid/api')).code, 400)
    assert.equal((await service.saveBaseUrl('https://example.invalid/api?x=1')).code, 400)
    assert.equal(mock.state.requests.length, previousOriginRequests)

    const changed = await service.saveBaseUrl('https://maintenance.example.invalid/api/')
    assert.equal(changed.code, 200)
    assert.equal(changed.data.baseUrl, 'https://maintenance.example.invalid/api')
    assert.equal(changed.data.status, 'anonymous')
    assert.equal(changed.data.hasSavedCredentials, false)
    assert.equal(changed.data.tokenCached, false)
    assert.deepEqual(Object.keys(credentials.payload()).sort(), [
      'baseUrl', 'notificationIntervalSec', 'notificationsEnabled', 'tokenState', 'version',
    ])
    assert.equal(JSON.stringify(changed).includes(TOKEN), false)
    assert.equal(JSON.stringify(changed).includes(PASSWORD), false)
    assert.equal((await service.deviceInfoFindNum({})).code, 401)
    assert.equal(mock.state.requests.length, previousOriginRequests)
  } finally {
    await mock.close()
  }
})

test('transport failures, malformed replies and missing token become readable errors', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = makeService(mock)
    await service.init()
    await service.saveBaseUrl('http://127.0.0.1:1/unreachable')
    const network = await service.login(ACCOUNT, PASSWORD)
    assert.equal(network.code, 502)
    assert.match(network.msg, /无法连接维保平台/)
    assert.equal('token' in network, false)

    await service.saveBaseUrl(mock.baseUrl)
    mock.state.omitToken = true
    const missingToken = await service.login(ACCOUNT, PASSWORD)
    assert.equal(missingToken.code, 502)
    assert.match(missingToken.msg, /未包含有效 token/)
    assert.equal(service.getPublicState().status, 'anonymous')
    assert.equal(credentials.payload().tokenState, 'anonymous')

    mock.state.omitToken = false
    mock.state.malformed = true
    const malformed = await service.login(ACCOUNT, PASSWORD)
    assert.equal(malformed.code, 502)
    assert.match(malformed.msg, /无法解析/)
    mock.state.malformed = false

    assert.equal((await service.login(ACCOUNT, PASSWORD)).code, 200)
    mock.state.malformed = true
    const badBusiness = await service.deviceInfoFindNum({})
    assert.equal(badBusiness.code, 502)
    assert.match(badBusiness.msg, /无法解析/)
    assert.equal(service.getPublicState().status, 'authenticated', 'malformed responses do not destroy a valid cached session')
  } finally {
    await mock.close()
  }
})

test('timeout covers a response body that stalls after headers arrive', async () => {
  const mock = await startMockPlatform()
  try {
    const credentials = new MemoryCredentials()
    const service = new MaintenanceService({}, {
      credentials,
      fetchImpl: globalThis.fetch,
      timeoutMs: 120,
    })
    await service.init()
    await service.saveBaseUrl(mock.baseUrl)
    mock.state.stallResponseBody = true
    const started = Date.now()
    const result = await service.login(ACCOUNT, PASSWORD)
    const elapsed = Date.now() - started
    assert.equal(result.code, 502)
    assert.match(result.msg, /读取维保平台响应失败：请求超时/)
    assert.ok(elapsed < 1500, `stalled body should abort near the configured timeout, took ${elapsed}ms`)
    assert.equal(service.getPublicState().status, 'anonymous')
    assert.equal(service.getPublicState().tokenCached, false)
    assert.equal(credentials.payload().tokenState, 'anonymous')
    assert.equal('token' in credentials.payload(), false)
  } finally {
    await mock.close()
  }
})

test('same-origin bridge returns sanitized JSON for state, login, refresh and read-only pages', async () => {
  const mock = await startMockPlatform()
  const { service, credentials } = makeService(mock)
  await service.init()
  const handler = createApiHandler(service)
  const bridge = http.createServer((req, res) => { void handler(req, res) })
  const port = await listen(bridge)
  const base = `http://127.0.0.1:${port}${API_PREFIX}`
  async function call(path, init) {
    const response = await fetch(`${base}${path}`, init)
    return { status: response.status, headers: response.headers, body: await response.json() }
  }
  const post = (path, body, contentType = 'application/json') => call(path, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: JSON.stringify(body),
  })
  try {
    let reply = await call('/state')
    assert.equal(reply.status, 200)
    assert.equal(reply.headers.get('cache-control'), 'no-store')
    assert.equal(reply.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.status, 'anonymous')
    assert.equal(JSON.stringify(reply.body).includes('password'), false)

    reply = await post('/config', { baseUrl: mock.baseUrl })
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.baseUrl, mock.baseUrl)
    reply = await post('/login', { account: ACCOUNT, password: PASSWORD })
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.status, 'authenticated')
    assert.equal(reply.body.data.tokenCached, true)
    for (const secret of [ACCOUNT, PASSWORD, TOKEN]) assert.equal(JSON.stringify(reply.body).includes(secret), false)

    reply = await post('/test', {})
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.authenticated, true)
    assert.equal(reply.body.data.reachable, true)
    assert.deepEqual(reply.body.data.stats, { totalNum: 3, onlineNum: 2, activeNum: 1 })

    reply = await call('/devices?pageNo=1&pageSize=10&deviceName=%E6%BC%94%E7%A4%BA%E6%B0%B4%E6%B3%B5&deviceStatus=1')
    assert.equal(reply.body.code, 200)
    assert.deepEqual(reply.body.data.stats, { totalNum: 3, onlineNum: 2, activeNum: 1 })
    assert.equal(reply.body.data.page.total, 1)
    assert.equal(reply.body.data.page.records[0].deviceShowName, '演示水泵')
    const deviceRequest = mock.state.requests.at(-2)
    assert.equal(deviceRequest.path, '/api/v1/chsSystem/dev/deviceInfo/findNum')
    assert.deepEqual(deviceRequest.body, {})
    const pageRequest = mock.state.requests.at(-1)
    assert.equal(pageRequest.path, '/api/v1/chsSystem/dev/deviceInfo/findPage')
    assert.deepEqual(pageRequest.body, { pageNo: 1, pageSize: 10, deviceStatus: 1, deviceName: '演示水泵' })

    reply = await call('/workorders?pageNo=2&pageSize=5&woStatus=0&woIdOrProjectName=WO-0001')
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.current, 2)
    assert.equal(reply.body.data.size, 5)
    const orderRequest = mock.state.requests.at(-1)
    assert.deepEqual(orderRequest.body, { pageNo: 2, pageSize: 5, woStatus: 0, woIdOrProjectName: 'WO-0001' })

    reply = await call('/state')
    assert.equal(reply.body.data.tokenCached, true)
    for (const secret of [ACCOUNT, PASSWORD, TOKEN]) assert.equal(JSON.stringify(reply.body).includes(secret), false)
    assert.equal('token' in reply.body.data, false)
    assert.equal('password' in reply.body.data, false)
    assert.equal('account' in reply.body.data, false)

    reply = await post('/login', { account: ACCOUNT, password: PASSWORD }, 'text/plain')
    assert.equal(reply.status, 415)
    assert.equal(reply.body.code, 415)
    reply = await call('/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    assert.equal(reply.status, 404)
    reply = await call('/unknown')
    assert.equal(reply.status, 404)

    reply = await post('/logout', {})
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.status, 'anonymous')
    for (const secret of [ACCOUNT, PASSWORD, TOKEN]) assert.equal(JSON.stringify(reply.body).includes(secret), false)
    assert.equal((await call('/devices')).body.code, 401)
    assert.equal((await call('/workorders')).body.code, 401)
    assert.equal(credentials.payload().tokenState, 'anonymous')
  } finally {
    await close(bridge)
    await mock.close()
  }
})

test('bridge reports platform expiry and keeps every response free of cached secrets', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    const handler = createApiHandler(service)
    const bridge = http.createServer((req, res) => { void handler(req, res) })
    const port = await listen(bridge)
    const base = `http://127.0.0.1:${port}${API_PREFIX}`
    try {
      mock.state.expireNext = 1
      const response = await fetch(`${base}/devices?pageNo=1&pageSize=10`)
      const body = await response.json()
      assert.equal(response.status, 200)
      assert.equal(body.code, 20202)
      assert.match(body.msg, /登录已失效，请重新登录/)
      assert.equal(JSON.stringify(body).includes(TOKEN), false)
      const state = await (await fetch(`${base}/state`)).json()
      assert.equal(state.data.status, 'expired')
      assert.equal(state.data.tokenCached, false)
      assert.equal(state.data.hasSavedCredentials, true)
      assert.equal(JSON.stringify(state).includes(TOKEN), false)
      assert.equal(credentials.payload().tokenState, 'expired')
      assert.equal('token' in credentials.payload(), false)
      const reachable = await (await fetch(`${base}/test`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      })).json()
      assert.equal(reachable.code, 200)
      assert.equal(reachable.data.authenticated, false)
      assert.equal(reachable.data.reachable, true)
      assert.equal(mock.state.loginCalls, 1)
    } finally {
      await close(bridge)
    }
  } finally {
    await mock.close()
  }
})

test('new read tools call documented methods, paths and body shapes', async () => {
  const mock = await startMockPlatform()
  try {
    const { service } = await authenticatedService(mock)
    const tools = Object.fromEntries(createToolDefinitions(service).map(tool => [tool.name, tool]))
    const exec = { signal: new AbortController().signal }

    let result = await tools.mcWorkOrderGetDetail.execute({ id: 'WO-0001' }, exec)
    assert.equal(result.code, 200)
    assert.equal(result.data.id, 'WO-0001')
    let request = mock.state.requests.at(-1)
    assert.equal(request.method, 'GET')
    assert.equal(request.path, '/api/v1/chsSystem/mc/mcWorkOrder/getDetail')
    assert.deepEqual(request.query, { id: 'WO-0001' })

    result = await tools.mcWorkOrderFindDealProcessList.execute({ woId: 'WO-0001', type: 0 }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.path, '/api/v1/chsSystem/mc/mcWorkOrder/findDealProcessList')
    assert.deepEqual(request.query, { woId: 'WO-0001', type: '0' })

    result = await tools.mcWorkOrderFindProcessList.execute({ id: 'WO-0001' }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.path, '/api/v1/chsSystem/mc/mcWorkOrder/findProcessList')
    assert.deepEqual(request.query, { id: 'WO-0001' })

    result = await tools.mcWorkOrderFindWoMountList.execute({ woId: 'WO-0001' }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.path, '/api/v1/chsSystem/mc/mcWorkOrder/findWoMountList')
    assert.deepEqual(request.query, { woId: 'WO-0001' })

    result = await tools.mcPlanFindPage.execute({
      pageNo: 1, pageSize: 10, planStatus: 1, startTime: '2026-12-01 00:00:00',
      endTime: '2026-12-17 23:59:59', idOrPrincipal: '张工', id: 'PLAN-0001',
    }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'POST')
    assert.equal(request.path, '/api/v1/chsSystem/mc/mcPlan/findPage')
    assert.deepEqual(request.body, {
      pageNo: 1, pageSize: 10, planStatus: 1, startTime: '2026-12-01 00:00:00',
      endTime: '2026-12-17 23:59:59', idOrPrincipal: '张工', id: 'PLAN-0001',
    })

    result = await tools.mcPlanGetDetail.execute({ id: 'PLAN-0001', triggerType: '1' }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'GET')
    assert.equal(request.path, '/api/v1/chsSystem/mc/mcPlan/getDetail')
    assert.deepEqual(request.query, { id: 'PLAN-0001', triggerType: '1' })

    result = await tools.alarmConfigFindPage.execute({
      pageNo: 1, pageSize: 10, alarmLevel: 0, alarmType: '超高限',
      alarmRegionId: 1, deviceId: 7, hasPushPerson: 1,
    }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'POST')
    assert.equal(request.path, '/api/v1/chsSystem/alarm/alarmConfig/findPage')
    assert.deepEqual(request.body, {
      pageNo: 1, pageSize: 10, alarmLevel: 0, alarmType: '超高限',
      alarmRegionId: 1, deviceId: 7, hasPushPerson: 1,
    })

    result = await tools.alarmRecordFindPage.execute({
      pageNo: 1, pageSize: 10, alarmLevel: 0, alarmType: '超高限', alarmRegionId: 1,
      alarmStatus: 0, startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59',
      boxId: 3, deviceName: '演示水泵', id: 21,
    }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.method, 'POST')
    assert.equal(request.path, '/api/v1/chsSystem/alarm/alarmRecord/findPage')
    assert.deepEqual(request.body, {
      pageNo: 1, pageSize: 10, alarmLevel: 0, alarmType: '超高限', alarmRegionId: 1,
      alarmStatus: 0, startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59',
      boxId: 3, deviceName: '演示水泵', id: 21,
    })

    result = await tools.alarmRecordFindAlarmTrend.execute({
      startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59',
    }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.path, '/api/v1/chsSystem/alarm/alarmRecord/findAlarmTrend')
    assert.deepEqual(request.body, { startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59' })

    result = await tools.alarmRecordFindNumGroupByAlarmType.execute({
      startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59', alarmRegionId: 1,
    }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.path, '/api/v1/chsSystem/alarm/alarmRecord/findNumGroupByAlarmType')
    assert.deepEqual(request.body, {
      startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59', alarmRegionId: 1,
    })

    result = await tools.alarmRecordFindNumGroupByAlarmDevice.execute({
      startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59',
    }, exec)
    assert.equal(result.code, 200)
    request = mock.state.requests.at(-1)
    assert.equal(request.path, '/api/v1/chsSystem/alarm/alarmRecord/findNumGroupByAlarmDevice')
    assert.deepEqual(request.body, { startTime: '2026-12-01 00:00:00', endTime: '2026-12-17 23:59:59' })

    assert.equal(mock.state.loginCalls, 1, 'business calls reuse the cached token')
  } finally {
    await mock.close()
  }
})

test('work-order actions validate status, write, read back latest detail and audit locally', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)

    let result = await service.executeWorkOrderAction({
      action: 'receive', id: 'WO-RECEIVE', requestId: 'req-receive-1',
    })
    assert.equal(result.code, 200)
    assert.equal(result.data.action, 'receive')
    assert.equal(result.data.beforeStatus, 1)
    assert.equal(result.data.afterStatus, 0)
    assert.equal(result.data.workOrder.woStatus, 0)
    assert.equal(result.data.workOrder.lastDealProcessDescription, '已接单')
    assert.equal(result.data.requestId, 'req-receive-1')
    assert.equal(result.data.audit.recorded, true)
    assert.deepEqual(result.data.audit.record, {
      time: '2026-12-17T16:00:00.000Z',
      action: 'receive',
      workOrderId: 'WO-RECEIVE',
      result: 'success',
      requestId: 'req-receive-1',
      beforeStatus: 1,
      afterStatus: 0,
      code: 200,
      msg: 'success',
    })
    let requests = mock.state.requests.slice(-3)
    assert.deepEqual(requests.map(request => `${request.method} ${request.path}`), [
      'GET /api/v1/chsSystem/mc/mcWorkOrder/getDetail',
      'GET /api/v1/chsSystem/mc/mcWorkOrder/updateReceive',
      'GET /api/v1/chsSystem/mc/mcWorkOrder/getDetail',
    ])
    assert.deepEqual(requests[0].query, { id: 'WO-RECEIVE' })
    assert.deepEqual(requests[1].query, { id: 'WO-RECEIVE' })
    assert.deepEqual(requests[2].query, { id: 'WO-RECEIVE' })

    result = await service.mcWorkOrderUpdateDeal({
      id: 'WO-0001',
      upLoadCode: 1,
      description: '处理结果',
      mountList: [{ mountId: 5, mountNum: 2, mountStatus: 1, mountTotal: 25 }],
    })
    assert.equal(result.code, 200)
    assert.equal(result.data.beforeStatus, 0)
    assert.equal(result.data.afterStatus, 2)
    assert.equal(result.data.workOrder.woStatus, 2)
    assert.equal(result.data.workOrder.lastDealProcessDescription, '处理结果')
    assert.equal(result.data.platformData, 777)
    assert.match(result.data.requestId, /^[0-9a-f-]{36}$/i)
    assert.equal(result.data.audit.record.action, 'deal')
    requests = mock.state.requests.slice(-3)
    assert.deepEqual(requests.map(request => `${request.method} ${request.path}`), [
      'GET /api/v1/chsSystem/mc/mcWorkOrder/getDetail',
      'POST /api/v1/chsSystem/mc/mcWorkOrder/updateDeal',
      'GET /api/v1/chsSystem/mc/mcWorkOrder/getDetail',
    ])
    assert.deepEqual(requests[1].body, {
      id: 'WO-0001',
      upLoadCode: 1,
      description: '处理结果',
      mountList: [{ mountId: 5, mountNum: 2, mountStatus: 1, mountTotal: 25 }],
    })

    result = await service.mcWorkOrderUpdateFinish({ id: 'WO-0001', requestId: 'req-finish-1' })
    assert.equal(result.code, 200)
    assert.equal(result.data.beforeStatus, 2)
    assert.equal(result.data.afterStatus, 3)
    assert.equal(result.data.workOrder.woStatus, 3)
    assert.equal(result.data.requestId, 'req-finish-1')
    requests = mock.state.requests.slice(-3)
    assert.deepEqual(requests.map(request => request.path), [
      '/api/v1/chsSystem/mc/mcWorkOrder/getDetail',
      '/api/v1/chsSystem/mc/mcWorkOrder/updateFinish',
      '/api/v1/chsSystem/mc/mcWorkOrder/getDetail',
    ])
    assert.deepEqual(requests[1].query, { id: 'WO-0001' })

    result = await service.mcWorkOrderUpdateGiveUp({
      id: 'WO-GIVEUP', confirmed: true, requestId: 'req-giveup-1',
    })
    assert.equal(result.code, 200)
    assert.equal(result.data.beforeStatus, 0)
    assert.equal(result.data.afterStatus, 4)
    assert.equal(result.data.workOrder.woStatus, 4)
    assert.equal(result.data.requestId, 'req-giveup-1')
    requests = mock.state.requests.slice(-3)
    assert.equal(requests[1].path, '/api/v1/chsSystem/mc/mcWorkOrder/updateGiveUp')
    assert.deepEqual(requests[1].query, { id: 'WO-GIVEUP' })

    const beforeInvalid = mock.state.requests.length
    result = await service.executeWorkOrderAction({
      action: 'deal', id: 'WO-GIVEUP2', upLoadCode: 1, requestId: 'req-invalid-state',
    })
    assert.equal(result.code, 409)
    assert.match(result.msg, /待接单/)
    assert.equal(mock.state.requests.length, beforeInvalid + 1, 'state rejection only performs the initial read')
    assert.equal(mock.state.requests.at(-1).path, '/api/v1/chsSystem/mc/mcWorkOrder/getDetail')
    const invalidAudit = credentials.audits.at(-1)
    assert.equal(invalidAudit.action, 'deal')
    assert.equal(invalidAudit.workOrderId, 'WO-GIVEUP2')
    assert.equal(invalidAudit.requestId, 'req-invalid-state')
    assert.equal(invalidAudit.result, 'failure')
    assert.equal(invalidAudit.code, 409)

    const beforeBadAction = mock.state.requests.length
    result = await service.executeWorkOrderAction({
      action: 'delete', id: 'WO-0001', requestId: 'req-bad-action',
    })
    assert.equal(result.code, 400)
    assert.match(result.msg, /不支持的工单操作/)
    assert.equal(mock.state.requests.length, beforeBadAction)
    assert.equal(credentials.audits.at(-1).result, 'failure')

    result = await service.executeWorkOrderAction({
      action: 'deal', id: 'WO-0001', requestId: 'req-bad-deal',
    })
    assert.equal(result.code, 400)
    assert.match(result.msg, /upLoadCode/)
    assert.equal(mock.state.requests.length, beforeBadAction)

    const beforeInvalidReceive = mock.state.requests.length
    result = await service.executeWorkOrderAction({
      action: 'receive', id: 'WO-PROGRESS', requestId: 'req-invalid-receive',
    })
    assert.equal(result.code, 409)
    assert.equal(mock.state.requests.length, beforeInvalidReceive + 1)

    const beforeInvalidFinish = mock.state.requests.length
    result = await service.executeWorkOrderAction({
      action: 'finish', id: 'WO-0001', requestId: 'req-invalid-finish',
    })
    assert.equal(result.code, 409)
    assert.equal(mock.state.requests.length, beforeInvalidFinish + 1)

    result = await service.executeWorkOrderAction({
      action: 'giveUp', id: 'WO-DONE', confirmed: true, requestId: 'req-invalid-giveup',
    })
    assert.equal(result.code, 409)
    assert.match(result.msg, /已完成/)
  } finally {
    await mock.close()
  }
})

test('work-order giveUp requires confirmed=true in service and tools without contacting platform', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    const tools = Object.fromEntries(createToolDefinitions(service).map(tool => [tool.name, tool]))
    const exec = { signal: new AbortController().signal }
    const requestsBefore = mock.state.requests.length

    let result = await service.executeWorkOrderAction({
      action: 'giveUp', id: 'WO-GIVEUP2', requestId: 'req-giveup-missing',
    })
    assert.equal(result.code, 400)
    assert.match(result.msg, /二次确认/)
    assert.equal(mock.state.requests.length, requestsBefore)

    result = await service.mcWorkOrderUpdateGiveUp({ id: 'WO-GIVEUP2', confirmed: false })
    assert.equal(result.code, 400)
    assert.match(result.msg, /confirmed/)
    assert.equal(mock.state.requests.length, requestsBefore)

    result = await tools.mcWorkOrderUpdateGiveUp.execute({ id: 'WO-GIVEUP2', confirmed: false }, exec)
    assert.equal(result.code, 400)
    assert.match(result.msg, /confirmed/)
    assert.equal(mock.state.requests.length, requestsBefore)
    assert.equal(credentials.audits.length, 3)
    for (const audit of credentials.audits) {
      assert.equal(audit.action, 'giveUp')
      assert.equal(audit.result, 'failure')
      assert.equal(audit.code, 400)
    }

    const beforeDetail = await service.mcWorkOrderGetDetail({ id: 'WO-GIVEUP2' })
    assert.equal(beforeDetail.data.woStatus, 1, 'unconfirmed giveUp leaves platform status unchanged')

    result = await tools.mcWorkOrderUpdateGiveUp.execute({ id: 'WO-GIVEUP2', confirmed: true }, exec)
    assert.equal(result.code, 200)
    assert.equal(result.data.workOrder.woStatus, 4)
    assert.equal(credentials.audits.at(-1).result, 'success')
  } finally {
    await mock.close()
  }
})

test('duplicate work-order action requestId submits one write and shares the result', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    mock.state.delayMs = 20
    try {
      const args = { action: 'receive', id: 'WO-RECEIVE', requestId: 'req-double-1' }
      const [first, second] = await Promise.all([
        service.executeWorkOrderAction(args),
        service.executeWorkOrderAction({ ...args }),
      ])
      assert.equal(first.code, 200)
      assert.equal(second.code, 200)
      assert.equal(first.data.afterStatus, 0)
      assert.equal(second.data.afterStatus, 0)
      assert.equal(first.data.requestId, 'req-double-1')
      assert.equal(second.data.requestId, 'req-double-1')
      const writes = mock.state.requests.filter(request => request.path.endsWith('/updateReceive'))
      assert.equal(writes.length, 1, 'a duplicate requestId must not replay the write')
      assert.equal(credentials.audits.filter(entry => entry.action === 'receive').length, 1)
    } finally {
      mock.state.delayMs = 0
    }
  } finally {
    await mock.close()
  }
})

test('work-order audit persists time/action/id/result/requestId as local JSONL without secrets', async () => {
  const mock = await startMockPlatform()
  const dir = mkdtempSync(join(tmpdir(), 'dsh-maint-audit-'))
  const auditPath = join(dir, 'workorder-audit.jsonl')
  try {
    const credentials = new MemoryCredentials()
    const { service } = makeService(mock, credentials, { auditWriter: null, auditPath })
    await service.init()
    assert.equal((await service.saveBaseUrl(mock.baseUrl)).code, 200)
    assert.equal((await service.login(ACCOUNT, PASSWORD)).code, 200)

    let result = await service.executeWorkOrderAction({
      action: 'receive', id: 'WO-RECEIVE', requestId: 'audit-req-1',
    })
    assert.equal(result.code, 200)
    assert.equal(result.data.audit.recorded, true)
    result = await service.executeWorkOrderAction({
      action: 'giveUp', id: 'WO-GIVEUP2', requestId: 'audit-req-2',
    })
    assert.equal(result.code, 400)

    const raw = readFileSync(auditPath, 'utf8')
    assert.equal(raw.includes(TOKEN), false)
    assert.equal(raw.includes(PASSWORD), false)
    const entries = raw.trim().split(/\r?\n/).map(line => JSON.parse(line))
    assert.equal(entries.length, 2)
    assert.equal(entries[0].time, '2026-12-17T16:00:00.000Z')
    assert.equal(entries[0].action, 'receive')
    assert.equal(entries[0].workOrderId, 'WO-RECEIVE')
    assert.equal(entries[0].result, 'success')
    assert.equal(entries[0].requestId, 'audit-req-1')
    assert.equal(entries[0].beforeStatus, 1)
    assert.equal(entries[0].afterStatus, 0)
    assert.equal(entries[1].action, 'giveUp')
    assert.equal(entries[1].workOrderId, 'WO-GIVEUP2')
    assert.equal(entries[1].result, 'failure')
    assert.equal(entries[1].requestId, 'audit-req-2')
    assert.equal(entries[1].code, 400)
  } finally {
    await mock.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('work-order action RPC validates login, confirmation, write 20202 and returns read-back detail', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    const handler = createWorkOrderActionHandler(service)
    const bridge = http.createServer((req, res) => { void handler(req, res) })
    const port = await listen(bridge)
    const actionUrl = `http://127.0.0.1:${port}${WORKORDER_ACTION_PATH}`
    const post = async (body, headers = {}) => {
      const response = await fetch(actionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
      })
      return { status: response.status, body: await response.json() }
    }
    try {
      let reply = await post({ action: 'receive', id: 'WO-RECEIVE', requestId: 'rpc-receive-1' })
      assert.equal(reply.status, 200)
      assert.equal(reply.body.code, 200)
      assert.equal(reply.body.data.workOrder.woStatus, 0)
      assert.equal(reply.body.data.audit.recorded, true)
      assert.equal(JSON.stringify(reply.body).includes(TOKEN), false)
      assert.equal(JSON.stringify(reply.body).includes(PASSWORD), false)

      const beforeUnconfirmed = mock.state.requests.length
      reply = await post({ action: 'giveUp', id: 'WO-GIVEUP2', requestId: 'rpc-giveup-unconfirmed' })
      assert.equal(reply.status, 200)
      assert.equal(reply.body.code, 400)
      assert.match(reply.body.msg, /confirmed|二次确认/)
      assert.equal(mock.state.requests.length, beforeUnconfirmed)

      reply = await post({ action: 'deal', id: 'WO-0001', upLoadCode: 1, description: 'RPC 处理', requestId: 'rpc-deal-1' })
      assert.equal(reply.body.code, 200)
      assert.equal(reply.body.data.afterStatus, 2)
      assert.equal(reply.body.data.workOrder.woStatus, 2)

      let response = await fetch(actionUrl, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}',
      })
      assert.equal(response.status, 415)
      assert.equal((await response.json()).code, 415)

      response = await fetch(actionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{bad-json',
      })
      assert.equal(response.status, 400)
      assert.equal((await response.json()).code, 400)

      response = await fetch(actionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'sec-fetch-site': 'cross-site' },
        body: JSON.stringify({ action: 'receive', id: 'WO-GIVEUP2' }),
      })
      assert.equal(response.status, 403)

      response = await fetch(actionUrl, { method: 'GET' })
      assert.equal(response.status, 405)
      assert.equal((await response.json()).code, 405)

      response = await fetch(`http://127.0.0.1:${port}/ops-maintenance/workorder/other`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      })
      assert.equal(response.status, 404)

      mock.state.expireNext = 1
      reply = await post({ action: 'receive', id: 'WO-GIVEUP2', requestId: 'rpc-expired-1' })
      assert.equal(reply.body.code, 20202)
      assert.match(reply.body.msg, /登录已失效，请重新登录/)
      assert.equal(credentials.payload().tokenState, 'expired')
      const afterExpired = mock.state.requests.length
      reply = await post({ action: 'receive', id: 'WO-GIVEUP2', requestId: 'rpc-expired-2' })
      assert.equal(reply.body.code, 20202)
      assert.equal(mock.state.requests.length, afterExpired, 'expired session never reaches platform')
    } finally {
      await close(bridge)
    }
  } finally {
    await mock.close()
  }
})

test('work-order action RPC reports 20202 when the platform expires during a write', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    mock.state.expireOnWrite = true
    const result = await service.executeWorkOrderAction({
      action: 'receive', id: 'WO-RECEIVE', requestId: 'req-write-expired',
    })
    assert.equal(result.code, 20202)
    assert.match(result.msg, /登录已失效/)
    assert.equal(credentials.payload().tokenState, 'expired')
    assert.equal(mock.state.workOrders.get('WO-RECEIVE').woStatus, 1)
    assert.equal(credentials.audits.at(-1).result, 'failure')
    assert.equal(credentials.audits.at(-1).code, 20202)
  } finally {
    await mock.close()
  }
})

test('work-order action RPC refuses anonymous requests before any platform call', async () => {
  const mock = await startMockPlatform()
  try {
    const { service } = makeService(mock)
    await service.init()
    const handler = createWorkOrderActionHandler(service)
    const bridge = http.createServer((req, res) => { void handler(req, res) })
    const port = await listen(bridge)
    try {
      const response = await fetch(`http://127.0.0.1:${port}${WORKORDER_ACTION_PATH}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'receive', id: 'WO-RECEIVE', requestId: 'anon-1' }),
      })
      const body = await response.json()
      assert.equal(response.status, 200)
      assert.equal(body.code, 401)
      assert.match(body.msg, /尚未登录/)
      assert.equal(mock.state.requests.length, 0)
    } finally {
      await close(bridge)
    }
  } finally {
    await mock.close()
  }
})

test('work-order write tools call documented endpoints and expose latest detail', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = await authenticatedService(mock)
    const tools = Object.fromEntries(createToolDefinitions(service).map(tool => [tool.name, tool]))
    const exec = { signal: new AbortController().signal }
    assert.equal(tools.mcWorkOrderUpdateReceive.isConcurrencySafe({}), false)
    assert.equal(tools.mcWorkOrderUpdateGiveUp.isConcurrencySafe({}), false)
    assert.equal(tools.mcWorkOrderUpdateGiveUp.presentCall({}).kind, 'delete')

    let result = await tools.mcWorkOrderUpdateReceive.execute({ id: 'WO-RECEIVE' }, exec)
    assert.equal(result.code, 200)
    assert.equal(result.data.workOrder.woStatus, 0)
    assert.ok(result.data.requestId)
    let requests = mock.state.requests.slice(-3)
    assert.deepEqual(requests.map(request => `${request.method} ${request.path}`), [
      'GET /api/v1/chsSystem/mc/mcWorkOrder/getDetail',
      'GET /api/v1/chsSystem/mc/mcWorkOrder/updateReceive',
      'GET /api/v1/chsSystem/mc/mcWorkOrder/getDetail',
    ])
    assert.deepEqual(requests[1].query, { id: 'WO-RECEIVE' })

    result = await tools.mcWorkOrderUpdateDeal.execute({
      id: 'WO-0001', upLoadCode: 0, description: '工具处理',
    }, exec)
    assert.equal(result.code, 200)
    assert.equal(result.data.workOrder.woStatus, 2)
    requests = mock.state.requests.slice(-3)
    assert.equal(requests[1].method, 'POST')
    assert.equal(requests[1].path, '/api/v1/chsSystem/mc/mcWorkOrder/updateDeal')
    assert.deepEqual(requests[1].body, { id: 'WO-0001', upLoadCode: 0, description: '工具处理' })

    result = await tools.mcWorkOrderUpdateFinish.execute({ id: 'WO-0001' }, exec)
    assert.equal(result.code, 200)
    assert.equal(result.data.workOrder.woStatus, 3)
    requests = mock.state.requests.slice(-3)
    assert.equal(requests[1].path, '/api/v1/chsSystem/mc/mcWorkOrder/updateFinish')
    assert.deepEqual(requests[1].query, { id: 'WO-0001' })

    result = await tools.mcWorkOrderUpdateGiveUp.execute({ id: 'WO-GIVEUP', confirmed: true }, exec)
    assert.equal(result.code, 200)
    assert.equal(result.data.workOrder.woStatus, 4)
    requests = mock.state.requests.slice(-3)
    assert.equal(requests[1].path, '/api/v1/chsSystem/mc/mcWorkOrder/updateGiveUp')
    assert.deepEqual(requests[1].query, { id: 'WO-GIVEUP' })
    assert.equal(JSON.stringify(result).includes(TOKEN), false)
    assert.equal(JSON.stringify(result).includes(PASSWORD), false)
    assert.equal(credentials.audits.filter(entry => entry.result === 'success').length, 4)
  } finally {
    await mock.close()
  }
})

test('work-order tool outputs keep compact model summaries and expose grouped client metadata', async () => {
  const mock = await startMockPlatform()
  try {
    const { service } = await authenticatedService(mock)
    const tools = Object.fromEntries(createToolDefinitions(service).map(tool => [tool.name, tool]))
    const exec = { signal: new AbortController().signal }

    const fixture = {
      code: 200,
      msg: 'success',
      data: {
        total: 6,
        size: 10,
        current: 1,
        pages: 1,
        records: [
          {
            id: 'WO-A', projectName: '项目甲', deviceId: 7, deviceShowName: '水泵一号', deviceName: 'pump-a',
            woType: 0, woStatus: 0, urgencyDegree: 0, createName: '创建人甲', createTime: '2026-12-17 10:00:00',
            principal: '张工', description: '待处理描述甲', lastDealProcessDescription: '',
            secretExtra: 'model-should-not-see-extra',
          },
          {
            id: 'WO-B', projectName: '项目乙', deviceId: 8, deviceShowName: '水泵二号', deviceName: 'pump-b',
            woType: 1, woStatus: 1, urgencyDegree: 1, createName: '创建人乙', createTime: '2026-12-17 11:00:00',
            principal: '李工', description: '待接单描述乙', lastDealProcessDescription: '',
          },
          {
            id: 'WO-C', projectName: '项目丙', deviceId: 9, deviceShowName: '水泵三号', deviceName: 'pump-c',
            woType: 2, woStatus: 2, urgencyDegree: 2, createName: '创建人丙', createTime: '2026-12-17 12:00:00',
            principal: '王工', description: '处理中描述丙', lastDealProcessDescription: '处理中',
          },
          {
            id: 'WO-D', projectName: '项目丁', deviceId: 10, deviceShowName: '水泵四号', deviceName: 'pump-d',
            woType: 3, woStatus: 3, urgencyDegree: 0, createName: '创建人丁', createTime: '2026-12-17 13:00:00',
            principal: '赵工', description: '已完成描述丁', lastDealProcessDescription: '',
          },
          {
            id: 'WO-E', projectName: '项目戊', deviceId: 11, deviceShowName: '水泵五号', deviceName: 'pump-e',
            woType: 4, woStatus: 4, urgencyDegree: 1, createName: '创建人戊', createTime: '2026-12-17 14:00:00',
            principal: '钱工', description: '已放弃描述戊', lastDealProcessDescription: '',
          },
          {
            id: 'WO-F', projectName: '项目己', deviceId: 12, deviceShowName: '水泵六号', deviceName: 'pump-f',
            woType: 1, woStatus: 0, urgencyDegree: 2, createName: '创建人己', createTime: '2026-12-17 15:00:00',
            principal: '孙工', description: '待处理描述己', lastDealProcessDescription: '',
          },
        ],
      },
    }
    const args = { pageNo: 1, pageSize: 10, woStatus: 0, woType: 2, woIdOrProjectName: '水泵' }
    const renderedFind = tools.mcWorkOrderFindPage.output.render(args, fixture).map(block => block.text).join('\n')
    assert.match(renderedFind, /工单查询成功/)
    assert.match(renderedFind, /共 6 条/)
    assert.match(renderedFind, /待处理 2 条/)
    assert.match(renderedFind, /待接单 1 条/)
    assert.doesNotMatch(renderedFind, /WO-A|待处理描述甲|model-should-not-see-extra|"records"/)

    const findMeta = tools.mcWorkOrderFindPage.output.presentationMeta(args, fixture)
    assert.equal(findMeta.kind, 'workOrderFindPage')
    assert.equal(findMeta.code, 200)
    assert.deepEqual(findMeta.query, {
      pageNo: 1, pageSize: 10, woType: 2, woStatus: 0, woIdOrProjectName: '水泵',
    })
    assert.deepEqual(findMeta.page, { total: 6, size: 10, current: 1, pages: 1 })
    assert.deepEqual(findMeta.summary, {
      total: 6,
      current: 1,
      pages: 1,
      size: 10,
      recordCount: 6,
      counts: { 0: 2, 1: 1, 2: 1, 3: 1, 4: 1 },
    })
    assert.equal(findMeta.records.length, 6)
    assert.equal(findMeta.records[0].id, 'WO-A')
    assert.deepEqual(findMeta.groups.map(group => [group.status, group.label, group.count]), [
      [0, '待处理', 2], [1, '待接单', 1], [2, '处理中', 1], [3, '已完成', 1], [4, '已放弃', 1],
    ])
    assert.deepEqual(findMeta.groups[0].records[0], {
      id: 'WO-A',
      projectName: '项目甲',
      deviceId: 7,
      deviceShowName: '水泵一号',
      deviceName: 'pump-a',
      woType: 0,
      woStatus: 0,
      urgencyDegree: 0,
      createName: '创建人甲',
      createTime: '2026-12-17 10:00:00',
      principal: '张工',
      description: '待处理描述甲',
      lastDealProcessDescription: '',
    })
    assert.equal('secretExtra' in findMeta.groups[0].records[0], false)
    assert.doesNotThrow(() => JSON.stringify(findMeta))

    const errorValue = { code: 401, msg: '尚未登录维保平台，请先在面板登录后重试' }
    const renderedError = tools.mcWorkOrderFindPage.output.render(args, errorValue)[0].text
    assert.match(renderedError, /code=401/)
    assert.match(renderedError, /尚未登录维保平台/)
    const errorMeta = tools.mcWorkOrderFindPage.output.presentationMeta(args, errorValue)
    assert.equal(errorMeta.code, 401)
    assert.equal(errorMeta.msg, errorValue.msg)
    assert.equal(errorMeta.summary, null)
    assert.deepEqual(errorMeta.groups, [])
    assert.deepEqual(errorMeta.records, [])
    assert.equal(errorMeta.page, null)

    const detailValue = await tools.mcWorkOrderGetDetail.execute({ id: 'WO-0001' }, exec)
    assert.equal(detailValue.code, 200)
    const detailText = tools.mcWorkOrderGetDetail.output.render({ id: 'WO-0001' }, detailValue)[0].text
    assert.match(detailText, /工单号：WO-0001/)
    assert.match(detailText, /类型：手动/)
    assert.match(detailText, /紧急度：重要/)
    const detailMeta = tools.mcWorkOrderGetDetail.output.presentationMeta({ id: 'WO-0001' }, detailValue)
    assert.equal(detailMeta.kind, 'workOrderGetDetail')
    assert.equal(detailMeta.record.id, 'WO-0001')
    assert.equal(detailMeta.record.woStatus, 0)
    assert.equal(detailMeta.records.length, 1)
    assert.equal(detailMeta.summary.id, 'WO-0001')
    assert.equal(detailMeta.summary.woStatus, 0)

    const receiveValue = await tools.mcWorkOrderUpdateReceive.execute({ id: 'WO-RECEIVE' }, exec)
    assert.equal(receiveValue.code, 200)
    const receiveText = tools.mcWorkOrderUpdateReceive.output.render({ id: 'WO-RECEIVE' }, receiveValue)[0].text
    assert.match(receiveText, /接单 · WO-RECEIVE/)
    assert.match(receiveText, /待接单 → 待处理/)
    assert.doesNotMatch(receiveText, /"workOrder"|演示水泵/)
    const receiveMeta = tools.mcWorkOrderUpdateReceive.output.presentationMeta({ id: 'WO-RECEIVE' }, receiveValue)
    assert.equal(receiveMeta.kind, 'workOrderAction')
    assert.equal(receiveMeta.action, 'receive')
    assert.equal(receiveMeta.beforeStatus, 1)
    assert.equal(receiveMeta.afterStatus, 0)
    assert.equal(receiveMeta.record.id, 'WO-RECEIVE')
    assert.equal(receiveMeta.record.woStatus, 0)
    assert.equal(receiveMeta.records.length, 1)
    assert.deepEqual(receiveMeta.summary, {
      id: 'WO-RECEIVE',
      action: 'receive',
      beforeStatus: 1,
      afterStatus: 0,
      requestId: receiveValue.data.requestId,
    })
    assert.equal(receiveMeta.requestId, receiveValue.data.requestId)

    const failureValue = { code: 409, msg: '当前工单状态为已完成（woStatus=3），不允许执行“处理”操作' }
    const failureText = tools.mcWorkOrderUpdateDeal.output.render({ id: 'WO-DONE' }, failureValue)[0].text
    assert.match(failureText, /工单操作失败（处理）：code=409/)
    assert.match(failureText, /已完成/)
    const failureMeta = tools.mcWorkOrderUpdateDeal.output.presentationMeta({ id: 'WO-DONE' }, failureValue)
    assert.equal(failureMeta.code, 409)
    assert.equal(failureMeta.record, null)
    assert.deepEqual(failureMeta.records, [])
    assert.equal(failureMeta.id, 'WO-DONE')
  } finally {
    await mock.close()
  }
})

test('unhandled notification query keeps only current-account first-person alarms from alarm config', async () => {
  const mock = await startMockPlatform()
  try {
    const { service } = await authenticatedService(mock)
    const result = await service.findUnhandledPushAlarms()
    assert.equal(result.code, 200)
    assert.deepEqual(result.data.records.map(record => record.id), [21, 24])
    assert.equal(result.data.total, 2)
    assert.equal(result.data.sourceTotal, 4)
    const configRequest = mock.state.requests.at(-1)
    assert.equal(configRequest.method, 'POST')
    assert.equal(configRequest.path, '/api/v1/chsSystem/alarm/alarmConfig/findPage')
    assert.deepEqual(configRequest.body, { pageNo: 1, pageSize: 1000, hasPushPerson: 1 })
    const alarmRequest = mock.state.requests.at(-2)
    assert.equal(alarmRequest.method, 'POST')
    assert.equal(alarmRequest.path, '/api/v1/chsSystem/alarm/alarmRecord/findPage')
    assert.deepEqual(alarmRequest.body, { pageNo: 1, pageSize: 100, alarmStatus: 0 })
    assert.equal(JSON.stringify(result).includes(TOKEN), false)
    assert.equal(JSON.stringify(result).includes(PASSWORD), false)
  } finally {
    await mock.close()
  }
})

test('notification settings validate, persist and survive service reload', async () => {
  const mock = await startMockPlatform()
  try {
    const { service, credentials } = makeService(mock)
    await service.init()
    assert.equal(service.getPublicState().notificationIntervalSec, DEFAULT_NOTIFICATION_INTERVAL_SEC)
    assert.equal(service.getPublicState().notificationsEnabled, true)
    let result = await service.saveNotificationSettings({ intervalSec: 15, enabled: false })
    assert.equal(result.code, 200)
    assert.equal(result.data.notificationIntervalSec, 15)
    assert.equal(result.data.notificationsEnabled, false)
    assert.equal(credentials.payload().notificationIntervalSec, 15)
    assert.equal(credentials.payload().notificationsEnabled, false)
    assert.equal(JSON.stringify(result).includes(TOKEN), false)
    for (const invalid of [
      { intervalSec: 14 }, { intervalSec: 3601 }, { intervalSec: 1.5 }, { enabled: 'yes' },
    ]) {
      result = await service.saveNotificationSettings(invalid)
      assert.equal(result.code, 400)
    }
    assert.equal(service.getPublicState().notificationIntervalSec, 15)
    const restored = makeService(mock, credentials).service
    await restored.init()
    assert.equal(restored.getPublicState().notificationIntervalSec, 15)
    assert.equal(restored.getPublicState().notificationsEnabled, false)
  } finally {
    await mock.close()
  }
})

test('shared Host service exposes auth state, device lookup, file download and unified errors', async () => {
  const mock = await startMockPlatform()
  try {
    const { service } = await authenticatedService(mock)
    const shared = createMaintenancePlatformService(service)
    assert.equal(shared.isAuthenticated(), true)
    const account = shared.getAccount()
    assert.equal(account.accountMasked, '138****1234')
    assert.equal(account.userName, '联调用户')
    for (const secret of [ACCOUNT, PASSWORD, TOKEN]) assert.equal(JSON.stringify(account).includes(secret), false)
    assert.equal(shared.getAuthState().authenticated, true)

    const changes = []
    const unsubscribe = shared.onAuthChange(state => changes.push(state))
    const page = await shared.findDevicePage({ pageNo: 1, pageSize: 10 })
    assert.equal(page.code, 200)
    assert.equal(page.data.records[0].id, 7)
    const detail = await shared.findDeviceDetail({ id: 7 })
    assert.equal(detail.code, 200)
    assert.equal(detail.data.deviceName, 'demo-pump-01')
    assert.equal((await shared.findDeviceDetail({ deviceName: 'demo-pump-01' })).code, 200)
    assert.equal((await shared.findDeviceDetail({ id: 999 })).code, 404)

    const requestsBeforeBadDownload = mock.state.requests.length
    assert.equal((await shared.downloadFile('abc')).code, 400)
    assert.equal(mock.state.requests.length, requestsBeforeBadDownload)
    const file = await shared.downloadFile(42)
    assert.equal(file.code, 200)
    assert.equal(file.data.filename, 'manual.pdf')
    assert.equal(file.data.contentType, 'application/pdf')
    assert.equal(Buffer.from(file.data.bytes).toString(), '%PDF-demo')
    const downloadRequest = mock.state.requests.at(-1)
    assert.equal(downloadRequest.method, 'GET')
    assert.equal(downloadRequest.path, '/api/v1/chsFileupload/fileInfo/download')
    assert.deepEqual(downloadRequest.query, { id: '42' })
    assert.equal(downloadRequest.headers.authorization, `Bearer ${TOKEN}`)

    await service.logout()
    assert.equal(changes.length, 1)
    assert.equal(changes[0].status, 'anonymous')
    assert.equal('token' in changes[0], false)
    assert.equal(shared.isAuthenticated(), false)
    assert.equal(shared.getAccount(), null)
    assert.equal((await shared.downloadFile(42)).code, 401)
    unsubscribe()
    await service.login(ACCOUNT, PASSWORD)
    assert.equal(changes.length, 1, 'unsubscribed listener receives no later changes')
    assert.equal(
      fileBaseUrlFrom(DEFAULT_BASE_URL),
      'http://api.v1.cxon-iot.cn/api/v1/chsFileupload',
    )
    assert.equal(
      fileBaseUrlFrom('https://example.invalid/custom/chsSystem/'),
      'https://example.invalid/custom/chsFileupload',
    )
  } finally {
    await mock.close()
  }
})

test('bridge exposes new read-only endpoints, notification config and validation', async () => {
  const mock = await startMockPlatform()
  const { service } = await authenticatedService(mock)
  const handler = createApiHandler(service)
  const bridge = http.createServer((req, res) => { void handler(req, res) })
  const port = await listen(bridge)
  const base = `http://127.0.0.1:${port}${API_PREFIX}`
  const get = async path => {
    const response = await fetch(`${base}${path}`)
    return { status: response.status, body: await response.json() }
  }
  try {
    let reply = await get('/workorders/detail?id=WO-0001')
    assert.equal(reply.status, 200)
    assert.equal(reply.body.data.id, 'WO-0001')
    reply = await get('/workorders/deal-process?woId=WO-0001&type=0')
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data[0].dealNode, 3)
    assert.equal((await get('/workorders/process?id=WO-0001')).body.data[0].dealNode, 3)
    assert.equal((await get('/workorders/mounts?woId=WO-0001')).body.data[0].mountingsName, '密封圈')

    reply = await get('/plans?pageNo=1&pageSize=10&planStatus=0&idOrPrincipal=%E5%BC%A0%E5%B7%A5')
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.records[0].id, 'PLAN-0001')
    assert.deepEqual(mock.state.requests.at(-1).body, {
      pageNo: 1, pageSize: 10, planStatus: 0, idOrPrincipal: '张工',
    })
    reply = await get('/plans/detail?id=PLAN-0001&triggerType=1')
    assert.equal(reply.body.data.principal, '张工')
    assert.equal((await get('/alarm-regions')).body.data[0].alarmRegionName, '华东')

    reply = await get('/alarms/configs?pageNo=1&pageSize=10&alarmLevel=0&alarmType=%E8%B6%85%E9%AB%98%E9%99%90&alarmRegionId=1&deviceId=7&hasPushPerson=1')
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.records[0].id, 11)
    assert.deepEqual(mock.state.requests.at(-1).body, {
      pageNo: 1, pageSize: 10, alarmLevel: 0, alarmType: '超高限',
      alarmRegionId: 1, deviceId: 7, hasPushPerson: 1,
    })

    reply = await get('/alarms/records?pageNo=1&pageSize=10&alarmStatus=0&alarmLevel=0&alarmType=%E8%B6%85%E9%AB%98%E9%99%90&alarmRegionId=1&deviceName=%E6%BC%94%E7%A4%BA%E6%B0%B4%E6%B3%B5')
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.records.length, 4)
    assert.deepEqual(mock.state.requests.at(-1).body, {
      pageNo: 1, pageSize: 10, alarmLevel: 0, alarmType: '超高限',
      alarmRegionId: 1, alarmStatus: 0, deviceName: '演示水泵',
    })

    reply = await get('/alarms/trend?startTime=2026-12-01%2000%3A00%3A00&endTime=2026-12-17%2023%3A59%3A59')
    assert.equal(reply.body.code, 200)
    assert.equal(reply.body.data.records.length, 1)
    assert.equal((await get('/alarms/type-top15?startTime=2026-12-01%2000%3A00%3A00&endTime=2026-12-17%2023%3A59%3A59&alarmRegionId=1')).body.data.xAxis[0], '超高限')
    assert.equal((await get('/alarms/device-top15?startTime=2026-12-01%2000%3A00%3A00&endTime=2026-12-17%2023%3A59%3A59')).body.data.xAxis[0], '演示水泵')

    reply = await get('/alarms/notifications')
    assert.equal(reply.body.code, 200)
    assert.deepEqual(reply.body.data.records.map(record => record.id), [21, 24])
    assert.equal(JSON.stringify(reply.body).includes(TOKEN), false)

    const configResponse = await fetch(`${base}/notification-config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intervalSec: 90, enabled: false }),
    })
    const configBody = await configResponse.json()
    assert.equal(configResponse.status, 200)
    assert.equal(configBody.code, 200)
    assert.equal(configBody.data.notificationIntervalSec, 90)
    assert.equal(configBody.data.notificationsEnabled, false)

    reply = await get('/alarms/records?pageNo=abc')
    assert.equal(reply.status, 400)
    assert.equal(reply.body.code, 400)
    reply = await get('/workorders/detail')
    assert.equal(reply.status, 400)
    assert.equal(reply.body.code, 400)
  } finally {
    await close(bridge)
    await mock.close()
  }
})

test('bundle apply registers tools, routes and shared maintenancePlatform Cordis service', async () => {
  const credentials = new MemoryCredentials()
  const registeredTools = []
  const registeredRoutes = []
  let provided
  const fakeCtx = {
    credentials,
    tools: { register(tool) { registeredTools.push(tool); return () => {} } },
    webServer: { register(route) { registeredRoutes.push(route); return () => {} } },
    effect(fn) { return fn() },
    provide(name, value) { provided = { name, value }; return () => {} },
  }
  const { apply } = await import('../index.js')
  await apply(fakeCtx)
  assert.equal(provided?.name, 'maintenancePlatform')
  assert.equal(provided.value.isAuthenticated(), false)
  assert.equal(provided.value.getAccount(), null)
  assert.equal(typeof provided.value.executeWorkOrderAction, 'function')
  assert.equal(typeof provided.value.mcWorkOrderUpdateGiveUp, 'function')
  assert.equal(registeredTools.length, 22)
  assert.ok(registeredTools.some(tool => tool.name === 'alarmRecordFindNumGroupByAlarmDevice'))
  assert.ok(registeredTools.some(tool => tool.name === 'mcWorkOrderUpdateGiveUp'))
  assert.equal(registeredRoutes.length, 2)
  assert.equal(registeredRoutes[0].path, API_PREFIX)
  assert.equal(registeredRoutes[0].auth, 'required')
  assert.equal(registeredRoutes[1].path, WORKORDER_ACTION_PATH)
  assert.equal(registeredRoutes[1].auth, 'required')
  assert.equal(registeredRoutes[1].kind, 'exact')
})

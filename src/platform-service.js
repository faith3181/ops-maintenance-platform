/**
 * Shared Host service exposed by the maintenance bundle for other plugins
 * (for example a future document library). Every method returns the bundle's
 * uniform `{ code, msg, data? }` result and never exposes the password or
 * bearer token. Work-order action methods validate state and confirmation,
 * write through the platform, read the latest detail back, and audit locally.
 */

function unexpectedFailure() {
  return { code: 500, msg: '请求处理失败，请稍后重试' }
}

async function guarded(run) {
  try {
    return await run()
  } catch (_unexpectedError) {
    // Expected validation and platform errors are returned by service methods;
    // an unexpected throw must not reveal request context or secrets.
    return unexpectedFailure()
  }
}

/**
 * Build the `maintenancePlatform` Cordis service facade.
 * @param {import('./service.js').MaintenanceService} service maintenance service instance
 * @returns shared Host service object
 */
export function createMaintenancePlatformService(service) {
  const subscribe = (listener) => service.onAuthChange(listener)
  return Object.freeze({
    isAuthenticated: () => service.isAuthenticated(),
    getAccount: () => service.getAccount(),
    getAuthState: () => service.getAuthState(),
    getPublicState: () => service.getPublicState(),
    onAuthChange: subscribe,
    onAuthChanged: subscribe,
    subscribeAuth: subscribe,
    onAuthStateChange: subscribe,
    downloadFile: (id, options = {}) => guarded(() => service.downloadFile(id, options)),

    findDevicePage: (args, options = {}) => guarded(() => service.deviceInfoFindPage(args, options)),
    findDeviceDetail: (input, options = {}) => guarded(() => service.findDeviceDetail(input, options)),
    findDeviceList: (args, options = {}) => guarded(() => service.deviceInfoFindDeviceList(args, options)),
    findDeviceNum: (args, options = {}) => guarded(() => service.deviceInfoFindNum(args, options)),
    findPrincipalList: (args, options = {}) => guarded(() => service.sysUserFindPrincipalList(args, options)),
    findAlarmRegionTree: (args, options = {}) => guarded(() => service.alarmRegionFindTree(args, options)),
    findWorkOrderPage: (args, options = {}) => guarded(() => service.mcWorkOrderFindPage(args, options)),
    getWorkOrderDetail: (args, options = {}) => guarded(() => service.mcWorkOrderGetDetail(args, options)),
    findWorkOrderDealProcessList: (args, options = {}) => guarded(() => service.mcWorkOrderFindDealProcessList(args, options)),
    findWorkOrderProcessList: (args, options = {}) => guarded(() => service.mcWorkOrderFindProcessList(args, options)),
    findWorkOrderMountList: (args, options = {}) => guarded(() => service.mcWorkOrderFindWoMountList(args, options)),
    findPlanPage: (args, options = {}) => guarded(() => service.mcPlanFindPage(args, options)),
    getPlanDetail: (args, options = {}) => guarded(() => service.mcPlanGetDetail(args, options)),
    findAlarmConfigPage: (args, options = {}) => guarded(() => service.alarmConfigFindPage(args, options)),
    findAlarmRecordPage: (args, options = {}) => guarded(() => service.alarmRecordFindPage(args, options)),
    findAlarmTrend: (args, options = {}) => guarded(() => service.alarmRecordFindAlarmTrend(args, options)),
    findAlarmTypeTop15: (args, options = {}) => guarded(() => service.alarmRecordFindNumGroupByAlarmType(args, options)),
    findAlarmDeviceTop15: (args, options = {}) => guarded(() => service.alarmRecordFindNumGroupByAlarmDevice(args, options)),
    findUnhandledPushAlarms: (options = {}) => guarded(() => service.findUnhandledPushAlarms(options)),
    executeWorkOrderAction: (args, options = {}) => guarded(() => service.executeWorkOrderAction(args, options)),
    mcWorkOrderUpdateReceive: (args, options = {}) => guarded(() => service.mcWorkOrderUpdateReceive(args, options)),
    mcWorkOrderUpdateGiveUp: (args, options = {}) => guarded(() => service.mcWorkOrderUpdateGiveUp(args, options)),
    mcWorkOrderUpdateDeal: (args, options = {}) => guarded(() => service.mcWorkOrderUpdateDeal(args, options)),
    mcWorkOrderUpdateFinish: (args, options = {}) => guarded(() => service.mcWorkOrderUpdateFinish(args, options)),

    // Direct method names matching the service API for callers that prefer them.
    deviceInfoFindPage: (args, options = {}) => guarded(() => service.deviceInfoFindPage(args, options)),
    deviceInfoFindNum: (args, options = {}) => guarded(() => service.deviceInfoFindNum(args, options)),
    deviceInfoFindDeviceList: (args, options = {}) => guarded(() => service.deviceInfoFindDeviceList(args, options)),
    sysUserFindPrincipalList: (args, options = {}) => guarded(() => service.sysUserFindPrincipalList(args, options)),
    alarmRegionFindTree: (args, options = {}) => guarded(() => service.alarmRegionFindTree(args, options)),
    mcWorkOrderFindPage: (args, options = {}) => guarded(() => service.mcWorkOrderFindPage(args, options)),
    mcWorkOrderGetDetail: (args, options = {}) => guarded(() => service.mcWorkOrderGetDetail(args, options)),
    mcWorkOrderFindDealProcessList: (args, options = {}) => guarded(() => service.mcWorkOrderFindDealProcessList(args, options)),
    mcWorkOrderFindProcessList: (args, options = {}) => guarded(() => service.mcWorkOrderFindProcessList(args, options)),
    mcWorkOrderFindWoMountList: (args, options = {}) => guarded(() => service.mcWorkOrderFindWoMountList(args, options)),
    mcPlanFindPage: (args, options = {}) => guarded(() => service.mcPlanFindPage(args, options)),
    mcPlanGetDetail: (args, options = {}) => guarded(() => service.mcPlanGetDetail(args, options)),
    alarmConfigFindPage: (args, options = {}) => guarded(() => service.alarmConfigFindPage(args, options)),
    alarmRecordFindPage: (args, options = {}) => guarded(() => service.alarmRecordFindPage(args, options)),
    alarmRecordFindAlarmTrend: (args, options = {}) => guarded(() => service.alarmRecordFindAlarmTrend(args, options)),
    alarmRecordFindNumGroupByAlarmType: (args, options = {}) => guarded(() => service.alarmRecordFindNumGroupByAlarmType(args, options)),
    alarmRecordFindNumGroupByAlarmDevice: (args, options = {}) => guarded(() => service.alarmRecordFindNumGroupByAlarmDevice(args, options)),
  })
}

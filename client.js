window.__ModuleLoader__.load({
  id: '@local/dsh-ping-bundle',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    const h = React.createElement

    const NS = 'maintenance-platform'
    const PANEL_ID = 'maintenance-platform'
    const API_BASE = '/maintenance-platform/api'
    const DEFAULT_BASE_URL = 'http://api.v1.cxon-iot.cn/api/v1/chsSystem'
    const DEFAULT_NOTIFICATION_INTERVAL_SEC = 60

    const zh = {
      'nav.title': '维保平台',
      'page.eyebrow': '维保平台接入',
      'page.title': '维保平台',
      'page.subtitle': '查看设备运行概览、工单与报警；工单支持接单、处理、完成与放弃（放弃需二次确认，写后回查），其他查询为只读。',
      'module.navAria': '功能模块',
      'module.overview': '平台概览',
      'module.devices': '设备管理',
      'module.workorders': '工单管理',
      'module.alarms': '报警管理',
      'module.alarmStats': '报警统计',
      'module.config': '配置登录',
      'common.startDate': '开始日期',
      'common.endDate': '结束日期',
      'status.loading': '正在读取状态…',
      'status.anonymous': '未登录',
      'status.authenticated': '已登录',
      'status.expired': '登录已失效',
      'status.unavailable': '状态暂不可用',
      'status.logoutPending': '凭据待清除',
      'connection.title': '平台配置与登录',
      'connection.description': '配置平台地址并用账号密码登录；Token 只在本机缓存和保存。',
      'field.baseUrl': '平台 Base URL',
      'field.account': '账号',
      'field.password': '密码',
      'placeholder.account': '请输入账号（通常为手机号）',
      'placeholder.accountSaved': '已保存 {account}；两项留空可沿用已有凭据',
      'placeholder.password': '请输入密码',
      'placeholder.passwordSaved': '已安全保存；两项留空可沿用已有凭据',
      'hint.baseUrlUnsaved': 'Base URL 有未保存修改，请先保存地址，再登录或测试连接。',
      'action.saveBaseUrl': '保存地址',
      'action.login': '登录',
      'action.relogin': '重新登录',
      'action.logout': '退出登录',
      'action.logoutRetry': '重试清除凭据',
      'action.test': '连接测试',
      'action.search': '查询',
      'action.refresh': '刷新数据',
      'action.retry': '重试',
      'action.prev': '上一页',
      'action.next': '下一页',
      'action.working': '处理中…',
      'identity.savedAccount': '本机账号：{account}',
      'identity.userName': '用户：{name}',
      'identity.company': '公司：{company}',
      'identity.role': '角色：{role}',
      'identity.signedInAt': '登录时间：{time}',
      'expired.hint': '请重新输入账号和密码，或两项留空使用本机已保存的凭据重新登录。',
      'pending.hint': '当前会话已退出，但本机凭据尚未完全清除。请再次点击“重试清除凭据”。',
      'security.note': '默认平台地址为 HTTP 明文；使用真实账号时请改用 HTTPS 或受信专网。账号、密码和 Token 仅保存在本机凭据存储，不写入仓库、不输出到日志。',
      'notice.baseSaved': 'Base URL 已保存。若地址发生变化，原有登录状态已清除。',
      'notice.loginSuccess': '登录成功，Token 已缓存并保存到本机凭据存储。',
      'notice.logoutSuccess': '已退出登录，本机保存的账号、密码和 Token 已清除。',
      'notice.testAuthenticated': '连接正常，登录状态有效。设备总数 {total}，在线 {online}。',
      'notice.testReachable': '平台服务可达（HTTP {status}），当前尚未登录。',
      'notice.testHttpWarning': '服务返回 HTTP {status}，但该路径未返回成功；请检查 Base URL。当前尚未登录。',
      'error.localBridge': '无法连接 DSH 本地服务，请确认插件仍在运行后重试。',
      'error.unknown': '请求失败，请稍后重试。',
      'error.baseUrlDirty': 'Base URL 有未保存修改，请先点击“保存地址”。',
      'authGate.title': '登录后查看维保数据',
      'authGate.description': '请在上方保存平台地址并完成登录，随后可查看设备概览、设备分页列表与工单分页列表。',
      'authGate.expiredTitle': '登录已失效，请重新登录',
      'authGate.expiredDescription': '为保护账号安全，原 Token 已清除。可使用已保存凭据重新登录，或输入新的账号和密码。',
      'overview.title': '设备概览',
      'overview.subtitle': '来自设备数量统计接口的实时只读数据。',
      'overview.unavailable': '统计暂不可用',
      'overview.total': '设备总数',
      'overview.online': '在线设备',
      'overview.active': '激活设备',
      'devices.title': '设备列表',
      'devices.subtitle': '分页查询设备；可按设备名称与在线状态筛选。',
      'devices.searchPlaceholder': '输入设备名称查询',
      'devices.searchForm': '搜索设备列表',
      'devices.filterLabel': '按设备状态筛选',
      'devices.statusAll': '全部设备状态',
      'devices.status.0': '离线',
      'devices.status.1': '在线',
      'devices.status.2': '断线',
      'devices.col.showName': '设备展示名称',
      'devices.col.name': '设备唯一标识',
      'devices.col.status': '状态',
      'devices.col.project': '所属项目',
      'devices.col.box': '所属网关',
      'devices.col.lastOnline': '最近在线时间',
      'devices.loading': '正在加载设备…',
      'devices.empty': '暂无符合条件的设备',
      'workorders.title': '工单管理',
      'workorders.subtitle': '按状态、参与人、日期与关键字筛选工单；支持接单、处理、完成与放弃，写操作由 Host 回查最新状态。',
      'workorders.searchPlaceholder': '输入工单号、设备名称或项目名称',
      'workorders.filterSearch': '工单号/设备名称',
      'workorders.filterPrincipal': '参与人/负责人',
      'workorders.principalAll': '全部',
      'workorders.principalMine': '我负责',
      'workorders.principalCreated': '我创建',
      'workorders.filterStatus': '进度/状态',
      'workorders.batchCreate': '批量创建工单',
      'workorders.batchUnavailable': '暂未开放',
      'workorders.batchDisabledHint': '批量创建工单尚未提供完整表单与权限确认，当前禁用。',
      'devices.filterName': '设备名称',
      'devices.filterStatus': '设备状态',
      'workorders.searchForm': '搜索工单列表',
      'workorders.filterLabel': '按工单状态筛选',
      'workorders.statusAll': '全部工单状态',
      'workorders.status.0': '待处理',
      'workorders.status.1': '待接单',
      'workorders.status.2': '处理中',
      'workorders.status.3': '已完成',
      'workorders.status.4': '已放弃',
      'workorders.type.0': '定时',
      'workorders.type.1': '变量',
      'workorders.type.2': '手动',
      'workorders.type.3': '报警',
      'workorders.type.4': '报修',
      'workorders.col.id': '工单号',
      'workorders.col.project': '项目名称',
      'workorders.col.device': '设备名称',
      'workorders.col.type': '工单类型',
      'workorders.col.status': '工单状态',
      'workorders.col.principal': '负责人',
      'workorders.col.creator': '创建人',
      'workorders.col.progress': '进度',
      'workorders.col.description': '工单描述',
      'workorders.col.urgency': '紧急程度',
      'workorders.urgency.0': '一般',
      'workorders.urgency.1': '重要',
      'workorders.urgency.2': '紧急',
      'workorders.col.createdAt': '创建时间',
      'workorders.loading': '正在加载工单…',
      'workorders.empty': '暂无符合条件的工单',
      'action.detail': '详情',
      'action.close': '关闭',
      'action.cancel': '取消',
      'action.reset': '重置',
      'action.jump': '跳转',
      'action.view': '查看',
      'action.addToConversation': '添加对话',
      'action.receive': '接单',
      'action.deal': '处理',
      'action.finish': '完成',
      'action.giveUp': '放弃',
      'action.confirmGiveUp': '确认放弃',
      'action.confirmReceive': '确认接单',
      'action.submitDeal': '提交处理',
      'action.refreshTrend': '刷新趋势与统计',
      'action.refreshNotifications': '刷新通知',
      'action.saveNotify': '保存通知配置',
      'notice.notifySaved': '通知配置已保存。',
      'field.notifyEnabled': '开启报警通知轮询',
      'field.notifyInterval': '轮询间隔（秒）',
      'hint.notifyInterval': '默认 60 秒，允许 15–3600 秒；页面不可见或通知关闭时暂停轮询。',
      'common.noData': '暂无数据',
      'common.note': '数据以平台响应为准；失败时明确提示，不伪造数据。',
      'devices.col.documents': '说明书',
      'devices.documentsCount': '说明书 ({count})',
      'devices.documentsEmpty': '暂无说明书',
      'devices.documentsList': '说明书列表',
      'devices.imageIds': '图片 ID',
      'devices.documentId': '文件 ID',
      'devices.documentName': '名称',
      'devices.documentIsImage': '图片',
      'devices.docsHint': '仅展示设备记录中的说明书与图片 ID，不自动下载。',
      'workorders.col.actions': '操作',
      'workorders.table.id': '工单号',
      'workorders.table.createdAt': '创建时间',
      'workorders.table.device': '设备',
      'workorders.table.type': '类型',
      'workorders.table.urgency': '紧急度',
      'workorders.table.description': '描述',
      'workorders.table.actions': '操作',
      'workorders.groupTitle': '{status} ({count} 条)',
      'workorders.selectedContext': '当前会话已选工单：{id}',
      'workorders.finishTitle': '确认完成工单？',
      'workorders.finishWarning': '确认完成工单 {id}？完成后状态将变为“已完成”，并自动回查最新状态。',
      'action.confirmFinish': '确认完成',
      'workorders.dealMounts': '关联配件（可选）',
      'workorders.dealMountsLoading': '正在加载配件…',
      'workorders.dealMountsEmpty': '暂无可选配件',
      'workorders.dealMountsError': '配件加载失败：{error}',
      'workorders.dealMountsHint': '勾选需要关联的配件并填写数量与状态；未勾选则不提交配件。',
      'workorders.mountInclude': '包含',
      'workorders.mountQtyInvalid': '配件数量必须为非负整数。',
      'workorders.quoteReferencePrefix': '工单引用',
      'workorders.quoteSummaryTitle': '{id} · {title}',
      'workorders.quoteDefault': '后续追问默认针对工单 {id}。',
      'workorders.addToChatFailed': '无法写入当前输入框，已记录当前会话选中的工单 {id}。',
      'workorders.detailTitle': '工单详情',
      'workorders.loadingDetail': '正在加载工单详情…',
      'detail.basic': '基本信息',
      'detail.dealProcess': '处理记录',
      'detail.process': '流程',
      'detail.mounts': '配件',
      'detail.creator': '创建人',
      'detail.lastDeal': '最后处理',
      'detail.images': '图片',
      'mount.no': '配件编码',
      'mount.name': '配件名称',
      'mount.type': '型号',
      'mount.brand': '品牌',
      'mount.qty': '数量',
      'mount.status': '状态',
      'mount.price': '价格',
      'mount.total': '小计',
      'workorders.dealEmpty': '暂无处理记录',
      'workorders.processEmpty': '暂无流程',
      'workorders.mountsEmpty': '暂无配件',
      'workorders.dealNode.0': '报修',
      'workorders.dealNode.1': '派单',
      'workorders.dealNode.2': '接单',
      'workorders.dealNode.3': '处理',
      'workorders.dealNode.4': '完成',
      'workorders.dealNode.5': '放弃',
      'workorders.mountStatus.0': '保养',
      'workorders.mountStatus.1': '更换',
      'workorders.cardTitle': '维保工单',
      'workorders.actionsLabel': '工单操作',
      'workorders.giveUpTitle': '确认放弃工单？',
      'workorders.giveUpWarning': '将放弃工单 {id}。放弃后不可恢复，状态将变为“已放弃”，且不会自动重放。',
      'workorders.receiveTitle': '确认接单？',
      'workorders.receiveWarning': '确认接单工单 {id}？接单后状态将变为“待处理”，并自动回查最新状态。',
      'workorders.dealTitle': '处理工单 · {id}',
      'workorders.dealDescription': '处理描述',
      'workorders.dealDescriptionPlaceholder': '填写处理结果说明（可选）',
      'workorders.dealUploadCode': '图片上传',
      'workorders.uploadCode.0': '上传图片（0）',
      'workorders.uploadCode.1': '不上传图片（1）',
      'workorders.dealHint': '仅提交处理记录并推进工单状态；提交后自动回查工单详情。',
      'workorders.reloginRequired': '登录已失效，请在维保平台面板重新登录后重试。',
      'workorders.openPlatform': '打开维保平台',
      'workorders.emptyDetail': '暂无工单数据',
      'workorders.toolLoading': '正在处理工单请求…',
      'workorders.toolEmpty': '没有可展示的工单',
      'workorders.cardDataMissing': '工单卡片数据缺失或格式无法识别，未渲染交互卡片；请重新查询或打开“维保平台”面板查看。',
      'workorders.quoteSummaryLabel': '工单引用',
      'notice.workOrderActionSuccess': '工单操作成功，已按回查结果刷新状态。',
      'notice.workOrderAdded': '已将工单 {id} 引用添加到当前输入框，并记录为当前会话默认工单。',
      'plans.title': '维保计划',
      'plans.subtitle': '只读查询维保计划列表与详情，不提供新增、修改、删除或关闭操作。',
      'plans.searchPlaceholder': '输入计划编号或负责人查询',
      'plans.filterLabel': '按计划进度筛选',
      'plans.statusAll': '全部计划状态',
      'plans.status.0': '待执行',
      'plans.status.1': '执行中',
      'plans.status.2': '已完成',
      'plans.status.3': '已关闭',
      'plans.trigger.0': '变量',
      'plans.trigger.1': '时间',
      'plans.trigger.2': '报警',
      'plans.col.id': '计划编号',
      'plans.col.project': '项目名称',
      'plans.col.device': '设备名称',
      'plans.col.trigger': '触发类型',
      'plans.col.status': '进度',
      'plans.col.principal': '负责人',
      'plans.col.process': '进度说明',
      'plans.col.created': '创建时间',
      'plans.col.actions': '操作',
      'plans.loading': '正在加载计划…',
      'plans.empty': '暂无符合条件的计划',
      'plans.detailTitle': '计划详情',
      'plans.loadingDetail': '正在加载计划详情…',
      'plans.detail.principal': '负责人',
      'plans.detail.triggerType': '触发类型',
      'plans.detail.urgency': '紧急程度',
      'plans.detail.triggerPeriod': '触发周期',
      'plans.detail.startTime': '开始时间',
      'plans.detail.endTime': '结束时间',
      'plans.detail.firstTime': '初次触发时间',
      'plans.detail.varName': '变量名称',
      'plans.detail.triggerInterval': '触发间隔',
      'plans.detail.advanceNotice': '提前通知',
      'plans.detail.alarmName': '报警名称',
      'plans.detail.description': '描述',
      'plans.urgency.0': '一般',
      'plans.urgency.1': '重要',
      'plans.urgency.2': '紧急',
      'plans.unit.0': '天',
      'plans.unit.1': '周',
      'plans.unit.2': '月',
      'plans.period.0': '日',
      'plans.period.1': '月',
      'plans.period.2': '年',
      'alarms.title': '报警管理',
      'alarms.subtitle': '报警点位与报警历史双视图，支持筛选与查询。',
      'alarms.note': '以平台响应为准；查询失败时明确提示，不显示伪造数据。',
      'alarms.statsTitle': '报警趋势与 Top15',
      'alarms.statsSubtitle': '按时间范围查询报警趋势、报警类别 Top15 与报警设备 Top15。',
      'alarms.tab.configs': '报警点位',
      'alarms.tab.records': '报警历史',
      'alarms.trendTitle': '报警趋势',
      'alarms.typeTopTitle': '报警类别 Top15',
      'alarms.deviceTopTitle': '报警设备 Top15',
      'alarms.levelAll': '全部报警级别',
      'alarms.level.0': '高级报警',
      'alarms.level.1': '中级报警',
      'alarms.level.2': '低级报警',
      'alarms.level.3': '断线告警',
      'alarms.statusAll': '全部报警状态',
      'alarms.status.0': '未处理',
      'alarms.status.1': '已处理',
      'alarms.typeCode.0': '超高高限',
      'alarms.typeCode.1': '超高限',
      'alarms.typeCode.2': '超低限',
      'alarms.typeCode.3': '超低低限',
      'alarms.typeCode.4': '自定义',
      'alarms.typeCode.5': '断线',
      'alarms.pushAll': '全部推送人状态',
      'alarms.push.0': '无推送人',
      'alarms.push.1': '有推送人',
      'alarms.filter.deviceName': '设备名称',
      'alarms.filter.deviceId': '设备 ID',
      'alarms.filter.alarmType': '报警类别',
      'alarms.filter.region': '报警区域',
      'alarms.filter.regionAll': '全部区域',
      'alarms.filter.start': '开始时间',
      'alarms.filter.end': '结束时间',
      'alarms.filter.timePlaceholder': 'YYYY-MM-DD HH:mm:ss',
      'alarms.col.device': '设备',
      'alarms.col.var': '数据点',
      'alarms.col.type': '报警类别',
      'alarms.col.level': '级别',
      'alarms.col.threshold': '阈值',
      'alarms.col.region': '报警区域',
      'alarms.col.push': '推送人',
      'alarms.config.thresholds': '报警配置',
      'alarms.col.deathValue': '报警死区',
      'alarms.col.offline': '断线配置',
      'alarms.col.status': '状态',
      'alarms.col.time': '报警时间',
      'alarms.col.value': '报警值',
      'alarms.col.true': '真假判定',
      'alarms.col.workOrder': '关联工单',
      'alarms.col.description': '处理描述',
      'alarms.config.loading': '正在加载报警点位…',
      'alarms.config.empty': '暂无符合条件的报警点位',
      'alarms.records.loading': '正在加载报警历史…',
      'alarms.records.empty': '暂无符合条件的报警历史',
      'alarms.loadingStats': '正在加载趋势与统计…',
      'alarms.true.0': '待定',
      'alarms.true.1': '真',
      'alarms.true.2': '假',
      'alarms.notificationsTitle': '未处理报警通知',
      'alarms.notificationsSubtitle': '仅显示当前账号为第一推送人（按报警配置的 firstPersonPhone 校验）且未处理的报警；失败不会伪造数据。',
      'alarms.notificationsEmpty': '暂无未处理报警通知',
      'alarms.notificationsLoading': '正在加载报警通知…',
      'alarms.notificationsUpdated': '最近更新：{time}',
      'alarms.notificationsError': '通知刷新失败，未显示伪造数据。',
      'notify.device': '设备',
      'notify.type': '报警类型',
      'notify.level': '级别',
      'notify.time': '时间',
      'notify.status': '状态',
      'notify.region': '区域',
      'notify.point': '点位',
      'modal.close': '关闭',
      'pager.summary': '第 {current} / {pages} 页 · 共 {total} 条',
      'pager.size': '每页 {size} 条',
      'pager.total': '共 {total} 条',
      'pager.page': '第 {current} / {pages} 页',
      'pager.pageSize': '每页',
      'pager.pageSizeOption': '{size} 条',
      'pager.jump': '跳至',
      'pager.jumpAria': '输入页码跳转',
      'common.unknown': '未知',
      'common.dash': '—',
      'footer.readonly': '工单支持接单、处理、完成、放弃（放弃需二次确认，写后回查）；其余查询为只读，不提供删除设备、关闭计划、确认报警或文件下载。',
    }

    const en = {
      'nav.title': 'Maintenance platform',
      'page.eyebrow': 'Maintenance platform integration',
      'page.title': 'Maintenance platform',
      'page.subtitle': 'View equipment health, work orders, and alarms. Work orders support accept, handle, complete, and give up (confirmation plus read-back); other queries are read-only.',
      'module.navAria': 'Modules',
      'module.overview': 'Overview',
      'module.devices': 'Equipment',
      'module.workorders': 'Work orders',
      'module.alarms': 'Alarms',
      'module.alarmStats': 'Alarm statistics',
      'module.config': 'Configuration & login',
      'common.startDate': 'Start date',
      'common.endDate': 'End date',
      'status.loading': 'Reading status…',
      'status.anonymous': 'Not signed in',
      'status.authenticated': 'Signed in',
      'status.expired': 'Session expired',
      'status.unavailable': 'Status unavailable',
      'status.logoutPending': 'Credentials pending removal',
      'connection.title': 'Platform connection & sign-in',
      'connection.description': 'Configure the platform URL and sign in with your account. The token is cached and kept only on this machine.',
      'field.baseUrl': 'Platform base URL',
      'field.account': 'Account',
      'field.password': 'Password',
      'placeholder.account': 'Enter the account (usually a mobile number)',
      'placeholder.accountSaved': 'Saved {account}; leave both fields blank to reuse credentials',
      'placeholder.password': 'Enter the password',
      'placeholder.passwordSaved': 'Saved securely; leave both fields blank to reuse credentials',
      'hint.baseUrlUnsaved': 'The base URL has unsaved changes. Save it before signing in or testing the connection.',
      'action.saveBaseUrl': 'Save URL',
      'action.login': 'Sign in',
      'action.relogin': 'Sign in again',
      'action.logout': 'Sign out',
      'action.logoutRetry': 'Retry credential cleanup',
      'action.test': 'Test connection',
      'action.search': 'Search',
      'action.refresh': 'Refresh data',
      'action.retry': 'Retry',
      'action.prev': 'Previous',
      'action.next': 'Next',
      'action.working': 'Working…',
      'identity.savedAccount': 'Local account: {account}',
      'identity.userName': 'User: {name}',
      'identity.company': 'Company: {company}',
      'identity.role': 'Role: {role}',
      'identity.signedInAt': 'Signed in: {time}',
      'expired.hint': 'Enter the account and password again, or leave both blank to sign in with the locally saved credentials.',
      'pending.hint': 'This session is signed out, but local credentials were not fully cleared. Choose “Retry credential cleanup” to try again.',
      'security.note': 'The default platform URL uses plain HTTP. Use HTTPS or a trusted private network with a real account. Account, password, and token stay in the local credential store and are never written to the repository or logs.',
      'notice.baseSaved': 'Base URL saved. If the address changed, the previous sign-in state was cleared.',
      'notice.loginSuccess': 'Signed in. The token is cached and saved to the local credential store.',
      'notice.logoutSuccess': 'Signed out. The locally saved account, password, and token were removed.',
      'notice.testAuthenticated': 'Connection OK; the sign-in is valid. Devices: {total} total, {online} online.',
      'notice.testReachable': 'Platform reachable (HTTP {status}); not signed in yet.',
      'notice.testHttpWarning': 'The service answered with HTTP {status}, but this path was not successful. Check the base URL; you are not signed in.',
      'error.localBridge': 'Cannot reach the local DSH service. Check that the plugin is running and try again.',
      'error.unknown': 'Request failed. Try again later.',
      'error.baseUrlDirty': 'The base URL has unsaved changes. Save the URL first.',
      'authGate.title': 'Sign in to view maintenance data',
      'authGate.description': 'Save the platform URL above and sign in to view the equipment overview, paginated equipment, and paginated work orders.',
      'authGate.expiredTitle': 'Session expired — sign in again',
      'authGate.expiredDescription': 'The previous token was cleared to protect the account. Sign in again with saved credentials or enter a new account and password.',
      'overview.title': 'Equipment overview',
      'overview.subtitle': 'Live read-only figures from the equipment count endpoint.',
      'overview.unavailable': 'Statistics unavailable',
      'overview.total': 'Total equipment',
      'overview.online': 'Online',
      'overview.active': 'Activated',
      'devices.title': 'Equipment',
      'devices.subtitle': 'Paginated equipment lookup filtered by name and online state.',
      'devices.searchPlaceholder': 'Search by equipment name',
      'devices.searchForm': 'Search equipment',
      'devices.filterLabel': 'Filter equipment by state',
      'devices.statusAll': 'All equipment states',
      'devices.status.0': 'Offline',
      'devices.status.1': 'Online',
      'devices.status.2': 'Disconnected',
      'devices.col.showName': 'Display name',
      'devices.col.name': 'Equipment identifier',
      'devices.col.status': 'State',
      'devices.col.project': 'Project',
      'devices.col.box': 'Gateway',
      'devices.col.lastOnline': 'Last online',
      'devices.loading': 'Loading equipment…',
      'devices.empty': 'No matching equipment',
      'workorders.title': 'Work orders',
      'workorders.subtitle': 'Filter work orders by state, participant, date, and keyword; accept, handle, complete, and give-up actions read the latest state back from Host.',
      'workorders.searchPlaceholder': 'Work order, equipment, or project name',
      'workorders.filterSearch': 'Work order / Equipment',
      'workorders.filterPrincipal': 'Participant / Owner',
      'workorders.principalAll': 'All',
      'workorders.principalMine': 'My responsibility',
      'workorders.principalCreated': 'Created by me',
      'workorders.filterStatus': 'Progress / Status',
      'workorders.batchCreate': 'Batch create work orders',
      'workorders.batchUnavailable': 'Not available yet',
      'workorders.batchDisabledHint': 'Batch work-order creation lacks a complete form and permission confirmation and is disabled.',
      'devices.filterName': 'Equipment name',
      'devices.filterStatus': 'Equipment state',
      'workorders.searchForm': 'Search work orders',
      'workorders.filterLabel': 'Filter work orders by state',
      'workorders.statusAll': 'All work-order states',
      'workorders.status.0': 'Pending',
      'workorders.status.1': 'Awaiting acceptance',
      'workorders.status.2': 'In progress',
      'workorders.status.3': 'Completed',
      'workorders.status.4': 'Abandoned',
      'workorders.type.0': 'Scheduled',
      'workorders.type.1': 'Variable',
      'workorders.type.2': 'Manual',
      'workorders.type.3': 'Alarm',
      'workorders.type.4': 'Repair request',
      'workorders.col.id': 'Work order',
      'workorders.col.project': 'Project',
      'workorders.col.device': 'Equipment',
      'workorders.col.type': 'Type',
      'workorders.col.status': 'Status',
      'workorders.col.principal': 'Owner',
      'workorders.col.creator': 'Created by',
      'workorders.col.progress': 'Progress',
      'workorders.col.description': 'Description',
      'workorders.col.urgency': 'Urgency',
      'workorders.urgency.0': 'Normal',
      'workorders.urgency.1': 'Important',
      'workorders.urgency.2': 'Urgent',
      'workorders.col.createdAt': 'Created',
      'workorders.loading': 'Loading work orders…',
      'workorders.empty': 'No matching work orders',
      'action.detail': 'Details',
      'action.close': 'Close',
      'action.cancel': 'Cancel',
      'action.reset': 'Reset',
      'action.jump': 'Go',
      'action.view': 'View',
      'action.addToConversation': 'Add to chat',
      'action.receive': 'Accept',
      'action.deal': 'Handle',
      'action.finish': 'Complete',
      'action.giveUp': 'Give up',
      'action.confirmGiveUp': 'Confirm give up',
      'action.confirmReceive': 'Confirm accept',
      'action.submitDeal': 'Submit handling',
      'action.refreshTrend': 'Refresh trend & stats',
      'action.refreshNotifications': 'Refresh notifications',
      'action.saveNotify': 'Save notification settings',
      'notice.notifySaved': 'Notification settings saved.',
      'field.notifyEnabled': 'Enable alarm notification polling',
      'field.notifyInterval': 'Poll interval (seconds)',
      'hint.notifyInterval': 'Default 60 seconds; allowed 15–3600 seconds. Polling pauses while the page is hidden or notifications are disabled.',
      'common.noData': 'No data',
      'common.note': 'Data reflects the platform response; failures are shown explicitly without fabricated data.',
      'devices.col.documents': 'Documents',
      'devices.documentsCount': 'Documents ({count})',
      'devices.documentsEmpty': 'No documents',
      'devices.documentsList': 'Document list',
      'devices.imageIds': 'Image IDs',
      'devices.documentId': 'File ID',
      'devices.documentName': 'Name',
      'devices.documentIsImage': 'Image',
      'devices.docsHint': 'Shows document metadata from the device record; does not download automatically.',
      'workorders.col.actions': 'Action',
      'workorders.table.id': 'Work order',
      'workorders.table.createdAt': 'Created',
      'workorders.table.device': 'Equipment',
      'workorders.table.type': 'Type',
      'workorders.table.urgency': 'Urgency',
      'workorders.table.description': 'Description',
      'workorders.table.actions': 'Actions',
      'workorders.groupTitle': '{status} ({count})',
      'workorders.selectedContext': 'Selected work order for this session: {id}',
      'workorders.finishTitle': 'Complete this work order?',
      'workorders.finishWarning': 'Complete work order {id}? Its state becomes Completed and the latest state is read back automatically.',
      'action.confirmFinish': 'Confirm complete',
      'workorders.dealMounts': 'Related parts (optional)',
      'workorders.dealMountsLoading': 'Loading parts…',
      'workorders.dealMountsEmpty': 'No optional parts',
      'workorders.dealMountsError': 'Failed to load parts: {error}',
      'workorders.dealMountsHint': 'Select parts to include and set quantity and state; unselected parts are not submitted.',
      'workorders.mountInclude': 'Include',
      'workorders.mountQtyInvalid': 'Part quantity must be a non-negative integer.',
      'workorders.quoteReferencePrefix': 'Work-order reference',
      'workorders.quoteSummaryTitle': '{id} · {title}',
      'workorders.quoteDefault': 'Follow-up questions default to work order {id}.',
      'workorders.addToChatFailed': 'Could not write to the current composer; recorded selected work order {id} for this session.',
      'workorders.detailTitle': 'Work order details',
      'workorders.loadingDetail': 'Loading work order details…',
      'detail.basic': 'Basic information',
      'detail.dealProcess': 'Handling records',
      'detail.process': 'Process',
      'detail.mounts': 'Parts',
      'detail.creator': 'Created by',
      'detail.lastDeal': 'Last handling note',
      'detail.images': 'Images',
      'mount.no': 'Part number',
      'mount.name': 'Part name',
      'mount.type': 'Model',
      'mount.brand': 'Brand',
      'mount.qty': 'Quantity',
      'mount.status': 'State',
      'mount.price': 'Price',
      'mount.total': 'Subtotal',
      'workorders.dealEmpty': 'No handling records',
      'workorders.processEmpty': 'No process nodes',
      'workorders.mountsEmpty': 'No parts',
      'workorders.dealNode.0': 'Report',
      'workorders.dealNode.1': 'Dispatch',
      'workorders.dealNode.2': 'Accept',
      'workorders.dealNode.3': 'Handle',
      'workorders.dealNode.4': 'Complete',
      'workorders.dealNode.5': 'Abandon',
      'workorders.mountStatus.0': 'Maintain',
      'workorders.mountStatus.1': 'Replace',
      'workorders.cardTitle': 'Maintenance work order',
      'workorders.actionsLabel': 'Work-order actions',
      'workorders.giveUpTitle': 'Give up this work order?',
      'workorders.giveUpWarning': 'This will abandon work order {id}. It cannot be undone, its state becomes Abandoned, and it is never replayed automatically.',
      'workorders.receiveTitle': 'Accept this work order?',
      'workorders.receiveWarning': 'Accept work order {id}? Its state becomes Pending and the latest detail is read back automatically.',
      'workorders.dealTitle': 'Handle work order · {id}',
      'workorders.dealDescription': 'Handling note',
      'workorders.dealDescriptionPlaceholder': 'Describe the handling result (optional)',
      'workorders.dealUploadCode': 'Image upload',
      'workorders.uploadCode.0': 'Upload images (0)',
      'workorders.uploadCode.1': 'No image upload (1)',
      'workorders.dealHint': 'Submits handling data and advances the work order; the latest detail is read back after submission.',
      'workorders.reloginRequired': 'The session expired. Sign in again from the Maintenance platform panel and retry.',
      'workorders.openPlatform': 'Open maintenance platform',
      'workorders.emptyDetail': 'No work-order data',
      'workorders.toolLoading': 'Processing work-order request…',
      'workorders.toolEmpty': 'No work orders to display',
      'workorders.cardDataMissing': 'Work-order card data is missing or unreadable, so the interactive card was not rendered; query again or open the Maintenance platform panel.',
      'workorders.quoteSummaryLabel': 'Work-order reference',
      'notice.workOrderActionSuccess': 'Work-order action succeeded; state refreshed from the read-back detail.',
      'notice.workOrderAdded': 'Added the work-order reference to the current composer and recorded it as the default work order for this session.',
      'plans.title': 'Maintenance plans',
      'plans.subtitle': 'Read-only maintenance plan list and details; creating, editing, deleting, or closing plans is not provided.',
      'plans.searchPlaceholder': 'Search by plan number or owner',
      'plans.filterLabel': 'Filter plans by progress',
      'plans.statusAll': 'All plan states',
      'plans.status.0': 'Pending',
      'plans.status.1': 'In progress',
      'plans.status.2': 'Completed',
      'plans.status.3': 'Closed',
      'plans.trigger.0': 'Variable',
      'plans.trigger.1': 'Time',
      'plans.trigger.2': 'Alarm',
      'plans.col.id': 'Plan number',
      'plans.col.project': 'Project',
      'plans.col.device': 'Equipment',
      'plans.col.trigger': 'Trigger',
      'plans.col.status': 'Progress',
      'plans.col.principal': 'Owner',
      'plans.col.process': 'Progress text',
      'plans.col.created': 'Created',
      'plans.col.actions': 'Action',
      'plans.loading': 'Loading plans…',
      'plans.empty': 'No matching plans',
      'plans.detailTitle': 'Plan details',
      'plans.loadingDetail': 'Loading plan details…',
      'plans.detail.principal': 'Owner',
      'plans.detail.triggerType': 'Trigger type',
      'plans.detail.urgency': 'Urgency',
      'plans.detail.triggerPeriod': 'Trigger period',
      'plans.detail.startTime': 'Start time',
      'plans.detail.endTime': 'End time',
      'plans.detail.firstTime': 'First trigger time',
      'plans.detail.varName': 'Variable name',
      'plans.detail.triggerInterval': 'Trigger interval',
      'plans.detail.advanceNotice': 'Advance notice',
      'plans.detail.alarmName': 'Alarm name',
      'plans.detail.description': 'Description',
      'plans.urgency.0': 'Normal',
      'plans.urgency.1': 'Important',
      'plans.urgency.2': 'Urgent',
      'plans.unit.0': 'day(s)',
      'plans.unit.1': 'week(s)',
      'plans.unit.2': 'month(s)',
      'plans.period.0': 'Day',
      'plans.period.1': 'Month',
      'plans.period.2': 'Year',
      'alarms.title': 'Alarms',
      'alarms.subtitle': 'Alarm points and alarm history with filters and queries.',
      'alarms.note': 'Platform response is authoritative; failures are shown explicitly without fabricated data.',
      'alarms.statsTitle': 'Alarm trend & Top15',
      'alarms.statsSubtitle': 'Query alarm trend, alarm type Top15, and alarm device Top15 by time range.',
      'alarms.tab.configs': 'Alarm points',
      'alarms.tab.records': 'Alarm history',
      'alarms.trendTitle': 'Alarm trend',
      'alarms.typeTopTitle': 'Alarm type Top15',
      'alarms.deviceTopTitle': 'Alarm device Top15',
      'alarms.levelAll': 'All alarm levels',
      'alarms.level.0': 'High',
      'alarms.level.1': 'Medium',
      'alarms.level.2': 'Low',
      'alarms.level.3': 'Disconnected',
      'alarms.statusAll': 'All alarm states',
      'alarms.status.0': 'Unhandled',
      'alarms.status.1': 'Handled',
      'alarms.typeCode.0': 'High-high limit',
      'alarms.typeCode.1': 'High limit',
      'alarms.typeCode.2': 'Low limit',
      'alarms.typeCode.3': 'Low-low limit',
      'alarms.typeCode.4': 'Custom',
      'alarms.typeCode.5': 'Disconnected',
      'alarms.pushAll': 'All push-person states',
      'alarms.push.0': 'No push person',
      'alarms.push.1': 'Has push person',
      'alarms.filter.deviceName': 'Device name',
      'alarms.filter.deviceId': 'Device ID',
      'alarms.filter.alarmType': 'Alarm type',
      'alarms.filter.region': 'Alarm region',
      'alarms.filter.regionAll': 'All regions',
      'alarms.filter.start': 'Start time',
      'alarms.filter.end': 'End time',
      'alarms.filter.timePlaceholder': 'YYYY-MM-DD HH:mm:ss',
      'alarms.col.device': 'Equipment',
      'alarms.col.var': 'Data point',
      'alarms.col.type': 'Alarm type',
      'alarms.col.level': 'Level',
      'alarms.col.threshold': 'Threshold',
      'alarms.col.region': 'Region',
      'alarms.col.push': 'Push person',
      'alarms.config.thresholds': 'Alarm configuration',
      'alarms.col.deathValue': 'Deadband',
      'alarms.col.offline': 'Offline config',
      'alarms.col.status': 'State',
      'alarms.col.time': 'Alarm time',
      'alarms.col.value': 'Alarm value',
      'alarms.col.true': 'True/false',
      'alarms.col.workOrder': 'Work order',
      'alarms.col.description': 'Handling note',
      'alarms.config.loading': 'Loading alarm points…',
      'alarms.config.empty': 'No matching alarm points',
      'alarms.records.loading': 'Loading alarm history…',
      'alarms.records.empty': 'No matching alarm history',
      'alarms.loadingStats': 'Loading trend and statistics…',
      'alarms.true.0': 'Pending',
      'alarms.true.1': 'True',
      'alarms.true.2': 'False',
      'alarms.notificationsTitle': 'Unhandled alarm notifications',
      'alarms.notificationsSubtitle': 'Shows unhandled alarms where the current account is the first push person (matched against alarmConfig.firstPersonPhone); failures never fabricate data.',
      'alarms.notificationsEmpty': 'No unhandled alarm notifications',
      'alarms.notificationsLoading': 'Loading alarm notifications…',
      'alarms.notificationsUpdated': 'Updated: {time}',
      'alarms.notificationsError': 'Notification refresh failed; no fabricated data is shown.',
      'notify.device': 'Device',
      'notify.type': 'Alarm type',
      'notify.level': 'Level',
      'notify.time': 'Time',
      'notify.status': 'State',
      'notify.region': 'Region',
      'notify.point': 'Point',
      'modal.close': 'Close',
      'pager.summary': 'Page {current} / {pages} · {total} total',
      'pager.size': '{size} per page',
      'pager.total': '{total} total',
      'pager.page': 'Page {current} / {pages}',
      'pager.pageSize': 'Per page',
      'pager.pageSizeOption': '{size} per page',
      'pager.jump': 'Go to',
      'pager.jumpAria': 'Enter page number to jump',
      'common.unknown': 'Unknown',
      'common.dash': '—',
      'footer.readonly': 'Work orders support accept, handle, complete, and give up (confirmation plus read-back); other queries remain read-only. No equipment deletion, plan closing, alarm confirmation, or file download.',
    }

    const CSS = `
.dsh-maint-page { height: 100%; width: 100%; overflow: hidden; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 1.55; }
.dsh-maint-page * { box-sizing: border-box; }
.dsh-maint-scroll { height: 100%; overflow: auto; scrollbar-gutter: stable; }
.dsh-maint-content { max-width: 1120px; margin: 0 auto; padding: 28px clamp(20px, 4vw, 48px) 48px; display: flex; flex-direction: column; gap: 18px; }
.dsh-maint-header { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 12px 20px; margin-bottom: 4px; }
.dsh-maint-kicker { margin: 0 0 2px; color: var(--dsw-alias-brand-primary); font-size: 12px; line-height: 18px; font-weight: 500; letter-spacing: .05em; }
.dsh-maint-header h1 { margin: 0; font-size: 24px; line-height: 32px; font-weight: 600; }
.dsh-maint-subtitle { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsh-maint-card { padding: 20px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); min-width: 0; }
.dsh-maint-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px 20px; flex-wrap: wrap; margin-bottom: 16px; }
.dsh-maint-card h2 { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
.dsh-maint-muted { margin: 3px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dsh-maint-form { display: flex; flex-direction: column; gap: 14px; }
.dsh-maint-url-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: end; }
.dsh-maint-credentials { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.dsh-maint-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.dsh-maint-field label { color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 18px; font-weight: 500; }
.dsh-maint-input, .dsh-maint-select { width: 100%; height: 36px; min-width: 0; padding: 0 11px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; outline: none; transition: border-color .15s, box-shadow .15s; }
.dsh-maint-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .8; }
.dsh-maint-input:hover:not(:disabled), .dsh-maint-select:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); }
.dsh-maint-input:focus-visible, .dsh-maint-select:focus-visible { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
.dsh-maint-input:disabled, .dsh-maint-select:disabled { opacity: .55; cursor: not-allowed; }
.dsh-maint-select { padding-right: 6px; cursor: pointer; }
.dsh-maint-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.dsh-maint-actions-end { margin-left: auto; }
.dsh-maint-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px; padding: 0 13px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; font-weight: 500; white-space: nowrap; cursor: pointer; transition: background .15s, border-color .15s, color .15s; }
.dsh-maint-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-brand-primary); }
.dsh-maint-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dsh-maint-btn:disabled { opacity: .48; cursor: not-allowed; }
.dsh-maint-btn-primary { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 58%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, var(--dsw-alias-bg-layer-1)); }
.dsh-maint-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 17%, var(--dsw-alias-bg-layer-1)); }
.dsh-maint-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 32%, var(--dsw-alias-border-l1)); }
.dsh-maint-btn-danger:hover:not(:disabled) { border-color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.dsh-maint-icon-btn { width: 36px; padding: 0; }
.dsh-maint-url-row .dsh-maint-btn { height: 36px; }
.dsh-maint-pill { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 3px 10px; border: 0.5px solid transparent; border-radius: 999px; font-size: 12px; line-height: 18px; font-weight: 500; white-space: nowrap; }
.dsh-maint-pill-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.dsh-maint-pill.tone-success { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 24%, transparent); }
.dsh-maint-pill.tone-warn { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 24%, transparent); }
.dsh-maint-pill.tone-error { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 24%, transparent); }
.dsh-maint-pill.tone-brand { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); }
.dsh-maint-pill.tone-idle { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); }
.dsh-maint-identity { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; padding: 9px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 19px; }
.dsh-maint-identity strong { color: var(--dsw-alias-label-primary); font-weight: 500; }
.dsh-maint-alert { display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 9px; font-size: 13px; line-height: 20px; overflow-wrap: anywhere; }
.dsh-maint-alert svg { flex: none; margin-top: 2px; }
.dsh-maint-alert.success { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 24%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.dsh-maint-alert.error { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 26%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.dsh-maint-alert.info { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
.dsh-maint-alert-content { flex: 1; min-width: 0; }
.dsh-maint-alert .dsh-maint-btn { height: 26px; padding: 0 9px; font-size: 12px; }
.dsh-maint-warning { display: flex; gap: 8px; padding: 10px 12px; border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, var(--dsw-alias-border-l1)); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-warn-primary); font-size: 13px; line-height: 20px; }
.dsh-maint-warning svg { flex: none; margin-top: 2px; }
.dsh-maint-security { display: flex; align-items: flex-start; gap: 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 19px; }
.dsh-maint-security svg { flex: none; margin-top: 2px; color: var(--dsw-alias-label-secondary); }
.dsh-maint-gate { display: flex; flex-direction: column; align-items: center; padding: 36px 24px; text-align: center; }
.dsh-maint-gate-mark { display: grid; place-items: center; width: 44px; height: 44px; margin-bottom: 12px; border-radius: 12px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dsh-maint-gate h2 { margin: 0 0 6px; font-size: 15px; font-weight: 500; }
.dsh-maint-gate p { max-width: 560px; margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 21px; }
.dsh-maint-gate.expired .dsh-maint-gate-mark { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); }
.dsh-maint-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.dsh-maint-stat { display: flex; align-items: center; gap: 13px; min-width: 0; padding: 15px 16px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-base); }
.dsh-maint-stat-icon { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border-radius: 10px; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent); }
.dsh-maint-stat.online .dsh-maint-stat-icon { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.dsh-maint-stat.active .dsh-maint-stat-icon { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.dsh-maint-stat-copy { display: flex; flex-direction: column; min-width: 0; }
.dsh-maint-stat-label { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dsh-maint-stat-value { color: var(--dsw-alias-label-primary); font-size: 24px; line-height: 30px; font-weight: 600; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.dsh-maint-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; }
.dsh-maint-search { position: relative; flex: 1 1 220px; min-width: 170px; }
.dsh-maint-filter-grid .dsh-maint-filter-field-search { grid-column: span 2; min-width: 0; }
.dsh-maint-filter-grid .dsh-maint-search { flex: none; width: 100%; min-width: 0; height: 34px; }
.dsh-maint-search > svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--dsw-alias-label-secondary); pointer-events: none; }
.dsh-maint-search .dsh-maint-input { padding-left: 33px; }
.dsh-maint-toolbar .dsh-maint-select { width: auto; flex: 0 1 170px; min-width: 130px; }
.dsh-maint-toolbar .dsh-maint-btn { height: 36px; }
.dsh-maint-loading { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 20px; white-space: nowrap; }
.dsh-maint-loading.is-error { color: var(--dsw-alias-state-error-primary); }
.dsh-maint-inline-hint { margin: -2px 0 0; color: var(--dsw-alias-state-warn-primary); font-size: 12px; line-height: 19px; }
.dsh-maint-table-wrap { overflow-x: auto; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); }
.dsh-maint-table { width: 100%; border-collapse: collapse; font-size: 13px; line-height: 20px; }
.dsh-maint-table.devices { min-width: 840px; }
.dsh-maint-table.orders { min-width: 980px; }
.dsh-maint-table th { padding: 9px 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-weight: 500; text-align: left; white-space: nowrap; }
.dsh-maint-table td { padding: 10px 12px; border-top: 0.5px solid var(--dsw-alias-border-l1); vertical-align: middle; max-width: 300px; overflow-wrap: anywhere; }
.dsh-maint-table tbody tr:first-child td { border-top: 0; }
.dsh-maint-table tbody tr:hover td { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 58%, transparent); }
.dsh-maint-table.is-busy tbody { opacity: .58; }
.dsh-maint-strong { color: var(--dsw-alias-label-primary); font-weight: 500; }
.dsh-maint-secondary { color: var(--dsw-alias-label-secondary); }
.dsh-maint-mono { font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace; font-size: 12px; }
.dsh-maint-nowrap { white-space: nowrap; }
.dsh-maint-empty { padding: 34px 16px !important; color: var(--dsw-alias-label-secondary); text-align: center !important; }
.dsh-maint-pager { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 16px; margin-top: 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 20px; }
.dsh-maint-pager-info { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
.dsh-maint-pager-controls { display: flex; align-items: center; gap: 8px; }
.dsh-maint-pager .dsh-maint-btn { height: 30px; padding: 0 10px; font-size: 12px; }
.dsh-maint-footer { padding: 2px 2px 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 19px; text-align: center; }
.dsh-maint-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.dsh-maint-subsection { display: flex; flex-direction: column; gap: 10px; }
.dsh-maint-subsection h3 { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; }
.dsh-maint-filter-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; align-items: end; margin-bottom: 12px; }
.dsh-maint-filter-grid .dsh-maint-field { gap: 4px; }
.dsh-maint-filter-grid .dsh-maint-input, .dsh-maint-filter-grid .dsh-maint-select { height: 34px; }
.dsh-maint-tabs { display: inline-flex; gap: 6px; padding: 3px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); align-self: flex-start; }
.dsh-maint-tab { height: 30px; padding: 0 12px; border: 0; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; cursor: pointer; }
.dsh-maint-tab.is-active { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); }
.dsh-maint-notify-config { display: flex; flex-wrap: wrap; align-items: end; gap: 10px 14px; padding-top: 12px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
.dsh-maint-notify-config .dsh-maint-field { flex: 1 1 170px; max-width: 240px; }
.dsh-maint-check { display: inline-flex; align-items: center; gap: 8px; min-height: 34px; color: var(--dsw-alias-label-primary); font-size: 13px; }
.dsh-maint-check input { width: 16px; height: 16px; accent-color: var(--dsw-alias-brand-primary); }
.dsh-maint-notify-section { display: flex; flex-direction: column; gap: 12px; }
.dsh-maint-notify-head { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 8px 14px; }
.dsh-maint-notify-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 10px; }
.dsh-maint-notify-card { display: flex; flex-direction: column; gap: 8px; padding: 14px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 11px; background: var(--dsw-alias-bg-base); min-width: 0; }
.dsh-maint-notify-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.dsh-maint-notify-card-title { margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; overflow-wrap: anywhere; }
.dsh-maint-notify-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 12px; font-size: 12px; line-height: 18px; }
.dsh-maint-notify-field { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.dsh-maint-notify-field span:first-child { color: var(--dsw-alias-label-secondary); }
.dsh-maint-notify-field span:last-child { color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.dsh-maint-notify-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.dsh-maint-notify-actions .dsh-maint-btn { height: 28px; padding: 0 10px; font-size: 12px; }
.dsh-maint-doc-row td { background: var(--dsw-alias-bg-layer-2) !important; }
.dsh-maint-doc-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 5px; }
.dsh-maint-doc-list li { display: flex; flex-wrap: wrap; gap: 6px 10px; font-size: 12px; line-height: 18px; }
.dsh-maint-badge { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; border: 0.5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 17px; white-space: nowrap; }
.dsh-maint-chart-list { display: flex; flex-direction: column; gap: 7px; }
.dsh-maint-chart-row { display: grid; grid-template-columns: minmax(100px, 34%) minmax(0, 1fr) auto; align-items: center; gap: 8px; font-size: 12px; line-height: 18px; }
.dsh-maint-chart-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
.dsh-maint-chart-track { height: 8px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.dsh-maint-chart-bar { height: 100%; min-width: 2px; border-radius: 999px; background: var(--dsw-alias-brand-primary); }
.dsh-maint-chart-value { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.dsh-maint-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
.dsh-maint-kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px 14px; }
.dsh-maint-kv { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-size: 13px; line-height: 20px; }
.dsh-maint-kv span:first-child { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dsh-maint-kv span:last-child { color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.dsh-maint-modal.compact { width: min(520px, 100%); }
.dsh-maint-modal-backdrop { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 24px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 26%, transparent); }
.dsh-maint-modal { width: min(920px, 100%); max-height: calc(100vh - 48px); display: flex; flex-direction: column; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 20px 60px color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent); overflow: hidden; }
.dsh-maint-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); }
.dsh-maint-modal-head h2 { margin: 0; font-size: 16px; line-height: 24px; font-weight: 600; }
.dsh-maint-modal-body { padding: 16px 18px 20px; overflow: auto; display: flex; flex-direction: column; gap: 16px; }
.dsh-maint-mini-table { width: 100%; border-collapse: collapse; font-size: 12px; line-height: 18px; }
.dsh-maint-mini-table th, .dsh-maint-mini-table td { padding: 7px 8px; border-top: 0.5px solid var(--dsw-alias-border-l1); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.dsh-maint-mini-table th { border-top: 0; color: var(--dsw-alias-label-secondary); font-weight: 500; white-space: nowrap; }
.dsh-maint-dock-card { border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); padding: 12px 14px; margin: 0 auto 8px; max-width: 920px; display: flex; flex-direction: column; gap: 10px; }
.dsh-maint-dock-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.dsh-maint-dock-head strong { font-size: 13px; font-weight: 600; }
.dsh-maint-dock-list { display: flex; flex-direction: column; gap: 8px; }
.dsh-maint-doc-meta { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; }
.dsh-maint-textarea { height: auto; min-height: 96px; padding: 9px 11px; resize: vertical; line-height: 20px; }
.dsh-maint-toolcard { display: flex; flex-direction: column; gap: 10px; width: 100%; max-width: 920px; margin: 0 auto; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; }
.dsh-maint-toolcard-turn-tail { display: flex; flex-direction: column; gap: 10px; width: 100%; max-width: 920px; margin: 10px auto 0; }
.dsh-maint-toolcard, .dsh-maint-toolcard * { box-sizing: border-box; }
.dsh-maint-toolcard-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.dsh-maint-toolcard-head strong { font-size: 13px; line-height: 20px; font-weight: 600; }
.dsh-maint-toolcard-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dsh-maint-toolcard-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.dsh-maint-toolcard-actions .dsh-maint-btn { height: 28px; padding: 0 9px; font-size: 12px; }
.dsh-maint-toolcard-groups { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.dsh-maint-toolcard-group { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.dsh-maint-toolcard-group-title { margin: 0; font-size: 13px; line-height: 20px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dsh-maint-toolcard-table-wrap { overflow-x: auto; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); }
.dsh-maint-table.workorder-tool-table { width: 100%; min-width: 1080px; border-collapse: collapse; font-size: 12.5px; line-height: 19px; }
.dsh-maint-table.workorder-tool-table th { padding: 9px 10px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; text-align: left; white-space: nowrap; }
.dsh-maint-table.workorder-tool-table td { padding: 9px 10px; border-top: 0.5px solid var(--dsw-alias-border-l1); vertical-align: top; max-width: 280px; overflow-wrap: anywhere; }
.dsh-maint-table.workorder-tool-table tbody tr:first-child td { border-top: 0; }
.dsh-maint-table.workorder-tool-table tbody tr:hover td { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 58%, transparent); }
.dsh-maint-toolcard-desc { max-width: 260px; overflow-wrap: anywhere; }
.dsh-maint-toolcard .dsh-maint-mount-picker { display: flex; flex-direction: column; gap: 6px; padding: 9px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-base); }
.dsh-maint-toolcard .dsh-maint-mount-head, .dsh-maint-toolcard .dsh-maint-mount-row { display: grid; grid-template-columns: 68px minmax(0, 1fr) 74px 96px 82px; gap: 8px; align-items: center; font-size: 12px; line-height: 18px; }
.dsh-maint-toolcard .dsh-maint-mount-head { color: var(--dsw-alias-label-secondary); font-weight: 500; }
.dsh-maint-toolcard .dsh-maint-mount-row .dsh-maint-input, .dsh-maint-toolcard .dsh-maint-mount-row .dsh-maint-select { height: 28px; padding: 0 7px; font-size: 12px; }
.dsh-maint-toolcard .dsh-maint-mount-row .dsh-maint-check { min-height: 28px; font-size: 12px; }
.dsh-maint-toolcard .dsh-maint-mount-row .dsh-maint-check input { width: 14px; height: 14px; }
.dsh-maint-toolcard .dsh-maint-mount-name { display: flex; flex-direction: column; min-width: 0; }
.dsh-maint-toolcard .dsh-maint-mount-name span:last-child { color: var(--dsw-alias-label-secondary); font-size: 11px; overflow-wrap: anywhere; }
.dsh-maint-toolcard .dsh-maint-mount-total { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.dsh-maint-mount-picker .dsh-maint-alert { margin: 0; }
.dsh-maint-workorder-card { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 14px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.dsh-maint-workorder-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.dsh-maint-workorder-card-title { margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; overflow-wrap: anywhere; }
.dsh-maint-workorder-card-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 6px 12px; }
.dsh-maint-workorder-card-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dsh-maint-workorder-card-actions .dsh-maint-btn { height: 30px; padding: 0 10px; font-size: 12px; }
.dsh-maint-workorder-detail { display: flex; flex-direction: column; gap: 10px; padding-top: 10px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
.dsh-maint-workorder-detail h4 { margin: 0; font-size: 13px; line-height: 20px; font-weight: 600; }
.dsh-maint-order-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.dsh-maint-order-actions .dsh-maint-btn { height: 28px; padding: 0 9px; font-size: 12px; }
.dsh-maint-content { max-width: 1380px; padding: 22px clamp(16px, 3vw, 36px) 40px; gap: 14px; }
.dsh-maint-header h1 { font-size: 22px; line-height: 30px; }
.dsh-maint-card { padding: 18px 20px; border-radius: 12px; box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.dsh-maint-card-head { align-items: center; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); }
.dsh-maint-card-head h2 { font-size: 15px; line-height: 22px; font-weight: 600; }
.dsh-maint-module-tabs { display: flex; align-items: center; gap: 4px; overflow-x: auto; padding: 0 2px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); scrollbar-width: thin; }
.dsh-maint-module-tab { position: relative; flex: none; height: 42px; padding: 0 16px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; font-weight: 500; white-space: nowrap; cursor: pointer; transition: color .15s, border-color .15s, background .15s; }
.dsh-maint-module-tab:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 60%, transparent); }
.dsh-maint-module-tab.is-active { color: var(--dsw-alias-brand-primary); border-bottom-color: var(--dsw-alias-brand-primary); }
.dsh-maint-module-tab:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
.dsh-maint-module-panel { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.dsh-maint-filter-grid { padding: 14px 16px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); margin-bottom: 14px; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; align-items: end; }
.dsh-maint-filter-grid .dsh-maint-field { gap: 5px; }
.dsh-maint-filter-grid .dsh-maint-field label { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; }
.dsh-maint-filter-grid .dsh-maint-input, .dsh-maint-filter-grid .dsh-maint-select { height: 34px; font-size: 12.5px; }
.dsh-maint-card { container-type: inline-size; container-name: maint-card; }
.dsh-maint-filter-grid.is-six { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.dsh-maint-filter-grid.is-six.has-wide-search .dsh-maint-filter-field-search { grid-column: auto; }
.dsh-maint-filter-grid.is-five { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.dsh-maint-filter-grid.is-five .dsh-maint-filter-field-search { grid-column: span 2; }
.dsh-maint-filter-grid.is-eight { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.dsh-maint-filter-grid.is-three { grid-template-columns: repeat(2, minmax(0, 1fr)) max-content; }
.dsh-maint-filter-actions { align-self: end; justify-self: end; }
@container maint-card (min-width: 960px) {
  .dsh-maint-filter-grid.is-five { grid-template-columns: repeat(5, minmax(0, 1fr)) max-content; }
  .dsh-maint-filter-grid.is-five .dsh-maint-filter-field-search { grid-column: span 2; }
}
@container maint-card (min-width: 1000px) {
  .dsh-maint-filter-grid.is-six { grid-template-columns: repeat(5, minmax(0, 1fr)) max-content; }
  .dsh-maint-filter-grid.is-six.has-wide-search { grid-template-columns: repeat(6, minmax(0, 1fr)) max-content; }
  .dsh-maint-filter-grid.is-six.has-wide-search .dsh-maint-filter-field-search { grid-column: span 2; }
}
@container maint-card (max-width: 620px) {
  .dsh-maint-filter-grid.is-six { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dsh-maint-filter-grid.is-six.has-wide-search { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dsh-maint-filter-grid.is-six.has-wide-search .dsh-maint-filter-field-search { grid-column: auto; }
  .dsh-maint-filter-grid.is-eight { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container maint-card (max-width: 520px) {
  .dsh-maint-filter-grid.is-three { grid-template-columns: minmax(0, 1fr); justify-items: stretch; }
}
@container maint-card (max-width: 420px) {
  .dsh-maint-filter-grid.is-six,
  .dsh-maint-filter-grid.is-six.has-wide-search,
  .dsh-maint-filter-grid.is-five,
  .dsh-maint-filter-grid.is-eight { grid-template-columns: minmax(0, 1fr); }
  .dsh-maint-filter-grid.is-six.has-wide-search .dsh-maint-filter-field-search,
  .dsh-maint-filter-grid.is-five .dsh-maint-filter-field-search { grid-column: auto; }
  .dsh-maint-filter-actions { justify-self: stretch; justify-content: flex-start; }
}
.dsh-maint-filter-actions { display: flex; flex-wrap: nowrap; align-items: center; justify-content: flex-end; gap: 8px; white-space: nowrap; }
.dsh-maint-filter-actions .dsh-maint-btn { height: 34px; }
.dsh-maint-search { width: 100%; }
.dsh-maint-table { font-size: 12.5px; line-height: 19px; }
.dsh-maint-table.orders { min-width: 1260px; }
.dsh-maint-table.devices { min-width: 920px; }
.dsh-maint-table.plans { min-width: 1080px; }
.dsh-maint-table.alarms { min-width: 1180px; }
.dsh-maint-table th { padding: 10px 12px; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); border-bottom: 0.5px solid var(--dsw-alias-border-l1); }
.dsh-maint-table td { padding: 10px 12px; vertical-align: middle; }
.dsh-maint-table tbody tr:hover td { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 55%, transparent); }
.dsh-maint-link { appearance: none; border: 0; background: transparent; padding: 0; margin: 0; max-width: 100%; color: var(--dsw-alias-brand-primary); font: inherit; text-align: left; cursor: pointer; }
.dsh-maint-link:hover { text-decoration: underline; }
.dsh-maint-link:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 3px; }
.dsh-maint-ellipsis { display: block; max-width: 230px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-maint-order-desc-cell { max-width: 260px; }
.dsh-maint-urgency { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px; border: 0.5px solid transparent; font-size: 12px; line-height: 18px; font-weight: 500; white-space: nowrap; }
.dsh-maint-urgency.is-urgent { color: light-dark(#b42318, #ff9b8e); background: color-mix(in srgb, light-dark(#d92d20, #ff6b5e) 12%, transparent); border-color: color-mix(in srgb, light-dark(#d92d20, #ff6b5e) 28%, transparent); font-weight: 600; }
.dsh-maint-urgency.is-important { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 22%, transparent); }
.dsh-maint-urgency.is-normal { color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary)); background: transparent; border-color: var(--dsw-alias-border-l1); }
.dsh-maint-pill.tone-info { color: var(--dsw-alias-state-business-primary, light-dark(#2563eb, #7aaaff)); background: var(--dsw-alias-state-business-tertiary, color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 12%, transparent)); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 24%, transparent); }
.dsh-maint-pill.tone-abandoned { color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 58%, var(--dsw-alias-label-secondary)); background: var(--dsw-alias-bg-layer-2); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 24%, var(--dsw-alias-border-l1)); }
.dsh-maint-btn-sm { height: 28px; padding: 0 9px; font-size: 12px; border-radius: 7px; }
.dsh-maint-btn-soft-blue { color: var(--dsw-alias-state-business-primary, light-dark(#2563eb, #7aaaff)); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 34%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 9%, var(--dsw-alias-bg-layer-1)); }
.dsh-maint-btn-soft-blue:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 16%, var(--dsw-alias-bg-layer-1)); border-color: var(--dsw-alias-state-business-primary, #2563eb); }
.dsh-maint-btn-soft-green { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 34%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 9%, var(--dsw-alias-bg-layer-1)); }
.dsh-maint-btn-soft-green:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, var(--dsw-alias-bg-layer-1)); border-color: var(--dsw-alias-state-success-primary); }
.dsh-maint-btn-soft-red { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 32%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.dsh-maint-btn-soft-red:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, var(--dsw-alias-bg-layer-1)); border-color: var(--dsw-alias-state-error-primary); }
.dsh-maint-pager { align-items: center; gap: 10px 16px; padding-top: 12px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
.dsh-maint-pager-info { align-items: center; gap: 8px 14px; }
.dsh-maint-pager-total { color: var(--dsw-alias-label-primary); font-weight: 500; }
.dsh-maint-pager-size { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.dsh-maint-pager-size .dsh-maint-select { width: auto; min-width: 96px; height: 30px; padding: 0 6px; font-size: 12px; }
.dsh-maint-pager-controls { flex-wrap: wrap; gap: 6px; }
.dsh-maint-pager-pages { display: inline-flex; align-items: center; gap: 4px; }
.dsh-maint-pager-page-btn { min-width: 30px; padding: 0 8px; font-variant-numeric: tabular-nums; }
.dsh-maint-pager-page-btn.is-active { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 52%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1)); font-weight: 600; }
.dsh-maint-pager-ellipsis { padding: 0 3px; color: var(--dsw-alias-label-secondary); }
.dsh-maint-pager-jump { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.dsh-maint-pager-jump .dsh-maint-input { width: 58px; height: 30px; padding: 0 6px; text-align: center; font-size: 12px; }
.dsh-maint-pager-jump .dsh-maint-btn { height: 30px; padding: 0 10px; font-size: 12px; }
.dsh-maint-tabs .dsh-maint-tab.is-active { color: var(--dsw-alias-brand-primary); font-weight: 600; }
.dsh-maint-stats-grid > .dsh-maint-subsection { padding: 14px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); }
.dsh-maint-stats-grid > .dsh-maint-subsection > h3 { margin-bottom: 2px; font-size: 13px; }
@media (max-width: 720px) {
  .dsh-maint-content { padding: 20px 16px 36px; gap: 14px; }
  .dsh-maint-card { padding: 16px; border-radius: 12px; }
  .dsh-maint-url-row { grid-template-columns: minmax(0, 1fr); }
  .dsh-maint-url-row .dsh-maint-btn { width: 100%; }
  .dsh-maint-credentials { grid-template-columns: minmax(0, 1fr); }
  .dsh-maint-actions-end { margin-left: 0; }
  .dsh-maint-stats { grid-template-columns: minmax(0, 1fr); }
  .dsh-maint-stat { padding: 12px 14px; }
  .dsh-maint-toolbar .dsh-maint-select { flex: 1 1 140px; width: auto; }
  .dsh-maint-module-tab { padding: 0 12px; }
  .dsh-maint-filter-actions { justify-content: flex-start; }
  .dsh-maint-filter-grid .dsh-maint-filter-field-search { grid-column: auto; min-width: 0; }
  .dsh-maint-pager { align-items: flex-start; }
  .dsh-maint-pager-controls { width: 100%; }
  .dsh-maint-card-head { align-items: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-maint-page *, .dsh-maint-page *::before, .dsh-maint-page *::after { transition: none !important; }
}
`

    function iconBase(size, children, extraProps) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        ...extraProps,
      }, ...children)
    }

    function PanelIcon({ size }) {
      return h('svg', {
        xmlns: 'http://www.w3.org/2000/svg',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.65,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      h('rect', { x: 5, y: 4.5, width: 14, height: 16.5, rx: 3 }),
      h('rect', { x: 8.5, y: 2.5, width: 7, height: 4, rx: 1.6, fill: 'currentColor', stroke: 'none' }),
      h('path', { d: 'M8.2 14.2h2.1l1.3-3.1 2.1 6 1.4-3.7h1.9' }),
      h('path', { d: 'M9 19h6', opacity: 0.6 }))
    }

    function IconSearch({ size }) {
      return iconBase(size, [
        h('circle', { key: 'c', cx: 11, cy: 11, r: 6.5 }),
        h('path', { key: 'p', d: 'm16 16 4.2 4.2' }),
      ])
    }

    function IconRefresh({ size }) {
      return iconBase(size, [
        h('path', { key: 'a', d: 'M20 11a8 8 0 0 0-14.6-4.3L4 8.5' }),
        h('path', { key: 'b', d: 'M4 4.5v4h4' }),
        h('path', { key: 'c', d: 'M4 13a8 8 0 0 0 14.6 4.3L20 15.5' }),
        h('path', { key: 'd', d: 'M20 19.5v-4h-4' }),
      ])
    }

    function IconShield({ size }) {
      return iconBase(size, [
        h('path', { key: 's', d: 'M12 3.2 19 6v5.4c0 4.4-2.8 7.8-7 9.4-4.2-1.6-7-5-7-9.4V6l7-2.8Z' }),
        h('path', { key: 'k', d: 'm9 12 2.1 2.1 4-4.1' }),
      ])
    }

    function IconLock({ size }) {
      return iconBase(size, [
        h('rect', { key: 'r', x: 5, y: 10, width: 14, height: 10, rx: 2.5 }),
        h('path', { key: 'p', d: 'M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10' }),
        h('circle', { key: 'c', cx: 12, cy: 15, r: 1.1, fill: 'currentColor', stroke: 'none' }),
      ], { strokeWidth: 1.6 })
    }

    function IconLayers({ size }) {
      return iconBase(size, [
        h('path', { key: 'a', d: 'm12 3.5 8.5 4.4L12 12.3 3.5 7.9 12 3.5Z' }),
        h('path', { key: 'b', d: 'm4.2 12 7.8 4.1 7.8-4.1' }),
        h('path', { key: 'c', d: 'm4.2 16.1 7.8 4.1 7.8-4.1' }),
      ])
    }

    function IconPulse({ size }) {
      return iconBase(size, [
        h('path', { key: 'p', d: 'M3 12h4l2-5 4 10 2-5h6' }),
      ])
    }

    function IconCheckCircle({ size }) {
      return iconBase(size, [
        h('circle', { key: 'c', cx: 12, cy: 12, r: 8.5 }),
        h('path', { key: 'p', d: 'm8.2 12.2 2.5 2.5 5.1-5.3' }),
      ])
    }

    function IconInfo({ size }) {
      return iconBase(size, [
        h('circle', { key: 'c', cx: 12, cy: 12, r: 8.5 }),
        h('path', { key: 'l', d: 'M12 11v5' }),
        h('circle', { key: 'd', cx: 12, cy: 7.8, r: 0.8, fill: 'currentColor', stroke: 'none' }),
      ])
    }

    function IconAlert({ size }) {
      return iconBase(size, [
        h('path', { key: 't', d: 'M10.3 4.7 2.9 17.2A1.6 1.6 0 0 0 4.3 19.6h15.4a1.6 1.6 0 0 0 1.4-2.4L13.7 4.7a1.95 1.95 0 0 0-3.4 0Z' }),
        h('path', { key: 'l', d: 'M12 9.3v4.4' }),
        h('circle', { key: 'd', cx: 12, cy: 16.4, r: 0.75, fill: 'currentColor', stroke: 'none' }),
      ])
    }

    async function apiRequest(path, options = {}) {
      const headers = { Accept: 'application/json' }
      let body
      if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(options.body)
      }
      try {
        const response = await fetch(`${API_BASE}${path}`, {
          method: options.method ?? 'GET',
          headers,
          body,
          credentials: 'same-origin',
          cache: 'no-store',
        })
        let payload
        try {
          payload = await response.json()
        } catch {
          return { code: 502, msg: `HTTP ${response.status}` }
        }
        if (payload !== null && typeof payload === 'object' && Number.isInteger(payload.code)) return payload
        return { code: 502, msg: `HTTP ${response.status}` }
      } catch {
        return { code: -1, msg: null, local: true }
      }
    }

    function formatError(t, result) {
      if (!result) return t('error.unknown')
      if (result.local) return t('error.localBridge')
      return `${result.msg || t('error.unknown')} (code ${result.code})`
    }

    function valueText(value, dash = '—') {
      if (value === null || value === undefined || value === '') return dash
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value)
      return dash
    }

    function localizedEnum(t, prefix, value) {
      if (value === null || value === undefined || value === '') return t('common.dash')
      const key = `${prefix}.${value}`
      const label = t(key)
      return label === key ? `${t('common.unknown')} (${valueText(value, t('common.dash'))})` : label
    }

    function localizedWorkOrderEnum(t, prefix, value) {
      if (value === null || value === undefined || value === '') return t('common.dash')
      const key = `${prefix}.${value}`
      const label = t(key)
      return label === key ? t('common.unknown') : label
    }

    function workOrderDeviceText(record, t) {
      const dash = t('common.dash')
      const id = valueText(record?.deviceId, dash)
      const name = valueText(record?.deviceShowName ?? record?.deviceName, dash)
      if (id === dash && name === dash) return dash
      if (name === dash) return id
      if (id === dash) return name
      return `${id} · ${name}`
    }

    function deviceTone(value) {
      if (value === 1) return 'tone-success'
      if (value === 2) return 'tone-warn'
      return 'tone-idle'
    }

    function workOrderTone(value) {
      if (value === 3) return 'tone-success'
      if (value === 4) return 'tone-abandoned'
      if (value === 2) return 'tone-brand'
      if (value === 1 || value === 0) return 'tone-info'
      return 'tone-idle'
    }

    const PAGE_SIZE_OPTIONS = Object.freeze([10, 20, 50])

    function dateBound(value, end) {
      if (typeof value !== 'string') return ''
      const trimmed = value.trim()
      if (trimmed === '') return ''
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return `${trimmed} ${end ? '23:59:59' : '00:00:00'}`
      return trimmed
    }

    function workOrderUrgencyClass(value) {
      const numeric = normalizeWorkOrderStatus(value)
      if (numeric === 2) return 'is-urgent'
      if (numeric === 1) return 'is-important'
      return 'is-normal'
    }

    const WORKORDER_ACTION_URL = '/ops-maintenance/workorder/action'
    const WORKORDER_TOOLVIEW_KEYS = Object.freeze([
      'mcWorkOrderFindPage',
      'mcWorkOrderGetDetail',
      'mcWorkOrderUpdateReceive',
      'mcWorkOrderUpdateGiveUp',
      'mcWorkOrderUpdateDeal',
      'mcWorkOrderUpdateFinish',
    ])
    const WORKORDER_TOOLVIEW_KEY_SET = new Set(WORKORDER_TOOLVIEW_KEYS)
    const WORKORDER_ACTION_KEYS = Object.freeze({
      view: { label: 'action.view', tone: '' },
      addToChat: { label: 'action.addToConversation', tone: '' },
      receive: { label: 'action.receive', tone: 'dsh-maint-btn-soft-green' },
      deal: { label: 'action.deal', tone: 'dsh-maint-btn-soft-blue' },
      finish: { label: 'action.finish', tone: 'dsh-maint-btn-soft-green' },
      giveUp: { label: 'action.giveUp', tone: 'dsh-maint-btn-soft-red' },
    })
    const WORKORDER_ACTION_VIEW = Object.freeze(['view', 'addToChat'])
    const WORKORDER_ACTION_BY_STATUS = Object.freeze({
      0: Object.freeze(['view', 'addToChat', 'deal', 'giveUp']),
      1: Object.freeze(['view', 'addToChat', 'receive', 'giveUp']),
      2: Object.freeze(['view', 'addToChat', 'deal', 'finish', 'giveUp']),
      3: WORKORDER_ACTION_VIEW,
      4: WORKORDER_ACTION_VIEW,
    })
    const WORKORDER_TABLE_ACTIONS = WORKORDER_ACTION_BY_STATUS

    function normalizeWorkOrderStatus(status) {
      const value = typeof status === 'number'
        ? status
        : typeof status === 'string' && status.trim() !== ''
          ? Number(status.trim())
          : NaN
      return Number.isInteger(value) ? value : undefined
    }

    function workOrderActionKeys(status) {
      const value = normalizeWorkOrderStatus(status)
      if (value === undefined) return WORKORDER_ACTION_VIEW
      return WORKORDER_ACTION_BY_STATUS[value] ?? WORKORDER_ACTION_VIEW
    }

    function workOrderTableActionKeys(status) {
      const value = normalizeWorkOrderStatus(status)
      if (value === undefined) return WORKORDER_ACTION_VIEW
      return WORKORDER_TABLE_ACTIONS[value] ?? WORKORDER_ACTION_VIEW
    }

    function createWorkOrderStore() {
      const records = new Map()
      const listeners = new Set()
      const authExpiredListeners = new Set()
      const locked = new Set()
      const selectedBySession = new Map()
      let version = 0
      const emit = () => {
        version += 1
        for (const listener of [...listeners]) {
          try { listener() } catch (_listenerError) { /* UI subscriber failures stay isolated */ }
        }
      }
      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        onAuthExpired(listener) {
          authExpiredListeners.add(listener)
          return () => { authExpiredListeners.delete(listener) }
        },
        getVersion: () => version,
        upsert(record) {
          if (!record || typeof record !== 'object' || record.id === undefined || record.id === null || record.id === '') return
          const id = String(record.id)
          records.set(id, { ...(records.get(id) ?? {}), ...record })
          emit()
        },
        resolve(base) {
          if (!base || typeof base !== 'object' || base.id === undefined || base.id === null) return base
          const latest = records.get(String(base.id))
          return latest === undefined ? base : { ...base, ...latest }
        },
        get(id) {
          return id === undefined || id === null ? undefined : records.get(String(id))
        },
        selectForSession(sessionId, id) {
          if (sessionId === undefined || sessionId === null || sessionId === '') return
          if (id === undefined || id === null || id === '') return
          const key = String(sessionId)
          const value = String(id)
          if (selectedBySession.get(key) === value) return
          selectedBySession.set(key, value)
          emit()
        },
        getSelectedForSession(sessionId) {
          if (sessionId === undefined || sessionId === null || sessionId === '') return undefined
          return selectedBySession.get(String(sessionId))
        },
        tryLock(id) {
          const key = String(id)
          if (locked.has(key)) return false
          locked.add(key)
          emit()
          return true
        },
        unlock(id) {
          if (locked.delete(String(id))) emit()
        },
        isLocked(id) {
          return id !== undefined && id !== null && locked.has(String(id))
        },
        notifyAuthExpired(result) {
          for (const listener of [...authExpiredListeners]) {
            try { listener(result) } catch (_listenerError) { /* auth subscribers stay isolated */ }
          }
        },
      }
    }

    const workOrderStore = createWorkOrderStore()

    function useWorkOrderStoreVersion() {
      const [, setVersion] = useState(() => workOrderStore.getVersion())
      useEffect(() => workOrderStore.subscribe(() => setVersion(workOrderStore.getVersion())), [])
      return workOrderStore
    }

    function newWorkOrderRequestId() {
      try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
      } catch (_randomError) {
        // Fall through to the timestamp/random form when crypto is unavailable.
      }
      return `wo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
    }

    async function requestWorkOrderAction(payload) {
      const headers = { Accept: 'application/json', 'Content-Type': 'application/json' }
      try {
        const response = await fetch(WORKORDER_ACTION_URL, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          credentials: 'same-origin',
          cache: 'no-store',
        })
        let body
        try {
          body = await response.json()
        } catch {
          return { code: 502, msg: `HTTP ${response.status}` }
        }
        if (body !== null && typeof body === 'object' && Number.isInteger(body.code)) return body
        return { code: 502, msg: `HTTP ${response.status}` }
      } catch {
        return { code: -1, msg: null, local: true }
      }
    }

    async function executeWorkOrderActionRequest(payload) {
      const id = payload?.id
      if (id === undefined || id === null || id === '') return { code: 400, msg: '缺少工单号' }
      if (!workOrderStore.tryLock(id)) return { code: 0, localBusy: true, msg: '' }
      try {
        const requestId = typeof payload.requestId === 'string' && payload.requestId !== ''
          ? payload.requestId
          : newWorkOrderRequestId()
        const result = await requestWorkOrderAction({ ...payload, requestId })
        if (result.code === 200 && result.data?.workOrder && typeof result.data.workOrder === 'object') {
          workOrderStore.upsert(result.data.workOrder)
        } else if (result.code === 20202) {
          workOrderStore.notifyAuthExpired(result)
        }
        return result
      } finally {
        workOrderStore.unlock(id)
      }
    }

    function formatWorkOrderPrompt(record, t) {
      const id = valueText(record?.id, t('common.dash'))
      const lines = [
        `${t('workorders.quoteReferencePrefix')} · ${t('workorders.cardTitle')}`,
        `${t('workorders.col.id')}: ${id}`,
        `${t('workorders.col.project')}: ${valueText(record?.projectName, t('common.dash'))}`,
        `${t('workorders.col.device')}: ${workOrderDeviceText(record, t)}`,
        `${t('workorders.col.type')}: ${localizedWorkOrderEnum(t, 'workorders.type', record?.woType)}`,
        `${t('workorders.col.status')}: ${localizedWorkOrderEnum(t, 'workorders.status', record?.woStatus)}`,
        `${t('workorders.col.urgency')}: ${localizedWorkOrderEnum(t, 'workorders.urgency', record?.urgencyDegree)}`,
        `${t('workorders.col.principal')}: ${valueText(record?.principal, t('common.dash'))}`,
        `${t('workorders.col.createdAt')}: ${valueText(record?.createTime, t('common.dash'))}`,
        `${t('workorders.col.description')}: ${valueText(record?.description, t('common.dash'))}`,
      ]
      if (record?.lastDealProcessDescription !== undefined && record?.lastDealProcessDescription !== null && record?.lastDealProcessDescription !== '') {
        lines.push(`${t('detail.lastDeal')}: ${valueText(record.lastDealProcessDescription, t('common.dash'))}`)
      }
      lines.push(t('workorders.quoteDefault', { id }))
      return lines.join('\n')
    }

    function buildWorkOrderQuoteSummary(record, t) {
      const id = valueText(record?.id, t('common.dash'))
      const description = valueText(record?.description, t('common.dash'))
      const title = description !== t('common.dash') ? description : workOrderDeviceText(record, t)
      const detail = [
        workOrderDeviceText(record, t),
        localizedWorkOrderEnum(t, 'workorders.status', record?.woStatus),
        localizedWorkOrderEnum(t, 'workorders.type', record?.woType),
      ].join(' · ')
      return {
        label: t('workorders.quoteReferencePrefix'),
        title: t('workorders.quoteSummaryTitle', { id, title }),
        detail,
        body: description,
      }
    }

    async function fetchWorkOrderPage(query) {
      const params = new URLSearchParams()
      const input = query && typeof query === 'object' && !Array.isArray(query) ? query : {}
      for (const key of ['pageNo', 'pageSize', 'queryType', 'woType', 'woStatus', 'startTime', 'endTime', 'woIdOrProjectName']) {
        const value = input[key]
        if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
      }
      if (!params.has('pageNo')) params.set('pageNo', '1')
      if (!params.has('pageSize')) params.set('pageSize', '10')
      return apiRequest(`/workorders?${params.toString()}`)
    }

    function buildClientWorkOrderGroups(records) {
      const groups = []
      for (const status of [0, 1, 2, 3, 4]) {
        const list = records.filter(record => normalizeWorkOrderStatus(record?.woStatus) === status)
        if (list.length > 0) groups.push({ status, records: list })
      }
      const other = records.filter((record) => {
        const status = normalizeWorkOrderStatus(record?.woStatus)
        return status === undefined || ![0, 1, 2, 3, 4].includes(status)
      })
      if (other.length > 0) groups.push({ status: null, records: other })
      return groups
    }

    function blockTextContent(block) {
      return (Array.isArray(block?.content) ? block.content : [])
        .filter(item => item?.type === 'text')
        .map(item => item.text)
        .join('\n')
    }

    function parseWorkOrderToolBlock(block) {
      const meta = block?.meta
      if (meta && typeof meta === 'object' && !Array.isArray(meta) && typeof meta.kind === 'string') {
        const code = Number.isInteger(meta.code) ? meta.code : 200
        const msg = typeof meta.msg === 'string' ? meta.msg : ''
        const error = code === 200 ? null : { code, msg }
        if (meta.kind === 'workOrderFindPage') {
          const records = []
          if (Array.isArray(meta.groups)) {
            for (const group of meta.groups) {
              if (!Array.isArray(group?.records)) continue
              for (const record of group.records) {
                if (record && typeof record === 'object' && !Array.isArray(record)) records.push(record)
              }
            }
          } else if (Array.isArray(meta.records)) {
            for (const record of meta.records) {
              if (record && typeof record === 'object' && !Array.isArray(record)) records.push(record)
            }
          }
          return {
            kind: 'workOrderFindPage',
            code,
            msg,
            error,
            records,
            page: meta.page && typeof meta.page === 'object' && !Array.isArray(meta.page) ? meta.page : null,
            query: meta.query && typeof meta.query === 'object' && !Array.isArray(meta.query) ? meta.query : {},
            action: null,
            beforeStatus: null,
            afterStatus: null,
            unparsable: false,
            fromMeta: true,
          }
        }
        if (meta.kind === 'workOrderGetDetail') {
          const record = meta.record && typeof meta.record === 'object' && !Array.isArray(meta.record) ? meta.record : null
          return {
            kind: 'workOrderGetDetail',
            code,
            msg,
            error,
            records: record === null ? [] : [record],
            page: null,
            query: {},
            action: null,
            beforeStatus: null,
            afterStatus: null,
            unparsable: false,
            fromMeta: true,
          }
        }
        if (meta.kind === 'workOrderAction') {
          const record = meta.record && typeof meta.record === 'object' && !Array.isArray(meta.record) ? meta.record : null
          return {
            kind: 'workOrderAction',
            code,
            msg,
            error,
            records: record === null ? [] : [record],
            page: null,
            query: {},
            action: typeof meta.action === 'string' ? meta.action : null,
            beforeStatus: meta.beforeStatus,
            afterStatus: meta.afterStatus,
            unparsable: false,
            fromMeta: true,
          }
        }
      }
      const parsed = parseWorkOrderToolResult(blockTextContent(block))
      let error = parsed.error
      if (!error && block?.isError === true) {
        const code = block.error?.code
        const msg = block.error?.name || (code ? String(code) : '')
        error = { code: code ?? null, msg }
      }
      return {
        kind: 'workOrderFallback',
        code: parsed.code ?? (error?.code ?? 200),
        msg: parsed.msg ?? '',
        error,
        records: parsed.records,
        page: null,
        query: {},
        action: null,
        beforeStatus: null,
        afterStatus: null,
        unparsable: parsed.unparsable,
        fromMeta: false,
      }
    }

    function insertPlainWorkOrderReference(inputActions, text) {
      const span = inputActions.captureInsertion()
      return Boolean(span && inputActions.insertText(text, span))
    }

    function runWorkOrderPrefill(fallbackPrefill, text, record) {
      fallbackPrefill(text, record)
      return true
    }

    function addWorkOrderToConversation({ record, t, inputActions, sessionId, fallbackPrefill }) {
      const id = record?.id
      if (id === undefined || id === null || id === '') return { ok: false, recorded: false, mode: null }
      if (sessionId !== undefined && sessionId !== null && sessionId !== '') {
        workOrderStore.selectForSession(sessionId, id)
      }
      const text = formatWorkOrderPrompt(record, t)
      const summary = buildWorkOrderQuoteSummary(record, t)
      let mode = null
      if (inputActions && typeof inputActions.insertQuote === 'function') {
        try {
          if (inputActions.insertQuote(text, summary)) mode = 'quote'
        } catch (_quoteError) {
          // Fall through to plain insertion or workspace prefill below.
        }
      }
      if (mode === null && inputActions
        && typeof inputActions.captureInsertion === 'function'
        && typeof inputActions.insertText === 'function') {
        try {
          if (insertPlainWorkOrderReference(inputActions, text)) mode = 'insertText'
        } catch (_insertError) {
          // Fall through to workspace prefill below.
        }
      }
      if (mode === null && typeof fallbackPrefill === 'function') {
        let prefilled = false
        try {
          prefilled = runWorkOrderPrefill(fallbackPrefill, text, record)
        } catch (_prefillError) {
          // Report the insertion failure to the caller.
        }
        if (prefilled) mode = 'prefill'
      }
      return { ok: mode !== null, recorded: true, mode, text }
    }

    async function fetchWorkOrderDetailBundle(id, t) {
      const enc = encodeURIComponent(String(id))
      const [detail, deal, process, mounts] = await Promise.all([
        apiRequest(`/workorders/detail?id=${enc}`),
        apiRequest(`/workorders/deal-process?woId=${enc}`),
        apiRequest(`/workorders/process?id=${enc}`),
        apiRequest(`/workorders/mounts?woId=${enc}`),
      ])
      return {
        detail: detail.code === 200 ? (detail.data ?? {}) : null,
        detailError: detail.code === 200 ? null : formatError(t, detail),
        dealProcess: deal.code === 200 && Array.isArray(deal.data) ? deal.data : [],
        dealError: deal.code === 200 ? null : formatError(t, deal),
        process: process.code === 200 && Array.isArray(process.data) ? process.data : [],
        processError: process.code === 200 ? null : formatError(t, process),
        mounts: mounts.code === 200 && Array.isArray(mounts.data) ? mounts.data : [],
        mountsError: mounts.code === 200 ? null : formatError(t, mounts),
        authExpired: [detail, deal, process, mounts].find(result => result.code === 20202) ?? null,
      }
    }

    function parseWorkOrderToolResult(rawText) {
      if (typeof rawText !== 'string' || rawText.trim() === '') {
        return { records: [], error: null, code: null, msg: '', unparsable: false }
      }
      let payload
      try {
        payload = JSON.parse(rawText)
      } catch (_parseError) {
        return { records: [], error: null, code: null, msg: '', unparsable: true }
      }
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return { records: [], error: null, code: null, msg: '', unparsable: true }
      }
      const code = Number.isInteger(payload.code) ? payload.code : null
      const msg = typeof payload.msg === 'string' ? payload.msg : ''
      if (code !== null && code !== 200) return { records: [], error: { code, msg }, code, msg, unparsable: false }
      const data = payload.data
      const records = []
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        if (data.workOrder && typeof data.workOrder === 'object' && !Array.isArray(data.workOrder)) {
          records.push(data.workOrder)
        } else if (Array.isArray(data.records)) {
          for (const item of data.records) {
            if (item && typeof item === 'object' && !Array.isArray(item) && item.id !== undefined && item.id !== null) records.push(item)
          }
        } else if (data.id !== undefined && data.id !== null) {
          records.push(data)
        }
      } else if (Array.isArray(data)) {
        for (const item of data) {
          if (item && typeof item === 'object' && !Array.isArray(item) && item.id !== undefined && item.id !== null) records.push(item)
        }
      }
      return { records, error: null, code: code ?? 200, msg, unparsable: false }
    }

    function formatSignedIn(value) {
      if (typeof value !== 'string' || value === '') return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
    }

    function StatusPill({ tone, children }) {
      return h('span', { className: `dsh-maint-pill ${tone}` },
        h('span', { className: 'dsh-maint-pill-dot', 'aria-hidden': 'true' }),
        children)
    }

    function Notice({ notice, t }) {
      if (!notice) return null
      const success = notice.kind === 'success'
      const text = notice.key ? t(notice.key, notice.params) : notice.text
      return h('div', { className: `dsh-maint-alert ${success ? 'success' : notice.kind === 'error' ? 'error' : 'info'}`, role: success ? 'status' : notice.kind === 'error' ? 'alert' : 'status' },
        success ? h(IconCheckCircle, { size: 17 }) : notice.kind === 'error' ? h(IconAlert, { size: 17 }) : h(IconInfo, { size: 17 }),
        h('div', { className: 'dsh-maint-alert-content' }, text))
    }

    function Pager({ t, label, page, pages, total, size, loading, onChange, onSizeChange }) {
      const safePages = Math.max(1, Number.isFinite(pages) ? pages : 1)
      const current = Math.min(safePages, Math.max(1, Number.isFinite(page) ? page : 1))
      const [jump, setJump] = useState(String(current))
      useEffect(() => { setJump(String(current)) }, [current])
      const totalCount = Number.isFinite(total) ? total : 0
      const normalizedSize = Number.isInteger(size) && size > 0 ? size : PAGE_SIZE_OPTIONS[0]
      const sizeOptions = PAGE_SIZE_OPTIONS.includes(normalizedSize)
        ? PAGE_SIZE_OPTIONS
        : [...PAGE_SIZE_OPTIONS, normalizedSize]
      const goTo = (value) => {
        const parsed = Number(value)
        if (!Number.isFinite(parsed)) return
        const target = Math.min(safePages, Math.max(1, Math.trunc(parsed)))
        if (target !== current) onChange(target)
        setJump(String(target))
      }
      const submitJump = (event) => {
        event.preventDefault()
        goTo(jump)
      }
      const pageItems = []
      if (safePages <= 7) {
        for (let pageNumber = 1; pageNumber <= safePages; pageNumber++) pageItems.push({ key: `page-${pageNumber}`, pageNumber })
      } else {
        const desired = [1, current - 1, current, current + 1, safePages]
          .filter(pageNumber => pageNumber >= 1 && pageNumber <= safePages)
        const sorted = [...new Set(desired)].sort((left, right) => left - right)
        let previous = 0
        for (const pageNumber of sorted) {
          if (previous !== 0 && pageNumber - previous > 1) pageItems.push({ key: `gap-${pageNumber}`, ellipsis: true })
          pageItems.push({ key: `page-${pageNumber}`, pageNumber })
          previous = pageNumber
        }
      }
      return h('div', { className: 'dsh-maint-pager' },
        h('div', { className: 'dsh-maint-pager-info' },
          h('span', { className: 'dsh-maint-pager-total' }, t('pager.total', { total: totalCount })),
          h('span', { className: 'dsh-maint-pager-page' }, t('pager.page', { current, pages: safePages })),
          typeof onSizeChange === 'function'
            ? h('label', { className: 'dsh-maint-pager-size' },
                h('span', null, t('pager.pageSize')),
                h('select', {
                  className: 'dsh-maint-select',
                  value: String(normalizedSize),
                  'aria-label': `${t('pager.pageSize')} · ${label}`,
                  disabled: loading,
                  onChange: event => onSizeChange(Number(event.target.value)),
                }, sizeOptions.map(option => h('option', { key: option, value: String(option) },
                  t('pager.pageSizeOption', { size: option })))))
            : null),
        h('div', { className: 'dsh-maint-pager-controls' },
          h('button', {
            className: 'dsh-maint-btn',
            type: 'button',
            'aria-label': `${t('action.prev')} · ${label}`,
            disabled: loading || current <= 1,
            onClick: () => onChange(Math.max(1, current - 1)),
          }, t('action.prev')),
          h('div', { className: 'dsh-maint-pager-pages' },
            pageItems.map(item => item.ellipsis
              ? h('span', { key: item.key, className: 'dsh-maint-pager-ellipsis', 'aria-hidden': 'true' }, '…')
              : h('button', {
                  key: item.key,
                  className: `dsh-maint-btn dsh-maint-pager-page-btn${item.pageNumber === current ? ' is-active' : ''}`,
                  type: 'button',
                  'aria-current': item.pageNumber === current ? 'page' : undefined,
                  disabled: loading,
                  onClick: () => { if (item.pageNumber !== current) onChange(item.pageNumber) },
                }, String(item.pageNumber)))),
          h('button', {
            className: 'dsh-maint-btn',
            type: 'button',
            'aria-label': `${t('action.next')} · ${label}`,
            disabled: loading || current >= safePages,
            onClick: () => onChange(Math.min(safePages, current + 1)),
          }, t('action.next')),
          h('form', { className: 'dsh-maint-pager-jump', onSubmit: submitJump },
            h('span', null, t('pager.jump')),
            h('input', {
              className: 'dsh-maint-input',
              type: 'number',
              min: 1,
              max: safePages,
              step: 1,
              value: jump,
              onChange: event => setJump(event.target.value),
              'aria-label': t('pager.jumpAria'),
              disabled: loading,
            }),
            h('button', { className: 'dsh-maint-btn', type: 'submit', disabled: loading }, t('action.jump')))))
    }

    function Modal({ title, onClose, children, t, compact }) {
      const content = h('div', {
        className: 'dsh-maint-modal-backdrop',
        onClick: event => { if (event.target === event.currentTarget) onClose?.() },
      }, h('div', {
        className: `dsh-maint-modal${compact ? ' compact' : ''}`,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': title,
      },
      h('div', { className: 'dsh-maint-modal-head' },
        h('h2', null, title),
        h('button', {
          className: 'dsh-maint-btn',
          type: 'button',
          onClick: onClose,
          'aria-label': t('modal.close'),
        }, t('action.close'))),
      h('div', { className: 'dsh-maint-modal-body' }, children)))
      if (typeof document !== 'undefined' && document.body && ReactDOM && typeof ReactDOM.createPortal === 'function') {
        return ReactDOM.createPortal(content, document.body)
      }
      return content
    }

    function WorkOrderActionDialog({ t, dialog, busy, onClose, onConfirm, error }) {
      const [description, setDescription] = useState('')
      const [uploadCode, setUploadCode] = useState('1')
      const [mounts, setMounts] = useState([])
      const [mountsLoading, setMountsLoading] = useState(false)
      const [mountsError, setMountsError] = useState(null)
      const [mountSelections, setMountSelections] = useState({})
      const [formError, setFormError] = useState(null)
      const dialogAction = dialog?.action
      const dialogId = dialog?.id

      useEffect(() => {
        setFormError(null)
        setDescription('')
        setUploadCode('1')
        setMounts([])
        setMountSelections({})
        setMountsError(null)
        if (dialogAction !== 'deal' || dialogId === undefined || dialogId === null || dialogId === '') {
          setMountsLoading(false)
          return undefined
        }
        let cancelled = false
        setMountsLoading(true)
        const enc = encodeURIComponent(String(dialogId))
        void apiRequest(`/workorders/mounts?woId=${enc}`).then((result) => {
          if (cancelled) return
          setMountsLoading(false)
          if (result.code === 200 && Array.isArray(result.data)) {
            setMounts(result.data.filter(item => item && typeof item === 'object' && !Array.isArray(item)))
            setMountsError(null)
            return
          }
          setMounts([])
          if (result.code === 20202) {
            workOrderStore.notifyAuthExpired(result)
            setMountsError(t('workorders.reloginRequired'))
          } else {
            setMountsError(formatError(t, result))
          }
        })
        return () => { cancelled = true }
      }, [dialogAction, dialogId])

      if (!dialog) return null
      const isGiveUp = dialog.action === 'giveUp'
      const isReceive = dialog.action === 'receive'
      const isFinish = dialog.action === 'finish'
      const fieldId = `dsh-maint-deal-${String(dialog.id).replace(/[^A-Za-z0-9_-]/g, '_')}`

      const mountKey = (mount, index) => {
        const id = mount?.id
        return id !== undefined && id !== null && id !== '' ? `id:${String(id)}` : `idx:${index}`
      }
      const defaultMountSelection = (mount) => {
        const rawQty = Number(mount?.mountNum)
        const qty = Number.isFinite(rawQty) && rawQty > 0 ? Math.trunc(rawQty) : 1
        const status = mount?.mountStatus === 0 ? 0 : 1
        return { included: false, mountNum: qty, mountStatus: status }
      }
      const mountSelection = (mount, index) => {
        const key = mountKey(mount, index)
        return { ...defaultMountSelection(mount), ...(mountSelections[key] ?? {}) }
      }
      const updateMountSelection = (mount, index, patch) => {
        const key = mountKey(mount, index)
        setMountSelections(previous => ({
          ...previous,
          [key]: { ...defaultMountSelection(mount), ...(previous[key] ?? {}), ...patch },
        }))
      }
      const computeMountTotal = (mount, qty) => {
        const price = Number(mount?.price)
        if (Number.isFinite(price) && price >= 0) return Math.round(price * qty * 100) / 100
        const fallback = Number(mount?.mountTotal)
        return Number.isFinite(fallback) && fallback >= 0 ? fallback : 0
      }

      const handleSubmit = (event) => {
        event.preventDefault()
        if (busy) return
        setFormError(null)
        if (isGiveUp) {
          onConfirm({ action: 'giveUp', id: dialog.id, confirmed: true })
          return
        }
        if (isReceive) {
          onConfirm({ action: 'receive', id: dialog.id })
          return
        }
        if (isFinish) {
          onConfirm({ action: 'finish', id: dialog.id })
          return
        }
        const mountList = []
        for (let index = 0; index < mounts.length; index++) {
          const mount = mounts[index]
          const selection = mountSelection(mount, index)
          if (!selection.included) continue
          const mountId = Number(mount?.id)
          if (!Number.isInteger(mountId) || mountId < 0) continue
          const mountNum = Number(selection.mountNum)
          if (!Number.isInteger(mountNum) || mountNum < 0) {
            setFormError(t('workorders.mountQtyInvalid'))
            return
          }
          mountList.push({
            mountId,
            mountNum,
            mountStatus: selection.mountStatus === 0 ? 0 : 1,
            mountTotal: computeMountTotal(mount, mountNum),
          })
        }
        const payload = {
          action: 'deal',
          id: dialog.id,
          upLoadCode: Number(uploadCode),
          description: description.trim(),
        }
        if (mountList.length > 0) payload.mountList = mountList
        onConfirm(payload)
      }

      const alertError = error || formError
        ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
            h(IconAlert, { size: 16 }),
            h('div', { className: 'dsh-maint-alert-content' }, error || formError))
        : null

      return h(Modal, {
        title: isGiveUp
          ? t('workorders.giveUpTitle')
          : isReceive
            ? t('workorders.receiveTitle')
            : isFinish ? t('workorders.finishTitle') : t('workorders.dealTitle', { id: dialog.id }),
        onClose: busy ? () => {} : onClose,
        t,
        compact: true,
      },
      h('form', { className: 'dsh-maint-form', onSubmit: handleSubmit },
        alertError,
        isGiveUp
          ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
              h(IconAlert, { size: 17 }),
              h('div', { className: 'dsh-maint-alert-content' }, t('workorders.giveUpWarning', { id: dialog.id })))
          : isReceive
            ? h('div', { className: 'dsh-maint-alert info', role: 'alert' },
                h(IconInfo, { size: 17 }),
                h('div', { className: 'dsh-maint-alert-content' }, t('workorders.receiveWarning', { id: dialog.id })))
            : isFinish
              ? h('div', { className: 'dsh-maint-alert info', role: 'alert' },
                  h(IconInfo, { size: 17 }),
                  h('div', { className: 'dsh-maint-alert-content' }, t('workorders.finishWarning', { id: dialog.id })))
            : h(React.Fragment, null,
                h('div', { className: 'dsh-maint-field' },
                  h('label', { htmlFor: `${fieldId}-description` }, t('workorders.dealDescription')),
                  h('textarea', {
                    id: `${fieldId}-description`,
                    className: 'dsh-maint-input dsh-maint-textarea',
                    value: description,
                    onChange: event => setDescription(event.target.value),
                    placeholder: t('workorders.dealDescriptionPlaceholder'),
                    maxLength: 4000,
                    disabled: busy,
                  })),
                h('div', { className: 'dsh-maint-field' },
                  h('label', { htmlFor: `${fieldId}-upload` }, t('workorders.dealUploadCode')),
                  h('select', {
                    id: `${fieldId}-upload`,
                    className: 'dsh-maint-select',
                    value: uploadCode,
                    onChange: event => setUploadCode(event.target.value),
                    disabled: busy,
                  },
                  h('option', { value: '1' }, t('workorders.uploadCode.1')),
                  h('option', { value: '0' }, t('workorders.uploadCode.0')))),
                h('div', { className: 'dsh-maint-field' },
                  h('label', null, t('workorders.dealMounts')),
                  mountsLoading
                    ? h('p', { className: 'dsh-maint-muted' }, t('workorders.dealMountsLoading'))
                    : mountsError
                      ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                          h(IconAlert, { size: 16 }),
                          h('div', { className: 'dsh-maint-alert-content' }, t('workorders.dealMountsError', { error: mountsError })))
                      : mounts.length === 0
                        ? h('p', { className: 'dsh-maint-muted' }, t('workorders.dealMountsEmpty'))
                        : h('div', { className: 'dsh-maint-mount-picker' },
                            h('div', { className: 'dsh-maint-mount-head' },
                              h('span', null, t('workorders.mountInclude')),
                              h('span', null, t('mount.name')),
                              h('span', null, t('mount.qty')),
                              h('span', null, t('mount.status')),
                              h('span', null, t('mount.total'))),
                            mounts.map((mount, index) => {
                              const selection = mountSelection(mount, index)
                              const mountName = `${valueText(mount?.mountingsNo, t('common.dash'))} · ${valueText(mount?.mountingsName, t('common.dash'))}`
                              const qtyNumber = Number(selection.mountNum)
                              const total = Number.isFinite(qtyNumber) && qtyNumber >= 0 ? computeMountTotal(mount, qtyNumber) : 0
                              const mountId = Number(mount?.id)
                              const canInclude = Number.isInteger(mountId) && mountId >= 0
                              return h('div', { className: 'dsh-maint-mount-row', key: mountKey(mount, index) },
                                h('label', { className: 'dsh-maint-check' },
                                  h('input', {
                                    type: 'checkbox',
                                    checked: selection.included,
                                    disabled: busy || !canInclude,
                                    'aria-label': `${t('workorders.mountInclude')} ${mountName}`,
                                    onChange: event => updateMountSelection(mount, index, { included: event.target.checked }),
                                  }),
                                  h('span', { className: 'dsh-maint-sr-only' }, t('workorders.mountInclude'))),
                                h('div', { className: 'dsh-maint-mount-name' },
                                  h('span', null, mountName),
                                  h('span', null, [
                                    valueText(mount?.mountingsType, t('common.dash')),
                                    valueText(mount?.brand, t('common.dash')),
                                    `${valueText(mount?.price, t('common.dash'))} ${valueText(mount?.priceUnit, '')}`.trim(),
                                  ].join(' · '))),
                                h('input', {
                                  className: 'dsh-maint-input',
                                  type: 'number',
                                  min: 0,
                                  step: 1,
                                  value: String(selection.mountNum),
                                  disabled: busy || !selection.included,
                                  'aria-label': `${t('mount.qty')} ${mountName}`,
                                  onChange: event => updateMountSelection(mount, index, { mountNum: event.target.value }),
                                }),
                                h('select', {
                                  className: 'dsh-maint-select',
                                  value: String(selection.mountStatus),
                                  disabled: busy || !selection.included,
                                  'aria-label': `${t('mount.status')} ${mountName}`,
                                  onChange: event => updateMountSelection(mount, index, { mountStatus: Number(event.target.value) }),
                                },
                                h('option', { value: '0' }, t('workorders.mountStatus.0')),
                                h('option', { value: '1' }, t('workorders.mountStatus.1'))),
                                h('span', { className: 'dsh-maint-mount-total' }, `${valueText(total, t('common.dash'))} ${valueText(mount?.priceUnit, '')}`.trim()))
                            })),
                  h('p', { className: 'dsh-maint-muted' }, t('workorders.dealMountsHint'))),
                h('p', { className: 'dsh-maint-muted' }, t('workorders.dealHint'))),
        h('div', { className: 'dsh-maint-actions dsh-maint-actions-end' },
          h('button', {
            className: 'dsh-maint-btn',
            type: 'button',
            onClick: onClose,
            disabled: busy,
          }, t('action.cancel')),
          h('button', {
            className: `dsh-maint-btn ${isGiveUp ? 'dsh-maint-btn-danger' : 'dsh-maint-btn-primary'}`,
            type: 'submit',
            disabled: busy,
          }, busy
            ? t('action.working')
            : isGiveUp
              ? t('action.confirmGiveUp')
              : isReceive
                ? t('action.confirmReceive')
                : isFinish ? t('action.confirmFinish') : t('action.submitDeal')))))
    }

    function WorkOrderDetailContent({ t, detail, detailError, dealProcess, dealError, process, processError, mounts, mountsError }) {
      return h(React.Fragment, null,
        h('div', { className: 'dsh-maint-subsection', 'data-testid': 'maintenance-workorder-detail' },
          h('h3', null, t('detail.basic')),
          detailError
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 16 }),
                h('div', { className: 'dsh-maint-alert-content' }, detailError))
            : detail
              ? h('div', { className: 'dsh-maint-kv-grid' }, ...[
                  [t('workorders.col.id'), detail.id],
                  [t('workorders.col.project'), detail.projectName],
                  [t('workorders.col.device'), workOrderDeviceText(detail, t)],
                  [t('workorders.col.type'), localizedWorkOrderEnum(t, 'workorders.type', detail.woType)],
                  [t('workorders.col.status'), localizedWorkOrderEnum(t, 'workorders.status', detail.woStatus)],
                  [t('workorders.col.principal'), detail.principal],
                  [t('workorders.col.urgency'), localizedWorkOrderEnum(t, 'workorders.urgency', detail.urgencyDegree)],
                  [t('workorders.col.createdAt'), detail.createTime],
                  [t('detail.creator'), detail.createName],
                  [t('plans.detail.description'), detail.description],
                  [t('detail.lastDeal'), detail.lastDealProcessDescription],
                ].map(([label, value], index) => h('div', { className: 'dsh-maint-kv', key: index },
                  h('span', null, label), h('span', null, valueText(value, t('common.dash'))))))
              : h('p', { className: 'dsh-maint-muted' }, t('common.noData'))),
        h('div', { className: 'dsh-maint-subsection' },
          h('h3', null, t('detail.dealProcess')),
          dealError
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 16 }),
                h('div', { className: 'dsh-maint-alert-content' }, dealError))
            : dealProcess.length === 0
              ? h('p', { className: 'dsh-maint-muted' }, t('workorders.dealEmpty'))
              : h('table', { className: 'dsh-maint-mini-table' },
                  h('thead', null, h('tr', null,
                    h('th', null, t('notify.time')),
                    h('th', null, t('plans.col.principal')),
                    h('th', null, t('detail.process')),
                    h('th', null, t('plans.detail.description')),
                    h('th', null, t('detail.images')))),
                  h('tbody', null, dealProcess.map((item, index) => h('tr', { key: index },
                    h('td', null, valueText(item?.dealTime, t('common.dash'))),
                    h('td', null, valueText(item?.dealPersonName, t('common.dash'))),
                    h('td', null, localizedWorkOrderEnum(t, 'workorders.dealNode', item?.dealNode)),
                    h('td', null, valueText(item?.description, t('common.dash'))),
                    h('td', null, Array.isArray(item?.picList) && item.picList.length > 0 ? String(item.picList.length) : t('common.dash'))))))),
        h('div', { className: 'dsh-maint-subsection' },
          h('h3', null, t('detail.process')),
          processError
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 16 }),
                h('div', { className: 'dsh-maint-alert-content' }, processError))
            : process.length === 0
              ? h('p', { className: 'dsh-maint-muted' }, t('workorders.processEmpty'))
              : h('table', { className: 'dsh-maint-mini-table' },
                  h('thead', null, h('tr', null,
                    h('th', null, t('notify.time')),
                    h('th', null, t('plans.col.principal')),
                    h('th', null, t('detail.process')),
                    h('th', null, t('plans.detail.description')))),
                  h('tbody', null, process.map((item, index) => h('tr', { key: index },
                    h('td', null, valueText(item?.dealTime, t('common.dash'))),
                    h('td', null, valueText(item?.dealPersonName, t('common.dash'))),
                    h('td', null, localizedWorkOrderEnum(t, 'workorders.dealNode', item?.dealNode)),
                    h('td', null, valueText(item?.description, t('common.dash')))))))),
        h('div', { className: 'dsh-maint-subsection' },
          h('h3', null, t('detail.mounts')),
          mountsError
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 16 }),
                h('div', { className: 'dsh-maint-alert-content' }, mountsError))
            : mounts.length === 0
              ? h('p', { className: 'dsh-maint-muted' }, t('workorders.mountsEmpty'))
              : h('table', { className: 'dsh-maint-mini-table' },
                  h('thead', null, h('tr', null,
                    h('th', null, t('mount.no')),
                    h('th', null, t('mount.name')),
                    h('th', null, t('mount.type')),
                    h('th', null, t('mount.brand')),
                    h('th', null, t('mount.qty')),
                    h('th', null, t('mount.status')),
                    h('th', null, t('mount.price')),
                    h('th', null, t('mount.total')))),
                  h('tbody', null, mounts.map((item, index) => h('tr', { key: index },
                    h('td', null, valueText(item?.mountingsNo, t('common.dash'))),
                    h('td', null, valueText(item?.mountingsName, t('common.dash'))),
                    h('td', null, valueText(item?.mountingsType, t('common.dash'))),
                    h('td', null, valueText(item?.brand, t('common.dash'))),
                    h('td', null, `${valueText(item?.mountNum, t('common.dash'))} ${valueText(item?.unit, '')}`.trim()),
                    h('td', null, localizedWorkOrderEnum(t, 'workorders.mountStatus', item?.mountStatus)),
                    h('td', null, `${valueText(item?.price, t('common.dash'))} ${valueText(item?.priceUnit, '')}`.trim()),
                    h('td', null, valueText(item?.mountTotal, t('common.dash')))))))))
    }

    function WorkOrderActionNotice({ t, notice, openPanel }) {
      if (!notice) return null
      const success = notice.kind === 'success'
      const text = notice.key ? t(notice.key, notice.params) : notice.text
      return h('div', {
        className: `dsh-maint-alert ${success ? 'success' : notice.kind === 'error' ? 'error' : 'info'}`,
        role: success ? 'status' : notice.kind === 'error' ? 'alert' : 'status',
      },
      success ? h(IconCheckCircle, { size: 17 }) : notice.kind === 'error' ? h(IconAlert, { size: 17 }) : h(IconInfo, { size: 17 }),
      h('div', { className: 'dsh-maint-alert-content' }, text),
      notice.relogin && typeof openPanel === 'function'
        ? h('button', { className: 'dsh-maint-btn', type: 'button', onClick: openPanel }, t('workorders.openPlatform'))
        : null)
    }

    function workOrderGroupTitle(t, status, count) {
      const statusLabel = status === null || status === undefined
        ? t('common.unknown')
        : localizedWorkOrderEnum(t, 'workorders.status', status)
      return t('workorders.groupTitle', { status: statusLabel, count })
    }

    function WorkOrderActionButtons({ t, record, locked, onAction }) {
      const actions = workOrderActionKeys(record?.woStatus)
      return h('div', {
        className: 'dsh-maint-toolcard-actions',
        role: 'group',
        'aria-label': t('workorders.actionsLabel'),
      },
      actions.map((actionKey) => {
        const spec = WORKORDER_ACTION_KEYS[actionKey]
        return h('button', {
          key: actionKey,
          className: `dsh-maint-btn dsh-maint-btn-sm ${spec.tone}`.trim(),
          type: 'button',
          'data-workorder-action': actionKey,
          disabled: locked,
          onClick: () => onAction(actionKey, record),
        }, t(spec.label))
      }),
      locked ? h('span', { className: 'dsh-maint-loading', role: 'status' }, t('action.working')) : null)
    }

    function WorkOrderGroups({ t, groups, onAction }) {
      return h('div', { className: 'dsh-maint-toolcard-groups' },
        groups.map((group) => {
          const groupKey = group.status === null || group.status === undefined ? 'unknown' : String(group.status)
          const title = workOrderGroupTitle(t, group.status, group.records.length)
          return h('section', {
            key: groupKey,
            className: 'dsh-maint-toolcard-group',
            'data-workorder-group': groupKey,
            'data-testid': `maintenance-workorder-group-${groupKey}`,
          },
          h('h4', { className: 'dsh-maint-toolcard-group-title' }, title),
          h('div', { className: 'dsh-maint-toolcard-table-wrap' },
            h('table', {
              className: 'dsh-maint-table workorder-tool-table',
              'data-testid': 'maintenance-workorder-table',
            },
            h('caption', { className: 'dsh-maint-sr-only' }, title),
            h('thead', null, h('tr', null,
              h('th', { scope: 'col' }, t('workorders.table.id')),
              h('th', { scope: 'col' }, t('workorders.table.createdAt')),
              h('th', { scope: 'col' }, t('workorders.table.device')),
              h('th', { scope: 'col' }, t('workorders.table.type')),
              h('th', { scope: 'col' }, t('workorders.table.urgency')),
              h('th', { scope: 'col' }, t('workorders.table.description')),
              h('th', { scope: 'col' }, t('workorders.table.actions')))),
            h('tbody', null, group.records.map((record, index) => {
              const id = record?.id
              const hasId = id !== undefined && id !== null && id !== ''
              const locked = hasId && workOrderStore.isLocked(id)
              const description = valueText(record?.description, t('common.dash'))
              return h('tr', {
                key: `${valueText(id, String(index))}-${index}`,
                'data-workorder-id': valueText(id, ''),
              },
              h('td', { className: 'dsh-maint-strong dsh-maint-mono' }, valueText(id, t('common.dash'))),
              h('td', { className: 'dsh-maint-secondary dsh-maint-nowrap' }, valueText(record?.createTime, t('common.dash'))),
              h('td', null, workOrderDeviceText(record, t)),
              h('td', null, localizedWorkOrderEnum(t, 'workorders.type', record?.woType)),
              h('td', null, h('span', { className: `dsh-maint-urgency ${workOrderUrgencyClass(record?.urgencyDegree)}` },
                localizedWorkOrderEnum(t, 'workorders.urgency', record?.urgencyDegree))),
              h('td', { className: 'dsh-maint-toolcard-desc', title: description }, description),
              h('td', null, hasId
                ? h(WorkOrderActionButtons, { t, record, locked, onAction })
                : t('common.dash')))
            })))))
        }))
    }

    function WorkOrderToolView(props) {
      const t = props.t
      const openPanel = props.openPanel
      useWorkOrderStoreVersion()
      const parsed = useMemo(() => parseWorkOrderToolBlock(props.phase === 'result' ? props.block : null), [props.phase, props.block])
      const queryKey = useMemo(() => {
        if (props.phase !== 'result' || parsed.kind !== 'workOrderFindPage' || parsed.code !== 200 || !parsed.fromMeta) return ''
        if (!parsed.query || Object.keys(parsed.query).length === 0) return ''
        return JSON.stringify(parsed.query)
      }, [props.phase, parsed])
      const tRef = useRef(t)
      tRef.current = t
      const mountedRef = useRef(true)
      const detailSeqRef = useRef(0)
      const [notice, setNotice] = useState(null)
      const [dialog, setDialog] = useState(null)
      const [dialogError, setDialogError] = useState(null)
      const [detailState, setDetailState] = useState(null)
      const [fullList, setFullList] = useState(null)
      const [fullListLoading, setFullListLoading] = useState(false)

      useEffect(() => {
        mountedRef.current = true
        return () => { mountedRef.current = false }
      }, [])

      useEffect(() => {
        if (props.phase !== 'result' || queryKey === '' || props.autoFetch === false) return undefined
        let cancelled = false
        setFullListLoading(true)
        void fetchWorkOrderPage(parsed.query).then((result) => {
          if (cancelled || !mountedRef.current) return
          setFullListLoading(false)
          if (result.code === 200 && result.data) {
            const fetchedRecords = Array.isArray(result.data.records)
              ? result.data.records.filter(item => item && typeof item === 'object' && !Array.isArray(item))
              : []
            for (const record of fetchedRecords) workOrderStore.upsert(record)
            setFullList({ key: queryKey, records: fetchedRecords, page: result.data })
            return
          }
          if (result.code === 20202) {
            workOrderStore.notifyAuthExpired(result)
            setNotice({ kind: 'error', text: tRef.current('workorders.reloginRequired'), relogin: true })
          }
        })
        return () => { cancelled = true }
      }, [props.phase, props.callId, queryKey, parsed.kind, parsed.code, parsed.fromMeta])

      if (props.phase !== 'result') {
        return h('div', { className: 'dsh-maint-toolcard', 'data-testid': 'maintenance-workorder-toolcard' },
          h('style', null, CSS),
          h('div', { className: 'dsh-maint-toolcard-head' },
            h('strong', null, t('workorders.cardTitle')),
            h('span', { className: 'dsh-maint-loading', role: 'status' }, t('workorders.toolLoading'))))
      }

      const fetched = fullList && fullList.key === queryKey ? fullList : null
      const resolvedRecords = (fetched ? fetched.records : parsed.records)
        .map(record => workOrderStore.resolve(record) ?? record)
      const groups = buildClientWorkOrderGroups(resolvedRecords)
      const pageInfo = fetched ? fetched.page : parsed.page
      const selectedId = props.sessionId ? workOrderStore.getSelectedForSession(props.sessionId) : undefined
      const blockFailed = props.block?.isError === true
      const parsedError = parsed.error
      if (parsedError || parsed.unparsable || (blockFailed && resolvedRecords.length === 0)) {
        const relogin = parsedError?.code === 20202
        let message
        if (parsedError) {
          const codePart = parsedError.code !== null && parsedError.code !== undefined ? ` (code ${parsedError.code})` : ''
          message = `${parsedError.msg || t('error.unknown')}${codePart}`
        } else if (blockFailed && props.block?.error?.code) {
          message = `${props.block.error.name || t('error.unknown')}: ${props.block.error.code}`
        } else if (parsed.unparsable) {
          message = t('workorders.cardDataMissing')
        } else {
          message = t('workorders.toolEmpty')
        }
        return h('div', { className: 'dsh-maint-toolcard', 'data-testid': 'maintenance-workorder-toolcard' },
          h('style', null, CSS),
          h('div', { className: 'dsh-maint-toolcard-head' }, h('strong', null, t('workorders.cardTitle'))),
          h('div', { className: 'dsh-maint-alert error', role: 'alert' },
            h(IconAlert, { size: 17 }),
            h('div', { className: 'dsh-maint-alert-content' }, relogin ? t('workorders.reloginRequired') : message),
            relogin && typeof openPanel === 'function'
              ? h('button', { className: 'dsh-maint-btn', type: 'button', onClick: openPanel }, t('workorders.openPlatform'))
              : null))
      }

      function openDetail(record) {
        const id = record?.id
        if (id === undefined || id === null || id === '') return
        const seq = detailSeqRef.current + 1
        detailSeqRef.current = seq
        setDetailState({ id: String(id), loading: true, bundle: null })
        void fetchWorkOrderDetailBundle(id, tRef.current).then((bundle) => {
          if (!mountedRef.current || detailSeqRef.current !== seq) return
          if (bundle.detail) workOrderStore.upsert(bundle.detail)
          if (bundle.authExpired) {
            workOrderStore.notifyAuthExpired(bundle.authExpired)
            setNotice({ kind: 'error', text: tRef.current('workorders.reloginRequired'), relogin: true })
          }
          setDetailState({ id: String(id), loading: false, bundle })
        })
      }

      function closeDetail() {
        detailSeqRef.current += 1
        setDetailState(null)
      }

      async function runAction(payload) {
        setNotice(null)
        setDialogError(null)
        const result = await executeWorkOrderActionRequest(payload)
        if (result.localBusy) return result
        if (result.code === 200) {
          setDialog(null)
          setDialogError(null)
          setNotice({ kind: 'success', key: 'notice.workOrderActionSuccess' })
          if (detailState && String(detailState.id) === String(payload.id)) {
            const latest = workOrderStore.get(payload.id)
            if (latest) openDetail(latest)
          }
        } else if (result.code === 20202) {
          const text = tRef.current('workorders.reloginRequired')
          setDialogError(text)
          setNotice({ kind: 'error', text, relogin: true })
        } else {
          const text = formatError(tRef.current, result)
          setDialogError(text)
          setNotice({ kind: 'error', text })
        }
        return result
      }

      function addToChat(record) {
        const result = addWorkOrderToConversation({
          record,
          t: tRef.current,
          inputActions: props.inputActions,
          sessionId: props.sessionId,
          fallbackPrefill: props.addToConversation,
        })
        const id = valueText(record?.id, tRef.current('common.dash'))
        if (result.ok) {
          setNotice({ kind: 'success', key: 'notice.workOrderAdded', params: { id } })
        } else {
          setNotice({ kind: 'error', text: tRef.current('workorders.addToChatFailed', { id }) })
        }
      }

      function handleAction(actionKey, record) {
        const id = record?.id
        if (id === undefined || id === null || id === '') return
        if (actionKey === 'view') {
          openDetail(record)
          return
        }
        if (actionKey === 'addToChat') {
          addToChat(record)
          return
        }
        if (actionKey === 'deal' || actionKey === 'giveUp' || actionKey === 'receive' || actionKey === 'finish') {
          setNotice(null)
          setDialogError(null)
          setDialog({ action: actionKey, id, record })
        }
      }

      async function refreshList() {
        if (parsed.kind !== 'workOrderFindPage' || parsed.code !== 200) return
        setFullListLoading(true)
        const result = await fetchWorkOrderPage(parsed.query)
        if (!mountedRef.current) return
        setFullListLoading(false)
        if (result.code === 200 && result.data) {
          const fetchedRecords = Array.isArray(result.data.records)
            ? result.data.records.filter(item => item && typeof item === 'object' && !Array.isArray(item))
            : []
          for (const record of fetchedRecords) workOrderStore.upsert(record)
          setFullList({ key: queryKey, records: fetchedRecords, page: result.data })
          return
        }
        if (result.code === 20202) {
          workOrderStore.notifyAuthExpired(result)
          setNotice({ kind: 'error', text: tRef.current('workorders.reloginRequired'), relogin: true })
        } else {
          setNotice({ kind: 'error', text: formatError(tRef.current, result) })
        }
      }

      const actionResultNotice = notice ?? (parsed.kind === 'workOrderAction' && parsed.code === 200
        ? { kind: 'success', key: 'notice.workOrderActionSuccess' }
        : null)
      const detailBundle = detailState?.bundle
      const detailRecord = detailBundle?.detail ? workOrderStore.resolve(detailBundle.detail) : null
      const totalCount = pageInfo && Number.isFinite(Number(pageInfo.total))
        ? Number(pageInfo.total)
        : resolvedRecords.length

      return h('div', {
        className: 'dsh-maint-toolcard',
        'data-testid': 'maintenance-workorder-toolcard',
        'data-selected-workorder-id': selectedId !== undefined ? String(selectedId) : undefined,
      },
      h('style', null, CSS),
      h('div', { className: 'dsh-maint-toolcard-head' },
        h('div', { className: 'dsh-maint-toolcard-meta' },
          h('strong', null, t('workorders.cardTitle')),
          h('span', { className: 'dsh-maint-badge' }, t('pager.total', { total: totalCount }))),
        h('div', { className: 'dsh-maint-toolcard-actions' },
          selectedId !== undefined
            ? h('span', {
                className: 'dsh-maint-badge',
                'data-testid': 'maintenance-workorder-selected',
              }, t('workorders.selectedContext', { id: selectedId }))
            : null,
          parsed.kind === 'workOrderFindPage' && parsed.fromMeta
            ? h('button', {
                className: 'dsh-maint-btn dsh-maint-btn-sm',
                type: 'button',
                disabled: fullListLoading,
                onClick: () => { void refreshList() },
              }, fullListLoading ? t('action.working') : t('action.refresh'))
            : null)),
      h(WorkOrderActionNotice, { t, notice: actionResultNotice, openPanel }),
      groups.length === 0
        ? h('p', { className: 'dsh-maint-muted' }, t('workorders.toolEmpty'))
        : h(WorkOrderGroups, { t, groups, onAction: handleAction }),
      detailState
        ? h(Modal, {
            title: `${t('workorders.detailTitle')}${detailState.id ? ` · ${detailState.id}` : ''}`,
            onClose: closeDetail,
            t,
          },
          detailState.loading && !detailBundle
            ? h('p', { className: 'dsh-maint-muted' }, t('workorders.loadingDetail'))
            : detailBundle
              ? h(WorkOrderDetailContent, {
                  t,
                  detail: detailRecord ?? (detailState.id ? { id: detailState.id } : null),
                  detailError: detailBundle.detailError,
                  dealProcess: detailBundle.dealProcess,
                  dealError: detailBundle.dealError,
                  process: detailBundle.process,
                  processError: detailBundle.processError,
                  mounts: detailBundle.mounts,
                  mountsError: detailBundle.mountsError,
                })
              : h('p', { className: 'dsh-maint-muted' }, t('workorders.emptyDetail')))
        : null,
      dialog
        ? h(WorkOrderActionDialog, {
            t,
            dialog,
            busy: workOrderStore.isLocked(dialog.id),
            onClose: () => { setDialog(null); setDialogError(null) },
            onConfirm: (payload) => { void runAction(payload) },
            error: dialogError,
          })
        : null)
    }

    function collectWorkOrderToolBlocks(snapshot, turnNumber) {
      if (!snapshot || typeof turnNumber !== 'number' || !snapshot.nodes) return []
      const blocks = []
      const seen = new Set()
      const visit = (block) => {
        if (!block || typeof block !== 'object') return
        if (block.kind === 'tool-result') {
          if (typeof block.name === 'string' && WORKORDER_TOOLVIEW_KEY_SET.has(block.name)) {
            const key = `${valueText(block.callId, '')}:${block.name}`
            if (!seen.has(key)) {
              seen.add(key)
              blocks.push(block)
            }
          }
          if (Array.isArray(block.subCalls)) for (const child of block.subCalls) visit(child)
          return
        }
        if (Array.isArray(block.subCalls)) for (const child of block.subCalls) visit(child)
      }
      const keys = snapshot.locations && typeof snapshot.locations.getTurn === 'function'
        ? snapshot.locations.getTurn(turnNumber)
        : []
      if (Array.isArray(keys)) {
        for (const key of keys) {
          const node = snapshot.nodes.get(key)
          if (node?.kind === 'tool-call' && node.data?.root) visit(node.data.root)
        }
      }
      if (blocks.length === 0 && typeof snapshot.nodes.values === 'function') {
        for (const node of snapshot.nodes.values()) {
          if (node?.kind !== 'tool-call' || !node.data?.root) continue
          const location = node.location
          const nodeTurn = location?.kind === 'turn' || location?.kind === 'step' ? location.turn.turn : undefined
          if (nodeTurn === turnNumber) visit(node.data.root)
        }
      }
      blocks.sort((left, right) => (left.seq ?? 0) - (right.seq ?? 0))
      return blocks
    }

    function WorkOrderTurnTailCards(props) {
      const t = props.t
      const turnNumber = props.turn?.turn
      const chat = typeof props.useChat === 'function' ? props.useChat(snapshot => snapshot) : undefined
      const blocks = useMemo(() => collectWorkOrderToolBlocks(chat, turnNumber), [chat, turnNumber])
      if (blocks.length === 0) return null
      return h('div', {
        className: 'dsh-maint-toolcard-turn-tail',
        'data-testid': 'maintenance-workorder-turn-tail',
      },
      blocks.map((block, index) => h(WorkOrderToolView, {
        key: `${valueText(block.callId, 'call')}-${index}`,
        t,
        phase: 'result',
        block,
        callId: block.callId,
        inputActions: props.inputActions,
        sessionId: props.sessionId,
        openPanel: props.openPanel,
        addToConversation: props.addToConversation,
        autoFetch: false,
      })))
    }

    function notifyField(label, value) {
      return h('div', { className: 'dsh-maint-notify-field' },
        h('span', null, label),
        h('span', null, value))
    }

    function alarmTypeText(t, record) {
      if (typeof record?.alarmType === 'string' && record.alarmType.trim() !== '') return record.alarmType.trim()
      if (record?.alarmTypeCode !== undefined && record?.alarmTypeCode !== null) {
        const key = `alarms.typeCode.${record.alarmTypeCode}`
        const translated = t(key)
        if (translated !== key) return translated
      }
      return t('common.dash')
    }

    function formatAlarmPrompt(record, t) {
      const lines = [
        t('alarms.notificationsTitle'),
        `${t('notify.device')}: ${valueText(record?.deviceShowName ?? record?.deviceName, t('common.dash'))}`,
        `${t('notify.type')}: ${alarmTypeText(t, record)}`,
        `${t('notify.level')}: ${localizedEnum(t, 'alarms.level', record?.alarmLevel)}`,
        `${t('notify.time')}: ${valueText(record?.createTime, t('common.dash'))}`,
        `${t('notify.status')}: ${localizedEnum(t, 'alarms.status', record?.alarmStatus)}`,
        `${t('notify.region')}: ${valueText(record?.alarmRegionName, t('common.dash'))}`,
        `${t('notify.point')}: ${valueText(record?.varName ?? record?.varIdentifier, t('common.dash'))}`,
      ]
      if (record?.id !== undefined && record?.id !== null) lines.push(`ID: ${record.id}`)
      return lines.join('\n')
    }

    function NotificationCard({ record, t, onView, onAddToConversation }) {
      const deviceName = valueText(record?.deviceShowName ?? record?.deviceName, t('common.dash'))
      const level = localizedEnum(t, 'alarms.level', record?.alarmLevel)
      const status = localizedEnum(t, 'alarms.status', record?.alarmStatus)
      const tone = record?.alarmLevel === 0 ? 'tone-error' : record?.alarmLevel === 1 ? 'tone-warn' : 'tone-idle'
      return h('article', {
        className: 'dsh-maint-notify-card',
        'data-testid': 'maintenance-notification-card',
      },
      h('div', { className: 'dsh-maint-notify-card-head' },
        h('h3', { className: 'dsh-maint-notify-card-title' }, deviceName),
        h(StatusPill, { tone }, level)),
      h('div', { className: 'dsh-maint-notify-fields' },
        notifyField(t('notify.device'), deviceName),
        notifyField(t('notify.type'), alarmTypeText(t, record)),
        notifyField(t('notify.level'), level),
        notifyField(t('notify.time'), valueText(record?.createTime, t('common.dash'))),
        notifyField(t('notify.status'), status),
        notifyField(t('notify.region'), valueText(record?.alarmRegionName, t('common.dash'))),
        notifyField(t('notify.point'), valueText(record?.varName ?? record?.varIdentifier, t('common.dash')))),
      h('div', { className: 'dsh-maint-notify-actions' },
        typeof onView === 'function'
          ? h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => onView(record) }, t('action.view'))
          : null,
        typeof onAddToConversation === 'function'
          ? h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => onAddToConversation(record) }, t('action.addToConversation'))
          : null))
    }

    function useAlarmNotificationFeed({ session, active, t, onAuthExpired }) {
      const [feed, setFeed] = useState({ records: [], loading: false, error: null, updatedAt: null })
      const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden')
      const alive = useRef(true)
      const busy = useRef(false)
      const tRef = useRef(t)
      tRef.current = t
      const onExpiredRef = useRef(onAuthExpired)
      onExpiredRef.current = onAuthExpired
      const authenticated = session?.status === 'authenticated'
      const intervalSec = Number.isInteger(session?.notificationIntervalSec)
        ? Math.max(15, Math.min(3600, session.notificationIntervalSec))
        : 60

      useEffect(() => {
        alive.current = true
        return () => { alive.current = false }
      }, [])

      useEffect(() => {
        if (typeof document === 'undefined') return undefined
        const onVisibility = () => setVisible(document.visibilityState !== 'hidden')
        document.addEventListener('visibilitychange', onVisibility)
        return () => document.removeEventListener('visibilitychange', onVisibility)
      }, [])

      const refresh = useCallback(async () => {
        if (!authenticated || busy.current) return
        busy.current = true
        setFeed(previous => ({ ...previous, loading: true, error: null }))
        const result = await apiRequest('/alarms/notifications')
        busy.current = false
        if (!alive.current) return
        if (result.code === 200 && result.data) {
          const records = Array.isArray(result.data.records) ? result.data.records : []
          setFeed({ records, loading: false, error: null, updatedAt: Date.now() })
        } else {
          setFeed(previous => ({ ...previous, loading: false, error: formatError(tRef.current, result) }))
          if (result.code === 20202) onExpiredRef.current?.(result)
        }
      }, [authenticated])

      useEffect(() => {
        if (!active || !authenticated || !visible) return undefined
        void refresh()
        const timer = setInterval(() => { void refresh() }, intervalSec * 1000)
        return () => clearInterval(timer)
      }, [active, authenticated, visible, intervalSec, refresh])

      useEffect(() => {
        if (!authenticated) setFeed({ records: [], loading: false, error: null, updatedAt: null })
      }, [authenticated])

      return { ...feed, refresh }
    }

    function flattenRegions(nodes, depth = 0, result = []) {
      if (!Array.isArray(nodes)) return result
      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue
        if (node.id !== undefined && node.id !== null) {
          result.push({ id: node.id, label: `${'· '.repeat(depth)}${valueText(node.alarmRegionName, String(node.id))}` })
        }
        if (Array.isArray(node.children) && node.children.length > 0) flattenRegions(node.children, depth + 1, result)
      }
      return result
    }

    function deriveChart(data, kind, t) {
      if (!data || typeof data !== 'object') return { rows: [], seriesNames: [] }
      const xAxis = Array.isArray(data.xAxis) ? data.xAxis : []
      const series = Array.isArray(data.series) ? data.series : []
      if (xAxis.length > 0 && series.length > 0) {
        const seriesNames = series.map(item => valueText(item?.name, t('common.unknown')))
        const rows = xAxis.map((label, index) => {
          const parts = series.map((item, seriesIndex) => {
            const value = Array.isArray(item?.data) ? Number(item.data[index]) : 0
            return {
              name: seriesNames[seriesIndex],
              value: Number.isFinite(value) ? value : 0,
            }
          })
          return {
            label: valueText(label, t('common.dash')),
            parts,
            value: parts.reduce((sum, part) => sum + part.value, 0),
          }
        })
        return { rows, seriesNames }
      }
      const records = Array.isArray(data.records) ? data.records : []
      if (records.length === 0) return { rows: [], seriesNames: [] }
      const groups = new Map()
      for (const record of records) {
        let label
        if (kind === 'trend') {
          const time = typeof record?.createTime === 'string' ? record.createTime : ''
          label = time.slice(0, 10) || t('common.unknown')
        } else if (kind === 'type') {
          label = alarmTypeText(t, record)
        } else {
          label = valueText(record?.deviceShowName ?? record?.deviceName, t('common.dash'))
        }
        groups.set(label, (groups.get(label) ?? 0) + 1)
      }
      let list = [...groups.entries()].map(([label, value]) => ({
        label,
        value,
        parts: [{ name: t('common.noData'), value }],
      }))
      if (kind === 'trend') list = list.sort((left, right) => left.label.localeCompare(right.label))
      else list = list.sort((left, right) => right.value - left.value).slice(0, 15)
      return { rows: list, seriesNames: [] }
    }

    function SimpleBars({ t, title, state, kind }) {
      const chart = useMemo(() => deriveChart(state?.data, kind, t), [state?.data, kind, t])
      const max = chart.rows.reduce((current, item) => Math.max(current, item.value), 0) || 1
      return h('div', { className: 'dsh-maint-subsection' },
        h('h3', null, title),
        state?.error
          ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
              h(IconAlert, { size: 16 }),
              h('div', { className: 'dsh-maint-alert-content' }, state.error))
          : state?.loading && !state?.data
            ? h('p', { className: 'dsh-maint-muted' }, t('alarms.loadingStats'))
            : chart.rows.length === 0
              ? h('p', { className: 'dsh-maint-muted' }, t('common.noData'))
              : h(React.Fragment, null,
                  chart.seriesNames.length > 0
                    ? h('div', { className: 'dsh-maint-doc-meta' }, chart.seriesNames.map((name, index) => h('span', { key: index, className: 'dsh-maint-badge' }, name)))
                    : null,
                  h('div', { className: 'dsh-maint-chart-list' }, chart.rows.map((bar, index) => h('div', {
                      className: 'dsh-maint-chart-row',
                      key: `${bar.label}-${index}`,
                    },
                    h('span', { className: 'dsh-maint-chart-label', title: bar.label }, bar.label),
                    h('div', {
                      className: 'dsh-maint-chart-track',
                      title: bar.parts.map(part => `${part.name}: ${part.value}`).join('，'),
                    },
                    h('div', {
                      className: 'dsh-maint-chart-bar',
                      style: { width: `${Math.max(2, Math.round((bar.value / max) * 100))}%` },
                    })),
                    h('span', { className: 'dsh-maint-chart-value' }, String(bar.value)))))))
    }

    function defaultAlarmRange() {
      const pad = value => String(value).padStart(2, '0')
      const format = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
      const end = new Date()
      const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000)
      return { start: format(start), end: format(end) }
    }

    function MaintenancePanel(props) {
      const t = props.t
      useWorkOrderStoreVersion()
      const [activeModule, setActiveModule] = useState('overview')
      const [session, setSession] = useState(null)
      const [stateLoading, setStateLoading] = useState(true)
      const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URL)
      const [account, setAccount] = useState('')
      const [password, setPassword] = useState('')
      const [busy, setBusy] = useState('')
      const [notice, setNotice] = useState(null)
      const [notifyEnabled, setNotifyEnabled] = useState(true)
      const [notifyInterval, setNotifyInterval] = useState(String(DEFAULT_NOTIFICATION_INTERVAL_SEC))

      const [deviceInput, setDeviceInput] = useState('')
      const [deviceQuery, setDeviceQuery] = useState('')
      const [deviceStatusDraft, setDeviceStatusDraft] = useState('')
      const [deviceStatus, setDeviceStatus] = useState('')
      const [devicePage, setDevicePage] = useState(1)
      const [devicePageSize, setDevicePageSize] = useState(PAGE_SIZE_OPTIONS[0])
      const [deviceReload, setDeviceReload] = useState(0)
      const [deviceState, setDeviceState] = useState({ loading: false, data: null, error: null })
      const [expandedDevices, setExpandedDevices] = useState({})

      const [orderInput, setOrderInput] = useState('')
      const [orderQuery, setOrderQuery] = useState('')
      const [orderQueryTypeDraft, setOrderQueryTypeDraft] = useState('')
      const [orderQueryType, setOrderQueryType] = useState('')
      const [orderStatusDraft, setOrderStatusDraft] = useState('')
      const [orderStatus, setOrderStatus] = useState('')
      const [orderStartDraft, setOrderStartDraft] = useState('')
      const [orderStart, setOrderStart] = useState('')
      const [orderEndDraft, setOrderEndDraft] = useState('')
      const [orderEnd, setOrderEnd] = useState('')
      const [orderPage, setOrderPage] = useState(1)
      const [orderPageSize, setOrderPageSize] = useState(PAGE_SIZE_OPTIONS[0])
      const [orderReload, setOrderReload] = useState(0)
      const [orderState, setOrderState] = useState({ loading: false, data: null, error: null })
      const [orderDetail, setOrderDetail] = useState(null)
      const [orderDialog, setOrderDialog] = useState(null)
      const [orderDialogError, setOrderDialogError] = useState(null)

      const [planStatusDraft, setPlanStatusDraft] = useState('')
      const [planStatus, setPlanStatus] = useState('')
      const [planInput, setPlanInput] = useState('')
      const [planQuery, setPlanQuery] = useState('')
      const [planStartDraft, setPlanStartDraft] = useState('')
      const [planStart, setPlanStart] = useState('')
      const [planEndDraft, setPlanEndDraft] = useState('')
      const [planEnd, setPlanEnd] = useState('')
      const [planPage, setPlanPage] = useState(1)
      const [planPageSize, setPlanPageSize] = useState(PAGE_SIZE_OPTIONS[0])
      const [planReload, setPlanReload] = useState(0)
      const [planState, setPlanState] = useState({ loading: false, data: null, error: null })
      const [planDetail, setPlanDetail] = useState(null)

      const [alarmTab, setAlarmTab] = useState('records')
      const [regionTree, setRegionTree] = useState([])
      const [regionError, setRegionError] = useState(null)
      const [configFilter, setConfigFilter] = useState({
        alarmLevel: '', alarmType: '', alarmRegionId: '', deviceId: '', hasPushPerson: '',
      })
      const [configPage, setConfigPage] = useState(1)
      const [configPageSize, setConfigPageSize] = useState(PAGE_SIZE_OPTIONS[0])
      const [configReload, setConfigReload] = useState(0)
      const [configState, setConfigState] = useState({ loading: false, data: null, error: null })
      const [recordFilter, setRecordFilter] = useState({
        alarmLevel: '', alarmType: '', alarmRegionId: '', alarmStatus: '', deviceName: '', startTime: '', endTime: '',
      })
      const [recordPage, setRecordPage] = useState(1)
      const [recordPageSize, setRecordPageSize] = useState(PAGE_SIZE_OPTIONS[0])
      const [recordReload, setRecordReload] = useState(0)
      const [recordState, setRecordState] = useState({ loading: false, data: null, error: null })
      const [trendDraft, setTrendDraft] = useState(() => defaultAlarmRange())
      const [trendRange, setTrendRange] = useState(() => defaultAlarmRange())
      const [trendReload, setTrendReload] = useState(0)
      const [trendState, setTrendState] = useState({ loading: false, data: null, error: null })
      const [typeTopState, setTypeTopState] = useState({ loading: false, data: null, error: null })
      const [deviceTopState, setDeviceTopState] = useState({ loading: false, data: null, error: null })

      const alive = useRef(true)
      const tRef = useRef(t)
      tRef.current = t

      const adoptSession = useCallback((data) => {
        if (!data || typeof data !== 'object') return
        setSession(data)
        if (typeof data.baseUrl === 'string' && data.baseUrl !== '') setBaseUrl(data.baseUrl)
      }, [])

      const reloadSession = useCallback(async () => {
        const result = await apiRequest('/state')
        if (result.code === 200 && result.data) adoptSession(result.data)
        return result
      }, [adoptSession])

      useEffect(() => {
        alive.current = true
        void (async () => {
          const result = await apiRequest('/state')
          if (!alive.current) return
          if (result.code === 200 && result.data) adoptSession(result.data)
          else setNotice({ kind: 'error', text: formatError(tRef.current, result) })
          setStateLoading(false)
        })()
        return () => { alive.current = false }
      }, [adoptSession])

      useEffect(() => {
        if (!session) return
        setNotifyEnabled(session.notificationsEnabled !== false)
        setNotifyInterval(String(session.notificationIntervalSec ?? DEFAULT_NOTIFICATION_INTERVAL_SEC))
      }, [session?.notificationsEnabled, session?.notificationIntervalSec])

      const authenticated = session?.status === 'authenticated'

      const notifications = useAlarmNotificationFeed({
        session,
        active: notifyEnabled,
        t,
        onAuthExpired: (result) => {
          void reloadSession()
          if (result) setNotice({ kind: 'error', text: formatError(tRef.current, result) })
        },
      })

      useEffect(() => workOrderStore.onAuthExpired((result) => {
        void reloadSession()
        setOrderDialog(null)
        setNotice({ kind: 'error', text: formatError(tRef.current, result) })
      }), [reloadSession])

      useEffect(() => {
        if (!authenticated) {
          setDeviceState({ loading: false, data: null, error: null })
          return undefined
        }
        let cancelled = false
        setDeviceState(previous => ({ ...previous, loading: true, error: null }))
        const params = new URLSearchParams({ pageNo: String(devicePage), pageSize: String(devicePageSize) })
        if (deviceQuery !== '') params.set('deviceName', deviceQuery)
        if (deviceStatus !== '') params.set('deviceStatus', deviceStatus)
        void apiRequest(`/devices?${params.toString()}`).then(async result => {
          if (cancelled) return
          if (result.code === 200 && result.data) {
            setDeviceState({ loading: false, data: result.data, error: null })
            return
          }
          setDeviceState({ loading: false, data: null, error: formatError(tRef.current, result) })
          if (result.code === 20202) {
            await reloadSession()
            if (!cancelled) setNotice({ kind: 'error', text: formatError(tRef.current, result) })
          }
        })
        return () => { cancelled = true }
      }, [authenticated, devicePage, devicePageSize, deviceQuery, deviceStatus, deviceReload, reloadSession])

      useEffect(() => {
        if (!authenticated) {
          setOrderState({ loading: false, data: null, error: null })
          return undefined
        }
        let cancelled = false
        setOrderState(previous => ({ ...previous, loading: true, error: null }))
        const params = new URLSearchParams({ pageNo: String(orderPage), pageSize: String(orderPageSize) })
        if (orderQuery !== '') params.set('woIdOrProjectName', orderQuery)
        if (orderQueryType !== '') params.set('queryType', orderQueryType)
        if (orderStatus !== '') params.set('woStatus', orderStatus)
        if (orderStart !== '') params.set('startTime', dateBound(orderStart, false))
        if (orderEnd !== '') params.set('endTime', dateBound(orderEnd, true))
        void apiRequest(`/workorders?${params.toString()}`).then(async result => {
          if (cancelled) return
          if (result.code === 200) {
            setOrderState({ loading: false, data: result.data ?? null, error: null })
            return
          }
          setOrderState({ loading: false, data: null, error: formatError(tRef.current, result) })
          if (result.code === 20202) {
            await reloadSession()
            if (!cancelled) setNotice({ kind: 'error', text: formatError(tRef.current, result) })
          }
        })
        return () => { cancelled = true }
      }, [authenticated, orderPage, orderPageSize, orderQuery, orderQueryType, orderStatus, orderStart, orderEnd, orderReload, reloadSession])

      useEffect(() => {
        if (!authenticated) {
          setPlanState({ loading: false, data: null, error: null })
          return undefined
        }
        let cancelled = false
        setPlanState(previous => ({ ...previous, loading: true, error: null }))
        const params = new URLSearchParams({ pageNo: String(planPage), pageSize: String(planPageSize) })
        if (planStatus !== '') params.set('planStatus', planStatus)
        if (planQuery !== '') params.set('idOrPrincipal', planQuery)
        if (planStart !== '') params.set('startTime', dateBound(planStart, false))
        if (planEnd !== '') params.set('endTime', dateBound(planEnd, true))
        void apiRequest(`/plans?${params.toString()}`).then(async result => {
          if (cancelled) return
          if (result.code === 200) {
            setPlanState({ loading: false, data: result.data ?? null, error: null })
            return
          }
          setPlanState({ loading: false, data: null, error: formatError(tRef.current, result) })
          if (result.code === 20202) await reloadSession()
        })
        return () => { cancelled = true }
      }, [authenticated, planStatus, planQuery, planPage, planPageSize, planStart, planEnd, planReload, reloadSession])

      useEffect(() => {
        if (!authenticated) {
          setRegionTree([])
          setRegionError(null)
          return undefined
        }
        let cancelled = false
        void apiRequest('/alarm-regions').then(async result => {
          if (cancelled) return
          if (result.code === 200 && Array.isArray(result.data)) {
            setRegionTree(result.data)
            setRegionError(null)
          } else {
            setRegionTree([])
            setRegionError(formatError(tRef.current, result))
            if (result.code === 20202) await reloadSession()
          }
        })
        return () => { cancelled = true }
      }, [authenticated, reloadSession])

      useEffect(() => {
        if (!authenticated) {
          setConfigState({ loading: false, data: null, error: null })
          return undefined
        }
        let cancelled = false
        setConfigState(previous => ({ ...previous, loading: true, error: null }))
        const params = new URLSearchParams({ pageNo: String(configPage), pageSize: String(configPageSize) })
        for (const key of ['alarmLevel', 'alarmType', 'alarmRegionId', 'deviceId', 'hasPushPerson']) {
          if (configFilter[key] !== '') params.set(key, configFilter[key])
        }
        void apiRequest(`/alarms/configs?${params.toString()}`).then(async result => {
          if (cancelled) return
          if (result.code === 200) {
            setConfigState({ loading: false, data: result.data ?? null, error: null })
            return
          }
          setConfigState({ loading: false, data: null, error: formatError(tRef.current, result) })
          if (result.code === 20202) await reloadSession()
        })
        return () => { cancelled = true }
      }, [authenticated, configFilter, configPage, configPageSize, configReload, reloadSession])

      useEffect(() => {
        if (!authenticated) {
          setRecordState({ loading: false, data: null, error: null })
          return undefined
        }
        let cancelled = false
        setRecordState(previous => ({ ...previous, loading: true, error: null }))
        const params = new URLSearchParams({ pageNo: String(recordPage), pageSize: String(recordPageSize) })
        for (const key of ['alarmLevel', 'alarmType', 'alarmRegionId', 'alarmStatus', 'deviceName']) {
          if (recordFilter[key] !== '') params.set(key, recordFilter[key])
        }
        if (recordFilter.startTime !== '') params.set('startTime', dateBound(recordFilter.startTime, false))
        if (recordFilter.endTime !== '') params.set('endTime', dateBound(recordFilter.endTime, true))
        void apiRequest(`/alarms/records?${params.toString()}`).then(async result => {
          if (cancelled) return
          if (result.code === 200) {
            setRecordState({ loading: false, data: result.data ?? null, error: null })
            return
          }
          setRecordState({ loading: false, data: null, error: formatError(tRef.current, result) })
          if (result.code === 20202) await reloadSession()
        })
        return () => { cancelled = true }
      }, [authenticated, recordFilter, recordPage, recordPageSize, recordReload, reloadSession])

      useEffect(() => {
        if (!authenticated) {
          setTrendState({ loading: false, data: null, error: null })
          setTypeTopState({ loading: false, data: null, error: null })
          setDeviceTopState({ loading: false, data: null, error: null })
          return undefined
        }
        let cancelled = false
        setTrendState({ loading: true, data: null, error: null })
        setTypeTopState({ loading: true, data: null, error: null })
        setDeviceTopState({ loading: true, data: null, error: null })
        const query = `startTime=${encodeURIComponent(trendRange.start)}&endTime=${encodeURIComponent(trendRange.end)}`
        void Promise.all([
          apiRequest(`/alarms/trend?${query}`),
          apiRequest(`/alarms/type-top15?${query}`),
          apiRequest(`/alarms/device-top15?${query}`),
        ]).then(async ([trendResult, typeResult, deviceResult]) => {
          if (cancelled) return
          const apply = (setter, result) => {
            if (result.code === 200) setter({ loading: false, data: result.data ?? null, error: null })
            else setter({ loading: false, data: null, error: formatError(tRef.current, result) })
          }
          apply(setTrendState, trendResult)
          apply(setTypeTopState, typeResult)
          apply(setDeviceTopState, deviceResult)
          if ([trendResult, typeResult, deviceResult].some(result => result.code === 20202)) await reloadSession()
        })
        return () => { cancelled = true }
      }, [authenticated, trendRange.start, trendRange.end, trendReload, reloadSession])

      const savedBaseUrl = typeof session?.baseUrl === 'string' ? session.baseUrl : ''
      const baseUrlDirty = baseUrl.trim() !== savedBaseUrl

      async function handleSaveBaseUrl() {
        if (busy !== '' || stateLoading) return
        setBusy('config')
        setNotice(null)
        const result = await apiRequest('/config', { method: 'POST', body: { baseUrl } })
        if (!alive.current) return
        if (result.code === 200 && result.data) {
          const addressChanged = result.data.baseUrl !== savedBaseUrl
          adoptSession(result.data)
          if (addressChanged) {
            setDeviceInput(''); setDeviceQuery(''); setDeviceStatusDraft(''); setDeviceStatus(''); setDevicePage(1); setDevicePageSize(PAGE_SIZE_OPTIONS[0])
            setOrderInput(''); setOrderQuery(''); setOrderQueryTypeDraft(''); setOrderQueryType(''); setOrderStatusDraft(''); setOrderStatus(''); setOrderStartDraft(''); setOrderStart(''); setOrderEndDraft(''); setOrderEnd(''); setOrderPage(1); setOrderPageSize(PAGE_SIZE_OPTIONS[0])
            setPlanInput(''); setPlanQuery(''); setPlanStatusDraft(''); setPlanStatus(''); setPlanStartDraft(''); setPlanStart(''); setPlanEndDraft(''); setPlanEnd(''); setPlanPage(1); setPlanPageSize(PAGE_SIZE_OPTIONS[0])
            setConfigFilter({ alarmLevel: '', alarmType: '', alarmRegionId: '', deviceId: '', hasPushPerson: '' }); setConfigPage(1); setConfigPageSize(PAGE_SIZE_OPTIONS[0])
            setRecordFilter({ alarmLevel: '', alarmType: '', alarmRegionId: '', alarmStatus: '', deviceName: '', startTime: '', endTime: '' }); setRecordPage(1); setRecordPageSize(PAGE_SIZE_OPTIONS[0])
          }
          setNotice({ kind: 'success', key: 'notice.baseSaved' })
        } else {
          setNotice({ kind: 'error', text: formatError(t, result) })
        }
        setBusy('')
      }

      async function handleSaveNotify() {
        if (busy !== '' || stateLoading) return
        const intervalSec = Number(notifyInterval)
        if (!Number.isInteger(intervalSec) || intervalSec < 15 || intervalSec > 3600) {
          setNotice({ kind: 'error', text: t('hint.notifyInterval') })
          return
        }
        setBusy('notify')
        setNotice(null)
        const result = await apiRequest('/notification-config', {
          method: 'POST',
          body: { intervalSec, enabled: notifyEnabled },
        })
        if (!alive.current) return
        if (result.code === 200 && result.data) {
          adoptSession(result.data)
          setNotice({ kind: 'success', key: 'notice.notifySaved' })
        } else {
          setNotice({ kind: 'error', text: formatError(t, result) })
        }
        setBusy('')
      }

      async function handleLogin(event) {
        if (event) event.preventDefault()
        if (busy !== '' || stateLoading) return
        if (baseUrlDirty) {
          setNotice({ kind: 'error', key: 'error.baseUrlDirty' })
          return
        }
        setBusy('login')
        setNotice(null)
        const result = await apiRequest('/login', { method: 'POST', body: { account, password } })
        if (!alive.current) return
        setPassword('')
        if (result.code === 200 && result.data) {
          adoptSession(result.data)
          setAccount('')
          setDeviceInput(''); setDeviceQuery(''); setDeviceStatusDraft(''); setDeviceStatus(''); setDevicePage(1); setDevicePageSize(PAGE_SIZE_OPTIONS[0])
          setOrderInput(''); setOrderQuery(''); setOrderQueryTypeDraft(''); setOrderQueryType(''); setOrderStatusDraft(''); setOrderStatus(''); setOrderStartDraft(''); setOrderStart(''); setOrderEndDraft(''); setOrderEnd(''); setOrderPage(1); setOrderPageSize(PAGE_SIZE_OPTIONS[0])
          setPlanInput(''); setPlanQuery(''); setPlanStatusDraft(''); setPlanStatus(''); setPlanStartDraft(''); setPlanStart(''); setPlanEndDraft(''); setPlanEnd(''); setPlanPage(1); setPlanPageSize(PAGE_SIZE_OPTIONS[0])
          setConfigFilter({ alarmLevel: '', alarmType: '', alarmRegionId: '', deviceId: '', hasPushPerson: '' }); setConfigPage(1); setConfigPageSize(PAGE_SIZE_OPTIONS[0])
          setRecordFilter({ alarmLevel: '', alarmType: '', alarmRegionId: '', alarmStatus: '', deviceName: '', startTime: '', endTime: '' }); setRecordPage(1); setRecordPageSize(PAGE_SIZE_OPTIONS[0])
          setDeviceReload(value => value + 1)
          setOrderReload(value => value + 1)
          setPlanReload(value => value + 1)
          setConfigReload(value => value + 1)
          setRecordReload(value => value + 1)
          setNotice({ kind: 'success', key: 'notice.loginSuccess' })
        } else {
          if (result.code === 20202) await reloadSession()
          setNotice({ kind: 'error', text: formatError(t, result) })
        }
        setBusy('')
      }

      async function handleLogout() {
        if (busy !== '' || stateLoading) return
        setBusy('logout')
        setNotice(null)
        const result = await apiRequest('/logout', { method: 'POST', body: {} })
        if (!alive.current) return
        setAccount('')
        setPassword('')
        if (result.code === 200 && result.data) {
          adoptSession(result.data)
          setOrderDetail(null)
          setPlanDetail(null)
          setOrderDialog(null)
          setActiveModule('overview')
          setNotice({ kind: 'success', key: 'notice.logoutSuccess' })
        } else {
          await reloadSession()
          setNotice({ kind: 'error', text: formatError(t, result) })
        }
        setBusy('')
      }

      async function handleTest() {
        if (busy !== '' || stateLoading) return
        if (baseUrlDirty) {
          setNotice({ kind: 'error', key: 'error.baseUrlDirty' })
          return
        }
        setBusy('test')
        setNotice(null)
        const result = await apiRequest('/test', { method: 'POST', body: {} })
        if (!alive.current) return
        if (result.code === 200) {
          if (result.data?.authenticated) {
            const stats = result.data.stats ?? {}
            setNotice({
              kind: 'success',
              key: 'notice.testAuthenticated',
              params: { total: valueText(stats.totalNum, t('common.dash')), online: valueText(stats.onlineNum, t('common.dash')) },
            })
          } else {
            const httpStatus = Number(result.data?.httpStatus)
            const healthy = Number.isFinite(httpStatus) && httpStatus >= 200 && httpStatus < 400
            setNotice({
              kind: healthy ? 'success' : 'info',
              key: healthy ? 'notice.testReachable' : 'notice.testHttpWarning',
              params: { status: valueText(result.data?.httpStatus, t('common.dash')) },
            })
          }
        } else {
          if (result.code === 20202) await reloadSession()
          setNotice({ kind: 'error', text: formatError(t, result) })
        }
        setBusy('')
      }

      function submitDeviceSearch(event) {
        event.preventDefault()
        setDevicePage(1)
        setDeviceQuery(deviceInput.trim())
        setDeviceStatus(deviceStatusDraft)
        setDeviceReload(value => value + 1)
      }

      function resetDeviceFilters() {
        setDeviceInput('')
        setDeviceQuery('')
        setDeviceStatusDraft('')
        setDeviceStatus('')
        setDevicePage(1)
        setDevicePageSize(PAGE_SIZE_OPTIONS[0])
        setDeviceReload(value => value + 1)
      }

      function submitOrderSearch(event) {
        event.preventDefault()
        setOrderPage(1)
        setOrderQuery(orderInput.trim())
        setOrderQueryType(orderQueryTypeDraft)
        setOrderStatus(orderStatusDraft)
        setOrderStart(orderStartDraft)
        setOrderEnd(orderEndDraft)
        setOrderReload(value => value + 1)
      }

      function resetOrderFilters() {
        setOrderInput('')
        setOrderQuery('')
        setOrderQueryTypeDraft('')
        setOrderQueryType('')
        setOrderStatusDraft('')
        setOrderStatus('')
        setOrderStartDraft('')
        setOrderStart('')
        setOrderEndDraft('')
        setOrderEnd('')
        setOrderPage(1)
        setOrderPageSize(PAGE_SIZE_OPTIONS[0])
        setOrderReload(value => value + 1)
      }

      function submitPlanSearch(event) {
        event.preventDefault()
        setPlanPage(1)
        setPlanQuery(planInput.trim())
        setPlanStatus(planStatusDraft)
        setPlanStart(planStartDraft)
        setPlanEnd(planEndDraft)
        setPlanReload(value => value + 1)
      }

      function resetPlanFilters() {
        setPlanInput('')
        setPlanQuery('')
        setPlanStatusDraft('')
        setPlanStatus('')
        setPlanStartDraft('')
        setPlanStart('')
        setPlanEndDraft('')
        setPlanEnd('')
        setPlanPage(1)
        setPlanPageSize(PAGE_SIZE_OPTIONS[0])
        setPlanReload(value => value + 1)
      }

      function resetConfigFilters() {
        setConfigFilter({ alarmLevel: '', alarmType: '', alarmRegionId: '', deviceId: '', hasPushPerson: '' })
        setConfigPage(1)
        setConfigPageSize(PAGE_SIZE_OPTIONS[0])
        setConfigReload(value => value + 1)
      }

      function resetRecordFilters() {
        setRecordFilter({ alarmLevel: '', alarmType: '', alarmRegionId: '', alarmStatus: '', deviceName: '', startTime: '', endTime: '' })
        setRecordPage(1)
        setRecordPageSize(PAGE_SIZE_OPTIONS[0])
        setRecordReload(value => value + 1)
      }

      function refreshTrend() {
        setTrendRange({ ...trendDraft })
        setTrendReload(value => value + 1)
      }

      function resetTrend() {
        const next = defaultAlarmRange()
        setTrendDraft(next)
        setTrendRange(next)
        setTrendReload(value => value + 1)
      }

      async function openWorkOrderDetail(id) {
        if (id === undefined || id === null || id === '') return
        const key = String(id)
        setOrderDetail({
          id: key, loading: true,
          detail: null, detailError: null,
          dealProcess: [], dealError: null,
          process: [], processError: null,
          mounts: [], mountsError: null,
        })
        const enc = encodeURIComponent(key)
        const [detail, deal, process, mounts] = await Promise.all([
          apiRequest(`/workorders/detail?id=${enc}`),
          apiRequest(`/workorders/deal-process?woId=${enc}`),
          apiRequest(`/workorders/process?id=${enc}`),
          apiRequest(`/workorders/mounts?woId=${enc}`),
        ])
        if (!alive.current) return
        const fetchedDetail = detail.code === 200 && detail.data && typeof detail.data === 'object' ? detail.data : null
        const latestDetail = fetchedDetail
          ? { ...fetchedDetail, ...(workOrderStore.get(key) ?? {}) }
          : null
        if (latestDetail) workOrderStore.upsert(latestDetail)
        setOrderDetail({
          id: key, loading: false,
          detail: latestDetail,
          detailError: detail.code === 200 ? null : formatError(tRef.current, detail),
          dealProcess: deal.code === 200 && Array.isArray(deal.data) ? deal.data : [],
          dealError: deal.code === 200 ? null : formatError(tRef.current, deal),
          process: process.code === 200 && Array.isArray(process.data) ? process.data : [],
          processError: process.code === 200 ? null : formatError(tRef.current, process),
          mounts: mounts.code === 200 && Array.isArray(mounts.data) ? mounts.data : [],
          mountsError: mounts.code === 200 ? null : formatError(tRef.current, mounts),
        })
        if ([detail, deal, process, mounts].some(result => result.code === 20202)) await reloadSession()
      }

      async function openPlanDetail(row) {
        const id = row?.id
        if (id === undefined || id === null || id === '') return
        const key = String(id)
        setPlanDetail({ id: key, loading: true, data: null, error: null })
        const params = new URLSearchParams({ id: key })
        if (row?.triggerType !== undefined && row?.triggerType !== null) params.set('triggerType', String(row.triggerType))
        const result = await apiRequest(`/plans/detail?${params.toString()}`)
        if (!alive.current) return
        if (result.code === 200) {
          setPlanDetail({ id: key, loading: false, data: result.data ?? {}, error: null })
        } else {
          setPlanDetail({ id: key, loading: false, data: null, error: formatError(tRef.current, result) })
          if (result.code === 20202) await reloadSession()
        }
      }

      function handleNotificationView(record) {
        setActiveModule('alarms')
        setAlarmTab('records')
        setRecordFilter(previous => ({
          ...previous,
          deviceName: typeof record?.deviceName === 'string' ? record.deviceName : '',
          alarmStatus: '0',
        }))
        setRecordPage(1)
        setRecordReload(value => value + 1)
      }

      function handleNotificationAdd(record) {
        if (typeof props.addToConversation === 'function') props.addToConversation(formatAlarmPrompt(record, t))
      }

      async function runPanelWorkOrderAction(payload) {
        setOrderDialogError(null)
        const result = await executeWorkOrderActionRequest(payload)
        if (result.localBusy) return result
        if (result.code === 200) {
          setOrderDialog(null)
          setOrderDialogError(null)
          setOrderReload(value => value + 1)
          setNotice({ kind: 'success', key: 'notice.workOrderActionSuccess' })
          if (orderDetail && String(orderDetail.id) === String(payload.id)) {
            void openWorkOrderDetail(payload.id)
          }
        } else if (result.code === 20202) {
          const text = tRef.current('workorders.reloginRequired')
          await reloadSession()
          setOrderDialogError(text)
          setNotice({ kind: 'error', text, relogin: true })
        } else {
          const text = formatError(tRef.current, result)
          setOrderDialogError(text)
          setNotice({ kind: 'error', text })
        }
        return result
      }

      function handlePanelWorkOrderAction(actionKey, record) {
        const id = record?.id
        if (id === undefined || id === null || id === '') return
        if (actionKey === 'view') {
          void openWorkOrderDetail(id)
        } else if (actionKey === 'addToChat') {
          if (typeof props.addToConversation === 'function') props.addToConversation(formatWorkOrderPrompt(record, t), record)
        } else if (actionKey === 'deal' || actionKey === 'giveUp' || actionKey === 'receive' || actionKey === 'finish') {
          setNotice(null)
          setOrderDialogError(null)
          setOrderDialog({ action: actionKey, id, record })
        }
      }

      const status = session?.status ?? (stateLoading ? 'loading' : 'unavailable')
      const expired = status === 'expired'
      const logoutPending = session?.logoutPending === true
      const canLogout = status === 'authenticated' || status === 'expired' || logoutPending
      const controlsDisabled = busy !== '' || stateLoading
      const loginOrTestDisabled = controlsDisabled || baseUrlDirty
      const accountPlaceholder = session?.accountMasked
        ? t('placeholder.accountSaved', { account: session.accountMasked })
        : t('placeholder.account')
      const passwordPlaceholder = session?.hasSavedCredentials
        ? t('placeholder.passwordSaved')
        : t('placeholder.password')
      const headerTone = status === 'authenticated'
        ? 'tone-success'
        : logoutPending ? 'tone-error' : status === 'expired' ? 'tone-warn' : status === 'unavailable' ? 'tone-error' : 'tone-idle'
      const headerLabel = status === 'authenticated'
        ? t('status.authenticated')
        : logoutPending
          ? t('status.logoutPending')
          : status === 'expired'
            ? t('status.expired')
            : status === 'loading'
              ? t('status.loading')
              : status === 'unavailable' ? t('status.unavailable') : t('status.anonymous')

      const devices = Array.isArray(deviceState.data?.page?.records) ? deviceState.data.page.records : []
      const devicePager = deviceState.data?.page ?? {}
      const orders = Array.isArray(orderState.data?.records) ? orderState.data.records : []
      const plans = Array.isArray(planState.data?.records) ? planState.data.records : []
      const alarmConfigs = Array.isArray(configState.data?.records) ? configState.data.records : []
      const alarmRecords = Array.isArray(recordState.data?.records) ? recordState.data.records : []
      const regionOptions = flattenRegions(regionTree)
      const styles = h('style', null, CSS)

      const identityItems = []
      if (session?.accountMasked) identityItems.push(h('span', { key: 'account' }, t('identity.savedAccount', { account: session.accountMasked })))
      if (session?.userName) identityItems.push(h('span', { key: 'user' }, t('identity.userName', { name: session.userName })))
      if (session?.companyName) identityItems.push(h('span', { key: 'company' }, t('identity.company', { company: session.companyName })))
      if (session?.roleName) identityItems.push(h('span', { key: 'role' }, t('identity.role', { role: session.roleName })))
      if (session?.signedInAt) identityItems.push(h('span', { key: 'signedIn' }, t('identity.signedInAt', { time: formatSignedIn(session.signedInAt) })))

      const header = h('header', { className: 'dsh-maint-header' },
        h('div', null,
          h('p', { className: 'dsh-maint-kicker' }, t('page.eyebrow')),
          h('h1', null, t('page.title')),
          h('p', { className: 'dsh-maint-subtitle' }, t('page.subtitle'))),
        h(StatusPill, { tone: headerTone }, headerLabel))

      const connectionCard = h('section', { className: 'dsh-maint-card', 'aria-labelledby': 'dsh-maint-connection-title' },
        h('div', { className: 'dsh-maint-card-head' },
          h('div', null,
            h('h2', { id: 'dsh-maint-connection-title' }, t('connection.title')),
            h('p', { className: 'dsh-maint-muted' }, t('connection.description')))),
        h('form', { className: 'dsh-maint-form', onSubmit: handleLogin, noValidate: true, 'aria-busy': busy !== '' },
          h('div', { className: 'dsh-maint-url-row' },
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-base-url' }, t('field.baseUrl')),
              h('input', {
                id: 'dsh-maint-base-url',
                className: 'dsh-maint-input',
                type: 'url',
                value: baseUrl,
                onChange: event => setBaseUrl(event.target.value),
                placeholder: DEFAULT_BASE_URL,
                spellCheck: false,
                autoComplete: 'off',
                disabled: controlsDisabled,
                'aria-invalid': baseUrlDirty ? true : undefined,
                'aria-describedby': baseUrlDirty ? 'dsh-maint-base-url-hint' : undefined,
              })),
            h('button', {
              className: 'dsh-maint-btn',
              type: 'button',
              onClick: handleSaveBaseUrl,
              disabled: controlsDisabled,
            }, busy === 'config' ? t('action.working') : t('action.saveBaseUrl'))),
          baseUrlDirty
            ? h('p', { id: 'dsh-maint-base-url-hint', className: 'dsh-maint-inline-hint', role: 'status' }, t('hint.baseUrlUnsaved'))
            : null,
          h('div', { className: 'dsh-maint-credentials' },
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-account' }, t('field.account')),
              h('input', {
                id: 'dsh-maint-account',
                className: 'dsh-maint-input',
                type: 'text',
                value: account,
                onChange: event => setAccount(event.target.value),
                placeholder: accountPlaceholder,
                autoComplete: 'username',
                spellCheck: false,
                maxLength: 256,
                disabled: controlsDisabled,
              })),
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-password' }, t('field.password')),
              h('input', {
                id: 'dsh-maint-password',
                className: 'dsh-maint-input',
                type: 'password',
                value: password,
                onChange: event => setPassword(event.target.value),
                placeholder: passwordPlaceholder,
                autoComplete: 'current-password',
                maxLength: 1024,
                disabled: controlsDisabled,
              }))),
          h('div', { className: 'dsh-maint-actions' },
            h('button', {
              className: 'dsh-maint-btn dsh-maint-btn-primary',
              type: 'submit',
              disabled: loginOrTestDisabled,
            }, busy === 'login' ? t('action.working') : canLogout ? t('action.relogin') : t('action.login')),
            h('button', {
              className: 'dsh-maint-btn',
              type: 'button',
              onClick: handleTest,
              disabled: loginOrTestDisabled,
            }, busy === 'test' ? t('action.working') : t('action.test')),
            canLogout
              ? h('button', {
                  className: 'dsh-maint-btn dsh-maint-btn-danger dsh-maint-actions-end',
                  type: 'button',
                  onClick: handleLogout,
                  disabled: controlsDisabled,
                }, busy === 'logout' ? t('action.working') : logoutPending ? t('action.logoutRetry') : t('action.logout'))
              : null),
          expired
            ? h('div', { className: 'dsh-maint-warning', role: 'status' }, h(IconAlert, { size: 17 }), h('span', null, t('expired.hint')))
            : null,
          logoutPending
            ? h('div', { className: 'dsh-maint-warning', role: 'alert' }, h(IconAlert, { size: 17 }), h('span', null, t('pending.hint')))
            : null,
          identityItems.length > 0 ? h('div', { className: 'dsh-maint-identity' }, ...identityItems) : null,
          h('div', { className: 'dsh-maint-notify-config' },
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-notify-interval' }, t('field.notifyInterval')),
              h('input', {
                id: 'dsh-maint-notify-interval',
                className: 'dsh-maint-input',
                type: 'number',
                min: 15,
                max: 3600,
                step: 1,
                value: notifyInterval,
                onChange: event => setNotifyInterval(event.target.value),
                disabled: controlsDisabled,
              })),
            h('label', { className: 'dsh-maint-check' },
              h('input', {
                id: 'dsh-maint-notify-enabled',
                type: 'checkbox',
                checked: notifyEnabled,
                onChange: event => setNotifyEnabled(event.target.checked),
                disabled: controlsDisabled,
              }),
              t('field.notifyEnabled')),
            h('button', {
              className: 'dsh-maint-btn',
              type: 'button',
              onClick: handleSaveNotify,
              disabled: controlsDisabled,
            }, busy === 'notify' ? t('action.working') : t('action.saveNotify')),
            h('p', { className: 'dsh-maint-muted', style: { flexBasis: '100%', margin: 0 } }, t('hint.notifyInterval'))),
          h('div', { className: 'dsh-maint-security' }, h(IconShield, { size: 16 }), h('span', null, t('security.note')))))

      const gate = h('section', { className: `dsh-maint-card dsh-maint-gate${expired ? ' expired' : ''}` },
        h('div', { className: 'dsh-maint-gate-mark' }, h(IconLock, { size: 22 })),
        h('h2', null, expired ? t('authGate.expiredTitle') : t('authGate.title')),
        h('p', null, expired ? t('authGate.expiredDescription') : t('authGate.description')))

      let dashboard = null
      if (authenticated) {
        const stats = deviceState.data?.stats ?? {}
        const deviceFailed = Boolean(deviceState.error)
        const devicePending = deviceState.loading || (!deviceState.data && !deviceState.error)
        const orderFailed = Boolean(orderState.error)
        const orderPending = orderState.loading || (!orderState.data && !orderState.error)
        const planFailed = Boolean(planState.error)
        const planPending = planState.loading || (!planState.data && !planState.error)
        const configFailed = Boolean(configState.error)
        const configPending = configState.loading || (!configState.data && !configState.error)
        const recordFailed = Boolean(recordState.error)
        const recordPending = recordState.loading || (!recordState.data && !recordState.error)

        const overview = h('section', { className: 'dsh-maint-card', 'aria-labelledby': 'dsh-maint-overview-title' },
          h('div', { className: 'dsh-maint-card-head' },
            h('div', null,
              h('h2', { id: 'dsh-maint-overview-title' }, t('overview.title')),
              h('p', { className: 'dsh-maint-muted' }, t('overview.subtitle'))),
            deviceFailed
              ? h('span', { className: 'dsh-maint-loading is-error', role: 'status' }, t('overview.unavailable'))
              : devicePending ? h('span', { className: 'dsh-maint-loading', role: 'status' }, t('devices.loading')) : null),
          h('div', { className: 'dsh-maint-stats' },
            [
              { key: 'total', label: 'overview.total', value: stats.totalNum, Icon: IconLayers },
              { key: 'online', label: 'overview.online', value: stats.onlineNum, Icon: IconPulse },
              { key: 'active', label: 'overview.active', value: stats.activeNum, Icon: IconCheckCircle },
            ].map(item => h('div', { className: `dsh-maint-stat ${item.key}`, key: item.key },
              h('div', { className: 'dsh-maint-stat-icon' }, h(item.Icon, { size: 20 })),
              h('div', { className: 'dsh-maint-stat-copy' },
                h('span', { className: 'dsh-maint-stat-label' }, t(item.label)),
                h('strong', { className: 'dsh-maint-stat-value' }, deviceState.data && !deviceFailed ? valueText(item.value, t('common.dash')) : devicePending ? '…' : t('common.dash')))))))

        const notificationSection = h('section', {
          className: 'dsh-maint-card dsh-maint-notify-section',
          'aria-labelledby': 'dsh-maint-notify-title',
          'data-testid': 'maintenance-notifications',
        },
        h('div', { className: 'dsh-maint-notify-head' },
          h('div', null,
            h('h2', { id: 'dsh-maint-notify-title' }, `${t('alarms.notificationsTitle')}${notifications.records.length > 0 ? ` (${notifications.records.length})` : ''}`),
            h('p', { className: 'dsh-maint-muted' }, t('alarms.notificationsSubtitle'))),
          h('div', { className: 'dsh-maint-actions' },
            notifications.updatedAt
              ? h('span', { className: 'dsh-maint-muted' }, t('alarms.notificationsUpdated', { time: new Date(notifications.updatedAt).toLocaleTimeString() }))
              : null,
            h('button', {
              className: 'dsh-maint-btn',
              type: 'button',
              onClick: () => { void notifications.refresh() },
              disabled: notifications.loading,
            }, notifications.loading ? t('action.working') : t('action.refreshNotifications')))),
        notifications.error
          ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
              h(IconAlert, { size: 17 }),
              h('div', { className: 'dsh-maint-alert-content' }, `${t('alarms.notificationsError')} ${notifications.error}`),
              h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => { void notifications.refresh() } }, t('action.retry')))
          : null,
        notifications.loading && notifications.records.length === 0
          ? h('p', { className: 'dsh-maint-muted' }, t('alarms.notificationsLoading'))
          : null,
        !notifications.loading && notifications.records.length === 0 && !notifications.error
          ? h('p', { className: 'dsh-maint-muted' }, t('alarms.notificationsEmpty'))
          : null,
        notifications.records.length > 0
          ? h('div', { className: 'dsh-maint-notify-list' }, notifications.records.map((record, index) => h(NotificationCard, {
              key: `${record?.id ?? 'alarm'}-${index}`,
              record,
              t,
              onView: handleNotificationView,
              onAddToConversation: handleNotificationAdd,
            })))
          : null)

        const deviceRows = []
        if (devicePending && !deviceState.data) {
          deviceRows.push(h('tr', { key: 'loading' }, h('td', { className: 'dsh-maint-empty', colSpan: 7 }, t('devices.loading'))))
        } else if (devices.length === 0) {
          deviceRows.push(h('tr', { key: 'empty' }, h('td', { className: 'dsh-maint-empty', colSpan: 7 }, t('devices.empty'))))
        } else {
          devices.forEach((row, index) => {
            const record = row && typeof row === 'object' ? row : {}
            const key = `${valueText(record.id, String(index))}-${index}`
            const docs = Array.isArray(record.documentList) ? record.documentList.filter(item => item && typeof item === 'object') : []
            const fallbackName = typeof record.documentName === 'string' && record.documentName.trim() !== '' ? record.documentName.trim() : ''
            const docCount = docs.length + (docs.length === 0 && fallbackName ? 1 : 0)
            const imageIds = Array.isArray(record.imageIds) ? record.imageIds.filter(id => id !== null && id !== undefined && id !== '') : []
            const hasDocs = docCount > 0 || imageIds.length > 0
            const expanded = expandedDevices[key] === true
            deviceRows.push(h('tr', { key },
              h('td', { className: 'dsh-maint-strong' }, valueText(record.deviceShowName, t('common.dash'))),
              h('td', { className: 'dsh-maint-mono' }, valueText(record.deviceName, t('common.dash'))),
              h('td', null, h(StatusPill, { tone: deviceTone(record.deviceStatus) }, localizedEnum(t, 'devices.status', record.deviceStatus))),
              h('td', null, valueText(record.projectName, t('common.dash'))),
              h('td', null, valueText(record.boxName, t('common.dash'))),
              h('td', { className: 'dsh-maint-secondary dsh-maint-nowrap' }, valueText(record.lastOnlineTime, t('common.dash'))),
              h('td', null, hasDocs
                ? h('button', {
                    className: 'dsh-maint-btn',
                    type: 'button',
                    onClick: () => setExpandedDevices(previous => ({ ...previous, [key]: !expanded })),
                    'aria-expanded': expanded,
                  }, t('devices.documentsCount', { count: docCount + imageIds.length }))
                : h('span', { className: 'dsh-maint-secondary' }, t('common.dash')))))
            if (expanded) {
              deviceRows.push(h('tr', { key: `${key}-docs`, className: 'dsh-maint-doc-row' },
                h('td', { colSpan: 7 },
                  h('div', { className: 'dsh-maint-subsection' },
                    h('h3', null, t('devices.documentsList')),
                    h('p', { className: 'dsh-maint-muted', style: { margin: 0 } }, t('devices.docsHint')),
                    docCount > 0
                      ? h('ul', { className: 'dsh-maint-doc-list' }, docs.length > 0
                        ? docs.map((doc, docIndex) => h('li', { key: docIndex },
                            h('span', { className: 'dsh-maint-strong' }, valueText(doc.documentName, t('common.dash'))),
                            h('span', { className: 'dsh-maint-mono' }, `${t('devices.documentId')}: ${valueText(doc.documentId, t('common.dash'))}`),
                            doc.isImage === true || doc.isImage === false
                              ? h('span', { className: 'dsh-maint-badge' }, `${t('devices.documentIsImage')}: ${doc.isImage ? 'true' : 'false'}`)
                              : null))
                        : [h('li', { key: 'fallback' }, h('span', { className: 'dsh-maint-strong' }, fallbackName))])
                      : h('p', { className: 'dsh-maint-muted', style: { margin: 0 } }, t('devices.documentsEmpty')),
                    h('div', { className: 'dsh-maint-doc-meta' },
                      h('span', { className: 'dsh-maint-secondary' }, `${t('devices.imageIds')}:`),
                      imageIds.length > 0
                        ? imageIds.map((imageId, imageIndex) => h('span', { key: imageIndex, className: 'dsh-maint-badge dsh-maint-mono' }, String(imageId)))
                        : h('span', { className: 'dsh-maint-secondary' }, t('common.dash')))))))
            }
          })
        }

        const devicesCard = h('section', { className: 'dsh-maint-card', 'aria-labelledby': 'dsh-maint-devices-title', 'aria-busy': devicePending },
          h('div', { className: 'dsh-maint-card-head' },
            h('div', null,
              h('h2', { id: 'dsh-maint-devices-title' }, t('devices.title')),
              h('p', { className: 'dsh-maint-muted' }, t('devices.subtitle')))),
          h('form', {
            className: 'dsh-maint-filter-grid',
            role: 'search',
            'aria-label': t('devices.searchForm'),
            onSubmit: submitDeviceSearch,
          },
          h('div', { className: 'dsh-maint-field dsh-maint-filter-field-search' },
            h('label', { htmlFor: 'dsh-maint-device-name' }, t('devices.filterName')),
            h('div', { className: 'dsh-maint-search' },
              h(IconSearch, { size: 16 }),
              h('input', {
                id: 'dsh-maint-device-name',
                className: 'dsh-maint-input',
                type: 'search',
                value: deviceInput,
                onChange: event => setDeviceInput(event.target.value),
                placeholder: t('devices.searchPlaceholder'),
                'aria-label': t('devices.searchPlaceholder'),
                maxLength: 256,
                disabled: devicePending,
              }))),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-device-status' }, t('devices.filterStatus')),
            h('select', {
              id: 'dsh-maint-device-status',
              className: 'dsh-maint-select',
              value: deviceStatusDraft,
              onChange: event => setDeviceStatusDraft(event.target.value),
              'aria-label': t('devices.filterLabel'),
              disabled: devicePending,
            },
            h('option', { value: '' }, t('devices.statusAll')),
            h('option', { value: '1' }, t('devices.status.1')),
            h('option', { value: '0' }, t('devices.status.0')),
            h('option', { value: '2' }, t('devices.status.2')))),
          h('div', { className: 'dsh-maint-filter-actions' },
            h('button', { className: 'dsh-maint-btn dsh-maint-btn-primary', type: 'submit', disabled: devicePending }, t('action.search')),
            h('button', { className: 'dsh-maint-btn', type: 'button', onClick: resetDeviceFilters, disabled: devicePending }, t('action.reset')),
            h('button', {
              className: 'dsh-maint-btn dsh-maint-icon-btn',
              type: 'button',
              title: t('action.refresh'),
              'aria-label': t('action.refresh'),
              onClick: () => setDeviceReload(value => value + 1),
              disabled: devicePending,
            }, h(IconRefresh, { size: 16 })))),
          deviceState.error
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 17 }),
                h('div', { className: 'dsh-maint-alert-content' }, deviceState.error),
                h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => setDeviceReload(value => value + 1) }, t('action.retry')))
            : null,
          !deviceFailed
            ? h('div', { className: 'dsh-maint-table-wrap' },
                h('table', { className: `dsh-maint-table devices${deviceState.loading && deviceState.data ? ' is-busy' : ''}` },
                  h('caption', { className: 'dsh-maint-sr-only' }, t('devices.title')),
                  h('thead', null, h('tr', null,
                    h('th', { scope: 'col' }, t('devices.col.showName')),
                    h('th', { scope: 'col' }, t('devices.col.name')),
                    h('th', { scope: 'col' }, t('devices.col.status')),
                    h('th', { scope: 'col' }, t('devices.col.project')),
                    h('th', { scope: 'col' }, t('devices.col.box')),
                    h('th', { scope: 'col' }, t('devices.col.lastOnline')),
                    h('th', { scope: 'col' }, t('devices.col.documents')))),
                  h('tbody', null, ...deviceRows)))
            : null,
          !deviceFailed && deviceState.data
            ? h(Pager, {
                t,
                label: t('devices.title'),
                page: devicePager.current ?? devicePage,
                pages: devicePager.pages,
                total: devicePager.total,
                size: devicePageSize,
                loading: deviceState.loading,
                onChange: setDevicePage,
                onSizeChange: (nextSize) => { setDevicePageSize(nextSize); setDevicePage(1) },
              })
            : null)

        const orderRows = []
        if (orderPending && !orderState.data) {
          orderRows.push(h('tr', { key: 'loading' }, h('td', { className: 'dsh-maint-empty', colSpan: 10 }, t('workorders.loading'))))
        } else if (orders.length === 0) {
          orderRows.push(h('tr', { key: 'empty' }, h('td', { className: 'dsh-maint-empty', colSpan: 10 }, t('workorders.empty'))))
        } else {
          orders.forEach((row, index) => {
            const baseRecord = row && typeof row === 'object' ? row : {}
            const record = workOrderStore.resolve(baseRecord) ?? baseRecord
            const locked = workOrderStore.isLocked(record.id)
            const actions = workOrderTableActionKeys(record.woStatus)
            const description = valueText(record.description, t('common.dash'))
            const orderId = valueText(record.id, t('common.dash'))
            orderRows.push(h('tr', {
              key: `${orderId}-${index}`,
              'data-workorder-id': valueText(record.id, ''),
            },
              h('td', null, record.id !== undefined && record.id !== null
                ? h('button', {
                    className: 'dsh-maint-link dsh-maint-mono',
                    type: 'button',
                    title: orderId,
                    onClick: () => { void openWorkOrderDetail(record.id) },
                  }, orderId)
                : t('common.dash')),
              h('td', null, workOrderDeviceText(record, t)),
              h('td', null, localizedWorkOrderEnum(t, 'workorders.type', record.woType)),
              h('td', null, valueText(record.createName, t('common.dash'))),
              h('td', null, h(StatusPill, { tone: workOrderTone(record.woStatus) }, localizedWorkOrderEnum(t, 'workorders.status', record.woStatus))),
              h('td', null, valueText(record.principal, t('common.dash'))),
              h('td', { className: 'dsh-maint-order-desc-cell' },
                record.id !== undefined && record.id !== null
                  ? h('button', {
                      className: 'dsh-maint-link dsh-maint-ellipsis',
                      type: 'button',
                      title: description,
                      onClick: () => { void openWorkOrderDetail(record.id) },
                    }, description)
                  : h('span', { className: 'dsh-maint-ellipsis', title: description }, description)),
              h('td', { className: 'dsh-maint-secondary dsh-maint-nowrap' }, valueText(record.createTime, t('common.dash'))),
              h('td', null, h('span', { className: `dsh-maint-urgency ${workOrderUrgencyClass(record.urgencyDegree)}` },
                localizedWorkOrderEnum(t, 'workorders.urgency', record.urgencyDegree))),
              h('td', null, record.id !== undefined && record.id !== null
                ? h('div', { className: 'dsh-maint-order-actions', role: 'group', 'aria-label': t('workorders.actionsLabel') },
                    actions.map((actionKey) => {
                      const spec = WORKORDER_ACTION_KEYS[actionKey]
                      return h('button', {
                        key: actionKey,
                        className: `dsh-maint-btn dsh-maint-btn-sm ${spec.tone}`,
                        type: 'button',
                        'data-workorder-action': actionKey,
                        disabled: locked,
                        onClick: () => handlePanelWorkOrderAction(actionKey, record),
                      }, t(spec.label))
                    }),
                    locked ? h('span', { className: 'dsh-maint-loading', role: 'status' }, t('action.working')) : null)
                : t('common.dash'))))
          })
        }

        const ordersCard = h('section', { className: 'dsh-maint-card', 'aria-labelledby': 'dsh-maint-orders-title', 'aria-busy': orderPending, 'data-testid': 'maintenance-orders' },
          h('div', { className: 'dsh-maint-card-head' },
            h('div', null,
              h('h2', { id: 'dsh-maint-orders-title' }, t('workorders.title')),
              h('p', { className: 'dsh-maint-muted' }, t('workorders.subtitle'))),
            h('div', { className: 'dsh-maint-actions' },
              h('button', {
                className: 'dsh-maint-btn',
                type: 'button',
                disabled: true,
                'aria-disabled': 'true',
                title: t('workorders.batchDisabledHint'),
                'data-testid': 'maintenance-workorder-batch',
              }, t('workorders.batchCreate'), h('span', { className: 'dsh-maint-badge' }, t('workorders.batchUnavailable'))))),
          h('form', { className: 'dsh-maint-filter-grid is-six has-wide-search', role: 'search', 'aria-label': t('workorders.searchForm'), onSubmit: submitOrderSearch },
            h('div', { className: 'dsh-maint-field dsh-maint-filter-field-search' },
              h('label', { htmlFor: 'dsh-maint-order-search' }, t('workorders.filterSearch')),
              h('div', { className: 'dsh-maint-search' },
                h(IconSearch, { size: 16 }),
                h('input', {
                  id: 'dsh-maint-order-search',
                  className: 'dsh-maint-input',
                  type: 'search',
                  value: orderInput,
                  onChange: event => setOrderInput(event.target.value),
                  placeholder: t('workorders.searchPlaceholder'),
                  'aria-label': t('workorders.searchPlaceholder'),
                  maxLength: 512,
                  disabled: orderPending,
                }))),
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-order-principal' }, t('workorders.filterPrincipal')),
              h('select', {
                id: 'dsh-maint-order-principal',
                className: 'dsh-maint-select',
                value: orderQueryTypeDraft,
                onChange: event => setOrderQueryTypeDraft(event.target.value),
                'aria-label': t('workorders.filterPrincipal'),
                disabled: orderPending,
              },
              h('option', { value: '' }, t('workorders.principalAll')),
              h('option', { value: '0' }, t('workorders.principalMine')),
              h('option', { value: '1' }, t('workorders.principalCreated')))),
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-order-status' }, t('workorders.filterStatus')),
              h('select', {
                id: 'dsh-maint-order-status',
                className: 'dsh-maint-select',
                value: orderStatusDraft,
                onChange: event => setOrderStatusDraft(event.target.value),
                'aria-label': t('workorders.filterLabel'),
                disabled: orderPending,
              },
              h('option', { value: '' }, t('workorders.statusAll')),
              ...[0, 1, 2, 3, 4].map(value => h('option', { key: value, value: String(value) }, t(`workorders.status.${value}`))))),
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-order-start' }, t('common.startDate')),
              h('input', {
                id: 'dsh-maint-order-start',
                className: 'dsh-maint-input',
                type: 'date',
                value: orderStartDraft,
                onChange: event => setOrderStartDraft(event.target.value),
                disabled: orderPending,
              })),
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-order-end' }, t('common.endDate')),
              h('input', {
                id: 'dsh-maint-order-end',
                className: 'dsh-maint-input',
                type: 'date',
                value: orderEndDraft,
                onChange: event => setOrderEndDraft(event.target.value),
                disabled: orderPending,
              })),
            h('div', { className: 'dsh-maint-filter-actions' },
              h('button', { className: 'dsh-maint-btn dsh-maint-btn-primary', type: 'submit', disabled: orderPending }, t('action.search')),
              h('button', { className: 'dsh-maint-btn', type: 'button', onClick: resetOrderFilters, disabled: orderPending }, t('action.reset')),
              h('button', {
                className: 'dsh-maint-btn dsh-maint-icon-btn',
                type: 'button',
                title: t('action.refresh'),
                'aria-label': t('action.refresh'),
                onClick: () => setOrderReload(value => value + 1),
                disabled: orderPending,
              }, h(IconRefresh, { size: 16 })))),
          orderState.error
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 17 }),
                h('div', { className: 'dsh-maint-alert-content' }, orderState.error),
                h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => setOrderReload(value => value + 1) }, t('action.retry')))
            : null,
          !orderFailed
            ? h('div', { className: 'dsh-maint-table-wrap' },
                h('table', { className: `dsh-maint-table orders${orderState.loading && orderState.data ? ' is-busy' : ''}` },
                  h('caption', { className: 'dsh-maint-sr-only' }, t('workorders.title')),
                  h('thead', null, h('tr', null,
                    h('th', { scope: 'col' }, t('workorders.col.id')),
                    h('th', { scope: 'col' }, t('workorders.col.device')),
                    h('th', { scope: 'col' }, t('workorders.col.type')),
                    h('th', { scope: 'col' }, t('workorders.col.creator')),
                    h('th', { scope: 'col' }, t('workorders.col.progress')),
                    h('th', { scope: 'col' }, t('workorders.col.principal')),
                    h('th', { scope: 'col' }, t('workorders.col.description')),
                    h('th', { scope: 'col' }, t('workorders.col.createdAt')),
                    h('th', { scope: 'col' }, t('workorders.col.urgency')),
                    h('th', { scope: 'col' }, t('workorders.col.actions')))),
                  h('tbody', null, ...orderRows)))
            : null,
          !orderFailed && orderState.data
            ? h(Pager, {
                t,
                label: t('workorders.title'),
                page: orderState.data.current ?? orderPage,
                pages: orderState.data.pages,
                total: orderState.data.total,
                size: orderPageSize,
                loading: orderState.loading,
                onChange: setOrderPage,
                onSizeChange: (nextSize) => { setOrderPageSize(nextSize); setOrderPage(1) },
              })
            : null)

        const planRows = []
        if (planPending && !planState.data) {
          planRows.push(h('tr', { key: 'loading' }, h('td', { className: 'dsh-maint-empty', colSpan: 9 }, t('plans.loading'))))
        } else if (plans.length === 0) {
          planRows.push(h('tr', { key: 'empty' }, h('td', { className: 'dsh-maint-empty', colSpan: 9 }, t('plans.empty'))))
        } else {
          plans.forEach((row, index) => {
            const record = row && typeof row === 'object' ? row : {}
            planRows.push(h('tr', { key: `${valueText(record.id, String(index))}-${index}` },
              h('td', { className: 'dsh-maint-strong dsh-maint-mono' }, valueText(record.id, t('common.dash'))),
              h('td', null, valueText(record.projectName, t('common.dash'))),
              h('td', null, valueText(record.deviceShowName, t('common.dash'))),
              h('td', null, localizedEnum(t, 'plans.trigger', record.triggerType)),
              h('td', null, h(StatusPill, { tone: record.planStatus === 2 ? 'tone-success' : record.planStatus === 3 ? 'tone-idle' : 'tone-brand' }, localizedEnum(t, 'plans.status', record.planStatus))),
              h('td', null, valueText(record.principal, t('common.dash'))),
              h('td', { className: 'dsh-maint-secondary' }, valueText(record.planProcess, t('common.dash'))),
              h('td', { className: 'dsh-maint-secondary dsh-maint-nowrap' }, valueText(record.createTime, t('common.dash'))),
              h('td', null, record.id !== undefined && record.id !== null
                ? h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => { void openPlanDetail(record) } }, t('action.detail'))
                : t('common.dash'))))
          })
        }

        const plansCard = h('section', { className: 'dsh-maint-card', 'aria-labelledby': 'dsh-maint-plans-title', 'aria-busy': planPending, 'data-testid': 'maintenance-plans' },
          h('div', { className: 'dsh-maint-card-head' },
            h('div', null,
              h('h2', { id: 'dsh-maint-plans-title' }, t('plans.title')),
              h('p', { className: 'dsh-maint-muted' }, t('plans.subtitle')))),
          h('form', { className: 'dsh-maint-filter-grid is-five', role: 'search', 'aria-label': t('plans.title'), onSubmit: submitPlanSearch },
            h('div', { className: 'dsh-maint-field dsh-maint-filter-field-search' },
              h('label', { htmlFor: 'dsh-maint-plan-search' }, t('plans.searchPlaceholder')),
              h('div', { className: 'dsh-maint-search' },
                h(IconSearch, { size: 16 }),
                h('input', {
                  id: 'dsh-maint-plan-search',
                  className: 'dsh-maint-input',
                  type: 'search',
                  value: planInput,
                  onChange: event => setPlanInput(event.target.value),
                  placeholder: t('plans.searchPlaceholder'),
                  'aria-label': t('plans.searchPlaceholder'),
                  maxLength: 512,
                  disabled: planPending,
                }))),
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-plan-status' }, t('plans.col.status')),
              h('select', {
                id: 'dsh-maint-plan-status',
                className: 'dsh-maint-select',
                value: planStatusDraft,
                onChange: event => setPlanStatusDraft(event.target.value),
                'aria-label': t('plans.filterLabel'),
                disabled: planPending,
              },
              h('option', { value: '' }, t('plans.statusAll')),
              ...[0, 1, 2, 3].map(value => h('option', { key: value, value: String(value) }, t(`plans.status.${value}`))))),
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-plan-start' }, t('common.startDate')),
              h('input', {
                id: 'dsh-maint-plan-start',
                className: 'dsh-maint-input',
                type: 'date',
                value: planStartDraft,
                onChange: event => setPlanStartDraft(event.target.value),
                disabled: planPending,
              })),
            h('div', { className: 'dsh-maint-field' },
              h('label', { htmlFor: 'dsh-maint-plan-end' }, t('common.endDate')),
              h('input', {
                id: 'dsh-maint-plan-end',
                className: 'dsh-maint-input',
                type: 'date',
                value: planEndDraft,
                onChange: event => setPlanEndDraft(event.target.value),
                disabled: planPending,
              })),
            h('div', { className: 'dsh-maint-filter-actions' },
              h('button', { className: 'dsh-maint-btn dsh-maint-btn-primary', type: 'submit', disabled: planPending }, t('action.search')),
              h('button', { className: 'dsh-maint-btn', type: 'button', onClick: resetPlanFilters, disabled: planPending }, t('action.reset')),
              h('button', {
                className: 'dsh-maint-btn dsh-maint-icon-btn',
                type: 'button',
                title: t('action.refresh'),
                'aria-label': t('action.refresh'),
                onClick: () => setPlanReload(value => value + 1),
                disabled: planPending,
              }, h(IconRefresh, { size: 16 })))),
          planState.error
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 17 }),
                h('div', { className: 'dsh-maint-alert-content' }, planState.error),
                h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => setPlanReload(value => value + 1) }, t('action.retry')))
            : null,
          !planFailed
            ? h('div', { className: 'dsh-maint-table-wrap' },
                h('table', { className: `dsh-maint-table plans${planState.loading && planState.data ? ' is-busy' : ''}` },
                  h('caption', { className: 'dsh-maint-sr-only' }, t('plans.title')),
                  h('thead', null, h('tr', null,
                    h('th', { scope: 'col' }, t('plans.col.id')),
                    h('th', { scope: 'col' }, t('plans.col.project')),
                    h('th', { scope: 'col' }, t('plans.col.device')),
                    h('th', { scope: 'col' }, t('plans.col.trigger')),
                    h('th', { scope: 'col' }, t('plans.col.status')),
                    h('th', { scope: 'col' }, t('plans.col.principal')),
                    h('th', { scope: 'col' }, t('plans.col.process')),
                    h('th', { scope: 'col' }, t('plans.col.created')),
                    h('th', { scope: 'col' }, t('plans.col.actions')))),
                  h('tbody', null, ...planRows)))
            : null,
          !planFailed && planState.data
            ? h(Pager, {
                t,
                label: t('plans.title'),
                page: planState.data.current ?? planPage,
                pages: planState.data.pages,
                total: planState.data.total,
                size: planPageSize,
                loading: planState.loading,
                onChange: setPlanPage,
                onSizeChange: (nextSize) => { setPlanPageSize(nextSize); setPlanPage(1) },
              })
            : null)

        const regionSelectOptions = [
          h('option', { key: 'all', value: '' }, t('alarms.filter.regionAll')),
          ...regionOptions.map(option => h('option', { key: option.id, value: String(option.id) }, option.label)),
        ]

        const configRows = []
        if (configPending && !configState.data) {
          configRows.push(h('tr', { key: 'loading' }, h('td', { className: 'dsh-maint-empty', colSpan: 6 }, t('alarms.config.loading'))))
        } else if (alarmConfigs.length === 0) {
          configRows.push(h('tr', { key: 'empty' }, h('td', { className: 'dsh-maint-empty', colSpan: 6 }, t('alarms.config.empty'))))
        } else {
          alarmConfigs.forEach((row, index) => {
            const record = row && typeof row === 'object' ? row : {}
            const thresholds = Array.isArray(record.array) ? record.array.filter(item => item && typeof item === 'object') : []
            const pushers = [
              ['1', record.firstPersonName, record.firstPersonPhone],
              ['2', record.secondPersonName, record.secondPersonPhone],
              ['3', record.thirdPersonName, record.thirdPersonPhone],
            ].filter(([, name, phone]) => (typeof name === 'string' && name.trim() !== '') || (typeof phone === 'string' && phone.trim() !== ''))
            configRows.push(h('tr', { key: `${valueText(record.id, String(index))}-${index}` },
              h('td', { className: 'dsh-maint-strong' }, valueText(record.deviceName, t('common.dash'))),
              h('td', null,
                h('div', { className: 'dsh-maint-strong' }, valueText(record.varName, t('common.dash'))),
                h('div', { className: 'dsh-maint-mono dsh-maint-secondary' }, valueText(record.varIdentifier, t('common.dash')))),
              h('td', null, thresholds.length > 0
                ? h('ul', { className: 'dsh-maint-doc-list' }, thresholds.map((item, itemIndex) => h('li', { key: itemIndex },
                    h(StatusPill, { tone: item.alarmLevel === 0 ? 'tone-error' : item.alarmLevel === 1 ? 'tone-warn' : 'tone-idle' }, localizedEnum(t, 'alarms.level', item.alarmLevel)),
                    h('span', null, alarmTypeText(t, item)),
                    h('span', { className: 'dsh-maint-secondary' }, valueText(item.thresholdValue, t('common.dash'))),
                    h('span', { className: 'dsh-maint-secondary' }, valueText(item.alarmRegionName, t('common.dash'))))))
                : h('span', { className: 'dsh-maint-secondary' }, t('common.dash'))),
              h('td', null, pushers.length > 0
                ? h('ul', { className: 'dsh-maint-doc-list' }, pushers.map(([order, name, phone], personIndex) => h('li', { key: personIndex },
                    h('span', { className: 'dsh-maint-badge' }, `#${order}`),
                    h('span', null, valueText(name, t('common.dash'))),
                    h('span', { className: 'dsh-maint-secondary' }, valueText(phone, t('common.dash'))))))
                : h('span', { className: 'dsh-maint-secondary' }, t('common.dash'))),
              h('td', null, valueText(record.alarmDeathValue, t('common.dash'))),
              h('td', null, record.isOfflineConfig === 1 ? t('alarms.typeCode.5') : t('common.dash'))))
          })
        }

        const configView = h(React.Fragment, null,
          h('form', {
            className: 'dsh-maint-filter-grid is-six',
            onSubmit: event => { event.preventDefault(); setConfigPage(1); setConfigReload(value => value + 1) },
          },
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-config-level' }, t('alarms.col.level')),
            h('select', {
              id: 'dsh-maint-config-level',
              className: 'dsh-maint-select',
              value: configFilter.alarmLevel,
              onChange: event => { setConfigFilter(previous => ({ ...previous, alarmLevel: event.target.value })); setConfigPage(1) },
            },
            h('option', { value: '' }, t('alarms.levelAll')),
            ...[0, 1, 2].map(value => h('option', { key: value, value: String(value) }, t(`alarms.level.${value}`))))),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-config-type' }, t('alarms.filter.alarmType')),
            h('input', {
              id: 'dsh-maint-config-type',
              className: 'dsh-maint-input',
              value: configFilter.alarmType,
              onChange: event => setConfigFilter(previous => ({ ...previous, alarmType: event.target.value })),
              placeholder: t('alarms.filter.alarmType'),
            })),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-config-region' }, t('alarms.filter.region')),
            h('select', {
              id: 'dsh-maint-config-region',
              className: 'dsh-maint-select',
              value: configFilter.alarmRegionId,
              onChange: event => { setConfigFilter(previous => ({ ...previous, alarmRegionId: event.target.value })); setConfigPage(1) },
            }, ...regionSelectOptions)),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-config-device' }, t('alarms.filter.deviceId')),
            h('input', {
              id: 'dsh-maint-config-device',
              className: 'dsh-maint-input',
              inputMode: 'numeric',
              value: configFilter.deviceId,
              onChange: event => setConfigFilter(previous => ({ ...previous, deviceId: event.target.value })),
            })),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-config-push' }, t('alarms.col.push')),
            h('select', {
              id: 'dsh-maint-config-push',
              className: 'dsh-maint-select',
              value: configFilter.hasPushPerson,
              onChange: event => { setConfigFilter(previous => ({ ...previous, hasPushPerson: event.target.value })); setConfigPage(1) },
            },
            h('option', { value: '' }, t('alarms.pushAll')),
            h('option', { value: '0' }, t('alarms.push.0')),
            h('option', { value: '1' }, t('alarms.push.1')))),
          h('div', { className: 'dsh-maint-filter-actions' },
            h('button', { className: 'dsh-maint-btn dsh-maint-btn-primary', type: 'submit', disabled: configPending }, t('action.search')),
            h('button', { className: 'dsh-maint-btn', type: 'button', onClick: resetConfigFilters, disabled: configPending }, t('action.reset')))),
          configState.error
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 17 }),
                h('div', { className: 'dsh-maint-alert-content' }, configState.error),
                h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => setConfigReload(value => value + 1) }, t('action.retry')))
            : null,
          !configFailed
            ? h('div', { className: 'dsh-maint-table-wrap' },
                h('table', { className: `dsh-maint-table alarms${configState.loading && configState.data ? ' is-busy' : ''}` },
                  h('caption', { className: 'dsh-maint-sr-only' }, t('alarms.tab.configs')),
                  h('thead', null, h('tr', null,
                    h('th', { scope: 'col' }, t('alarms.col.device')),
                    h('th', { scope: 'col' }, t('alarms.col.var')),
                    h('th', { scope: 'col' }, t('alarms.config.thresholds')),
                    h('th', { scope: 'col' }, t('alarms.col.push')),
                    h('th', { scope: 'col' }, t('alarms.col.deathValue')),
                    h('th', { scope: 'col' }, t('alarms.col.offline')))),
                  h('tbody', null, ...configRows)))
            : null,
          !configFailed && configState.data
            ? h(Pager, {
                t,
                label: t('alarms.tab.configs'),
                page: configState.data.current ?? configPage,
                pages: configState.data.pages,
                total: configState.data.total,
                size: configPageSize,
                loading: configState.loading,
                onChange: setConfigPage,
                onSizeChange: (nextSize) => { setConfigPageSize(nextSize); setConfigPage(1) },
              })
            : null)

        const recordRows = []
        if (recordPending && !recordState.data) {
          recordRows.push(h('tr', { key: 'loading' }, h('td', { className: 'dsh-maint-empty', colSpan: 11 }, t('alarms.records.loading'))))
        } else if (alarmRecords.length === 0) {
          recordRows.push(h('tr', { key: 'empty' }, h('td', { className: 'dsh-maint-empty', colSpan: 11 }, t('alarms.records.empty'))))
        } else {
          alarmRecords.forEach((row, index) => {
            const record = row && typeof row === 'object' ? row : {}
            recordRows.push(h('tr', { key: `${valueText(record.id, String(index))}-${index}` },
              h('td', { className: 'dsh-maint-strong' }, valueText(record.deviceName, t('common.dash'))),
              h('td', null,
                h('div', null, valueText(record.varName, t('common.dash'))),
                h('div', { className: 'dsh-maint-mono dsh-maint-secondary' }, valueText(record.varIdentifier, t('common.dash')))),
              h('td', null, alarmTypeText(t, record)),
              h('td', null, h(StatusPill, { tone: record.alarmLevel === 0 ? 'tone-error' : record.alarmLevel === 1 ? 'tone-warn' : 'tone-idle' }, localizedEnum(t, 'alarms.level', record.alarmLevel))),
              h('td', null, valueText(record.alarmRegionName, t('common.dash'))),
              h('td', null, h(StatusPill, { tone: record.alarmStatus === 0 ? 'tone-warn' : 'tone-success' }, localizedEnum(t, 'alarms.status', record.alarmStatus))),
              h('td', { className: 'dsh-maint-secondary dsh-maint-nowrap' }, valueText(record.createTime, t('common.dash'))),
              h('td', null, valueText(record.alarmValue, t('common.dash'))),
              h('td', null, record.isTrue !== undefined && record.isTrue !== null ? localizedEnum(t, 'alarms.true', record.isTrue) : t('common.dash')),
              h('td', { className: 'dsh-maint-mono' }, valueText(record.workOrderId, t('common.dash'))),
              h('td', { className: 'dsh-maint-secondary' }, valueText(record.description, t('common.dash')))))
          })
        }

        const recordView = h(React.Fragment, null,
          h('form', {
            className: 'dsh-maint-filter-grid is-eight',
            onSubmit: event => { event.preventDefault(); setRecordPage(1); setRecordReload(value => value + 1) },
          },
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-record-device' }, t('alarms.filter.deviceName')),
            h('input', {
              id: 'dsh-maint-record-device',
              className: 'dsh-maint-input',
              value: recordFilter.deviceName,
              onChange: event => setRecordFilter(previous => ({ ...previous, deviceName: event.target.value })),
              placeholder: t('alarms.filter.deviceName'),
            })),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-record-status' }, t('alarms.col.status')),
            h('select', {
              id: 'dsh-maint-record-status',
              className: 'dsh-maint-select',
              value: recordFilter.alarmStatus,
              onChange: event => { setRecordFilter(previous => ({ ...previous, alarmStatus: event.target.value })); setRecordPage(1) },
            },
            h('option', { value: '' }, t('alarms.statusAll')),
            h('option', { value: '0' }, t('alarms.status.0')),
            h('option', { value: '1' }, t('alarms.status.1')))),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-record-level' }, t('alarms.col.level')),
            h('select', {
              id: 'dsh-maint-record-level',
              className: 'dsh-maint-select',
              value: recordFilter.alarmLevel,
              onChange: event => { setRecordFilter(previous => ({ ...previous, alarmLevel: event.target.value })); setRecordPage(1) },
            },
            h('option', { value: '' }, t('alarms.levelAll')),
            ...[0, 1, 2, 3].map(value => h('option', { key: value, value: String(value) }, t(`alarms.level.${value}`))))),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-record-type' }, t('alarms.filter.alarmType')),
            h('input', {
              id: 'dsh-maint-record-type',
              className: 'dsh-maint-input',
              value: recordFilter.alarmType,
              onChange: event => setRecordFilter(previous => ({ ...previous, alarmType: event.target.value })),
              placeholder: t('alarms.filter.alarmType'),
            })),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-record-region' }, t('alarms.filter.region')),
            h('select', {
              id: 'dsh-maint-record-region',
              className: 'dsh-maint-select',
              value: recordFilter.alarmRegionId,
              onChange: event => { setRecordFilter(previous => ({ ...previous, alarmRegionId: event.target.value })); setRecordPage(1) },
            }, ...regionSelectOptions)),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-record-start' }, t('common.startDate')),
            h('input', {
              id: 'dsh-maint-record-start',
              className: 'dsh-maint-input',
              type: 'date',
              value: recordFilter.startTime,
              onChange: event => setRecordFilter(previous => ({ ...previous, startTime: event.target.value })),
            })),
          h('div', { className: 'dsh-maint-field' },
            h('label', { htmlFor: 'dsh-maint-record-end' }, t('common.endDate')),
            h('input', {
              id: 'dsh-maint-record-end',
              className: 'dsh-maint-input',
              type: 'date',
              value: recordFilter.endTime,
              onChange: event => setRecordFilter(previous => ({ ...previous, endTime: event.target.value })),
            })),
          h('div', { className: 'dsh-maint-filter-actions' },
            h('button', { className: 'dsh-maint-btn dsh-maint-btn-primary', type: 'submit', disabled: recordPending }, t('action.search')),
            h('button', { className: 'dsh-maint-btn', type: 'button', onClick: resetRecordFilters, disabled: recordPending }, t('action.reset')))),
          recordState.error
            ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                h(IconAlert, { size: 17 }),
                h('div', { className: 'dsh-maint-alert-content' }, recordState.error),
                h('button', { className: 'dsh-maint-btn', type: 'button', onClick: () => setRecordReload(value => value + 1) }, t('action.retry')))
            : null,
          !recordFailed
            ? h('div', { className: 'dsh-maint-table-wrap' },
                h('table', { className: `dsh-maint-table alarms${recordState.loading && recordState.data ? ' is-busy' : ''}` },
                  h('caption', { className: 'dsh-maint-sr-only' }, t('alarms.tab.records')),
                  h('thead', null, h('tr', null,
                    h('th', { scope: 'col' }, t('alarms.col.device')),
                    h('th', { scope: 'col' }, t('alarms.col.var')),
                    h('th', { scope: 'col' }, t('alarms.col.type')),
                    h('th', { scope: 'col' }, t('alarms.col.level')),
                    h('th', { scope: 'col' }, t('alarms.col.region')),
                    h('th', { scope: 'col' }, t('alarms.col.status')),
                    h('th', { scope: 'col' }, t('alarms.col.time')),
                    h('th', { scope: 'col' }, t('alarms.col.value')),
                    h('th', { scope: 'col' }, t('alarms.col.true')),
                    h('th', { scope: 'col' }, t('alarms.col.workOrder')),
                    h('th', { scope: 'col' }, t('alarms.col.description')))),
                  h('tbody', null, ...recordRows)))
            : null,
          !recordFailed && recordState.data
            ? h(Pager, {
                t,
                label: t('alarms.tab.records'),
                page: recordState.data.current ?? recordPage,
                pages: recordState.data.pages,
                total: recordState.data.total,
                size: recordPageSize,
                loading: recordState.loading,
                onChange: setRecordPage,
                onSizeChange: (nextSize) => { setRecordPageSize(nextSize); setRecordPage(1) },
              })
            : null)

        const alarmsCard = h('section', {
          className: 'dsh-maint-card',
          'aria-labelledby': 'dsh-maint-alarms-title',
          'data-testid': 'maintenance-alarms',
        },
        h('div', { className: 'dsh-maint-card-head' },
          h('div', null,
            h('h2', { id: 'dsh-maint-alarms-title' }, t('alarms.title')),
            h('p', { className: 'dsh-maint-muted' }, t('alarms.subtitle')))),
        h('p', { className: 'dsh-maint-muted', style: { margin: 0 } }, t('alarms.note')),
        regionError
          ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
              h(IconAlert, { size: 17 }),
              h('div', { className: 'dsh-maint-alert-content' }, regionError))
          : null,
        h('div', { className: 'dsh-maint-tabs', role: 'tablist', 'aria-label': t('alarms.title') },
          h('button', {
            className: `dsh-maint-tab${alarmTab === 'configs' ? ' is-active' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': alarmTab === 'configs',
            onClick: () => setAlarmTab('configs'),
          }, t('alarms.tab.configs')),
          h('button', {
            className: `dsh-maint-tab${alarmTab === 'records' ? ' is-active' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': alarmTab === 'records',
            onClick: () => setAlarmTab('records'),
          }, t('alarms.tab.records'))),
        alarmTab === 'configs' ? configView : recordView)

        const alarmStatsCard = h('section', {
          className: 'dsh-maint-card',
          'aria-labelledby': 'dsh-maint-alarm-stats-title',
          'data-testid': 'maintenance-alarm-stats',
        },
        h('div', { className: 'dsh-maint-card-head' },
          h('div', null,
            h('h2', { id: 'dsh-maint-alarm-stats-title' }, t('alarms.statsTitle')),
            h('p', { className: 'dsh-maint-muted' }, t('alarms.statsSubtitle')))),
        h('form', {
          className: 'dsh-maint-filter-grid is-three',
          onSubmit: event => { event.preventDefault(); refreshTrend() },
        },
        h('div', { className: 'dsh-maint-field' },
          h('label', { htmlFor: 'dsh-maint-alarm-start' }, t('alarms.filter.start')),
          h('input', {
            id: 'dsh-maint-alarm-start',
            className: 'dsh-maint-input',
            value: trendDraft.start,
            onChange: event => setTrendDraft(previous => ({ ...previous, start: event.target.value })),
            placeholder: t('alarms.filter.timePlaceholder'),
          })),
        h('div', { className: 'dsh-maint-field' },
          h('label', { htmlFor: 'dsh-maint-alarm-end' }, t('alarms.filter.end')),
          h('input', {
            id: 'dsh-maint-alarm-end',
            className: 'dsh-maint-input',
            value: trendDraft.end,
            onChange: event => setTrendDraft(previous => ({ ...previous, end: event.target.value })),
            placeholder: t('alarms.filter.timePlaceholder'),
          })),
        h('div', { className: 'dsh-maint-filter-actions' },
          h('button', { className: 'dsh-maint-btn dsh-maint-btn-primary', type: 'submit' }, t('action.search')),
          h('button', { className: 'dsh-maint-btn', type: 'button', onClick: resetTrend }, t('action.reset')))),
        h('div', { className: 'dsh-maint-stats-grid' },
          h(SimpleBars, { t, title: t('alarms.trendTitle'), state: trendState, kind: 'trend' }),
          h(SimpleBars, { t, title: t('alarms.typeTopTitle'), state: typeTopState, kind: 'type' }),
          h(SimpleBars, { t, title: t('alarms.deviceTopTitle'), state: deviceTopState, kind: 'device' })))

        const orderDetailModal = orderDetail
          ? h(Modal, {
              title: `${t('workorders.detailTitle')}${orderDetail.id ? ` · ${orderDetail.id}` : ''}`,
              onClose: () => setOrderDetail(null),
              t,
            },
            h('div', { className: 'dsh-maint-actions' },
              h('button', {
                className: 'dsh-maint-btn',
                type: 'button',
                disabled: orderDetail.loading,
                onClick: () => {
                  if (typeof props.addToConversation !== 'function') return
                  const record = orderDetail.detail ? workOrderStore.resolve(orderDetail.detail) : { id: orderDetail.id }
                  props.addToConversation(formatWorkOrderPrompt(record, t), record)
                },
              }, t('action.addToConversation'))),
            orderDetail.loading
              ? h('p', { className: 'dsh-maint-muted' }, t('workorders.loadingDetail'))
              : null,
            h(WorkOrderDetailContent, {
              t,
              detail: orderDetail.detail ? workOrderStore.resolve(orderDetail.detail) : null,
              detailError: orderDetail.detailError,
              dealProcess: orderDetail.dealProcess,
              dealError: orderDetail.dealError,
              process: orderDetail.process,
              processError: orderDetail.processError,
              mounts: orderDetail.mounts,
              mountsError: orderDetail.mountsError,
            }))
          : null
        const orderActionDialog = orderDialog
          ? h(WorkOrderActionDialog, {
              t,
              dialog: orderDialog,
              busy: workOrderStore.isLocked(orderDialog.id),
              onClose: () => { setOrderDialog(null); setOrderDialogError(null) },
              onConfirm: payload => { void runPanelWorkOrderAction(payload) },
              error: orderDialogError,
            })
          : null

        const planDetailModal = planDetail
          ? h(Modal, {
              title: `${t('plans.detailTitle')}${planDetail.id ? ` · ${planDetail.id}` : ''}`,
              onClose: () => setPlanDetail(null),
              t,
            },
            planDetail.loading
              ? h('p', { className: 'dsh-maint-muted' }, t('plans.loadingDetail'))
              : planDetail.error
                ? h('div', { className: 'dsh-maint-alert error', role: 'alert' },
                    h(IconAlert, { size: 16 }),
                    h('div', { className: 'dsh-maint-alert-content' }, planDetail.error))
                : h('div', { className: 'dsh-maint-kv-grid', 'data-testid': 'maintenance-plan-detail' }, ...[
                    [t('plans.detail.principal'), planDetail.data?.principal],
                    [t('plans.detail.triggerType'), localizedEnum(t, 'plans.trigger', planDetail.data?.triggerType)],
                    [t('plans.detail.urgency'), localizedEnum(t, 'plans.urgency', planDetail.data?.urgencyDegree)],
                    [t('plans.detail.triggerPeriod'), localizedEnum(t, 'plans.period', planDetail.data?.triggerPeriod)],
                    [t('plans.detail.startTime'), planDetail.data?.startTime],
                    [t('plans.detail.endTime'), planDetail.data?.endTime],
                    [t('plans.detail.firstTime'), planDetail.data?.firstTime],
                    [t('plans.detail.varName'), planDetail.data?.varName],
                    [t('plans.detail.triggerInterval'), planDetail.data?.triggerInterval !== undefined && planDetail.data?.triggerInterval !== null
                      ? `${valueText(planDetail.data.triggerInterval, t('common.dash'))} ${localizedEnum(t, 'plans.unit', planDetail.data?.triggerIntervalUnit)}`
                      : undefined],
                    [t('plans.detail.advanceNotice'), planDetail.data?.advanceNoticeTimeUnit !== undefined && planDetail.data?.advanceNoticeTimeUnit !== null
                      ? localizedEnum(t, 'plans.unit', planDetail.data.advanceNoticeTimeUnit)
                      : undefined],
                    [t('plans.detail.alarmName'), planDetail.data?.alarmName],
                    [t('plans.detail.description'), planDetail.data?.description],
                  ].map(([label, value], index) => h('div', { className: 'dsh-maint-kv', key: index },
                    h('span', null, label),
                    h('span', null, valueText(value, t('common.dash')))))))
          : null

        const moduleTabs = h('nav', {
          className: 'dsh-maint-module-tabs',
          role: 'tablist',
          'aria-label': t('module.navAria'),
          'data-testid': 'maintenance-module-tabs',
        },
        [
          ['overview', 'module.overview'],
          ['devices', 'module.devices'],
          ['workorders', 'module.workorders'],
          ['alarms', 'module.alarms'],
          ['alarmStats', 'module.alarmStats'],
          ['config', 'module.config'],
        ].map(([key, label]) => h('button', {
          key,
          className: `dsh-maint-module-tab${activeModule === key ? ' is-active' : ''}`,
          type: 'button',
          role: 'tab',
          'aria-selected': activeModule === key,
          'data-testid': `maintenance-module-${key}`,
          onClick: () => setActiveModule(key),
        }, t(label))))

        let moduleContent
        if (activeModule === 'devices') {
          moduleContent = devicesCard
        } else if (activeModule === 'workorders') {
          moduleContent = h(React.Fragment, null, ordersCard, plansCard)
        } else if (activeModule === 'alarms') {
          moduleContent = alarmsCard
        } else if (activeModule === 'alarmStats') {
          moduleContent = alarmStatsCard
        } else if (activeModule === 'config') {
          moduleContent = connectionCard
        } else {
          moduleContent = h(React.Fragment, null, overview, notificationSection)
        }

        dashboard = h(React.Fragment, null,
          moduleTabs,
          h('div', { className: 'dsh-maint-module-panel', 'data-module': activeModule }, moduleContent),
          orderDetailModal,
          orderActionDialog,
          planDetailModal)
      }

      return h('section', { className: 'dsh-maint-page', 'aria-label': t('page.title'), 'data-testid': 'maintenance-platform-page' },
        styles,
        h('div', { className: 'dsh-maint-scroll' },
          h('div', { className: 'dsh-maint-content' },
            header,
            h(Notice, { notice, t }),
            authenticated ? dashboard : h(React.Fragment, null, connectionCard, gate),
            h('p', { className: 'dsh-maint-footer' }, t('footer.readonly')))))
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'maintenance-platform: dictionaries')
        const openPanel = () => { ctx.layout.selectPanel(PANEL_ID) }
        const currentSessionId = () => {
          try {
            const uiSession = typeof ctx.get === 'function' ? ctx.get('uiSession') : undefined
            const snapshot = uiSession?.adapter?.current?.getSnapshot?.()
            return snapshot && typeof snapshot.key === 'string' ? snapshot.key : undefined
          } catch (_sessionError) {
            return undefined
          }
        }
        const prefillCurrentSession = (sessionId, prompt) => {
          if (sessionId === undefined || typeof ctx.get !== 'function') return false
          const conversation = ctx.get('conversation')
          const sessions = ctx.get('sessions')
          if (!conversation || typeof conversation.input?.requestDraftInitialization !== 'function') return false
          if (!sessions || typeof sessions.binding !== 'function') return false
          const binding = sessions.binding(sessionId)
          if (!binding) return false
          return conversation.input.requestDraftInitialization(binding, { prompt, whenDraftExists: 'append' }) === 'applied'
        }
        const addToConversation = (prompt, record) => {
          const sessionId = currentSessionId()
          if (record && record.id !== undefined && record.id !== null && record.id !== '' && sessionId !== undefined) {
            workOrderStore.selectForSession(sessionId, record.id)
          }
          try {
            if (prefillCurrentSession(sessionId, prompt)) return
          } catch (_prefillError) {
            // Fall back to the workspace-compatible draft prefill below.
          }
          ctx.uiWorkspace.startSession(undefined, { prompt, whenDraftExists: 'append' })
        }
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ addToConversation }),
        }, MaintenancePanel))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          locale: NS,
          label: () => ctx.locale.bind(NS)('nav.title'),
        }, PanelIcon))
        ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
          name: 'conversation.chat.turnTail',
          id: 'ops-maintenance-workorders',
          order: 40,
          locale: NS,
          inject: () => ({ openPanel, addToConversation }),
        }, WorkOrderTurnTailCards))
        for (const key of WORKORDER_TOOLVIEW_KEYS) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key,
            locale: NS,
            inject: () => ({ openPanel, addToConversation }),
          }, WorkOrderToolView))
        }
      },
    }
  },
})

import { API_PREFIX, WORKORDER_ACTION_PATH, createApiHandler, createWorkOrderActionHandler } from './src/routes.js'
import { MaintenanceService } from './src/service.js'
import { createMaintenancePlatformService } from './src/platform-service.js'
import { createToolDefinitions } from './src/tools.js'

export const inject = ['tools', 'credentials', 'webServer']

export async function apply(ctx) {
  // Keep the original runtime smoke-test tool.
  ctx.effect(() => ctx.tools.register({
    name: 'ping',
    description: 'Return "pong". Takes no arguments and has no side effects.',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    host: 'independent',
    isConcurrencySafe: () => true,
    presentCall: () => ({ card: 'generic', title: 'Ping', kind: 'read' }),
    async execute() {
      return 'pong'
    },
  }))

  const service = new MaintenanceService(ctx)
  await service.init()

  ctx.provide('maintenancePlatform', createMaintenancePlatformService(service))

  for (const tool of createToolDefinitions(service)) {
    ctx.effect(() => ctx.tools.register(tool))
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    auth: 'required',
    handler: createApiHandler(service),
  }))

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: WORKORDER_ACTION_PATH,
    auth: 'required',
    handler: createWorkOrderActionHandler(service),
  }))
}

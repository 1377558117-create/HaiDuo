import cors from '@fastify/cors'
import {
  adminOperationsResponseSchema,
  distributionPolicyResponseSchema,
  healthResponseSchema,
  homeCatalogResponseSchema
} from '@haiduo/contracts'
import { DRAFT_DISTRIBUTION_POLICY } from '@haiduo/domain'
import Fastify, { type FastifyInstance } from 'fastify'

import { adminOperationsFixture } from './admin-operations-fixture.js'
import { registerCatalogRoutes } from './catalog/routes.js'
import { homeCatalogFixture } from './catalog-fixture.js'
import { createInventoryDatabase, type InventoryDatabase } from './inventory/database.js'
import { registerInventoryRoutes } from './inventory/routes.js'

export interface BuildAppOptions {
  readonly logger?: boolean
  readonly corsOrigin?: string | false
  readonly inventoryDataDirectory?: string
  readonly inventoryDatabase?: InventoryDatabase
  readonly shouldSimulateLedgerFailure?: () => boolean
  readonly shouldSimulateImportFailure?: () => boolean
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: options.logger ?? false })
  const ownsInventoryDatabase = options.inventoryDatabase === undefined
  const inventoryDatabase =
    options.inventoryDatabase ??
    (await createInventoryDatabase(options.inventoryDataDirectory ?? 'memory://'))

  void app.register(cors, {
    origin: options.corsOrigin ?? false,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']
  })
  void app.register(registerInventoryRoutes, {
    database: inventoryDatabase,
    shouldSimulateLedgerFailure: options.shouldSimulateLedgerFailure
  })
  void app.register(registerCatalogRoutes, {
    database: inventoryDatabase,
    shouldSimulateImportFailure: options.shouldSimulateImportFailure
  })

  if (ownsInventoryDatabase) {
    app.addHook('onClose', async () => {
      await inventoryDatabase.close()
    })
  }

  app.get('/health', async () =>
    healthResponseSchema.parse({
      status: 'ok',
      service: 'haiduo-api',
      version: '0.1.0',
      timestamp: new Date().toISOString()
    })
  )

  app.get('/v1/catalog/home', async () => homeCatalogResponseSchema.parse(homeCatalogFixture))

  app.get('/v1/admin/operations', async () =>
    adminOperationsResponseSchema.parse(adminOperationsFixture)
  )

  app.get('/v1/distribution/policy', async () =>
    distributionPolicyResponseSchema.parse({
      status: 'draft',
      ...DRAFT_DISTRIBUTION_POLICY
    })
  )

  return app
}

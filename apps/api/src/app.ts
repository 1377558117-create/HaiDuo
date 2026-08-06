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
import { homeCatalogFixture } from './catalog-fixture.js'

export interface BuildAppOptions {
  readonly logger?: boolean
  readonly corsOrigin?: string | false
}

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false })

  void app.register(cors, { origin: options.corsOrigin ?? false })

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

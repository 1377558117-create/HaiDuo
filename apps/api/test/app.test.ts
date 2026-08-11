import {
  adminOperationsResponseSchema,
  distributionPolicyResponseSchema,
  healthResponseSchema,
  homeCatalogResponseSchema
} from '@haiduo/contracts'
import { afterAll, describe, expect, it } from 'vitest'

import { buildApp } from '../src/app.js'

const adminOrigin = 'http://127.0.0.1:5173'
const app = await buildApp({ corsOrigin: adminOrigin })

afterAll(async () => {
  await app.close()
})

describe('API contract smoke tests', () => {
  it('serves a contract-valid health response', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' })

    expect(response.statusCode).toBe(200)
    expect(healthResponseSchema.parse(response.json()).status).toBe('ok')
  })

  it('serves the first catalog vertical slice', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/catalog/home' })
    const payload = homeCatalogResponseSchema.parse(response.json())

    expect(response.statusCode).toBe(200)
    expect(payload.categories).toContain('牛肉')
    expect(payload.categoryTree.find((category) => category.name === '牛肉')?.children).toContain(
      '进口牛排'
    )
    expect(payload.products).toHaveLength(5)
  })

  it('exposes the distribution policy as draft configuration', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/distribution/policy' })
    const policy = distributionPolicyResponseSchema.parse(response.json())

    expect(policy.status).toBe('draft')
    expect(policy.minimumWithdrawalFen).toBe(10_000)
  })

  it('serves contract-valid admin operations data', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/admin/operations' })
    const payload = adminOperationsResponseSchema.parse(response.json())

    expect(response.statusCode).toBe(200)
    expect(payload.products.length).toBeGreaterThanOrEqual(5)
    expect(payload.orders.some((order) => order.status === 'pending_shipment')).toBe(true)
    expect(payload.policy.firstTierDirectBps).toBe(1_200)
  })

  it('allows the configured admin origin and no wildcard origin', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/health',
      headers: {
        origin: adminOrigin,
        'access-control-request-method': 'GET'
      }
    })

    expect(response.headers['access-control-allow-origin']).toBe(adminOrigin)
  })

  it('allows product write methods from the configured admin origin', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/v1/admin/products/prod-rice',
      headers: {
        origin: adminOrigin,
        'access-control-request-method': 'PUT',
        'access-control-request-headers': 'content-type'
      }
    })

    expect(response.statusCode).toBe(204)
    expect(response.headers['access-control-allow-methods']).toContain('PUT')
  })
})

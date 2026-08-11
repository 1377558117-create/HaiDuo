import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  inventoryAdjustmentResponseSchema,
  inventoryApiErrorSchema,
  inventoryLedgerResponseSchema,
  inventorySkuListResponseSchema,
  inventorySkuResponseSchema
} from '@haiduo/contracts'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { buildApp } from '../src/app.js'
import { createInventoryDatabase, resetInventoryDatabase } from '../src/inventory/database.js'

const database = await createInventoryDatabase()
let simulateLedgerFailure = false
const app = await buildApp({
  inventoryDatabase: database,
  shouldSimulateLedgerFailure: () => simulateLedgerFailure
})

beforeEach(async () => {
  simulateLedgerFailure = false
  await resetInventoryDatabase(database)
})

afterAll(async () => {
  await app.close()
  await database.close()
})

function adjustmentRequest(
  skuId: string,
  idempotencyKey: string,
  overrides: Record<string, unknown> = {}
) {
  return app.inject({
    method: 'POST',
    url: `/v1/admin/skus/${skuId}/inventory-adjustments`,
    headers: { 'idempotency-key': idempotencyKey },
    payload: {
      locationId: 'default',
      delta: 3,
      reasonCode: 'purchase_in',
      note: '采购入库',
      expectedVersion: 0,
      ...overrides
    }
  })
}

describe('catalog and inventory API', () => {
  it('returns separated SKU lifecycle and computed availability', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/admin/skus' })
    const payload = inventorySkuListResponseSchema.parse(response.json())

    expect(response.statusCode).toBe(200)
    expect(payload.data).toHaveLength(5)
    expect(payload.data.find((item) => item.id === 'sku-litchi')).toMatchObject({
      skuStatus: 'on_sale',
      availability: 'sold_out',
      availableQuantity: 0,
      sellable: false
    })
    expect(payload.data.find((item) => item.id === 'sku-salmon')).toMatchObject({
      skuStatus: 'off_sale',
      availability: 'in_stock',
      sellable: false
    })
  })

  it('filters by search, lifecycle status and availability', async () => {
    const search = await app.inject({ method: 'GET', url: '/v1/admin/skus?query=M9-EYE' })
    const offSale = await app.inject({ method: 'GET', url: '/v1/admin/skus?status=off_sale' })
    const soldOut = await app.inject({
      method: 'GET',
      url: '/v1/admin/skus?availability=sold_out'
    })

    expect(inventorySkuListResponseSchema.parse(search.json()).data.map((item) => item.id)).toEqual(
      ['sku-m9-eye']
    )
    expect(
      inventorySkuListResponseSchema.parse(offSale.json()).data.map((item) => item.id)
    ).toEqual(['sku-salmon'])
    expect(
      inventorySkuListResponseSchema.parse(soldOut.json()).data.map((item) => item.id)
    ).toEqual(['sku-litchi'])
  })

  it('updates the level and appends an immutable ledger entry in one request', async () => {
    const response = await adjustmentRequest('sku-m9-eye', 'inventory-add-0001')
    const result = inventoryAdjustmentResponseSchema.parse(response.json()).data

    expect(response.statusCode).toBe(201)
    expect(result).toMatchObject({
      stockedQuantity: 13,
      reservedQuantity: 2,
      availableQuantity: 11,
      version: 1,
      replayed: false
    })

    const levelResponse = await app.inject({
      method: 'GET',
      url: '/v1/admin/skus/sku-m9-eye/inventory'
    })
    const ledgerResponse = await app.inject({
      method: 'GET',
      url: '/v1/admin/skus/sku-m9-eye/inventory-ledger'
    })
    expect(inventorySkuResponseSchema.parse(levelResponse.json()).data.stockedQuantity).toBe(13)
    expect(inventoryLedgerResponseSchema.parse(ledgerResponse.json()).data[0]).toMatchObject({
      beforeQuantity: 10,
      afterQuantity: 13,
      delta: 3,
      reasonCode: 'purchase_in'
    })
  })

  it('rejects an outbound adjustment below reserved stock', async () => {
    const response = await adjustmentRequest('sku-m9-eye', 'inventory-out-0001', {
      delta: -9,
      reasonCode: 'damage_out'
    })
    const payload = inventoryApiErrorSchema.parse(response.json())

    expect(response.statusCode).toBe(422)
    expect(payload.error.code).toBe('INVENTORY_BELOW_RESERVED')
  })

  it.each([
    [{ delta: 0 }, 'INVALID_INVENTORY_REQUEST'],
    [{ delta: 1.5 }, 'INVALID_INVENTORY_REQUEST'],
    [{ reasonCode: 'other', note: '' }, 'INVALID_INVENTORY_REQUEST']
  ])('rejects invalid adjustment payload %#', async (overrides, expectedCode) => {
    const response = await adjustmentRequest('sku-m9-eye', 'invalid-request-key', overrides)
    expect(response.statusCode).toBe(400)
    expect(inventoryApiErrorSchema.parse(response.json()).error.code).toBe(expectedCode)
  })

  it('distinguishes a missing SKU from a missing inventory level', async () => {
    await database.query(
      `
      INSERT INTO skus (id, product_id, code, specification, price_fen, status)
      VALUES ('sku-without-level', 'prod-m9-beef', 'NO-LEVEL-001', '未建库存', 100, 'draft')
      `
    )

    const missingSku = await adjustmentRequest('missing-sku', 'missing-sku-key-01')
    const missingLevel = await adjustmentRequest('sku-without-level', 'missing-level-key-01')

    expect(missingSku.statusCode).toBe(404)
    expect(inventoryApiErrorSchema.parse(missingSku.json()).error.code).toBe('SKU_NOT_FOUND')
    expect(missingLevel.statusCode).toBe(404)
    expect(inventoryApiErrorSchema.parse(missingLevel.json()).error.code).toBe(
      'INVENTORY_LEVEL_NOT_FOUND'
    )
  })

  it('detects an optimistic version conflict', async () => {
    await adjustmentRequest('sku-m9-eye', 'version-first-0001')
    const stale = await adjustmentRequest('sku-m9-eye', 'version-stale-0001')

    expect(stale.statusCode).toBe(409)
    expect(inventoryApiErrorSchema.parse(stale.json()).error.code).toBe(
      'INVENTORY_VERSION_CONFLICT'
    )
  })

  it('replays the same idempotent adjustment without double counting', async () => {
    const first = await adjustmentRequest('sku-m9-eye', 'same-request-0001')
    const replay = await adjustmentRequest('sku-m9-eye', 'same-request-0001')
    const ledger = await app.inject({
      method: 'GET',
      url: '/v1/admin/skus/sku-m9-eye/inventory-ledger'
    })

    expect(first.statusCode).toBe(201)
    expect(replay.statusCode).toBe(200)
    expect(inventoryAdjustmentResponseSchema.parse(replay.json()).data.replayed).toBe(true)
    expect(inventoryLedgerResponseSchema.parse(ledger.json()).data).toHaveLength(1)
  })

  it('rejects reuse of an idempotency key with a different request body', async () => {
    await adjustmentRequest('sku-m9-eye', 'reuse-request-0001')
    const response = await adjustmentRequest('sku-m9-eye', 'reuse-request-0001', { delta: 4 })

    expect(response.statusCode).toBe(409)
    expect(inventoryApiErrorSchema.parse(response.json()).error.code).toBe('IDEMPOTENCY_KEY_REUSED')
  })

  it('allows inventory corrections for an off-sale SKU', async () => {
    const response = await adjustmentRequest('sku-salmon', 'off-sale-stock-0001', {
      delta: 2,
      note: '盘点修正'
    })

    expect(response.statusCode).toBe(201)
    expect(inventoryAdjustmentResponseSchema.parse(response.json()).data.stockedQuantity).toBe(10)
  })

  it('rolls back the level when the ledger write fails and permits a safe retry', async () => {
    simulateLedgerFailure = true
    const failed = await adjustmentRequest('sku-m9-eye', 'rollback-request-0001')
    expect(failed.statusCode).toBe(500)

    const unchanged = await app.inject({
      method: 'GET',
      url: '/v1/admin/skus/sku-m9-eye/inventory'
    })
    const emptyLedger = await app.inject({
      method: 'GET',
      url: '/v1/admin/skus/sku-m9-eye/inventory-ledger'
    })
    expect(inventorySkuResponseSchema.parse(unchanged.json()).data).toMatchObject({
      stockedQuantity: 10,
      version: 0
    })
    expect(inventoryLedgerResponseSchema.parse(emptyLedger.json()).data).toHaveLength(0)

    simulateLedgerFailure = false
    const retry = await adjustmentRequest('sku-m9-eye', 'rollback-request-0001')
    expect(retry.statusCode).toBe(201)
    expect(inventoryAdjustmentResponseSchema.parse(retry.json()).data.stockedQuantity).toBe(13)
  })

  it('persists inventory changes after closing and reopening a file database', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'haiduo-inventory-'))
    try {
      const firstDatabase = await createInventoryDatabase(directory)
      const firstApp = await buildApp({ inventoryDatabase: firstDatabase })
      const response = await firstApp.inject({
        method: 'POST',
        url: '/v1/admin/skus/sku-rice/inventory-adjustments',
        headers: { 'idempotency-key': 'persistent-request-0001' },
        payload: {
          locationId: 'default',
          delta: 5,
          reasonCode: 'purchase_in',
          note: '到货入库',
          expectedVersion: 0
        }
      })
      expect(response.statusCode).toBe(201)
      await firstApp.close()
      await firstDatabase.close()

      const reopenedDatabase = await createInventoryDatabase(directory)
      const reopenedApp = await buildApp({ inventoryDatabase: reopenedDatabase })
      const persisted = await reopenedApp.inject({
        method: 'GET',
        url: '/v1/admin/skus/sku-rice/inventory'
      })
      expect(inventorySkuResponseSchema.parse(persisted.json()).data).toMatchObject({
        stockedQuantity: 41,
        version: 1
      })
      await reopenedApp.close()
      await reopenedDatabase.close()
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  }, 20_000)
})

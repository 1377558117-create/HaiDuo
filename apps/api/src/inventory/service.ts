import { createHash, randomUUID } from 'node:crypto'

import type { Results, Transaction } from '@electric-sql/pglite'
import type {
  InventoryAdjustmentBody,
  InventoryAdjustmentResult,
  InventoryLedgerEntry,
  InventoryLifecycleStatus,
  InventoryReasonCode,
  InventorySku,
  InventorySkuListQuery
} from '@haiduo/contracts'

import type { InventoryDatabase } from './database.js'
import { InventoryDomainError } from './errors.js'

interface SkuRow {
  id: string
  code: string
  specification: string
  product_id: string
  product_name: string
  category: string
  image_tone: InventorySku['imageTone']
  product_status: InventoryLifecycleStatus
  product_version: number
  sku_status: InventoryLifecycleStatus
  price_fen: number
  location_id: string
  stocked_quantity: number
  reserved_quantity: number
  available_quantity: number
  version: number
  availability: InventorySku['availability']
  sellable: boolean
  updated_at: string | Date
}

interface InventoryLevelRow {
  sku_id: string
  location_id: string
  stocked_quantity: number
  reserved_quantity: number
  version: number
}

interface LedgerRow {
  id: string
  sku_id: string
  location_id: string
  delta: number
  before_quantity: number
  after_quantity: number
  reserved_quantity: number
  reason_code: InventoryReasonCode
  note: string
  operator_id: string
  idempotency_key: string
  request_hash: string
  level_version: number
  created_at: string | Date
}

export interface InventoryAdjustmentCommand {
  readonly skuId: string
  readonly idempotencyKey: string
  readonly body: InventoryAdjustmentBody
  readonly operatorId: string
}

export interface InventoryServiceOptions {
  readonly shouldSimulateLedgerFailure?: () => boolean
}

const skuSelect = `
SELECT
  s.id,
  s.code,
  s.specification,
  s.product_id,
  p.name AS product_name,
  p.category,
  p.image_tone,
  p.status AS product_status,
  p.version AS product_version,
  s.status AS sku_status,
  s.price_fen,
  il.location_id,
  il.stocked_quantity,
  il.reserved_quantity,
  il.stocked_quantity - il.reserved_quantity AS available_quantity,
  il.version,
  il.updated_at,
  CASE
    WHEN il.stocked_quantity - il.reserved_quantity > 0 THEN 'in_stock'
    ELSE 'sold_out'
  END AS availability,
  (
    p.status = 'on_sale'
    AND s.status = 'on_sale'
    AND il.stocked_quantity - il.reserved_quantity > 0
  ) AS sellable
FROM skus s
JOIN products p ON p.id = s.product_id
JOIN inventory_levels il ON il.sku_id = s.id
`

function toIsoTimestamp(value: string | Date) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function mapSku(row: SkuRow): InventorySku {
  return {
    id: row.id,
    code: row.code,
    specification: row.specification,
    productId: row.product_id,
    productName: row.product_name,
    category: row.category,
    imageTone: row.image_tone,
    productStatus: row.product_status,
    productVersion: row.product_version,
    skuStatus: row.sku_status,
    priceFen: row.price_fen,
    locationId: row.location_id,
    stockedQuantity: row.stocked_quantity,
    reservedQuantity: row.reserved_quantity,
    availableQuantity: row.available_quantity,
    version: row.version,
    availability: row.availability,
    sellable: row.sellable,
    updatedAt: toIsoTimestamp(row.updated_at)
  }
}

function mapLedger(row: LedgerRow): InventoryLedgerEntry {
  return {
    id: row.id,
    skuId: row.sku_id,
    locationId: row.location_id,
    delta: row.delta,
    beforeQuantity: row.before_quantity,
    afterQuantity: row.after_quantity,
    reasonCode: row.reason_code,
    note: row.note,
    operatorId: row.operator_id,
    idempotencyKey: row.idempotency_key,
    levelVersion: row.level_version,
    createdAt: toIsoTimestamp(row.created_at)
  }
}

function adjustmentHash(command: InventoryAdjustmentCommand) {
  return createHash('sha256')
    .update(
      JSON.stringify({
        skuId: command.skuId,
        locationId: command.body.locationId,
        delta: command.body.delta,
        reasonCode: command.body.reasonCode,
        note: command.body.note,
        expectedVersion: command.body.expectedVersion
      })
    )
    .digest('hex')
}

function replayedAdjustment(row: LedgerRow): InventoryAdjustmentResult {
  return {
    adjustmentId: row.id,
    skuId: row.sku_id,
    locationId: row.location_id,
    delta: row.delta,
    stockedQuantity: row.after_quantity,
    reservedQuantity: row.reserved_quantity,
    availableQuantity: row.after_quantity - row.reserved_quantity,
    version: row.level_version,
    reasonCode: row.reason_code,
    adjustedAt: toIsoTimestamp(row.created_at),
    replayed: true
  }
}

export function createInventoryService(
  database: InventoryDatabase,
  options: InventoryServiceOptions = {}
) {
  async function listSkus(filters: InventorySkuListQuery = {}) {
    const conditions: string[] = []
    const parameters: unknown[] = []

    if (filters.query) {
      parameters.push(`%${filters.query.toLowerCase()}%`)
      const parameter = `$${parameters.length}`
      conditions.push(
        `(lower(p.name) LIKE ${parameter} OR lower(s.code) LIKE ${parameter} OR lower(p.category) LIKE ${parameter})`
      )
    }

    if (filters.status) {
      parameters.push(filters.status)
      conditions.push(`s.status = $${parameters.length}`)
    }

    if (filters.availability) {
      conditions.push(
        filters.availability === 'in_stock'
          ? '(il.stocked_quantity - il.reserved_quantity) > 0'
          : '(il.stocked_quantity - il.reserved_quantity) <= 0'
      )
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const result = await database.query<SkuRow>(
      `${skuSelect}\n${whereClause}\nORDER BY p.name, s.code`,
      parameters
    )
    return result.rows.map(mapSku)
  }

  async function getSku(skuId: string, locationId = 'default') {
    const result = await database.query<SkuRow>(
      `${skuSelect}\nWHERE s.id = $1 AND il.location_id = $2`,
      [skuId, locationId]
    )
    return result.rows[0] ? mapSku(result.rows[0]) : null
  }

  async function listLedger(skuId: string, locationId = 'default', limit = 20) {
    const result = await database.query<LedgerRow>(
      `
      SELECT
        id, sku_id, location_id, delta, before_quantity, after_quantity, reserved_quantity,
        reason_code, note, operator_id, idempotency_key, request_hash,
        level_version, created_at
      FROM inventory_ledger
      WHERE sku_id = $1 AND location_id = $2
      ORDER BY created_at DESC, id DESC
      LIMIT $3
      `,
      [skuId, locationId, limit]
    )
    return result.rows.map(mapLedger)
  }

  async function findExistingAdjustment(transaction: Transaction, idempotencyKey: string) {
    const result = await transaction.query<LedgerRow>(
      `
      SELECT ledger.*
      FROM inventory_ledger ledger
      WHERE ledger.idempotency_key = $1
      `,
      [idempotencyKey]
    )
    return result.rows[0]
  }

  async function adjustInventory(command: InventoryAdjustmentCommand) {
    const requestHash = adjustmentHash(command)

    return database.transaction(async (transaction) => {
      const existing = await findExistingAdjustment(transaction, command.idempotencyKey)
      if (existing) {
        if (existing.request_hash !== requestHash) {
          throw new InventoryDomainError(
            409,
            'IDEMPOTENCY_KEY_REUSED',
            '该请求标识已用于另一项库存调整，请刷新后重试。'
          )
        }
        return replayedAdjustment(existing)
      }

      const levelResult = await transaction.query<InventoryLevelRow>(
        `
        SELECT sku_id, location_id, stocked_quantity, reserved_quantity, version
        FROM inventory_levels
        WHERE sku_id = $1 AND location_id = $2
        FOR UPDATE
        `,
        [command.skuId, command.body.locationId]
      )
      const level = levelResult.rows[0]

      if (!level) {
        const skuResult = await transaction.query<{ id: string }>(
          'SELECT id FROM skus WHERE id = $1',
          [command.skuId]
        )
        if (skuResult.rows.length === 0) {
          throw new InventoryDomainError(404, 'SKU_NOT_FOUND', '没有找到指定的商品规格。')
        }
        throw new InventoryDomainError(
          404,
          'INVENTORY_LEVEL_NOT_FOUND',
          '该商品规格尚未建立指定库位的库存余额。'
        )
      }

      if (level.version !== command.body.expectedVersion) {
        throw new InventoryDomainError(
          409,
          'INVENTORY_VERSION_CONFLICT',
          '库存已发生变化，请刷新后重新确认。',
          { expectedVersion: command.body.expectedVersion, currentVersion: level.version }
        )
      }

      const nextQuantity = level.stocked_quantity + command.body.delta
      if (nextQuantity < level.reserved_quantity) {
        throw new InventoryDomainError(
          422,
          'INVENTORY_BELOW_RESERVED',
          '调整后的账面库存不能低于当前预留库存。',
          {
            stockedQuantity: level.stocked_quantity,
            reservedQuantity: level.reserved_quantity,
            attemptedQuantity: nextQuantity
          }
        )
      }

      const updateResult: Results<InventoryLevelRow> = await transaction.query(
        `
        UPDATE inventory_levels
        SET stocked_quantity = $1, version = version + 1, updated_at = now()
        WHERE sku_id = $2 AND location_id = $3 AND version = $4
        RETURNING sku_id, location_id, stocked_quantity, reserved_quantity, version
        `,
        [nextQuantity, command.skuId, command.body.locationId, command.body.expectedVersion]
      )
      const updated = updateResult.rows[0]
      if (!updated) {
        throw new InventoryDomainError(
          409,
          'INVENTORY_VERSION_CONFLICT',
          '库存已发生变化，请刷新后重新确认。'
        )
      }

      if (options.shouldSimulateLedgerFailure?.()) {
        throw new Error('INVENTORY_LEDGER_WRITE_FAILED')
      }

      const adjustmentId = `inventory-adjustment-${randomUUID()}`
      const ledgerResult = await transaction.query<{ created_at: string | Date }>(
        `
        INSERT INTO inventory_ledger (
          id, sku_id, location_id, delta, before_quantity, after_quantity, reserved_quantity,
          reason_code, note, operator_id, idempotency_key, request_hash, level_version
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING created_at
        `,
        [
          adjustmentId,
          command.skuId,
          command.body.locationId,
          command.body.delta,
          level.stocked_quantity,
          updated.stocked_quantity,
          updated.reserved_quantity,
          command.body.reasonCode,
          command.body.note,
          command.operatorId,
          command.idempotencyKey,
          requestHash,
          updated.version
        ]
      )
      const ledgerTimestamp = ledgerResult.rows[0]?.created_at
      if (!ledgerTimestamp) {
        throw new Error('INVENTORY_LEDGER_TIMESTAMP_MISSING')
      }

      return {
        adjustmentId,
        skuId: command.skuId,
        locationId: command.body.locationId,
        delta: command.body.delta,
        stockedQuantity: updated.stocked_quantity,
        reservedQuantity: updated.reserved_quantity,
        availableQuantity: updated.stocked_quantity - updated.reserved_quantity,
        version: updated.version,
        reasonCode: command.body.reasonCode,
        adjustedAt: toIsoTimestamp(ledgerTimestamp),
        replayed: false
      } satisfies InventoryAdjustmentResult
    })
  }

  return { listSkus, getSku, listLedger, adjustInventory }
}

export type InventoryService = ReturnType<typeof createInventoryService>

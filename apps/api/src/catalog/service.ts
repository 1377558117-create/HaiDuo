import { createHash, randomUUID } from 'node:crypto'

import type { Transaction } from '@electric-sql/pglite'
import {
  catalogImportRowSchema,
  type CatalogImageTone,
  type CatalogImportCommitResponse,
  type CatalogImportIssue,
  type CatalogImportRow,
  type CatalogProductCreateRequest,
  type CatalogProductDetail,
  type CatalogProductUpdateRequest,
  type CatalogSkuWrite,
  type InventoryLifecycleStatus
} from '@haiduo/contracts'

import type { InventoryDatabase } from '../inventory/database.js'
import { CatalogDomainError } from './errors.js'

interface ProductRow {
  id: string
  name: string
  subtitle: string
  category: string
  subcategory: string
  image_tone: CatalogImageTone
  cover_image_url: string
  status: InventoryLifecycleStatus
  version: number
  created_at: string | Date
  updated_at: string | Date
}

interface ProductSkuRow {
  id: string
  code: string
  specification: string
  price_fen: number
  status: InventoryLifecycleStatus
  location_id: string
  stocked_quantity: number
  reserved_quantity: number
  available_quantity: number
  inventory_version: number
}

interface ImportBatchRow {
  id: string
  normalized_payload: string
  status: 'previewed' | 'committed'
  result_payload: string | null
}

export interface CatalogServiceOptions {
  readonly shouldSimulateImportFailure?: () => boolean
}

function timestamp(value: string | Date) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function validateSkuUniqueness(skus: CatalogSkuWrite[]) {
  const ids = new Set<string>()
  const codes = new Set<string>()
  for (const sku of skus) {
    if (ids.has(sku.id)) {
      throw new CatalogDomainError(400, 'DUPLICATE_SKU_ID', `商品中存在重复的 SKU ID：${sku.id}`)
    }
    const normalizedCode = sku.code.toLowerCase()
    if (codes.has(normalizedCode)) {
      throw new CatalogDomainError(
        400,
        'DUPLICATE_SKU_CODE',
        `商品中存在重复的 SKU 编码：${sku.code}`
      )
    }
    ids.add(sku.id)
    codes.add(normalizedCode)
  }
}

function inventoryRequestHash(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

async function assertNewProductAndSkus(
  transaction: Transaction,
  productId: string,
  skus: CatalogSkuWrite[]
) {
  const product = await transaction.query<{ id: string }>('SELECT id FROM products WHERE id = $1', [
    productId
  ])
  if (product.rows.length > 0) {
    throw new CatalogDomainError(409, 'PRODUCT_ALREADY_EXISTS', `商品编码 ${productId} 已存在。`)
  }

  for (const sku of skus) {
    const existing = await transaction.query<{ id: string; code: string }>(
      'SELECT id, code FROM skus WHERE id = $1 OR lower(code) = lower($2)',
      [sku.id, sku.code]
    )
    if (existing.rows.length > 0) {
      throw new CatalogDomainError(409, 'SKU_ALREADY_EXISTS', `SKU ID 或编码已存在：${sku.code}`)
    }
  }
}

async function insertSku(
  transaction: Transaction,
  productId: string,
  sku: CatalogSkuWrite,
  operationId: string,
  note: string
) {
  await transaction.query(
    `
    INSERT INTO skus (id, product_id, code, specification, price_fen, status)
    VALUES ($1, $2, $3, $4, $5, $6)
    `,
    [sku.id, productId, sku.code, sku.specification, sku.priceFen, sku.status]
  )

  const inventoryVersion = sku.openingStock > 0 ? 1 : 0
  await transaction.query(
    `
    INSERT INTO inventory_levels (
      sku_id, location_id, stocked_quantity, reserved_quantity, version
    ) VALUES ($1, 'default', $2, 0, $3)
    `,
    [sku.id, sku.openingStock, inventoryVersion]
  )

  if (sku.openingStock > 0) {
    const adjustmentId = `inventory-adjustment-${randomUUID()}`
    const idempotencyKey = `${operationId}:${sku.id}`
    await transaction.query(
      `
      INSERT INTO inventory_ledger (
        id, sku_id, location_id, delta, before_quantity, after_quantity, reserved_quantity,
        reason_code, note, operator_id, idempotency_key, request_hash, level_version
      ) VALUES ($1, $2, 'default', $3, 0, $3, 0, 'manual_correction', $4, $5, $6, $7, 1)
      `,
      [
        adjustmentId,
        sku.id,
        sku.openingStock,
        note,
        'haiduo-operations',
        idempotencyKey,
        inventoryRequestHash({ productId, skuId: sku.id, openingStock: sku.openingStock })
      ]
    )
  }
}

async function insertProduct(
  transaction: Transaction,
  input: CatalogProductCreateRequest,
  operationId: string,
  openingStockNote: string
) {
  validateSkuUniqueness(input.skus)
  await assertNewProductAndSkus(transaction, input.id, input.skus)
  await transaction.query(
    `
    INSERT INTO products (
      id, name, subtitle, category, subcategory, image_tone, cover_image_url, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `,
    [
      input.id,
      input.name,
      input.subtitle,
      input.category,
      input.subcategory,
      input.imageTone,
      input.coverImageUrl,
      input.status
    ]
  )
  for (const sku of input.skus) {
    await insertSku(transaction, input.id, sku, operationId, openingStockNote)
  }
}

function rawRowNumber(row: unknown, index: number) {
  if (
    typeof row === 'object' &&
    row !== null &&
    'rowNumber' in row &&
    typeof row.rowNumber === 'number' &&
    Number.isInteger(row.rowNumber) &&
    row.rowNumber > 0
  ) {
    return row.rowNumber
  }
  return index + 2
}

function productSignature(row: CatalogImportRow) {
  return JSON.stringify({
    productName: row.productName,
    subtitle: row.subtitle,
    category: row.category,
    subcategory: row.subcategory,
    imageTone: row.imageTone,
    coverImageUrl: row.coverImageUrl,
    productStatus: row.productStatus
  })
}

function rowToProduct(
  row: CatalogImportRow,
  rows: CatalogImportRow[]
): CatalogProductCreateRequest {
  return {
    id: row.productId,
    name: row.productName,
    subtitle: row.subtitle,
    category: row.category,
    subcategory: row.subcategory,
    imageTone: row.imageTone,
    coverImageUrl: row.coverImageUrl,
    status: row.productStatus,
    skus: rows.map((item) => ({
      id: item.skuId,
      code: item.skuCode,
      specification: item.specification,
      priceFen: item.priceFen,
      status: item.skuStatus,
      openingStock: item.openingStock
    }))
  }
}

export function createCatalogService(
  database: InventoryDatabase,
  options: CatalogServiceOptions = {}
) {
  async function getProduct(productId: string): Promise<CatalogProductDetail | null> {
    const productResult = await database.query<ProductRow>(
      `
      SELECT
        id, name, subtitle, category, subcategory, image_tone, cover_image_url,
        status, version, created_at, updated_at
      FROM products
      WHERE id = $1
      `,
      [productId]
    )
    const product = productResult.rows[0]
    if (!product) return null

    const skuResult = await database.query<ProductSkuRow>(
      `
      SELECT
        s.id, s.code, s.specification, s.price_fen, s.status,
        levels.location_id, levels.stocked_quantity, levels.reserved_quantity,
        levels.stocked_quantity - levels.reserved_quantity AS available_quantity,
        levels.version AS inventory_version
      FROM skus s
      JOIN inventory_levels levels ON levels.sku_id = s.id
      WHERE s.product_id = $1
      ORDER BY s.created_at, s.code
      `,
      [productId]
    )

    return {
      id: product.id,
      name: product.name,
      subtitle: product.subtitle,
      category: product.category,
      subcategory: product.subcategory,
      imageTone: product.image_tone,
      coverImageUrl: product.cover_image_url,
      status: product.status,
      version: product.version,
      createdAt: timestamp(product.created_at),
      updatedAt: timestamp(product.updated_at),
      skus: skuResult.rows.map((sku) => ({
        id: sku.id,
        code: sku.code,
        specification: sku.specification,
        priceFen: sku.price_fen,
        status: sku.status,
        locationId: sku.location_id,
        stockedQuantity: sku.stocked_quantity,
        reservedQuantity: sku.reserved_quantity,
        availableQuantity: sku.available_quantity,
        inventoryVersion: sku.inventory_version
      }))
    }
  }

  async function createProduct(input: CatalogProductCreateRequest) {
    const operationId = `product-create-${randomUUID()}`
    await database.transaction(async (transaction) => {
      await insertProduct(transaction, input, operationId, '商品创建期初库存')
    })
    const product = await getProduct(input.id)
    if (!product) throw new Error('CREATED_PRODUCT_NOT_FOUND')
    return product
  }

  async function updateProduct(productId: string, input: CatalogProductUpdateRequest) {
    validateSkuUniqueness(input.skus)
    const operationId = `product-update-${randomUUID()}`
    await database.transaction(async (transaction) => {
      const productResult = await transaction.query<{ version: number }>(
        'SELECT version FROM products WHERE id = $1 FOR UPDATE',
        [productId]
      )
      const product = productResult.rows[0]
      if (!product) {
        throw new CatalogDomainError(404, 'PRODUCT_NOT_FOUND', '没有找到指定商品。')
      }
      if (product.version !== input.expectedVersion) {
        throw new CatalogDomainError(
          409,
          'PRODUCT_VERSION_CONFLICT',
          '商品资料已发生变化，请刷新后重新编辑。',
          { expectedVersion: input.expectedVersion, currentVersion: product.version }
        )
      }

      const existingResult = await transaction.query<{ id: string; code: string }>(
        'SELECT id, code FROM skus WHERE product_id = $1',
        [productId]
      )
      const existingIds = new Set(existingResult.rows.map((sku) => sku.id))

      for (const sku of input.skus) {
        const conflicting = await transaction.query<{ id: string }>(
          'SELECT id FROM skus WHERE lower(code) = lower($1) AND id <> $2',
          [sku.code, sku.id]
        )
        if (conflicting.rows.length > 0) {
          throw new CatalogDomainError(409, 'SKU_CODE_CONFLICT', `SKU 编码已存在：${sku.code}`)
        }

        if (existingIds.has(sku.id)) {
          if (sku.openingStock !== 0) {
            throw new CatalogDomainError(
              400,
              'EXISTING_SKU_OPENING_STOCK',
              `已有 SKU ${sku.code} 的库存请通过库存调整功能修改。`
            )
          }
          await transaction.query(
            `
            UPDATE skus
            SET code = $1, specification = $2, price_fen = $3, status = $4, updated_at = now()
            WHERE id = $5 AND product_id = $6
            `,
            [sku.code, sku.specification, sku.priceFen, sku.status, sku.id, productId]
          )
        } else {
          const existingId = await transaction.query<{ id: string }>(
            'SELECT id FROM skus WHERE id = $1',
            [sku.id]
          )
          if (existingId.rows.length > 0) {
            throw new CatalogDomainError(409, 'SKU_ID_CONFLICT', `SKU ID 已存在：${sku.id}`)
          }
          await insertSku(transaction, productId, sku, operationId, '新增规格期初库存')
        }
      }

      const updated = await transaction.query<{ id: string }>(
        `
        UPDATE products
        SET
          name = $1,
          subtitle = $2,
          category = $3,
          subcategory = $4,
          image_tone = $5,
          cover_image_url = $6,
          status = $7,
          version = version + 1,
          updated_at = now()
        WHERE id = $8 AND version = $9
        RETURNING id
        `,
        [
          input.name,
          input.subtitle,
          input.category,
          input.subcategory,
          input.imageTone,
          input.coverImageUrl,
          input.status,
          productId,
          input.expectedVersion
        ]
      )
      if (!updated.rows[0]) {
        throw new CatalogDomainError(
          409,
          'PRODUCT_VERSION_CONFLICT',
          '商品资料已发生变化，请刷新后重新编辑。'
        )
      }
    })

    const product = await getProduct(productId)
    if (!product) throw new Error('UPDATED_PRODUCT_NOT_FOUND')
    return product
  }

  async function previewImport(rawRows: unknown[]) {
    const issues: CatalogImportIssue[] = []
    const rows: CatalogImportRow[] = []

    rawRows.forEach((rawRow, index) => {
      const parsed = catalogImportRowSchema.safeParse(rawRow)
      if (parsed.success) {
        rows.push(parsed.data)
        return
      }
      const rowNumber = rawRowNumber(rawRow, index)
      for (const issue of parsed.error.issues) {
        issues.push({
          rowNumber,
          field: issue.path.join('.') || 'row',
          message: issue.message
        })
      }
    })

    const productSignatures = new Map<string, string>()
    const skuIds = new Set<string>()
    const skuCodes = new Set<string>()
    for (const row of rows) {
      const signature = productSignature(row)
      const previousSignature = productSignatures.get(row.productId)
      if (previousSignature && previousSignature !== signature) {
        issues.push({
          rowNumber: row.rowNumber,
          field: 'productId',
          message: '同一商品编码的商品名称、分类、状态或图片资料不一致'
        })
      } else {
        productSignatures.set(row.productId, signature)
      }

      if (skuIds.has(row.skuId)) {
        issues.push({ rowNumber: row.rowNumber, field: 'skuId', message: 'SKU ID 在文件中重复' })
      }
      const normalizedCode = row.skuCode.toLowerCase()
      if (skuCodes.has(normalizedCode)) {
        issues.push({
          rowNumber: row.rowNumber,
          field: 'skuCode',
          message: 'SKU 编码在文件中重复'
        })
      }
      skuIds.add(row.skuId)
      skuCodes.add(normalizedCode)
    }

    const existingProducts = new Set(
      (await database.query<{ id: string }>('SELECT id FROM products')).rows.map((row) => row.id)
    )
    const existingSkus = await database.query<{ id: string; code: string }>(
      'SELECT id, code FROM skus'
    )
    const existingSkuIds = new Set(existingSkus.rows.map((row) => row.id))
    const existingSkuCodes = new Set(existingSkus.rows.map((row) => row.code.toLowerCase()))
    for (const row of rows) {
      if (existingProducts.has(row.productId)) {
        issues.push({
          rowNumber: row.rowNumber,
          field: 'productId',
          message: '商品编码已存在，请使用商品编辑功能'
        })
      }
      if (existingSkuIds.has(row.skuId) || existingSkuCodes.has(row.skuCode.toLowerCase())) {
        issues.push({
          rowNumber: row.rowNumber,
          field: 'skuCode',
          message: 'SKU ID 或编码已存在'
        })
      }
    }

    issues.sort(
      (left, right) => left.rowNumber - right.rowNumber || left.field.localeCompare(right.field)
    )
    const productCount = new Set(rows.map((row) => row.productId)).size
    if (issues.length > 0) {
      return {
        batchId: null,
        valid: false,
        rowCount: rawRows.length,
        productCount,
        skuCount: rows.length,
        issues
      }
    }

    const normalizedPayload = JSON.stringify(rows)
    const batchId = `catalog-import-${randomUUID()}`
    await database.query(
      `
      INSERT INTO catalog_import_batches (
        id, content_hash, normalized_payload, row_count, status
      ) VALUES ($1, $2, $3, $4, 'previewed')
      `,
      [
        batchId,
        createHash('sha256').update(normalizedPayload).digest('hex'),
        normalizedPayload,
        rows.length
      ]
    )
    return {
      batchId,
      valid: true,
      rowCount: rows.length,
      productCount,
      skuCount: rows.length,
      issues: []
    }
  }

  async function commitImport(batchId: string): Promise<CatalogImportCommitResponse['data']> {
    return database.transaction(async (transaction) => {
      const batchResult = await transaction.query<ImportBatchRow>(
        `
        SELECT id, normalized_payload, status, result_payload
        FROM catalog_import_batches
        WHERE id = $1
        FOR UPDATE
        `,
        [batchId]
      )
      const batch = batchResult.rows[0]
      if (!batch) {
        throw new CatalogDomainError(404, 'IMPORT_BATCH_NOT_FOUND', '没有找到该导入预检批次。')
      }
      if (batch.status === 'committed') {
        if (!batch.result_payload) throw new Error('IMPORT_RESULT_MISSING')
        return {
          ...(JSON.parse(batch.result_payload) as CatalogImportCommitResponse['data']),
          replayed: true
        }
      }

      const payload: unknown = JSON.parse(batch.normalized_payload)
      const parsedRows = catalogImportRowSchema.array().safeParse(payload)
      if (!parsedRows.success) throw new Error('IMPORT_BATCH_PAYLOAD_INVALID')
      const grouped = new Map<string, CatalogImportRow[]>()
      for (const row of parsedRows.data) {
        const group = grouped.get(row.productId) ?? []
        group.push(row)
        grouped.set(row.productId, group)
      }

      let insertedProducts = 0
      for (const productRows of grouped.values()) {
        const first = productRows[0]
        if (!first) continue
        await insertProduct(
          transaction,
          rowToProduct(first, productRows),
          batch.id,
          '批量导入期初库存'
        )
        insertedProducts += 1
        if (insertedProducts === 1 && options.shouldSimulateImportFailure?.()) {
          throw new Error('SIMULATED_CATALOG_IMPORT_FAILURE')
        }
      }

      const result: CatalogImportCommitResponse['data'] = {
        batchId: batch.id,
        productCount: grouped.size,
        skuCount: parsedRows.data.length,
        openingStockTotal: parsedRows.data.reduce((sum, row) => sum + row.openingStock, 0),
        committedAt: new Date().toISOString(),
        replayed: false
      }
      await transaction.query(
        `
        UPDATE catalog_import_batches
        SET status = 'committed', result_payload = $1, committed_at = $2
        WHERE id = $3
        `,
        [JSON.stringify(result), result.committedAt, batch.id]
      )
      return result
    })
  }

  return { getProduct, createProduct, updateProduct, previewImport, commitImport }
}

export type CatalogService = ReturnType<typeof createCatalogService>

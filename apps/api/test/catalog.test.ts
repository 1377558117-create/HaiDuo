import {
  catalogImportCommitResponseSchema,
  catalogImportPreviewResponseSchema,
  catalogProductResponseSchema,
  createCatalogCsvTemplate,
  inventoryApiErrorSchema,
  inventoryLedgerResponseSchema,
  inventorySkuListResponseSchema,
  parseCatalogCsv,
  type CatalogImportRow,
  type CatalogProductCreateRequest
} from '@haiduo/contracts'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { buildApp } from '../src/app.js'
import { createInventoryDatabase, resetInventoryDatabase } from '../src/inventory/database.js'

const database = await createInventoryDatabase()
let simulateImportFailure = false
const app = await buildApp({
  inventoryDatabase: database,
  shouldSimulateImportFailure: () => simulateImportFailure
})

beforeEach(async () => {
  simulateImportFailure = false
  await resetInventoryDatabase(database)
})

afterAll(async () => {
  await app.close()
  await database.close()
})

function newProduct(
  overrides: Partial<CatalogProductCreateRequest> = {}
): CatalogProductCreateRequest {
  return {
    id: 'prod-tea-gift',
    name: '高山云雾茶礼盒',
    subtitle: '春季新茶，原产地直采',
    category: '茶饮',
    subcategory: '绿茶',
    imageTone: 'gift',
    coverImageUrl: 'https://images.example.com/tea.jpg',
    status: 'draft',
    skus: [
      {
        id: 'sku-tea-100',
        code: 'TEA-GIFT-100',
        specification: '100g/盒',
        priceFen: 12800,
        status: 'draft',
        openingStock: 12
      },
      {
        id: 'sku-tea-200',
        code: 'TEA-GIFT-200',
        specification: '200g/盒',
        priceFen: 21800,
        status: 'draft',
        openingStock: 0
      }
    ],
    ...overrides
  }
}

function importRow(overrides: Partial<CatalogImportRow> = {}): CatalogImportRow {
  return {
    rowNumber: 2,
    productId: 'prod-coffee',
    productName: '云南精品咖啡',
    subtitle: '高海拔日晒豆',
    category: '茶饮',
    subcategory: '咖啡',
    imageTone: 'gift',
    coverImageUrl: '',
    productStatus: 'draft',
    skuId: 'sku-coffee-250',
    skuCode: 'COFFEE-250',
    specification: '250g/袋',
    priceFen: 8800,
    skuStatus: 'draft',
    openingStock: 20,
    ...overrides
  }
}

async function previewImport(rows: unknown[]) {
  return app.inject({
    method: 'POST',
    url: '/v1/admin/product-imports/preview',
    payload: { rows }
  })
}

describe('catalog write and import API', () => {
  it('returns a complete product with SKU inventory details', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/v1/admin/products/prod-m9-beef'
    })
    const product = catalogProductResponseSchema.parse(response.json()).data

    expect(response.statusCode).toBe(200)
    expect(product).toMatchObject({
      id: 'prod-m9-beef',
      version: 0,
      subtitle: '',
      subcategory: ''
    })
    expect(product.skus).toHaveLength(2)
    expect(product.skus[0]).toHaveProperty('inventoryVersion')
  })

  it('creates a multi-SKU product and records opening stock', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/v1/admin/products',
      payload: newProduct()
    })
    const product = catalogProductResponseSchema.parse(response.json()).data

    expect(response.statusCode).toBe(201)
    expect(product.skus).toHaveLength(2)
    expect(product.skus.find((sku) => sku.id === 'sku-tea-100')).toMatchObject({
      stockedQuantity: 12,
      inventoryVersion: 1
    })
    expect(product.skus.find((sku) => sku.id === 'sku-tea-200')).toMatchObject({
      stockedQuantity: 0,
      inventoryVersion: 0
    })

    const ledger = await app.inject({
      method: 'GET',
      url: '/v1/admin/skus/sku-tea-100/inventory-ledger'
    })
    expect(inventoryLedgerResponseSchema.parse(ledger.json()).data[0]).toMatchObject({
      beforeQuantity: 0,
      afterQuantity: 12,
      note: '商品创建期初库存'
    })
  })

  it('rejects duplicate product and SKU identifiers without partial writes', async () => {
    const duplicateProduct = await app.inject({
      method: 'POST',
      url: '/v1/admin/products',
      payload: newProduct({ id: 'prod-m9-beef' })
    })
    const duplicateSku = await app.inject({
      method: 'POST',
      url: '/v1/admin/products',
      payload: newProduct({
        skus: [
          {
            id: 'sku-m9-eye',
            code: 'NEW-UNIQUE-CODE',
            specification: '100g/盒',
            priceFen: 100,
            status: 'draft',
            openingStock: 0
          }
        ]
      })
    })

    expect(duplicateProduct.statusCode).toBe(409)
    expect(inventoryApiErrorSchema.parse(duplicateProduct.json()).error.code).toBe(
      'PRODUCT_ALREADY_EXISTS'
    )
    expect(duplicateSku.statusCode).toBe(409)
    expect(inventoryApiErrorSchema.parse(duplicateSku.json()).error.code).toBe('SKU_ALREADY_EXISTS')
    const missing = await app.inject({ method: 'GET', url: '/v1/admin/products/prod-tea-gift' })
    expect(missing.statusCode).toBe(404)
  })

  it('updates metadata, existing SKU pricing and adds a new SKU atomically', async () => {
    await app.inject({ method: 'POST', url: '/v1/admin/products', payload: newProduct() })
    const response = await app.inject({
      method: 'PUT',
      url: '/v1/admin/products/prod-tea-gift',
      payload: {
        name: '高山云雾茶礼盒·春季款',
        subtitle: '明前新茶',
        category: '茶饮',
        subcategory: '绿茶',
        imageTone: 'gift',
        coverImageUrl: '',
        status: 'on_sale',
        expectedVersion: 0,
        skus: [
          {
            id: 'sku-tea-100',
            code: 'TEA-GIFT-100',
            specification: '100g/盒',
            priceFen: 13800,
            status: 'on_sale',
            openingStock: 0
          },
          {
            id: 'sku-tea-200',
            code: 'TEA-GIFT-200',
            specification: '200g/盒',
            priceFen: 21800,
            status: 'on_sale',
            openingStock: 0
          },
          {
            id: 'sku-tea-500',
            code: 'TEA-GIFT-500',
            specification: '500g/盒',
            priceFen: 46800,
            status: 'draft',
            openingStock: 3
          }
        ]
      }
    })
    const product = catalogProductResponseSchema.parse(response.json()).data

    expect(response.statusCode).toBe(200)
    expect(product).toMatchObject({ name: '高山云雾茶礼盒·春季款', version: 1 })
    expect(product.skus).toHaveLength(3)
    expect(product.skus.find((sku) => sku.id === 'sku-tea-100')).toMatchObject({
      priceFen: 13800,
      stockedQuantity: 12
    })
    expect(product.skus.find((sku) => sku.id === 'sku-tea-500')).toMatchObject({
      stockedQuantity: 3,
      inventoryVersion: 1
    })
  })

  it('detects product version conflicts', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/v1/admin/products/prod-m9-beef',
      payload: {
        name: '澳洲 M9 牛排',
        subtitle: '',
        category: '牛肉',
        subcategory: '',
        imageTone: 'beef',
        coverImageUrl: '',
        status: 'on_sale',
        expectedVersion: 9,
        skus: [
          {
            id: 'sku-m9-eye',
            code: 'M9-EYE-200',
            specification: '眼肉 200g/片',
            priceFen: 29800,
            status: 'on_sale',
            openingStock: 0
          }
        ]
      }
    })

    expect(response.statusCode).toBe(409)
    expect(inventoryApiErrorSchema.parse(response.json()).error.code).toBe(
      'PRODUCT_VERSION_CONFLICT'
    )
  })

  it('prevents product editing from changing existing SKU stock', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/v1/admin/products/prod-m9-beef',
      payload: {
        name: '澳洲 M9 牛排',
        subtitle: '',
        category: '牛肉',
        subcategory: '',
        imageTone: 'beef',
        coverImageUrl: '',
        status: 'on_sale',
        expectedVersion: 0,
        skus: [
          {
            id: 'sku-m9-eye',
            code: 'M9-EYE-200',
            specification: '眼肉 200g/片',
            priceFen: 29800,
            status: 'on_sale',
            openingStock: 99
          }
        ]
      }
    })

    expect(response.statusCode).toBe(400)
    expect(inventoryApiErrorSchema.parse(response.json()).error.code).toBe(
      'EXISTING_SKU_OPENING_STOCK'
    )
    const product = catalogProductResponseSchema.parse(
      (await app.inject({ method: 'GET', url: '/v1/admin/products/prod-m9-beef' })).json()
    ).data
    expect(product.version).toBe(0)
    expect(product.skus.find((sku) => sku.id === 'sku-m9-eye')?.stockedQuantity).toBe(10)
  })

  it('returns row and field issues without creating an import batch', async () => {
    const response = await previewImport([
      importRow({ rowNumber: 5, priceFen: -1 }),
      { ...importRow({ rowNumber: 8, skuCode: 'SECOND' }), productName: '' }
    ])
    const preview = catalogImportPreviewResponseSchema.parse(response.json()).data

    expect(response.statusCode).toBe(200)
    expect(preview.valid).toBe(false)
    expect(preview.batchId).toBeNull()
    expect(preview.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rowNumber: 5, field: 'priceFen' }),
        expect.objectContaining({ rowNumber: 8, field: 'productName' })
      ])
    )
  })

  it('detects inconsistent products, duplicate SKUs and database conflicts during preview', async () => {
    const response = await previewImport([
      importRow(),
      importRow({
        rowNumber: 3,
        productName: '另一个商品名称',
        skuId: 'sku-coffee-500',
        skuCode: 'COFFEE-250'
      }),
      importRow({
        rowNumber: 4,
        productId: 'prod-m9-beef',
        skuId: 'sku-new-id',
        skuCode: 'NEW-CODE'
      })
    ])
    const preview = catalogImportPreviewResponseSchema.parse(response.json()).data

    expect(preview.valid).toBe(false)
    expect(preview.issues.map((issue) => issue.message)).toEqual(
      expect.arrayContaining([
        '同一商品编码的商品名称、分类、状态或图片资料不一致',
        'SKU 编码在文件中重复',
        '商品编码已存在，请使用商品编辑功能'
      ])
    )
  })

  it('commits a valid import once and replays repeated confirmation', async () => {
    const rows = [
      importRow(),
      importRow({
        rowNumber: 3,
        skuId: 'sku-coffee-500',
        skuCode: 'COFFEE-500',
        specification: '500g/袋',
        priceFen: 15800,
        openingStock: 8
      }),
      importRow({
        rowNumber: 4,
        productId: 'prod-honey',
        productName: '高山百花蜜',
        category: '滋补',
        subcategory: '蜂蜜',
        skuId: 'sku-honey-500',
        skuCode: 'HONEY-500',
        specification: '500g/瓶',
        priceFen: 9900,
        openingStock: 15
      })
    ]
    const preview = catalogImportPreviewResponseSchema.parse(
      (await previewImport(rows)).json()
    ).data
    expect(preview).toMatchObject({ valid: true, productCount: 2, skuCount: 3 })
    expect(preview.batchId).not.toBeNull()

    const first = await app.inject({
      method: 'POST',
      url: `/v1/admin/product-imports/${preview.batchId}/commit`
    })
    const replay = await app.inject({
      method: 'POST',
      url: `/v1/admin/product-imports/${preview.batchId}/commit`
    })
    const firstResult = catalogImportCommitResponseSchema.parse(first.json()).data
    const replayResult = catalogImportCommitResponseSchema.parse(replay.json()).data

    expect(first.statusCode).toBe(201)
    expect(firstResult).toMatchObject({
      productCount: 2,
      skuCount: 3,
      openingStockTotal: 43,
      replayed: false
    })
    expect(replay.statusCode).toBe(200)
    expect(replayResult.replayed).toBe(true)
    const list = inventorySkuListResponseSchema.parse(
      (await app.inject({ method: 'GET', url: '/v1/admin/skus?query=COFFEE' })).json()
    ).data
    expect(list).toHaveLength(2)
  })

  it('rolls back a failed import and safely retries the same preview batch', async () => {
    const rows = [
      importRow(),
      importRow({
        rowNumber: 3,
        productId: 'prod-honey',
        productName: '高山百花蜜',
        skuId: 'sku-honey-500',
        skuCode: 'HONEY-500'
      })
    ]
    const preview = catalogImportPreviewResponseSchema.parse(
      (await previewImport(rows)).json()
    ).data
    simulateImportFailure = true
    const failed = await app.inject({
      method: 'POST',
      url: `/v1/admin/product-imports/${preview.batchId}/commit`
    })
    expect(failed.statusCode).toBe(500)
    expect(
      (await app.inject({ method: 'GET', url: '/v1/admin/products/prod-coffee' })).statusCode
    ).toBe(404)

    simulateImportFailure = false
    const retry = await app.inject({
      method: 'POST',
      url: `/v1/admin/product-imports/${preview.batchId}/commit`
    })
    expect(retry.statusCode).toBe(201)
    expect(catalogImportCommitResponseSchema.parse(retry.json()).data.productCount).toBe(2)
  })
})

describe('catalog CSV parser', () => {
  it('parses quoted cells, aliases, yuan and stock into normalized rows', () => {
    const csv = `${createCatalogCsvTemplate()}prod-new,"海岛咖啡,礼盒",原产地直采,茶饮,咖啡,礼盒,,草稿,COFFEE-01,250g/袋,88.50,草稿,12\r\n`
    const result = parseCatalogCsv(csv)

    expect(result.rowCount).toBe(1)
    expect(result.rows[0]).toMatchObject({
      rowNumber: 2,
      productId: 'prod-new',
      productName: '海岛咖啡,礼盒',
      imageTone: 'gift',
      productStatus: 'draft',
      skuId: 'sku-coffee-01',
      priceFen: 8850,
      openingStock: 12
    })
  })

  it('rejects a CSV file that does not use the required template headers', () => {
    expect(() => parseCatalogCsv('商品名称,价格\r\n咖啡,88')).toThrow('CSV 缺少以下列')
  })
})

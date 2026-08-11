import {
  catalogImportCommitResponseSchema,
  catalogImportPreviewRequestSchema,
  catalogImportPreviewResponseSchema,
  catalogProductCreateRequestSchema,
  catalogProductResponseSchema,
  catalogProductUpdateRequestSchema,
  inventoryApiErrorSchema,
  type InventoryApiError
} from '@haiduo/contracts'
import type { FastifyInstance } from 'fastify'
import type { ZodType } from 'zod'

import type { InventoryDatabase } from '../inventory/database.js'
import { CatalogDomainError } from './errors.js'
import { createCatalogService } from './service.js'

export interface RegisterCatalogRoutesOptions {
  readonly database: InventoryDatabase
  readonly shouldSimulateImportFailure?: () => boolean
}

function parseCatalogRequest<T>(schema: ZodType<T>, value: unknown, message: string): T {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new CatalogDomainError(400, 'INVALID_CATALOG_REQUEST', message, result.error.flatten())
  }
  return result.data
}

export async function registerCatalogRoutes(
  app: FastifyInstance,
  options: RegisterCatalogRoutesOptions
) {
  const service = createCatalogService(options.database, {
    shouldSimulateImportFailure: options.shouldSimulateImportFailure
  })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof CatalogDomainError) {
      const payload: InventoryApiError = {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
          requestId: request.id
        }
      }
      return reply.code(error.statusCode).send(inventoryApiErrorSchema.parse(payload))
    }

    request.log.error(error)
    const payload: InventoryApiError = {
      error: {
        code: 'CATALOG_OPERATION_FAILED',
        message: '商品操作未生效，请稍后安全重试。',
        requestId: request.id
      }
    }
    return reply.code(500).send(inventoryApiErrorSchema.parse(payload))
  })

  app.get<{ Params: { productId: string } }>('/v1/admin/products/:productId', async (request) => {
    const product = await service.getProduct(request.params.productId)
    if (!product) {
      throw new CatalogDomainError(404, 'PRODUCT_NOT_FOUND', '没有找到指定商品。')
    }
    return catalogProductResponseSchema.parse({ data: product })
  })

  app.post<{ Body: unknown }>('/v1/admin/products', async (request, reply) => {
    const input = parseCatalogRequest(
      catalogProductCreateRequestSchema,
      request.body,
      '商品资料不符合保存要求。'
    )
    const product = await service.createProduct(input)
    return reply.code(201).send(catalogProductResponseSchema.parse({ data: product }))
  })

  app.put<{ Params: { productId: string }; Body: unknown }>(
    '/v1/admin/products/:productId',
    async (request) => {
      const input = parseCatalogRequest(
        catalogProductUpdateRequestSchema,
        request.body,
        '商品资料不符合保存要求。'
      )
      return catalogProductResponseSchema.parse({
        data: await service.updateProduct(request.params.productId, input)
      })
    }
  )

  app.post<{ Body: unknown }>('/v1/admin/product-imports/preview', async (request) => {
    const input = parseCatalogRequest(
      catalogImportPreviewRequestSchema,
      request.body,
      '导入文件内容不符合预检要求。'
    )
    return catalogImportPreviewResponseSchema.parse({
      data: await service.previewImport(input.rows)
    })
  })

  app.post<{ Params: { batchId: string } }>(
    '/v1/admin/product-imports/:batchId/commit',
    async (request, reply) => {
      const result = await service.commitImport(request.params.batchId)
      return reply
        .code(result.replayed ? 200 : 201)
        .send(catalogImportCommitResponseSchema.parse({ data: result }))
    }
  )
}

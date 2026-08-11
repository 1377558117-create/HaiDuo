import {
  inventoryAdjustmentBodySchema,
  inventoryAdjustmentResponseSchema,
  inventoryApiErrorSchema,
  inventoryLedgerResponseSchema,
  inventorySkuListQuerySchema,
  inventorySkuListResponseSchema,
  inventorySkuResponseSchema,
  type InventoryApiError
} from '@haiduo/contracts'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { ZodType } from 'zod'

import type { InventoryDatabase } from './database.js'
import { InventoryDomainError } from './errors.js'
import { createInventoryService } from './service.js'

export interface RegisterInventoryRoutesOptions {
  readonly database: InventoryDatabase
  readonly shouldSimulateLedgerFailure?: () => boolean
}

function parseRequest<T>(schema: ZodType<T>, value: unknown, message: string): T {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new InventoryDomainError(
      400,
      'INVALID_INVENTORY_REQUEST',
      message,
      result.error.flatten()
    )
  }
  return result.data
}

function readIdempotencyKey(request: FastifyRequest) {
  const header = request.headers['idempotency-key']
  if (typeof header !== 'string' || header.trim().length < 8 || header.trim().length > 128) {
    throw new InventoryDomainError(
      400,
      'INVALID_IDEMPOTENCY_KEY',
      'Idempotency-Key 必须为 8 到 128 个字符。'
    )
  }
  return header.trim()
}

export async function registerInventoryRoutes(
  app: FastifyInstance,
  options: RegisterInventoryRoutesOptions
) {
  const service = createInventoryService(options.database, {
    shouldSimulateLedgerFailure: options.shouldSimulateLedgerFailure
  })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof InventoryDomainError) {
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
        code: 'INVENTORY_OPERATION_FAILED',
        message: '库存操作未生效，请使用相同请求安全重试。',
        requestId: request.id
      }
    }
    return reply.code(500).send(inventoryApiErrorSchema.parse(payload))
  })

  app.get('/v1/admin/skus', async (request) => {
    const query = parseRequest(
      inventorySkuListQuerySchema,
      request.query,
      '商品规格筛选条件不符合要求。'
    )
    return inventorySkuListResponseSchema.parse({ data: await service.listSkus(query) })
  })

  app.get<{
    Params: { skuId: string }
    Querystring: { locationId?: string }
  }>('/v1/admin/skus/:skuId/inventory', async (request) => {
    const sku = await service.getSku(request.params.skuId, request.query.locationId ?? 'default')
    if (!sku) {
      throw new InventoryDomainError(404, 'SKU_NOT_FOUND', '没有找到指定的商品规格或库存。')
    }
    return inventorySkuResponseSchema.parse({ data: sku })
  })

  app.get<{
    Params: { skuId: string }
    Querystring: { locationId?: string; limit?: string }
  }>('/v1/admin/skus/:skuId/inventory-ledger', async (request) => {
    const locationId = request.query.locationId ?? 'default'
    const sku = await service.getSku(request.params.skuId, locationId)
    if (!sku) {
      throw new InventoryDomainError(404, 'SKU_NOT_FOUND', '没有找到指定的商品规格或库存。')
    }

    const requestedLimit = Number(request.query.limit ?? 20)
    const limit = Number.isInteger(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 20
    return inventoryLedgerResponseSchema.parse({
      data: await service.listLedger(request.params.skuId, locationId, limit)
    })
  })

  app.post<{ Params: { skuId: string }; Body: unknown }>(
    '/v1/admin/skus/:skuId/inventory-adjustments',
    async (request, reply) => {
      const body = parseRequest(
        inventoryAdjustmentBodySchema,
        request.body,
        '库存调整内容不符合要求。'
      )
      const result = await service.adjustInventory({
        skuId: request.params.skuId,
        idempotencyKey: readIdempotencyKey(request),
        body,
        operatorId: 'haiduo-operations'
      })
      return reply
        .code(result.replayed ? 200 : 201)
        .send(inventoryAdjustmentResponseSchema.parse({ data: result }))
    }
  )
}

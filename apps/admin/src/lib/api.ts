import {
  adminOperationsResponseSchema,
  healthResponseSchema,
  inventoryAdjustmentResponseSchema,
  inventoryApiErrorSchema,
  inventoryLedgerResponseSchema,
  inventorySkuListResponseSchema,
  type AdminOperationsResponse,
  type HealthResponse,
  type InventoryAdjustmentBody,
  type InventoryAdjustmentResult,
  type InventoryAvailability,
  type InventoryLedgerEntry,
  type InventoryLifecycleStatus,
  type InventorySku
} from '@haiduo/contracts'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:3000'

export async function fetchApiHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${apiBaseUrl}/health`, { signal })
  if (!response.ok) {
    throw new Error(`API health request failed with ${response.status}`)
  }

  return healthResponseSchema.parse(await response.json())
}

export async function fetchAdminOperations(signal?: AbortSignal): Promise<AdminOperationsResponse> {
  const response = await fetch(`${apiBaseUrl}/v1/admin/operations`, { signal })
  if (!response.ok) {
    throw new Error(`Admin operations request failed with ${response.status}`)
  }

  return adminOperationsResponseSchema.parse(await response.json())
}

export class InventoryApiClientError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string
  ) {
    super(message)
    this.name = 'InventoryApiClientError'
  }
}

async function readInventoryResponse(response: Response) {
  const payload: unknown = await response.json()
  if (!response.ok) {
    const error = inventoryApiErrorSchema.safeParse(payload)
    if (error.success) {
      throw new InventoryApiClientError(
        response.status,
        error.data.error.code,
        error.data.error.message
      )
    }
    throw new InventoryApiClientError(
      response.status,
      'UNKNOWN_API_ERROR',
      '系统暂时无法完成操作。'
    )
  }
  return payload
}

export interface InventorySkuFilters {
  readonly query?: string
  readonly status?: InventoryLifecycleStatus
  readonly availability?: InventoryAvailability
}

export async function fetchInventorySkus(
  filters: InventorySkuFilters = {},
  signal?: AbortSignal
): Promise<InventorySku[]> {
  const query = new URLSearchParams()
  if (filters.query) query.set('query', filters.query)
  if (filters.status) query.set('status', filters.status)
  if (filters.availability) query.set('availability', filters.availability)
  const suffix = query.size > 0 ? `?${query.toString()}` : ''
  const response = await fetch(`${apiBaseUrl}/v1/admin/skus${suffix}`, { signal })
  return inventorySkuListResponseSchema.parse(await readInventoryResponse(response)).data
}

export async function fetchInventoryLedger(
  skuId: string,
  locationId = 'default',
  signal?: AbortSignal
): Promise<InventoryLedgerEntry[]> {
  const query = new URLSearchParams({ locationId, limit: '12' })
  const response = await fetch(
    `${apiBaseUrl}/v1/admin/skus/${encodeURIComponent(skuId)}/inventory-ledger?${query.toString()}`,
    { signal }
  )
  return inventoryLedgerResponseSchema.parse(await readInventoryResponse(response)).data
}

export async function adjustInventory(
  skuId: string,
  body: InventoryAdjustmentBody,
  idempotencyKey: string
): Promise<InventoryAdjustmentResult> {
  const response = await fetch(
    `${apiBaseUrl}/v1/admin/skus/${encodeURIComponent(skuId)}/inventory-adjustments`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'idempotency-key': idempotencyKey
      },
      body: JSON.stringify(body)
    }
  )
  return inventoryAdjustmentResponseSchema.parse(await readInventoryResponse(response)).data
}

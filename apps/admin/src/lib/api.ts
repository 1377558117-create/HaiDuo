import {
  adminOperationsResponseSchema,
  healthResponseSchema,
  type AdminOperationsResponse,
  type HealthResponse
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

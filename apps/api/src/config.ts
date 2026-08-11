import { z } from 'zod'

const envSchema = z.object({
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3_000),
  CORS_ORIGIN: z.url().default('http://127.0.0.1:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  INVENTORY_DATA_DIR: z.string().trim().min(1).default('data/inventory')
})

export type ApiConfig = z.infer<typeof envSchema>

export function readConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  return envSchema.parse(env)
}

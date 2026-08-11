import { buildApp } from './app.js'
import { readConfig } from './config.js'

const config = readConfig()
const app = await buildApp({
  logger: true,
  corsOrigin: config.CORS_ORIGIN,
  inventoryDataDirectory: config.INVENTORY_DATA_DIR
})

try {
  await app.listen({ host: config.HOST, port: config.PORT })
} catch (error) {
  app.log.error(error)
  process.exitCode = 1
}

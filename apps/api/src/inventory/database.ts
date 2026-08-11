import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

import { PGlite } from '@electric-sql/pglite'

import { inventorySchemaSql, inventorySeedSql } from './schema.js'

export type InventoryDatabase = PGlite

export async function createInventoryDatabase(dataDirectory = 'memory://') {
  const target = dataDirectory === 'memory://' ? dataDirectory : resolve(dataDirectory)
  if (target !== 'memory://') {
    await mkdir(target, { recursive: true })
  }

  const database = await PGlite.create(target)
  await database.exec(inventorySchemaSql)
  await database.exec(inventorySeedSql)
  return database
}

export async function resetInventoryDatabase(database: InventoryDatabase) {
  await database.exec(
    'TRUNCATE catalog_import_batches, inventory_ledger, inventory_levels, skus, products CASCADE;'
  )
  await database.exec(inventorySeedSql)
}

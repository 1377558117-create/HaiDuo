export const inventorySchemaSql = `
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  subcategory TEXT NOT NULL DEFAULT '',
  image_tone TEXT NOT NULL CHECK (image_tone IN ('beef', 'seafood', 'fruit', 'grain', 'gift')),
  cover_image_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('draft', 'on_sale', 'off_sale')),
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE products ADD COLUMN IF NOT EXISTS subtitle TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS cover_image_url TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS skus (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  code TEXT NOT NULL UNIQUE,
  specification TEXT NOT NULL,
  price_fen INTEGER NOT NULL CHECK (price_fen >= 0),
  status TEXT NOT NULL CHECK (status IN ('draft', 'on_sale', 'off_sale')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inventory_levels (
  sku_id TEXT NOT NULL REFERENCES skus(id),
  location_id TEXT NOT NULL,
  stocked_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stocked_quantity >= 0),
  reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (sku_id, location_id),
  CHECK (stocked_quantity >= reserved_quantity)
);

CREATE TABLE IF NOT EXISTS inventory_ledger (
  id TEXT PRIMARY KEY,
  sku_id TEXT NOT NULL,
  location_id TEXT NOT NULL,
  delta INTEGER NOT NULL CHECK (delta <> 0),
  before_quantity INTEGER NOT NULL,
  after_quantity INTEGER NOT NULL,
  reserved_quantity INTEGER NOT NULL CHECK (reserved_quantity >= 0),
  reason_code TEXT NOT NULL CHECK (
    reason_code IN ('purchase_in', 'damage_out', 'return_in', 'manual_correction', 'other')
  ),
  note TEXT NOT NULL DEFAULT '',
  operator_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  request_hash TEXT NOT NULL,
  level_version INTEGER NOT NULL CHECK (level_version > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (sku_id, location_id) REFERENCES inventory_levels(sku_id, location_id),
  CHECK (after_quantity - before_quantity = delta)
);

ALTER TABLE inventory_ledger
  ADD COLUMN IF NOT EXISTS reserved_quantity INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_skus_product_id ON skus(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_ledger_sku_created
  ON inventory_ledger(sku_id, created_at DESC);

CREATE TABLE IF NOT EXISTS catalog_import_batches (
  id TEXT PRIMARY KEY,
  content_hash TEXT NOT NULL,
  normalized_payload TEXT NOT NULL,
  row_count INTEGER NOT NULL CHECK (row_count > 0),
  status TEXT NOT NULL CHECK (status IN ('previewed', 'committed')),
  result_payload TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  committed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_catalog_import_batches_created
  ON catalog_import_batches(created_at DESC);
`

export const inventorySeedSql = `
INSERT INTO products (id, name, category, image_tone, status) VALUES
  ('prod-m9-beef', '澳洲 M9 牛排', '牛肉', 'beef', 'on_sale'),
  ('prod-salmon', '挪威三文鱼', '海鲜', 'seafood', 'on_sale'),
  ('prod-litchi', '当季荔枝礼盒', '水果', 'fruit', 'on_sale'),
  ('prod-rice', '五常有机大米', '粮油', 'grain', 'on_sale')
ON CONFLICT (id) DO NOTHING;

INSERT INTO skus (id, product_id, code, specification, price_fen, status) VALUES
  ('sku-m9-eye', 'prod-m9-beef', 'M9-EYE-200', '眼肉 200g/片', 29800, 'on_sale'),
  ('sku-m9-sirloin', 'prod-m9-beef', 'M9-SIR-200', '西冷 200g/片', 26800, 'on_sale'),
  ('sku-salmon', 'prod-salmon', 'SALMON-500', '500g/份', 39800, 'off_sale'),
  ('sku-litchi', 'prod-litchi', 'LITCHI-GIFT', '2.5kg/箱', 6800, 'on_sale'),
  ('sku-rice', 'prod-rice', 'RICE-WC-2500', '2.5kg/袋', 10800, 'on_sale')
ON CONFLICT (id) DO NOTHING;

INSERT INTO inventory_levels (
  sku_id,
  location_id,
  stocked_quantity,
  reserved_quantity,
  version
) VALUES
  ('sku-m9-eye', 'default', 10, 2, 0),
  ('sku-m9-sirloin', 'default', 6, 1, 0),
  ('sku-salmon', 'default', 8, 0, 0),
  ('sku-litchi', 'default', 0, 0, 0),
  ('sku-rice', 'default', 36, 4, 0)
ON CONFLICT (sku_id, location_id) DO NOTHING;
`

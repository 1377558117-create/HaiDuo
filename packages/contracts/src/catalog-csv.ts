export const catalogCsvHeaders = [
  '商品编码',
  '商品名称',
  '商品副标题',
  '一级分类',
  '二级分类',
  '视觉类型',
  '封面图片地址',
  '商品状态',
  'SKU编码',
  '规格名称',
  '销售价格(元)',
  'SKU状态',
  '期初库存'
] as const

const statusAliases: Record<string, string> = {
  草稿: 'draft',
  销售中: 'on_sale',
  已下架: 'off_sale',
  draft: 'draft',
  on_sale: 'on_sale',
  off_sale: 'off_sale'
}

const imageToneAliases: Record<string, string> = {
  牛肉: 'beef',
  海鲜: 'seafood',
  水果: 'fruit',
  粮油: 'grain',
  礼盒: 'gift',
  beef: 'beef',
  seafood: 'seafood',
  fruit: 'fruit',
  grain: 'grain',
  gift: 'gift'
}

function parseCsvRecords(source: string) {
  const records: string[][] = []
  let record: string[] = []
  let field = ''
  let quoted = false

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (quoted) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          field += '"'
          index += 1
        } else {
          quoted = false
        }
      } else {
        field += character
      }
      continue
    }

    if (character === '"') {
      quoted = true
    } else if (character === ',') {
      record.push(field)
      field = ''
    } else if (character === '\n') {
      record.push(field)
      records.push(record)
      record = []
      field = ''
    } else if (character !== '\r') {
      field += character
    }
  }

  if (quoted) throw new Error('CSV 文件中存在未闭合的双引号。')
  if (field.length > 0 || record.length > 0) {
    record.push(field)
    records.push(record)
  }
  return records
}

function parsePriceFen(value: string): number | string {
  const normalized = value.trim()
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return normalized
  return Math.round(Number(normalized) * 100)
}

function parseInteger(value: string): number | string {
  const normalized = value.trim()
  if (!/^\d+$/.test(normalized)) return normalized
  return Number(normalized)
}

export interface CatalogCsvParseResult {
  readonly rows: Array<Record<string, unknown>>
  readonly rowCount: number
}

export function parseCatalogCsv(source: string): CatalogCsvParseResult {
  const records = parseCsvRecords(source.replace(/^\uFEFF/, ''))
  const headerRecord = records[0]?.map((value) => value.trim())
  if (!headerRecord || headerRecord.every((value) => value.length === 0)) {
    throw new Error('CSV 文件没有表头。')
  }

  const missingHeaders = catalogCsvHeaders.filter((header) => !headerRecord.includes(header))
  if (missingHeaders.length > 0) {
    throw new Error(`CSV 缺少以下列：${missingHeaders.join('、')}`)
  }

  const positions = new Map(headerRecord.map((header, index) => [header, index]))
  const cell = (record: string[], header: (typeof catalogCsvHeaders)[number]) =>
    record[positions.get(header) ?? -1]?.trim() ?? ''

  const rows = records.slice(1).flatMap((record, index) => {
    if (record.every((value) => value.trim().length === 0)) return []
    const productStatus = cell(record, '商品状态')
    const skuStatus = cell(record, 'SKU状态')
    const imageTone = cell(record, '视觉类型')
    return [
      {
        rowNumber: index + 2,
        productId: cell(record, '商品编码'),
        productName: cell(record, '商品名称'),
        subtitle: cell(record, '商品副标题'),
        category: cell(record, '一级分类'),
        subcategory: cell(record, '二级分类'),
        imageTone: imageToneAliases[imageTone] ?? imageTone,
        coverImageUrl: cell(record, '封面图片地址'),
        productStatus: statusAliases[productStatus] ?? productStatus,
        skuId: `sku-${cell(record, 'SKU编码').toLowerCase()}`,
        skuCode: cell(record, 'SKU编码'),
        specification: cell(record, '规格名称'),
        priceFen: parsePriceFen(cell(record, '销售价格(元)')),
        skuStatus: statusAliases[skuStatus] ?? skuStatus,
        openingStock: parseInteger(cell(record, '期初库存'))
      }
    ]
  })

  return { rows, rowCount: rows.length }
}

export function createCatalogCsvTemplate() {
  return `\uFEFF${catalogCsvHeaders.join(',')}\r\n`
}

import { z } from 'zod'

export const moneyFenSchema = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('haiduo-api'),
  version: z.string(),
  timestamp: z.string().datetime()
})

export type HealthResponse = z.infer<typeof healthResponseSchema>

export const productSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  subtitle: z.string().min(1),
  category: z.string().min(1),
  subcategory: z.string().min(1),
  priceFen: moneyFenSchema,
  salesCount: z.number().int().nonnegative(),
  imageTone: z.enum(['beef', 'seafood', 'fruit', 'grain', 'gift'])
})

export type ProductSummary = z.infer<typeof productSummarySchema>

export const homeCatalogResponseSchema = z.object({
  banner: z.object({
    title: z.string(),
    subtitle: z.string(),
    actionLabel: z.string()
  }),
  categories: z.array(z.string().min(1)),
  categoryTree: z.array(
    z.object({
      name: z.string().min(1),
      children: z.array(z.string().min(1)).min(1)
    })
  ),
  products: z.array(productSummarySchema)
})

export type HomeCatalogResponse = z.infer<typeof homeCatalogResponseSchema>

export const distributionPolicyResponseSchema = z.object({
  status: z.literal('draft'),
  firstTierDirectBps: z.number().int().nonnegative(),
  secondTierDirectBps: z.number().int().nonnegative(),
  upstreamTeamBps: z.number().int().nonnegative(),
  minimumWithdrawalFen: moneyFenSchema,
  settlementTrigger: z.literal('confirmed_receipt'),
  bindingRule: z.literal('first_click_permanent')
})

export type DistributionPolicyResponse = z.infer<typeof distributionPolicyResponseSchema>

export const adminProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  priceFen: moneyFenSchema,
  stock: z.number().int().nonnegative(),
  salesCount: z.number().int().nonnegative(),
  status: z.enum(['on_sale', 'draft', 'sold_out']),
  imageTone: z.enum(['beef', 'seafood', 'fruit']),
  updatedAt: z.string().min(1)
})

export type AdminProduct = z.infer<typeof adminProductSchema>

export const adminOrderSchema = z.object({
  id: z.string().min(1),
  buyer: z.string().min(1),
  phoneMasked: z.string().min(1),
  itemSummary: z.string().min(1),
  amountFen: moneyFenSchema,
  status: z.enum(['pending_payment', 'pending_shipment', 'shipped', 'completed', 'refund_review']),
  createdAt: z.string().min(1)
})

export type AdminOrder = z.infer<typeof adminOrderSchema>

export const adminRefundSchema = z.object({
  id: z.string().min(1),
  orderId: z.string().min(1),
  buyer: z.string().min(1),
  amountFen: moneyFenSchema,
  reason: z.string().min(1),
  status: z.enum(['pending', 'approved', 'rejected']),
  appliedAt: z.string().min(1)
})

export type AdminRefund = z.infer<typeof adminRefundSchema>

export const adminDistributorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  mobileMasked: z.string().min(1),
  level: z.enum(['first', 'second']),
  teamSize: z.number().int().nonnegative(),
  totalCommissionFen: moneyFenSchema,
  status: z.enum(['active', 'pending']),
  joinedAt: z.string().min(1)
})

export type AdminDistributor = z.infer<typeof adminDistributorSchema>

export const adminCommissionSchema = z.object({
  id: z.string().min(1),
  orderId: z.string().min(1),
  beneficiary: z.string().min(1),
  source: z.string().min(1),
  amountFen: moneyFenSchema,
  type: z.enum(['direct', 'team']),
  status: z.enum(['pending', 'settled']),
  occurredAt: z.string().min(1)
})

export type AdminCommission = z.infer<typeof adminCommissionSchema>

export const adminWithdrawalSchema = z.object({
  id: z.string().min(1),
  applicant: z.string().min(1),
  amountFen: moneyFenSchema,
  method: z.literal('微信零钱'),
  status: z.enum(['pending', 'approved', 'transferred']),
  appliedAt: z.string().min(1)
})

export type AdminWithdrawal = z.infer<typeof adminWithdrawalSchema>

export const adminCreativeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  type: z.enum(['poster', 'banner', 'copy']),
  badge: z.string().min(1),
  updatedAt: z.string().min(1)
})

export type AdminCreative = z.infer<typeof adminCreativeSchema>

export const adminCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  productCount: z.number().int().nonnegative(),
  enabled: z.boolean(),
  sort: z.number().int().nonnegative()
})

export type AdminCategory = z.infer<typeof adminCategorySchema>

export const adminBannerSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  status: z.enum(['online', 'scheduled', 'offline']),
  scheduledAt: z.string().min(1)
})

export type AdminBanner = z.infer<typeof adminBannerSchema>

export const adminOperationsResponseSchema = z.object({
  overview: z.object({
    todayOrders: z.number().int().nonnegative(),
    todaySalesFen: moneyFenSchema,
    pendingShipment: z.number().int().nonnegative(),
    pendingWithdrawals: z.number().int().nonnegative(),
    sevenDaySalesFen: z.array(moneyFenSchema).length(7),
    updatedAt: z.string().min(1)
  }),
  products: z.array(adminProductSchema),
  orders: z.array(adminOrderSchema),
  refunds: z.array(adminRefundSchema),
  distributors: z.array(adminDistributorSchema),
  commissions: z.array(adminCommissionSchema),
  withdrawals: z.array(adminWithdrawalSchema),
  creatives: z.array(adminCreativeSchema),
  categories: z.array(adminCategorySchema),
  banners: z.array(adminBannerSchema),
  policy: distributionPolicyResponseSchema
})

export type AdminOperationsResponse = z.infer<typeof adminOperationsResponseSchema>

export const inventoryLifecycleStatusSchema = z.enum(['draft', 'on_sale', 'off_sale'])
export const inventoryAvailabilitySchema = z.enum(['in_stock', 'sold_out'])
export const catalogImageToneSchema = z.enum(['beef', 'seafood', 'fruit', 'grain', 'gift'])
export const inventoryReasonCodeSchema = z.enum([
  'purchase_in',
  'damage_out',
  'return_in',
  'manual_correction',
  'other'
])

export const inventoryAdjustmentBodySchema = z
  .object({
    locationId: z.string().trim().min(1).max(64).default('default'),
    delta: z
      .number()
      .int()
      .min(-1_000_000)
      .max(1_000_000)
      .refine((value) => value !== 0, { message: '调整数量不能为 0' }),
    reasonCode: inventoryReasonCodeSchema,
    note: z.string().trim().max(300).default(''),
    expectedVersion: z.number().int().nonnegative()
  })
  .strict()
  .superRefine((value, context) => {
    if (value.reasonCode === 'other' && value.note.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['note'],
        message: '选择“其他”原因时需要填写备注'
      })
    }
  })

export const inventorySkuListQuerySchema = z
  .object({
    query: z.string().trim().max(100).optional(),
    status: inventoryLifecycleStatusSchema.optional(),
    availability: inventoryAvailabilitySchema.optional()
  })
  .strict()

export const inventorySkuSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  specification: z.string().min(1),
  productId: z.string().min(1),
  productName: z.string().min(1),
  category: z.string().min(1),
  imageTone: catalogImageToneSchema,
  productStatus: inventoryLifecycleStatusSchema,
  productVersion: z.number().int().nonnegative(),
  skuStatus: inventoryLifecycleStatusSchema,
  priceFen: moneyFenSchema,
  locationId: z.string().min(1),
  stockedQuantity: z.number().int().nonnegative(),
  reservedQuantity: z.number().int().nonnegative(),
  availableQuantity: z.number().int().nonnegative(),
  version: z.number().int().nonnegative(),
  availability: inventoryAvailabilitySchema,
  sellable: z.boolean(),
  updatedAt: z.string().datetime()
})

export const inventoryLedgerEntrySchema = z.object({
  id: z.string().min(1),
  skuId: z.string().min(1),
  locationId: z.string().min(1),
  delta: z.number().int(),
  beforeQuantity: z.number().int().nonnegative(),
  afterQuantity: z.number().int().nonnegative(),
  reasonCode: inventoryReasonCodeSchema,
  note: z.string(),
  operatorId: z.string().min(1),
  idempotencyKey: z.string().min(1),
  levelVersion: z.number().int().positive(),
  createdAt: z.string().datetime()
})

export const inventoryAdjustmentResultSchema = z.object({
  adjustmentId: z.string().min(1),
  skuId: z.string().min(1),
  locationId: z.string().min(1),
  delta: z.number().int(),
  stockedQuantity: z.number().int().nonnegative(),
  reservedQuantity: z.number().int().nonnegative(),
  availableQuantity: z.number().int().nonnegative(),
  version: z.number().int().nonnegative(),
  reasonCode: inventoryReasonCodeSchema,
  adjustedAt: z.string().datetime(),
  replayed: z.boolean()
})

export const inventorySkuListResponseSchema = z.object({
  data: z.array(inventorySkuSchema)
})
export const inventorySkuResponseSchema = z.object({ data: inventorySkuSchema })
export const inventoryLedgerResponseSchema = z.object({
  data: z.array(inventoryLedgerEntrySchema)
})
export const inventoryAdjustmentResponseSchema = z.object({
  data: inventoryAdjustmentResultSchema
})
export const inventoryApiErrorSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.unknown().optional(),
    requestId: z.string().min(1)
  })
})

export type InventoryLifecycleStatus = z.infer<typeof inventoryLifecycleStatusSchema>
export type InventoryAvailability = z.infer<typeof inventoryAvailabilitySchema>
export type InventoryReasonCode = z.infer<typeof inventoryReasonCodeSchema>
export type InventoryAdjustmentBody = z.infer<typeof inventoryAdjustmentBodySchema>
export type InventorySkuListQuery = z.infer<typeof inventorySkuListQuerySchema>
export type InventorySku = z.infer<typeof inventorySkuSchema>
export type InventoryLedgerEntry = z.infer<typeof inventoryLedgerEntrySchema>
export type InventoryAdjustmentResult = z.infer<typeof inventoryAdjustmentResultSchema>
export type InventoryApiError = z.infer<typeof inventoryApiErrorSchema>

const catalogIdentifierSchema = z
  .string()
  .trim()
  .min(3)
  .max(64)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]+$/, '仅支持字母、数字、下划线和短横线')

const catalogProductFields = {
  name: z.string().trim().min(1).max(100),
  subtitle: z.string().trim().max(160).default(''),
  category: z.string().trim().min(1).max(50),
  subcategory: z.string().trim().max(50).default(''),
  imageTone: catalogImageToneSchema,
  coverImageUrl: z.union([z.literal(''), z.url()]).default(''),
  status: inventoryLifecycleStatusSchema
}

export const catalogSkuWriteSchema = z
  .object({
    id: catalogIdentifierSchema,
    code: z.string().trim().min(2).max(64),
    specification: z.string().trim().min(1).max(100),
    priceFen: moneyFenSchema,
    status: inventoryLifecycleStatusSchema,
    openingStock: z.number().int().nonnegative().max(1_000_000).default(0)
  })
  .strict()

export const catalogProductCreateRequestSchema = z
  .object({
    id: catalogIdentifierSchema,
    ...catalogProductFields,
    skus: z.array(catalogSkuWriteSchema).min(1).max(100)
  })
  .strict()

export const catalogProductUpdateRequestSchema = z
  .object({
    ...catalogProductFields,
    expectedVersion: z.number().int().nonnegative(),
    skus: z.array(catalogSkuWriteSchema).min(1).max(100)
  })
  .strict()

export const catalogProductSkuSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  specification: z.string().min(1),
  priceFen: moneyFenSchema,
  status: inventoryLifecycleStatusSchema,
  locationId: z.string().min(1),
  stockedQuantity: z.number().int().nonnegative(),
  reservedQuantity: z.number().int().nonnegative(),
  availableQuantity: z.number().int().nonnegative(),
  inventoryVersion: z.number().int().nonnegative()
})

export const catalogProductDetailSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  subtitle: z.string(),
  category: z.string().min(1),
  subcategory: z.string(),
  imageTone: catalogImageToneSchema,
  coverImageUrl: z.string(),
  status: inventoryLifecycleStatusSchema,
  version: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  skus: z.array(catalogProductSkuSchema)
})

export const catalogProductResponseSchema = z.object({ data: catalogProductDetailSchema })

export const catalogImportRowSchema = z
  .object({
    rowNumber: z.number().int().positive(),
    productId: catalogIdentifierSchema,
    productName: catalogProductFields.name,
    subtitle: catalogProductFields.subtitle,
    category: catalogProductFields.category,
    subcategory: catalogProductFields.subcategory,
    imageTone: catalogImageToneSchema,
    coverImageUrl: catalogProductFields.coverImageUrl,
    productStatus: inventoryLifecycleStatusSchema,
    skuId: catalogIdentifierSchema,
    skuCode: catalogSkuWriteSchema.shape.code,
    specification: catalogSkuWriteSchema.shape.specification,
    priceFen: catalogSkuWriteSchema.shape.priceFen,
    skuStatus: inventoryLifecycleStatusSchema,
    openingStock: catalogSkuWriteSchema.shape.openingStock
  })
  .strict()

export const catalogImportPreviewRequestSchema = z
  .object({ rows: z.array(z.unknown()).min(1).max(500) })
  .strict()

export const catalogImportIssueSchema = z.object({
  rowNumber: z.number().int().positive(),
  field: z.string().min(1),
  message: z.string().min(1)
})

export const catalogImportPreviewResponseSchema = z.object({
  data: z.object({
    batchId: z.string().nullable(),
    valid: z.boolean(),
    rowCount: z.number().int().nonnegative(),
    productCount: z.number().int().nonnegative(),
    skuCount: z.number().int().nonnegative(),
    issues: z.array(catalogImportIssueSchema)
  })
})

export const catalogImportCommitResponseSchema = z.object({
  data: z.object({
    batchId: z.string().min(1),
    productCount: z.number().int().nonnegative(),
    skuCount: z.number().int().nonnegative(),
    openingStockTotal: z.number().int().nonnegative(),
    committedAt: z.string().datetime(),
    replayed: z.boolean()
  })
})

export type CatalogImageTone = z.infer<typeof catalogImageToneSchema>
export type CatalogSkuWrite = z.infer<typeof catalogSkuWriteSchema>
export type CatalogProductCreateRequest = z.infer<typeof catalogProductCreateRequestSchema>
export type CatalogProductUpdateRequest = z.infer<typeof catalogProductUpdateRequestSchema>
export type CatalogProductDetail = z.infer<typeof catalogProductDetailSchema>
export type CatalogImportRow = z.infer<typeof catalogImportRowSchema>
export type CatalogImportIssue = z.infer<typeof catalogImportIssueSchema>
export type CatalogImportPreviewResponse = z.infer<typeof catalogImportPreviewResponseSchema>
export type CatalogImportCommitResponse = z.infer<typeof catalogImportCommitResponseSchema>

export * from './catalog-csv.js'

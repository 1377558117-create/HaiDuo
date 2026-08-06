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

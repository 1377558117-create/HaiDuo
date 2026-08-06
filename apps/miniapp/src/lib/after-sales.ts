import type { ProductSummary } from '@haiduo/contracts'
import Taro from '@tarojs/taro'

import { findOrder, formatOrderTime, updateOrderStatus, type OrderStatus } from './orders'

export const afterSalesStorageKey = 'haiduo:after-sales:v1'

export type AfterSaleType = 'refund_only' | 'return_refund'
export type AfterSaleStatus =
  'pending_review' | 'waiting_return' | 'refunding' | 'completed' | 'rejected' | 'canceled'

export type AfterSaleSourceStatus = Extract<
  OrderStatus,
  'pending_shipment' | 'shipped' | 'completed'
>

export interface AfterSaleItemSnapshot {
  readonly productId: string
  readonly name: string
  readonly specification: string
  readonly quantity: number
  readonly unitPriceFen: number
  readonly imageTone: ProductSummary['imageTone']
}

export interface AfterSaleTimelineEvent {
  readonly time: string
  readonly title: string
  readonly description: string
}

export interface AfterSaleApplication {
  readonly id: string
  readonly orderId: string
  readonly sourceOrderStatus: AfterSaleSourceStatus
  readonly type: AfterSaleType
  readonly status: AfterSaleStatus
  readonly item: AfterSaleItemSnapshot
  readonly refundFen: number
  readonly reason: string
  readonly description: string
  readonly evidenceCount: number
  readonly createdAt: string
  readonly updatedAt: string
  readonly timeline: readonly AfterSaleTimelineEvent[]
}

export interface CreateAfterSaleInput {
  readonly orderId: string
  readonly productId: string
  readonly specification: string
  readonly type: AfterSaleType
  readonly quantity: number
  readonly reason: string
  readonly description: string
  readonly evidenceCount: number
}

export const afterSaleTypeMeta: Record<
  AfterSaleType,
  { readonly label: string; readonly description: string; readonly icon: string }
> = {
  refund_only: {
    label: '仅退款',
    description: '无需寄回商品，商家审核后退款',
    icon: '退'
  },
  return_refund: {
    label: '退货退款',
    description: '审核通过后寄回商品并退款',
    icon: '寄'
  }
}

export const afterSaleStatusMeta: Record<
  AfterSaleStatus,
  {
    readonly label: string
    readonly title: string
    readonly description: string
    readonly tone: string
  }
> = {
  pending_review: {
    label: '待商家审核',
    title: '售后申请已提交',
    description: '商家将在 1—3 个工作日内处理，请留意进度更新',
    tone: 'review'
  },
  waiting_return: {
    label: '等待寄回',
    title: '商家已同意申请',
    description: '请按商家提供的退货地址及时寄回商品',
    tone: 'return'
  },
  refunding: {
    label: '退款处理中',
    title: '退款正在原路退回',
    description: '退款到账时间以支付渠道实际处理进度为准',
    tone: 'refunding'
  },
  completed: {
    label: '退款成功',
    title: '本次售后已完成',
    description: '退款已按原支付方式退回，请注意查收',
    tone: 'completed'
  },
  rejected: {
    label: '申请未通过',
    title: '商家未通过本次申请',
    description: '如有疑问，可联系海朵客服进一步沟通',
    tone: 'rejected'
  },
  canceled: {
    label: '申请已取消',
    title: '本次售后已取消',
    description: '订单已恢复至申请前状态，如有需要可重新申请',
    tone: 'canceled'
  }
}

const afterSaleTypes: readonly AfterSaleType[] = ['refund_only', 'return_refund']
const afterSaleStatuses: readonly AfterSaleStatus[] = [
  'pending_review',
  'waiting_return',
  'refunding',
  'completed',
  'rejected',
  'canceled'
]
const sourceStatuses: readonly AfterSaleSourceStatus[] = [
  'pending_shipment',
  'shipped',
  'completed'
]

const isAfterSaleItem = (value: unknown): value is AfterSaleItemSnapshot => {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<AfterSaleItemSnapshot>
  return (
    typeof item.productId === 'string' &&
    typeof item.name === 'string' &&
    typeof item.specification === 'string' &&
    typeof item.quantity === 'number' &&
    Number.isFinite(item.quantity) &&
    item.quantity > 0 &&
    typeof item.unitPriceFen === 'number' &&
    Number.isFinite(item.unitPriceFen) &&
    typeof item.imageTone === 'string'
  )
}

const isTimelineEvent = (value: unknown): value is AfterSaleTimelineEvent => {
  if (!value || typeof value !== 'object') return false
  const event = value as Partial<AfterSaleTimelineEvent>
  return (
    typeof event.time === 'string' &&
    typeof event.title === 'string' &&
    typeof event.description === 'string'
  )
}

const isAfterSaleApplication = (value: unknown): value is AfterSaleApplication => {
  if (!value || typeof value !== 'object') return false
  const application = value as Partial<AfterSaleApplication>
  return (
    typeof application.id === 'string' &&
    typeof application.orderId === 'string' &&
    sourceStatuses.includes(application.sourceOrderStatus as AfterSaleSourceStatus) &&
    afterSaleTypes.includes(application.type as AfterSaleType) &&
    afterSaleStatuses.includes(application.status as AfterSaleStatus) &&
    isAfterSaleItem(application.item) &&
    typeof application.refundFen === 'number' &&
    Number.isFinite(application.refundFen) &&
    typeof application.reason === 'string' &&
    typeof application.description === 'string' &&
    typeof application.evidenceCount === 'number' &&
    Number.isFinite(application.evidenceCount) &&
    typeof application.createdAt === 'string' &&
    typeof application.updatedAt === 'string' &&
    Array.isArray(application.timeline) &&
    application.timeline.every(isTimelineEvent)
  )
}

export const writeAfterSales = (
  applications: readonly AfterSaleApplication[]
): AfterSaleApplication[] => {
  const validApplications = applications.filter(isAfterSaleApplication)
  Taro.setStorageSync(afterSalesStorageKey, validApplications)
  return validApplications
}

export const readAfterSales = (): AfterSaleApplication[] => {
  try {
    const storedApplications = Taro.getStorageSync<unknown>(afterSalesStorageKey)
    if (Array.isArray(storedApplications)) {
      return storedApplications
        .filter(isAfterSaleApplication)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    }
  } catch {
    return []
  }

  return []
}

export const findAfterSale = (id: string): AfterSaleApplication | undefined =>
  readAfterSales().find((application) => application.id === id)

export const findAfterSaleByOrder = (orderId: string): AfterSaleApplication | undefined => {
  const applications = readAfterSales().filter((application) => application.orderId === orderId)
  return applications.find((application) => application.status !== 'canceled') ?? applications[0]
}

const createAfterSaleId = (now: Date) => {
  const datePart = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('')
  return `AS${datePart}${String(now.getTime()).slice(-6)}`
}

const resolveSourceStatus = (status: OrderStatus): AfterSaleSourceStatus | undefined => {
  if (sourceStatuses.includes(status as AfterSaleSourceStatus)) {
    return status as AfterSaleSourceStatus
  }

  // 兼容旧版已直接标记为售后的本地订单，由专用售后记录接管后续状态。
  if (status === 'after_sale') return 'completed'
  return undefined
}

export const createAfterSale = (input: CreateAfterSaleInput): AfterSaleApplication => {
  const applications = readAfterSales()
  const existing = applications.find(
    (application) => application.orderId === input.orderId && application.status !== 'canceled'
  )
  if (existing) return existing

  const order = findOrder(input.orderId)
  if (!order) throw new Error('没有找到对应订单')

  const sourceOrderStatus = resolveSourceStatus(order.status)
  if (!sourceOrderStatus) throw new Error('当前订单状态暂不支持申请售后')
  if (sourceOrderStatus === 'pending_shipment' && input.type !== 'refund_only') {
    throw new Error('待发货订单仅支持申请退款')
  }

  const orderItem = order.items.find(
    (item) => item.productId === input.productId && item.specification === input.specification
  )
  if (!orderItem) throw new Error('没有找到申请售后的商品')

  const quantity = Math.max(1, Math.min(Math.floor(input.quantity), orderItem.quantity))
  const now = new Date()
  const timestamp = now.toISOString()
  const application: AfterSaleApplication = {
    id: createAfterSaleId(now),
    orderId: order.id,
    sourceOrderStatus,
    type: input.type,
    status: 'pending_review',
    item: {
      productId: orderItem.productId,
      name: orderItem.name,
      specification: orderItem.specification,
      quantity,
      unitPriceFen: orderItem.unitPriceFen,
      imageTone: orderItem.imageTone
    },
    refundFen: orderItem.unitPriceFen * quantity,
    reason: input.reason.trim(),
    description: input.description.trim(),
    evidenceCount: Math.max(0, Math.min(3, Math.floor(input.evidenceCount))),
    createdAt: timestamp,
    updatedAt: timestamp,
    timeline: [
      {
        time: timestamp,
        title: '售后申请已提交',
        description: '申请资料已送达商家，当前等待审核'
      }
    ]
  }

  writeAfterSales([application, ...applications])
  updateOrderStatus(order.id, 'after_sale')
  return application
}

export const cancelAfterSale = (id: string): AfterSaleApplication | undefined => {
  let updatedApplication: AfterSaleApplication | undefined
  const timestamp = new Date().toISOString()
  const applications = readAfterSales().map((application) => {
    if (application.id !== id || application.status !== 'pending_review') return application

    updatedApplication = {
      ...application,
      status: 'canceled',
      updatedAt: timestamp,
      timeline: [
        {
          time: timestamp,
          title: '申请已取消',
          description: '您已主动取消本次售后申请'
        },
        ...application.timeline
      ]
    }
    return updatedApplication
  })

  if (!updatedApplication) return undefined
  writeAfterSales(applications)
  updateOrderStatus(updatedApplication.orderId, updatedApplication.sourceOrderStatus)
  return updatedApplication
}

export const formatAfterSaleTime = (value: string) => formatOrderTime(value)

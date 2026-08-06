import type { ProductSummary } from '@haiduo/contracts'
import Taro from '@tarojs/taro'

export const ordersStorageKey = 'haiduo:orders:v1'

export type OrderStatus =
  'pending_payment' | 'pending_shipment' | 'shipped' | 'completed' | 'canceled' | 'after_sale'

export interface CustomerOrderItem {
  readonly productId: string
  readonly name: string
  readonly specification: string
  readonly quantity: number
  readonly unitPriceFen: number
  readonly imageTone: ProductSummary['imageTone']
  readonly needsColdChain: boolean
}

export interface LogisticsEvent {
  readonly time: string
  readonly content: string
}

export interface CustomerOrder {
  readonly id: string
  readonly status: OrderStatus
  readonly createdAt: string
  readonly merchandiseFen: number
  readonly shippingFen: number
  readonly totalFen: number
  readonly consignee: string
  readonly phoneMasked: string
  readonly address: string
  readonly items: readonly CustomerOrderItem[]
  readonly logisticsCompany?: string
  readonly trackingNumber?: string
  readonly logistics: readonly LogisticsEvent[]
}

export interface CreateOrderLine {
  readonly product: ProductSummary
  readonly specification: string
  readonly quantity: number
  readonly needsColdChain: boolean
}

export interface OrderRecipientSnapshot {
  readonly consignee: string
  readonly phoneMasked: string
  readonly address: string
}

export const orderStatusMeta: Record<
  OrderStatus,
  { readonly label: string; readonly description: string; readonly tone: string }
> = {
  pending_payment: {
    label: '待付款',
    description: '订单已创建，请在 30 分钟内完成支付',
    tone: 'pending-payment'
  },
  pending_shipment: {
    label: '待发货',
    description: '付款已确认，商家正在为您备货',
    tone: 'pending-shipment'
  },
  shipped: {
    label: '待收货',
    description: '商品已发出，请注意查收',
    tone: 'shipped'
  },
  completed: {
    label: '已完成',
    description: '订单已完成，感谢您的选购',
    tone: 'completed'
  },
  canceled: {
    label: '已取消',
    description: '订单已取消，未产生扣款',
    tone: 'canceled'
  },
  after_sale: {
    label: '退款售后',
    description: '售后申请处理中，请留意进度',
    tone: 'after-sale'
  }
}

const seedOrders: readonly CustomerOrder[] = [
  {
    id: 'HD202608050018',
    status: 'pending_shipment',
    createdAt: '2026-08-05T15:48:00+08:00',
    merchandiseFen: 59_600,
    shippingFen: 0,
    totalFen: 59_600,
    consignee: '张女士',
    phoneMasked: '138****8888',
    address: '广东省广州市番禺区海朵路 88 号',
    items: [
      {
        productId: 'sku-m9-steak',
        name: '澳洲 M9 眼肉牛排',
        specification: '200g/片',
        quantity: 2,
        unitPriceFen: 29_800,
        imageTone: 'beef',
        needsColdChain: true
      }
    ],
    logistics: []
  },
  {
    id: 'HD202608040086',
    status: 'shipped',
    createdAt: '2026-08-04T18:26:00+08:00',
    merchandiseFen: 39_800,
    shippingFen: 0,
    totalFen: 39_800,
    consignee: '张女士',
    phoneMasked: '138****8888',
    address: '广东省广州市番禺区海朵路 88 号',
    items: [
      {
        productId: 'sku-salmon',
        name: '挪威三文鱼',
        specification: '500g/份',
        quantity: 1,
        unitPriceFen: 39_800,
        imageTone: 'seafood',
        needsColdChain: true
      }
    ],
    logisticsCompany: '顺丰冷运',
    trackingNumber: 'SF1234567890123',
    logistics: [
      { time: '2026-08-06 10:45', content: '快件已发出【广州集散中心】' },
      { time: '2026-08-06 08:20', content: '快件到达【广州番禺冷运中心】' },
      { time: '2026-08-05 22:30', content: '订单已交由顺丰冷运承运' }
    ]
  },
  {
    id: 'HD202608030063',
    status: 'completed',
    createdAt: '2026-08-03T10:05:00+08:00',
    merchandiseFen: 6_800,
    shippingFen: 1_200,
    totalFen: 8_000,
    consignee: '张女士',
    phoneMasked: '138****8888',
    address: '广东省广州市番禺区海朵路 88 号',
    items: [
      {
        productId: 'sku-litchi',
        name: '当季荔枝礼盒',
        specification: '2.5kg/箱',
        quantity: 1,
        unitPriceFen: 6_800,
        imageTone: 'fruit',
        needsColdChain: true
      }
    ],
    logisticsCompany: '顺丰速运',
    trackingNumber: 'SF9876543210063',
    logistics: [
      { time: '2026-08-04 16:18', content: '订单已签收，感谢使用顺丰速运' },
      { time: '2026-08-04 09:12', content: '快件正在派送中，请保持电话畅通' },
      { time: '2026-08-03 18:42', content: '订单已由产地仓发出' }
    ]
  }
]

const orderStatuses: readonly OrderStatus[] = [
  'pending_payment',
  'pending_shipment',
  'shipped',
  'completed',
  'canceled',
  'after_sale'
]

const isOrderStatus = (value: unknown): value is OrderStatus =>
  typeof value === 'string' && orderStatuses.includes(value as OrderStatus)

const isOrderItem = (value: unknown): value is CustomerOrderItem => {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<CustomerOrderItem>
  return (
    typeof item.productId === 'string' &&
    typeof item.name === 'string' &&
    typeof item.specification === 'string' &&
    typeof item.quantity === 'number' &&
    Number.isFinite(item.quantity) &&
    typeof item.unitPriceFen === 'number' &&
    Number.isFinite(item.unitPriceFen) &&
    typeof item.imageTone === 'string' &&
    typeof item.needsColdChain === 'boolean'
  )
}

const isOrder = (value: unknown): value is CustomerOrder => {
  if (!value || typeof value !== 'object') return false
  const order = value as Partial<CustomerOrder>
  return (
    typeof order.id === 'string' &&
    isOrderStatus(order.status) &&
    typeof order.createdAt === 'string' &&
    typeof order.merchandiseFen === 'number' &&
    typeof order.shippingFen === 'number' &&
    typeof order.totalFen === 'number' &&
    typeof order.consignee === 'string' &&
    typeof order.phoneMasked === 'string' &&
    typeof order.address === 'string' &&
    Array.isArray(order.items) &&
    order.items.every(isOrderItem) &&
    Array.isArray(order.logistics)
  )
}

export const writeOrders = (orders: readonly CustomerOrder[]): CustomerOrder[] => {
  const validOrders = orders.filter(isOrder)
  Taro.setStorageSync(ordersStorageKey, validOrders)
  return validOrders
}

export const readOrders = (): CustomerOrder[] => {
  try {
    const storedOrders = Taro.getStorageSync<unknown>(ordersStorageKey)
    if (Array.isArray(storedOrders)) return storedOrders.filter(isOrder)
  } catch {
    return [...seedOrders]
  }

  return writeOrders(seedOrders)
}

const createOrderId = (now: Date) => {
  const datePart = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('')
  return `HD${datePart}${String(now.getTime()).slice(-6)}`
}

export const createPendingOrder = (
  lines: readonly CreateOrderLine[],
  shippingFen: number,
  recipient: OrderRecipientSnapshot
): CustomerOrder => {
  const now = new Date()
  const merchandiseFen = lines.reduce((sum, line) => sum + line.product.priceFen * line.quantity, 0)
  const order = {
    id: createOrderId(now),
    status: 'pending_payment',
    createdAt: now.toISOString(),
    merchandiseFen,
    shippingFen,
    totalFen: merchandiseFen + shippingFen,
    consignee: recipient.consignee,
    phoneMasked: recipient.phoneMasked,
    address: recipient.address,
    items: lines.map((line) => ({
      productId: line.product.id,
      name: line.product.name,
      specification: line.specification,
      quantity: line.quantity,
      unitPriceFen: line.product.priceFen,
      imageTone: line.product.imageTone,
      needsColdChain: line.needsColdChain
    })),
    logistics: []
  } satisfies CustomerOrder

  writeOrders([order, ...readOrders()])
  return order
}

export const findOrder = (id: string): CustomerOrder | undefined =>
  readOrders().find((order) => order.id === id)

export const updateOrderStatus = (id: string, status: OrderStatus): CustomerOrder | undefined => {
  let updatedOrder: CustomerOrder | undefined
  const orders = readOrders().map((order) => {
    if (order.id !== id) return order

    const logistics =
      status === 'completed' && order.status !== 'completed'
        ? [
            {
              time: formatOrderTime(new Date().toISOString()),
              content: '收货人已确认收货，订单完成'
            },
            ...order.logistics
          ]
        : order.logistics
    updatedOrder = { ...order, status, logistics }
    return updatedOrder
  })

  writeOrders(orders)
  return updatedOrder
}

export const formatOrderTime = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

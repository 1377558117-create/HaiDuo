export type OrderStatus =
  'pending_payment' | 'pending_fulfillment' | 'shipped' | 'completed' | 'cancelled'

export type OrderAction = 'pay' | 'cancel' | 'ship' | 'confirm_receipt' | 'auto_confirm_receipt'

const transitions: Readonly<Record<OrderStatus, Partial<Record<OrderAction, OrderStatus>>>> = {
  pending_payment: {
    pay: 'pending_fulfillment',
    cancel: 'cancelled'
  },
  pending_fulfillment: {},
  shipped: {
    confirm_receipt: 'completed',
    auto_confirm_receipt: 'completed'
  },
  completed: {},
  cancelled: {}
}

export class InvalidOrderTransitionError extends Error {
  constructor(status: OrderStatus, action: OrderAction) {
    super(`Order action "${action}" is not allowed from status "${status}"`)
    this.name = 'InvalidOrderTransitionError'
  }
}

export function transitionOrder(status: OrderStatus, action: OrderAction): OrderStatus {
  if (status === 'pending_fulfillment' && action === 'ship') {
    return 'shipped'
  }

  const next = transitions[status][action]
  if (!next) {
    throw new InvalidOrderTransitionError(status, action)
  }

  return next
}

const MINUTE_MS = 60 * 1_000
const DAY_MS = 24 * 60 * MINUTE_MS

export function paymentExpiresAt(createdAt: Date): Date {
  return new Date(createdAt.getTime() + 30 * MINUTE_MS)
}

export function autoConfirmReceiptAt(shippedAt: Date): Date {
  return new Date(shippedAt.getTime() + 15 * DAY_MS)
}

export function afterSaleClosesAt(completedAt: Date): Date {
  return new Date(completedAt.getTime() + 7 * DAY_MS)
}

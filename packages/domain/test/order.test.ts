import { describe, expect, it } from 'vitest'

import {
  InvalidOrderTransitionError,
  afterSaleClosesAt,
  autoConfirmReceiptAt,
  paymentExpiresAt,
  transitionOrder
} from '../src/index.js'

describe('order state machine', () => {
  it('runs the paid order happy path', () => {
    const paid = transitionOrder('pending_payment', 'pay')
    const shipped = transitionOrder(paid, 'ship')
    const completed = transitionOrder(shipped, 'confirm_receipt')

    expect(completed).toBe('completed')
  })

  it('allows cancellation only before payment in the core state machine', () => {
    expect(transitionOrder('pending_payment', 'cancel')).toBe('cancelled')
    expect(() => transitionOrder('shipped', 'cancel')).toThrow(InvalidOrderTransitionError)
  })

  it('derives PRD timeout boundaries', () => {
    const base = new Date('2026-08-05T00:00:00.000Z')

    expect(paymentExpiresAt(base).toISOString()).toBe('2026-08-05T00:30:00.000Z')
    expect(autoConfirmReceiptAt(base).toISOString()).toBe('2026-08-20T00:00:00.000Z')
    expect(afterSaleClosesAt(base).toISOString()).toBe('2026-08-12T00:00:00.000Z')
  })
})

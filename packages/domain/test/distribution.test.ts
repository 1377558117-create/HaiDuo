import { describe, expect, it } from 'vitest'

import {
  DRAFT_DISTRIBUTION_POLICY,
  calculatePendingCommissions,
  moneyFen,
  validateDistributionPolicy
} from '../src/index.js'

describe('calculatePendingCommissions', () => {
  it('creates one direct line for a first-tier promoter', () => {
    const result = calculatePendingCommissions(
      { orderPaidFen: moneyFen(10_000), promoterTier: 1, hasUpstream: false },
      DRAFT_DISTRIBUTION_POLICY
    )

    expect(result).toEqual([
      {
        beneficiary: 'direct_promoter',
        kind: 'direct',
        basisPoints: 1_200,
        amountFen: 1_200,
        status: 'pending'
      }
    ])
  })

  it('creates direct and upstream lines for a second-tier promoter', () => {
    const result = calculatePendingCommissions(
      { orderPaidFen: moneyFen(29_899), promoterTier: 2, hasUpstream: true },
      DRAFT_DISTRIBUTION_POLICY
    )

    expect(result.map((line) => line.amountFen)).toEqual([2_989, 1_195])
  })

  it('rejects a policy whose second-tier payout exceeds the paid amount', () => {
    expect(() =>
      validateDistributionPolicy({
        ...DRAFT_DISTRIBUTION_POLICY,
        secondTierDirectBps: 8_000,
        upstreamTeamBps: 3_000
      })
    ).toThrow('cannot exceed 100%')
  })
})

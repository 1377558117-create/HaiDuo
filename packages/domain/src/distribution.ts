import { moneyFen, multiplyByBasisPoints, type MoneyFen } from './money.js'

export type PromoterTier = 1 | 2

export interface DistributionPolicy {
  readonly firstTierDirectBps: number
  readonly secondTierDirectBps: number
  readonly upstreamTeamBps: number
  readonly minimumWithdrawalFen: MoneyFen
  readonly settlementTrigger: 'confirmed_receipt'
  readonly bindingRule: 'first_click_permanent'
}

export interface CommissionInput {
  readonly orderPaidFen: MoneyFen
  readonly promoterTier: PromoterTier
  readonly hasUpstream: boolean
}

export interface CommissionLine {
  readonly beneficiary: 'direct_promoter' | 'upstream_promoter'
  readonly kind: 'direct' | 'team_reward'
  readonly basisPoints: number
  readonly amountFen: MoneyFen
  readonly status: 'pending'
}

export const DRAFT_DISTRIBUTION_POLICY: DistributionPolicy = Object.freeze({
  firstTierDirectBps: 1_200,
  secondTierDirectBps: 1_000,
  upstreamTeamBps: 400,
  minimumWithdrawalFen: moneyFen(10_000),
  settlementTrigger: 'confirmed_receipt',
  bindingRule: 'first_click_permanent'
})

export function validateDistributionPolicy(policy: DistributionPolicy): void {
  const rates = [policy.firstTierDirectBps, policy.secondTierDirectBps, policy.upstreamTeamBps]

  if (rates.some((rate) => !Number.isInteger(rate) || rate < 0 || rate > 10_000)) {
    throw new RangeError('Commission rates must be integer basis points between 0 and 10000')
  }

  if (policy.secondTierDirectBps + policy.upstreamTeamBps > 10_000) {
    throw new RangeError('Second-tier direct commission plus team reward cannot exceed 100%')
  }
}

export function calculatePendingCommissions(
  input: CommissionInput,
  policy: DistributionPolicy
): readonly CommissionLine[] {
  validateDistributionPolicy(policy)

  if (input.promoterTier === 1) {
    return [
      {
        beneficiary: 'direct_promoter',
        kind: 'direct',
        basisPoints: policy.firstTierDirectBps,
        amountFen: multiplyByBasisPoints(input.orderPaidFen, policy.firstTierDirectBps),
        status: 'pending'
      }
    ]
  }

  const lines: CommissionLine[] = [
    {
      beneficiary: 'direct_promoter',
      kind: 'direct',
      basisPoints: policy.secondTierDirectBps,
      amountFen: multiplyByBasisPoints(input.orderPaidFen, policy.secondTierDirectBps),
      status: 'pending'
    }
  ]

  if (input.hasUpstream) {
    lines.push({
      beneficiary: 'upstream_promoter',
      kind: 'team_reward',
      basisPoints: policy.upstreamTeamBps,
      amountFen: multiplyByBasisPoints(input.orderPaidFen, policy.upstreamTeamBps),
      status: 'pending'
    })
  }

  return lines
}

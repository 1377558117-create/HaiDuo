declare const moneyFenBrand: unique symbol

export type MoneyFen = number & { readonly [moneyFenBrand]: 'MoneyFen' }

export function moneyFen(value: number): MoneyFen {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError('Money must be a non-negative safe integer expressed in fen')
  }

  return value as MoneyFen
}

export function multiplyByBasisPoints(amount: MoneyFen, basisPoints: number): MoneyFen {
  if (!Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > 10_000) {
    throw new RangeError('Basis points must be an integer between 0 and 10000')
  }

  const result = (BigInt(amount) * BigInt(basisPoints)) / 10_000n
  return moneyFen(Number(result))
}

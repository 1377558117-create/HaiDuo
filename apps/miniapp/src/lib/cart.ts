import Taro from '@tarojs/taro'

export const cartStorageKey = 'haiduo:cart:v1'
export const checkoutDraftStorageKey = 'haiduo:checkout-draft:v1'
export const maxCartQuantity = 10

export interface CartItem {
  readonly id: string
  readonly productId: string
  readonly specification: string
  readonly quantity: number
  readonly selected: boolean
}

export interface CheckoutDraft {
  readonly createdAt: string
  readonly items: readonly CartItem[]
}

const createCartItemId = (productId: string, specification: string) =>
  `${productId}::${specification}`

const normalizeQuantity = (quantity: number) =>
  Math.min(maxCartQuantity, Math.max(1, Math.trunc(quantity)))

const isCartItem = (value: unknown): value is CartItem => {
  if (!value || typeof value !== 'object') return false

  const item = value as Partial<CartItem>
  return (
    typeof item.id === 'string' &&
    typeof item.productId === 'string' &&
    typeof item.specification === 'string' &&
    typeof item.quantity === 'number' &&
    Number.isFinite(item.quantity) &&
    typeof item.selected === 'boolean'
  )
}

const normalizeItems = (value: unknown): CartItem[] => {
  if (!Array.isArray(value)) return []

  return value.filter(isCartItem).map((item) => ({
    ...item,
    id: createCartItemId(item.productId, item.specification),
    quantity: normalizeQuantity(item.quantity)
  }))
}

export const readCartItems = (): CartItem[] => {
  try {
    return normalizeItems(Taro.getStorageSync<unknown>(cartStorageKey))
  } catch {
    return []
  }
}

export const writeCartItems = (items: readonly CartItem[]): CartItem[] => {
  const normalizedItems = normalizeItems(items)
  Taro.setStorageSync(cartStorageKey, normalizedItems)
  return normalizedItems
}

export const addCartItem = (
  productId: string,
  specification: string,
  quantity: number
): CartItem[] => {
  const items = readCartItems()
  const id = createCartItemId(productId, specification)
  const existingItem = items.find((item) => item.id === id)

  if (existingItem) {
    return writeCartItems(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: normalizeQuantity(item.quantity + quantity),
              selected: true
            }
          : item
      )
    )
  }

  return writeCartItems([
    ...items,
    {
      id,
      productId,
      specification,
      quantity: normalizeQuantity(quantity),
      selected: true
    }
  ])
}

export const updateCartItemQuantity = (id: string, quantity: number): CartItem[] =>
  writeCartItems(
    readCartItems().map((item) =>
      item.id === id ? { ...item, quantity: normalizeQuantity(quantity) } : item
    )
  )

export const setCartItemSelected = (id: string, selected: boolean): CartItem[] =>
  writeCartItems(readCartItems().map((item) => (item.id === id ? { ...item, selected } : item)))

export const setAllCartItemsSelected = (selected: boolean): CartItem[] =>
  writeCartItems(readCartItems().map((item) => ({ ...item, selected })))

export const removeCartItems = (ids: readonly string[]): CartItem[] => {
  const idSet = new Set(ids)
  return writeCartItems(readCartItems().filter((item) => !idSet.has(item.id)))
}

export const getCartQuantity = (items = readCartItems()) =>
  items.reduce((sum, item) => sum + item.quantity, 0)

export const writeCheckoutDraft = (items: readonly CartItem[]): CheckoutDraft => {
  const draft = {
    createdAt: new Date().toISOString(),
    items: normalizeItems(items).filter((item) => item.selected)
  } satisfies CheckoutDraft

  Taro.setStorageSync(checkoutDraftStorageKey, draft)
  return draft
}

export const readCheckoutDraft = (): CheckoutDraft | undefined => {
  try {
    const value = Taro.getStorageSync<unknown>(checkoutDraftStorageKey)
    if (!value || typeof value !== 'object') return undefined

    const draft = value as Partial<CheckoutDraft>
    if (typeof draft.createdAt !== 'string') return undefined

    return {
      createdAt: draft.createdAt,
      items: normalizeItems(draft.items).filter((item) => item.selected)
    }
  } catch {
    return undefined
  }
}

export const clearCheckoutDraft = () => {
  Taro.removeStorageSync(checkoutDraftStorageKey)
}

import Taro from '@tarojs/taro'

export const addressesStorageKey = 'haiduo:addresses:v1'
export const checkoutAddressIdStorageKey = 'haiduo:checkout-address-id:v1'

export type AddressLabel = '家' | '公司' | '其他'

export interface DeliveryAddress {
  readonly id: string
  readonly recipient: string
  readonly phone: string
  readonly region: readonly [string, string, string]
  readonly detail: string
  readonly label: AddressLabel
  readonly isDefault: boolean
}

export interface DeliveryAddressInput {
  readonly id?: string
  readonly recipient: string
  readonly phone: string
  readonly region: readonly [string, string, string]
  readonly detail: string
  readonly label: AddressLabel
  readonly isDefault: boolean
}

const seedAddresses: readonly DeliveryAddress[] = [
  {
    id: 'address-home',
    recipient: '张女士',
    phone: '13800138888',
    region: ['广东省', '广州市', '番禺区'],
    detail: '海朵路 88 号',
    label: '家',
    isDefault: true
  },
  {
    id: 'address-company',
    recipient: '张女士',
    phone: '13800138888',
    region: ['广东省', '广州市', '天河区'],
    detail: '珠江新城海朵中心 18 楼',
    label: '公司',
    isDefault: false
  }
]

const addressLabels: readonly AddressLabel[] = ['家', '公司', '其他']

const isRegion = (value: unknown): value is readonly [string, string, string] =>
  Array.isArray(value) && value.length === 3 && value.every((item) => typeof item === 'string')

const isAddress = (value: unknown): value is DeliveryAddress => {
  if (!value || typeof value !== 'object') return false
  const address = value as Partial<DeliveryAddress>
  return (
    typeof address.id === 'string' &&
    typeof address.recipient === 'string' &&
    typeof address.phone === 'string' &&
    isRegion(address.region) &&
    typeof address.detail === 'string' &&
    addressLabels.includes(address.label as AddressLabel) &&
    typeof address.isDefault === 'boolean'
  )
}

const normalizeDefaultAddress = (addresses: readonly DeliveryAddress[]): DeliveryAddress[] => {
  if (addresses.length === 0) return []

  const defaultAddressId = addresses.find((address) => address.isDefault)?.id ?? addresses[0]?.id
  if (!defaultAddressId) return []

  return addresses.map((address) => ({
    ...address,
    isDefault: address.id === defaultAddressId
  }))
}

export const writeAddresses = (addresses: readonly DeliveryAddress[]): DeliveryAddress[] => {
  const validAddresses = normalizeDefaultAddress(addresses.filter(isAddress))
  Taro.setStorageSync(addressesStorageKey, validAddresses)
  return validAddresses
}

export const readAddresses = (): DeliveryAddress[] => {
  try {
    const storedAddresses = Taro.getStorageSync<unknown>(addressesStorageKey)
    if (Array.isArray(storedAddresses))
      return normalizeDefaultAddress(storedAddresses.filter(isAddress))
  } catch {
    return [...seedAddresses]
  }

  return writeAddresses(seedAddresses)
}

export const findAddress = (id: string): DeliveryAddress | undefined =>
  readAddresses().find((address) => address.id === id)

export const saveAddress = (input: DeliveryAddressInput): DeliveryAddress => {
  const addresses = readAddresses()
  const id = input.id ?? `address-${Date.now()}`
  const address = { ...input, id } satisfies DeliveryAddress
  const nextAddresses = addresses.some((item) => item.id === id)
    ? addresses.map((item) => (item.id === id ? address : item))
    : [...addresses, address]
  const defaultAdjusted =
    address.isDefault || nextAddresses.length === 1
      ? nextAddresses.map((item) => ({ ...item, isDefault: item.id === id }))
      : nextAddresses

  const savedAddresses = writeAddresses(defaultAdjusted)
  const savedAddress = savedAddresses.find((item) => item.id === id) ?? address
  if (savedAddress.isDefault) Taro.setStorageSync(checkoutAddressIdStorageKey, id)
  return savedAddress
}

export const setDefaultAddress = (id: string): DeliveryAddress[] => {
  const addresses = writeAddresses(
    readAddresses().map((address) => ({ ...address, isDefault: address.id === id }))
  )
  if (addresses.some((address) => address.id === id)) {
    Taro.setStorageSync(checkoutAddressIdStorageKey, id)
  }
  return addresses
}

export const removeAddress = (id: string): DeliveryAddress[] => {
  const nextAddresses = writeAddresses(readAddresses().filter((address) => address.id !== id))
  const selectedId = Taro.getStorageSync<string>(checkoutAddressIdStorageKey)
  if (selectedId === id) Taro.removeStorageSync(checkoutAddressIdStorageKey)
  return nextAddresses
}

export const selectCheckoutAddress = (id: string) => {
  if (findAddress(id)) Taro.setStorageSync(checkoutAddressIdStorageKey, id)
}

export const getCheckoutAddress = (): DeliveryAddress | undefined => {
  const addresses = readAddresses()
  const selectedId = Taro.getStorageSync<string>(checkoutAddressIdStorageKey)
  return (
    addresses.find((address) => address.id === selectedId) ??
    addresses.find((address) => address.isDefault) ??
    addresses[0]
  )
}

export const formatFullAddress = (address: DeliveryAddress) =>
  `${address.region.join('')}${address.detail}`

export const maskPhone = (phone: string) =>
  /^\d{11}$/.test(phone) ? `${phone.slice(0, 3)}****${phone.slice(-4)}` : phone

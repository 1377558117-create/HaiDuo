import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useCallback, useState } from 'react'

import {
  formatFullAddress,
  getCheckoutAddress,
  maskPhone,
  readAddresses,
  removeAddress,
  selectCheckoutAddress,
  setDefaultAddress,
  type DeliveryAddress
} from '../../lib/addresses'
import './index.scss'

export default function AddressesPage() {
  const router = useRouter()
  const selecting = router.params.mode === 'select'
  const [addresses, setAddresses] = useState<DeliveryAddress[]>(readAddresses)

  const refreshAddresses = useCallback(() => setAddresses(readAddresses()), [])

  useDidShow(refreshAddresses)

  const selectedAddressId = getCheckoutAddress()?.id

  const openEditor = (id?: string) => {
    const query = [id ? `id=${encodeURIComponent(id)}` : '', selecting ? 'mode=select' : '']
      .filter(Boolean)
      .join('&')
    void Taro.navigateTo({ url: `/pages/address-edit/index${query ? `?${query}` : ''}` })
  }

  const openAddress = async (address: DeliveryAddress) => {
    if (!selecting) {
      openEditor(address.id)
      return
    }

    selectCheckoutAddress(address.id)
    await Taro.navigateBack()
  }

  const makeDefault = async (address: DeliveryAddress) => {
    if (address.isDefault) return
    setAddresses(setDefaultAddress(address.id))
    await Taro.showToast({ title: '已设为默认地址', icon: 'success' })
  }

  const deleteAddress = async (address: DeliveryAddress) => {
    const result = await Taro.showModal({
      title: '删除收货地址',
      content: `确定删除${address.recipient}的这个收货地址吗？`,
      confirmText: '删除',
      confirmColor: '#e5483f'
    })
    if (!result.confirm) return

    setAddresses(removeAddress(address.id))
    await Taro.showToast({ title: '地址已删除', icon: 'success' })
  }

  return (
    <View className="addresses-page">
      {selecting ? (
        <View className="addresses-guide">
          <View className="addresses-guide__icon">址</View>
          <View>
            <Text>选择本次订单的收货地址</Text>
            <Text>选择后将自动返回确认订单</Text>
          </View>
        </View>
      ) : null}

      {addresses.length > 0 ? (
        <View className="addresses-list">
          {addresses.map((address) => {
            const selected = selecting && address.id === selectedAddressId
            return (
              <View className={`address-card ${selected ? 'is-selected' : ''}`} key={address.id}>
                <View
                  className="address-card__body"
                  hoverClass="address-card__body--pressed"
                  onClick={() => void openAddress(address)}
                >
                  <View className="address-card__avatar">{address.recipient.slice(0, 1)}</View>
                  <View className="address-card__content">
                    <View className="address-card__identity">
                      <Text>{address.recipient}</Text>
                      <Text>{maskPhone(address.phone)}</Text>
                      <Text>{address.label}</Text>
                    </View>
                    <View className="address-card__location">
                      {address.isDefault ? <Text>默认</Text> : null}
                      <Text>{formatFullAddress(address)}</Text>
                    </View>
                  </View>
                  {selected ? <View className="address-card__selected">✓</View> : <Text>›</Text>}
                </View>

                <View className="address-card__actions">
                  <View onClick={() => void makeDefault(address)}>
                    <View className={`address-radio ${address.isDefault ? 'is-checked' : ''}`}>
                      {address.isDefault ? '✓' : ''}
                    </View>
                    <Text>{address.isDefault ? '默认地址' : '设为默认'}</Text>
                  </View>
                  <View>
                    <Text onClick={() => openEditor(address.id)}>编辑</Text>
                    <Text onClick={() => void deleteAddress(address)}>删除</Text>
                  </View>
                </View>
              </View>
            )
          })}
        </View>
      ) : (
        <View className="addresses-empty">
          <View className="addresses-empty__icon">⌖</View>
          <Text>还没有收货地址</Text>
          <Text>新增常用地址，让下单更便捷</Text>
        </View>
      )}

      <View className="addresses-bottom-bar">
        <Button onClick={() => openEditor()}>＋ 新增收货地址</Button>
      </View>
    </View>
  )
}

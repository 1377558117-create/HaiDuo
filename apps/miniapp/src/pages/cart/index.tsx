import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'

import { homeCatalog } from '../../data/catalog'
import {
  maxCartQuantity,
  readCartItems,
  removeCartItems,
  setAllCartItemsSelected,
  setCartItemSelected,
  updateCartItemQuantity,
  writeCheckoutDraft,
  type CartItem
} from '../../lib/cart'
import { formatFen } from '../../lib/money'
import './index.scss'

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>(readCartItems)
  const [managing, setManaging] = useState(false)

  const refreshCart = useCallback(() => setItems(readCartItems()), [])

  useDidShow(refreshCart)

  const displayItems = useMemo(
    () =>
      items.flatMap((item) => {
        const product = homeCatalog.products.find((candidate) => candidate.id === item.productId)
        return product ? [{ item, product }] : []
      }),
    [items]
  )

  const selectedEntries = displayItems.filter(({ item }) => item.selected)
  const selectedQuantity = selectedEntries.reduce((sum, { item }) => sum + item.quantity, 0)
  const selectedTotalFen = selectedEntries.reduce(
    (sum, { item, product }) => sum + item.quantity * product.priceFen,
    0
  )
  const allSelected = displayItems.length > 0 && selectedEntries.length === displayItems.length

  const toggleItem = (item: CartItem) => {
    setItems(setCartItemSelected(item.id, !item.selected))
  }

  const toggleAll = () => {
    setItems(setAllCartItemsSelected(!allSelected))
  }

  const changeQuantity = (item: CartItem, delta: number) => {
    const nextQuantity = Math.min(maxCartQuantity, Math.max(1, item.quantity + delta))
    if (nextQuantity === item.quantity) {
      if (delta > 0) {
        void Taro.showToast({ title: `每种规格限购 ${maxCartQuantity} 件`, icon: 'none' })
      }
      return
    }
    setItems(updateCartItemQuantity(item.id, nextQuantity))
  }

  const deleteItems = async (ids: readonly string[]) => {
    if (ids.length === 0) return

    const result = await Taro.showModal({
      title: '删除商品',
      content: `确定从购物车删除选中的 ${ids.length} 种商品吗？`,
      confirmText: '删除',
      confirmColor: '#e5483f'
    })
    if (!result.confirm) return

    setItems(removeCartItems(ids))
    await Taro.showToast({ title: '已删除', icon: 'success' })
  }

  const checkout = async () => {
    if (selectedEntries.length === 0) {
      await Taro.showToast({ title: '请先选择商品', icon: 'none' })
      return
    }

    writeCheckoutDraft(selectedEntries.map(({ item }) => item))
    await Taro.navigateTo({ url: '/pages/checkout/index?source=cart' })
  }

  const openProduct = (productId: string) => {
    void Taro.navigateTo({ url: `/pages/product-detail/index?id=${productId}` })
  }

  if (displayItems.length === 0) {
    return (
      <View className="cart-page cart-page--empty">
        <View className="cart-empty__icon">
          <View />
        </View>
        <Text className="cart-empty__title">购物车还是空的</Text>
        <Text className="cart-empty__description">去挑选一些海朵严选好物吧</Text>
        <Button onClick={() => void Taro.switchTab({ url: '/pages/catalog/index' })}>
          去逛商城
        </Button>
      </View>
    )
  }

  return (
    <View className="cart-page">
      <View className="cart-heading">
        <View>
          <Text>购物车</Text>
          <Text>共 {displayItems.length} 种商品</Text>
        </View>
        <Text onClick={() => setManaging((value) => !value)}>{managing ? '完成' : '管理'}</Text>
      </View>

      <View className="cart-list">
        {displayItems.map(({ item, product }) => (
          <View className="cart-card" key={item.id}>
            <View
              className={`cart-select ${item.selected ? 'is-selected' : ''}`}
              onClick={() => toggleItem(item)}
            >
              {item.selected ? '✓' : ''}
            </View>
            <View
              className={`cart-card__art cart-card__art--${product.imageTone}`}
              hoverClass="cart-card__art--pressed"
              onClick={() => openProduct(product.id)}
            >
              <View />
            </View>
            <View className="cart-card__content">
              <View className="cart-card__title-row">
                <Text onClick={() => openProduct(product.id)}>{product.name}</Text>
                {managing ? <Text onClick={() => void deleteItems([item.id])}>删除</Text> : null}
              </View>
              <Text className="cart-card__specification">{item.specification}</Text>
              <Text className="cart-card__service">品质保障 · 七天售后</Text>
              <View className="cart-card__footer">
                <View className="cart-card__price">
                  <Text>¥</Text>
                  <Text>{formatFen(product.priceFen)}</Text>
                </View>
                <View className="cart-stepper">
                  <Text onClick={() => changeQuantity(item, -1)}>−</Text>
                  <Text>{item.quantity}</Text>
                  <Text onClick={() => changeQuantity(item, 1)}>＋</Text>
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>

      <View className="cart-benefit">
        <Text>✓</Text>
        <Text>满 199 元包邮</Text>
        <Text>{selectedTotalFen >= 19_900 ? '已享免运费' : '继续选购可享包邮'}</Text>
      </View>

      <View className="cart-bottom-bar">
        <View className="cart-bottom-bar__select" onClick={toggleAll}>
          <View className={`cart-select ${allSelected ? 'is-selected' : ''}`}>
            {allSelected ? '✓' : ''}
          </View>
          <Text>全选</Text>
        </View>
        {managing ? (
          <Button
            className="cart-bottom-bar__delete"
            disabled={selectedEntries.length === 0}
            onClick={() => void deleteItems(selectedEntries.map(({ item }) => item.id))}
          >
            删除所选
          </Button>
        ) : (
          <>
            <View className="cart-bottom-bar__total">
              <Text>合计：</Text>
              <Text>¥{formatFen(selectedTotalFen)}</Text>
              <Text>不含运费</Text>
            </View>
            <Button className="cart-bottom-bar__checkout" onClick={() => void checkout()}>
              去结算{selectedQuantity > 0 ? ` (${selectedQuantity})` : ''}
            </Button>
          </>
        )}
      </View>
    </View>
  )
}

import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useState } from 'react'

import { getProductSpecifications, homeCatalog, productNeedsColdChain } from '../../data/catalog'
import { addCartItem, getCartQuantity } from '../../lib/cart'
import { formatFen } from '../../lib/money'
import './index.scss'

export default function ProductDetailPage() {
  const router = useRouter()
  const fallbackProduct = homeCatalog.products[0]
  const product =
    homeCatalog.products.find((item) => item.id === router.params.id) ?? fallbackProduct
  const specifications = getProductSpecifications(product?.id ?? '')
  const [specification, setSpecification] = useState(specifications[0])
  const [quantity, setQuantity] = useState(1)
  const [cartQuantity, setCartQuantity] = useState(0)

  useDidShow(() => setCartQuantity(getCartQuantity()))

  if (!product) {
    return <View className="product-detail-page" />
  }

  const needsColdChain = productNeedsColdChain(product.category)
  const deliveryLabel = needsColdChain ? '顺丰冷链' : '顺丰配送'

  const buyNow = () => {
    void Taro.navigateTo({
      url: `/pages/checkout/index?id=${product.id}&quantity=${quantity}&spec=${encodeURIComponent(specification ?? '')}`
    })
  }

  const addToCart = async () => {
    const nextItems = addCartItem(product.id, specification ?? '标准规格', quantity)
    setCartQuantity(getCartQuantity(nextItems))
    await Taro.showToast({ title: '已加入购物车', icon: 'success' })
  }

  const openCart = () => {
    void Taro.navigateTo({ url: '/pages/cart/index' })
  }

  return (
    <View className="product-detail-page">
      <View className={`product-gallery product-gallery--${product.imageTone}`}>
        <View className="product-gallery__glow" />
        <View className="product-gallery__plate">
          <View className="product-gallery__food" />
        </View>
        <View className="product-gallery__brand">
          <Text>HAIDUO SELECT</Text>
          <Text>海朵品质严选</Text>
        </View>
        <Text className="product-gallery__count">严选好物</Text>
      </View>

      <View className="product-detail-card product-summary">
        <View className="product-summary__price">
          <Text>¥</Text>
          <Text>{formatFen(product.priceFen)}</Text>
          <Text className="product-summary__original">¥{formatFen(product.priceFen + 10_000)}</Text>
          <Text className="product-summary__coupon">已优惠 ¥100</Text>
        </View>
        <Text className="product-summary__name">{product.name}</Text>
        <Text className="product-summary__subtitle">
          {product.subtitle} · 产地优选 · 品质可溯源
        </Text>
        <View className="product-summary__meta">
          <Text>已售 {product.salesCount}</Text>
          <Text>库存充足</Text>
          <Text>广东发货</Text>
        </View>
      </View>

      <View className="product-benefits">
        <Text>
          <Text>✓</Text>坏单包赔
        </Text>
        <Text>
          <Text>✓</Text>
          {needsColdChain ? '冷链配送' : '品质包装'}
        </Text>
        <Text>
          <Text>✓</Text>七天售后
        </Text>
      </View>

      <View className="product-detail-card specification-card">
        <View className="specification-card__heading">
          <Text>选择规格</Text>
          <Text>已选：{specification} ›</Text>
        </View>
        <View className="specification-scroll">
          <View className="specification-options">
            {specifications.map((item) => (
              <Text
                className={specification === item ? 'is-active' : ''}
                key={item}
                onClick={() => setSpecification(item)}
              >
                {item}
              </Text>
            ))}
          </View>
        </View>
        <View className="quantity-row">
          <View>
            <Text>购买数量</Text>
            <Text>每人限购 10 件</Text>
          </View>
          <View className="quantity-stepper">
            <Text onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</Text>
            <Text>{quantity}</Text>
            <Text onClick={() => setQuantity((value) => Math.min(10, value + 1))}>＋</Text>
          </View>
        </View>
      </View>

      <View className="product-detail-card delivery-card">
        <View>
          <Text>配送</Text>
          <Text>{deliveryLabel} · 预计明日送达</Text>
          <Text>›</Text>
        </View>
        <View>
          <Text>运费</Text>
          <Text>满 199 元包邮</Text>
          <Text>›</Text>
        </View>
        <View>
          <Text>保障</Text>
          <Text>{needsColdChain ? '全程温控' : '品质包装'} · 破损必赔</Text>
          <Text>›</Text>
        </View>
      </View>

      <View className="product-detail-card product-story">
        <Text className="product-story__title">海朵严选标准</Text>
        <View className="product-story__hero">
          <Text>从产地到餐桌</Text>
          <Text>每一份好物都有迹可循</Text>
        </View>
        <View className="product-story__points">
          <Text>01 原产地精选</Text>
          <Text>02 {needsColdChain ? '全程冷链' : '严格品控'}</Text>
          <Text>03 到货保障</Text>
        </View>
      </View>

      <View className="product-bottom-bar">
        <View
          className="product-bottom-bar__service"
          onClick={() => void Taro.showToast({ title: '正在为您连接客服', icon: 'none' })}
        >
          <Text>◌</Text>
          <Text>客服</Text>
        </View>
        <View className="product-bottom-bar__service" onClick={openCart}>
          <Text>▱</Text>
          <Text>购物车</Text>
          {cartQuantity > 0 ? (
            <Text className="product-bottom-bar__badge">
              {cartQuantity > 99 ? '99+' : cartQuantity}
            </Text>
          ) : null}
        </View>
        <Button className="product-bottom-bar__cart" onClick={() => void addToCart()}>
          加入购物车
        </Button>
        <Button className="product-bottom-bar__buy" onClick={buyNow}>
          立即购买
        </Button>
      </View>
    </View>
  )
}

import type { ProductSummary } from '@haiduo/contracts'
import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useState } from 'react'

import { getProductSpecifications, homeCatalog, productNeedsColdChain } from '../../data/catalog'
import {
  formatFullAddress,
  getCheckoutAddress,
  maskPhone,
  type DeliveryAddress
} from '../../lib/addresses'
import { clearCheckoutDraft, readCheckoutDraft, removeCartItems } from '../../lib/cart'
import { formatFen } from '../../lib/money'
import { createPendingOrder } from '../../lib/orders'
import './index.scss'

interface CheckoutLine {
  readonly cartItemId?: string
  readonly product: ProductSummary
  readonly specification: string
  readonly quantity: number
}

export default function CheckoutPage() {
  const router = useRouter()
  const fromCart = router.params.source === 'cart'
  const [lines] = useState<CheckoutLine[]>(() => {
    if (fromCart) {
      return (readCheckoutDraft()?.items ?? []).flatMap((item) => {
        const product = homeCatalog.products.find((candidate) => candidate.id === item.productId)
        return product
          ? [
              {
                cartItemId: item.id,
                product,
                specification: item.specification,
                quantity: item.quantity
              }
            ]
          : []
      })
    }

    const fallbackProduct = homeCatalog.products[0]
    const product =
      homeCatalog.products.find((item) => item.id === router.params.id) ?? fallbackProduct
    if (!product) return []

    const parsedQuantity = Number(router.params.quantity ?? 1)
    const quantity =
      Number.isFinite(parsedQuantity) && parsedQuantity > 0
        ? Math.min(10, Math.trunc(parsedQuantity))
        : 1

    return [
      {
        product,
        specification: router.params.spec ?? getProductSpecifications(product.id)[0] ?? '标准规格',
        quantity
      }
    ]
  })
  const [selectedAddress, setSelectedAddress] = useState<DeliveryAddress | undefined>(
    getCheckoutAddress
  )

  useDidShow(() => setSelectedAddress(getCheckoutAddress()))

  if (lines.length === 0) {
    return (
      <View className="checkout-page checkout-page--empty">
        <View className="checkout-empty__icon">!</View>
        <Text>结算商品已失效</Text>
        <Text>请返回购物车重新选择需要结算的商品</Text>
        <Button onClick={() => void Taro.navigateBack()}>返回购物车</Button>
      </View>
    )
  }

  const merchandiseTotalFen = lines.reduce(
    (sum, line) => sum + line.product.priceFen * line.quantity,
    0
  )
  const coldChainLineCount = lines.filter((line) =>
    productNeedsColdChain(line.product.category)
  ).length
  const needsColdChain = coldChainLineCount > 0
  const deliveryLabel =
    coldChainLineCount === lines.length ? '顺丰冷链' : needsColdChain ? '冷链/常温配送' : '顺丰配送'
  const shippingFen = merchandiseTotalFen >= 19_900 ? 0 : 1_200
  const totalFen = merchandiseTotalFen + shippingFen
  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0)

  const submitOrder = async () => {
    if (!selectedAddress) {
      await Taro.showToast({ title: '请先选择收货地址', icon: 'none' })
      return
    }

    const order = createPendingOrder(
      lines.map((line) => ({
        product: line.product,
        specification: line.specification,
        quantity: line.quantity,
        needsColdChain: productNeedsColdChain(line.product.category)
      })),
      shippingFen,
      {
        consignee: selectedAddress.recipient,
        phoneMasked: maskPhone(selectedAddress.phone),
        address: formatFullAddress(selectedAddress)
      }
    )

    if (fromCart) {
      removeCartItems(lines.flatMap((line) => (line.cartItemId ? [line.cartItemId] : [])))
      clearCheckoutDraft()
    }

    const result = await Taro.showModal({
      title: '订单提交成功',
      content: `订单 ${order.id} 共 ${totalQuantity} 件商品，已进入待付款状态。`,
      confirmText: '查看订单',
      cancelText: '返回首页'
    })
    if (result.confirm) {
      await Taro.switchTab({ url: '/pages/orders/index' })
    } else {
      await Taro.switchTab({ url: '/pages/home/index' })
    }
  }

  return (
    <View className="checkout-page">
      <View
        className="checkout-address"
        hoverClass="checkout-card--pressed"
        onClick={() => void Taro.navigateTo({ url: '/pages/addresses/index?mode=select' })}
      >
        <View className="checkout-address__icon">⌖</View>
        <View>
          {selectedAddress ? (
            <>
              <Text>
                {selectedAddress.recipient}　{maskPhone(selectedAddress.phone)}
              </Text>
              <Text>{formatFullAddress(selectedAddress)}</Text>
              <Text>{needsColdChain ? '冷链配送请保持电话畅通' : '收货前请保持电话畅通'}</Text>
            </>
          ) : (
            <>
              <Text>请选择收货地址</Text>
              <Text>新增收件人、手机号与详细地址</Text>
              <Text>准确填写有助于商品及时送达</Text>
            </>
          )}
        </View>
        <Text>›</Text>
      </View>

      <View className="checkout-section checkout-product">
        <View className="checkout-section__heading">
          <Text>海朵好物官方店</Text>
          <Text>
            {lines.length} 种 · {totalQuantity} 件
          </Text>
        </View>
        {lines.map((line) => (
          <View className="checkout-product__main" key={`${line.product.id}-${line.specification}`}>
            <View
              className={`checkout-product__art checkout-product__art--${line.product.imageTone}`}
            >
              <View />
            </View>
            <View className="checkout-product__info">
              <Text>{line.product.name}</Text>
              <Text>
                {line.specification} ·{' '}
                {productNeedsColdChain(line.product.category) ? '冷链配送' : '品质配送'}
              </Text>
              <View>
                <Text>¥{formatFen(line.product.priceFen)}</Text>
                <Text>×{line.quantity}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>

      <View className="checkout-section checkout-options">
        <View>
          <Text>配送方式</Text>
          <View>
            <Text>{deliveryLabel}</Text>
            <Text>{shippingFen === 0 ? '免运费' : `¥${formatFen(shippingFen)}`}</Text>
            <Text>›</Text>
          </View>
        </View>
        <View>
          <Text>配送时间</Text>
          <View>
            <Text>预计明日送达</Text>
            <Text>›</Text>
          </View>
        </View>
        <View>
          <Text>优惠券</Text>
          <View>
            <Text className="checkout-options__highlight">暂无可用</Text>
            <Text>›</Text>
          </View>
        </View>
        <View>
          <Text>订单备注</Text>
          <View>
            <Text>选填</Text>
            <Text>›</Text>
          </View>
        </View>
      </View>

      <View className="checkout-section checkout-summary">
        <View>
          <Text>商品金额</Text>
          <Text>¥{formatFen(merchandiseTotalFen)}</Text>
        </View>
        <View>
          <Text>{needsColdChain ? '配送运费' : '普通运费'}</Text>
          <Text>{shippingFen === 0 ? '¥0.00' : `¥${formatFen(shippingFen)}`}</Text>
        </View>
        <View>
          <Text>活动优惠</Text>
          <Text className="checkout-summary__discount">-¥0.00</Text>
        </View>
        <View className="checkout-summary__total">
          <Text>应付合计</Text>
          <Text>¥{formatFen(totalFen)}</Text>
        </View>
      </View>

      <View className="checkout-notice">
        <Text>✓</Text>
        <Text>提交订单即表示同意用户服务协议与隐私政策</Text>
      </View>

      <View className="checkout-bottom-bar">
        <View>
          <Text>合计：</Text>
          <Text>¥{formatFen(totalFen)}</Text>
        </View>
        <Button onClick={() => void submitOrder()}>提交订单</Button>
      </View>
    </View>
  )
}

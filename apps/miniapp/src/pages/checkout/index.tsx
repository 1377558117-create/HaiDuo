import { Button, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'

import { getProductSpecifications, homeCatalog, productNeedsColdChain } from '../../data/catalog'
import { formatFen } from '../../lib/money'
import './index.scss'

export default function CheckoutPage() {
  const router = useRouter()
  const fallbackProduct = homeCatalog.products[0]
  const product =
    homeCatalog.products.find((item) => item.id === router.params.id) ?? fallbackProduct
  const parsedQuantity = Number(router.params.quantity ?? 1)
  const quantity = Number.isFinite(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 1
  const specification = router.params.spec ?? getProductSpecifications(product?.id ?? '')[0]

  if (!product) {
    return <View className="checkout-page" />
  }

  const needsColdChain = productNeedsColdChain(product.category)
  const deliveryLabel = needsColdChain ? '顺丰冷链' : '顺丰配送'

  const shippingFen = product.priceFen * quantity >= 19_900 ? 0 : 1_200
  const totalFen = product.priceFen * quantity + shippingFen

  const submitOrder = async () => {
    const result = await Taro.showModal({
      title: '订单提交成功',
      content: '订单已进入待付款状态，可前往订单中心查看处理进度。',
      confirmText: '查看订单',
      cancelText: '留在此页'
    })
    if (result.confirm) {
      await Taro.switchTab({ url: '/pages/orders/index' })
    }
  }

  return (
    <View className="checkout-page">
      <View
        className="checkout-address"
        hoverClass="checkout-card--pressed"
        onClick={() => void Taro.showToast({ title: '已选择当前收货地址', icon: 'success' })}
      >
        <View className="checkout-address__icon">⌖</View>
        <View>
          <Text>张女士　138****8888</Text>
          <Text>广东省广州市番禺区海朵路 88 号</Text>
          <Text>{needsColdChain ? '冷链配送请保持电话畅通' : '收货前请保持电话畅通'}</Text>
        </View>
        <Text>›</Text>
      </View>

      <View className="checkout-section checkout-product">
        <View className="checkout-section__heading">
          <Text>海朵好物官方店</Text>
          <Text>品质严选</Text>
        </View>
        <View className="checkout-product__main">
          <View className={`checkout-product__art checkout-product__art--${product.imageTone}`}>
            <View />
          </View>
          <View className="checkout-product__info">
            <Text>{product.name}</Text>
            <Text>
              {specification} · {needsColdChain ? '冷链配送' : '品质配送'}
            </Text>
            <View>
              <Text>¥{formatFen(product.priceFen)}</Text>
              <Text>×{quantity}</Text>
            </View>
          </View>
        </View>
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
          <Text>¥{formatFen(product.priceFen * quantity)}</Text>
        </View>
        <View>
          <Text>{needsColdChain ? '冷链运费' : '配送运费'}</Text>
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

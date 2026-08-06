import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useCallback, useState } from 'react'

import { formatFen } from '../../lib/money'
import {
  findOrder,
  formatOrderTime,
  orderStatusMeta,
  updateOrderStatus,
  type CustomerOrder
} from '../../lib/orders'
import './index.scss'

const statusIcons: Record<CustomerOrder['status'], string> = {
  pending_payment: '付',
  pending_shipment: '备',
  shipped: '运',
  completed: '✓',
  canceled: '止',
  after_sale: '退'
}

export default function OrderDetailPage() {
  const router = useRouter()
  const [order, setOrder] = useState<CustomerOrder | undefined>(() =>
    findOrder(router.params.id ?? '')
  )
  const refreshOrder = useCallback(
    () => setOrder(findOrder(router.params.id ?? '')),
    [router.params.id]
  )

  useDidShow(refreshOrder)

  if (!order) {
    return (
      <View className="order-detail-page order-detail-page--empty">
        <View>!</View>
        <Text>没有找到该订单</Text>
        <Button onClick={() => void Taro.navigateBack()}>返回订单中心</Button>
      </View>
    )
  }

  const status = orderStatusMeta[order.status]
  const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0)

  const payOrder = async () => {
    const result = await Taro.showModal({
      title: '确认支付',
      content: `本次支付 ¥${formatFen(order.totalFen)}`,
      confirmText: '立即支付',
      confirmColor: '#12a150'
    })
    if (!result.confirm) return

    setOrder(updateOrderStatus(order.id, 'pending_shipment'))
    await Taro.showToast({ title: '支付成功', icon: 'success' })
  }

  const confirmReceipt = async () => {
    const result = await Taro.showModal({
      title: '确认收货',
      content: '请确认商品已经安全送达，确认后订单将完成。',
      confirmText: '确认收货'
    })
    if (!result.confirm) return

    setOrder(updateOrderStatus(order.id, 'completed'))
    await Taro.showToast({ title: '已确认收货', icon: 'success' })
  }

  const cancelOrder = async () => {
    const result = await Taro.showModal({
      title: '取消订单',
      content: '订单取消后将无法继续支付，确定取消吗？',
      confirmText: '取消订单',
      confirmColor: '#e5483f'
    })
    if (!result.confirm) return

    setOrder(updateOrderStatus(order.id, 'canceled'))
    await Taro.showToast({ title: '订单已取消', icon: 'success' })
  }

  const applyAfterSale = async () => {
    try {
      const reason = await Taro.showActionSheet({
        itemList: ['商品质量问题', '物流包装损坏', '其他原因']
      })
      const reasonLabel = ['商品质量问题', '物流包装损坏', '其他原因'][reason.tapIndex]
      const result = await Taro.showModal({
        title: '提交售后申请',
        content: `申请原因：${reasonLabel ?? '其他原因'}。提交后商家将尽快处理。`,
        confirmText: '提交申请'
      })
      if (!result.confirm) return

      setOrder(updateOrderStatus(order.id, 'after_sale'))
      await Taro.showToast({ title: '申请已提交', icon: 'success' })
    } catch {
      // 用户关闭原因选择时保持当前订单状态。
    }
  }

  const repurchase = () => {
    const firstItem = order.items[0]
    if (!firstItem) return
    void Taro.navigateTo({ url: `/pages/product-detail/index?id=${firstItem.productId}` })
  }

  const runPrimaryAction = async () => {
    switch (order.status) {
      case 'pending_payment':
        await payOrder()
        return
      case 'pending_shipment':
        await Taro.showToast({ title: '已提醒商家发货', icon: 'success' })
        return
      case 'shipped':
        await confirmReceipt()
        return
      case 'completed':
      case 'canceled':
        repurchase()
        return
      case 'after_sale':
        await Taro.showToast({ title: '售后申请处理中', icon: 'none' })
    }
  }

  const primaryActionLabel = () => {
    switch (order.status) {
      case 'pending_payment':
        return '去付款'
      case 'pending_shipment':
        return '提醒发货'
      case 'shipped':
        return '确认收货'
      case 'completed':
      case 'canceled':
        return '再次购买'
      case 'after_sale':
        return '查看售后进度'
    }
  }

  const secondaryAction =
    order.status === 'pending_payment'
      ? { label: '取消订单', run: cancelOrder }
      : order.status === 'shipped' || order.status === 'completed'
        ? { label: '申请售后', run: applyAfterSale }
        : undefined

  const copyText = (text: string, successTitle: string) => {
    void Taro.setClipboardData({
      data: text,
      success: () => void Taro.showToast({ title: successTitle, icon: 'success' })
    })
  }

  return (
    <View className="order-detail-page">
      <View className={`order-detail-hero order-detail-hero--${status.tone}`}>
        <View>{statusIcons[order.status]}</View>
        <View>
          <Text>{status.label}</Text>
          <Text>{status.description}</Text>
        </View>
      </View>

      <View className="order-detail-card order-detail-summary">
        <View>
          <Text>订单号</Text>
          <Text>{order.id}</Text>
          <Text onClick={() => copyText(order.id, '订单号已复制')}>复制</Text>
        </View>
        <View>
          <Text>下单时间</Text>
          <Text>{formatOrderTime(order.createdAt)}</Text>
        </View>
        {order.logisticsCompany ? (
          <View>
            <Text>物流公司</Text>
            <Text>{order.logisticsCompany}</Text>
          </View>
        ) : null}
        {order.trackingNumber ? (
          <View>
            <Text>物流单号</Text>
            <Text>{order.trackingNumber}</Text>
            <Text onClick={() => copyText(order.trackingNumber ?? '', '物流单号已复制')}>复制</Text>
          </View>
        ) : null}
      </View>

      <View className="order-detail-card order-logistics">
        <View className="order-detail-card__heading">
          <Text>物流进度</Text>
          <Text>{order.logistics.length > 0 ? '实时更新' : '等待更新'}</Text>
        </View>
        {order.logistics.length > 0 ? (
          <View className="order-logistics__timeline">
            {order.logistics.map((event, index) => (
              <View
                className={index === 0 ? 'is-current' : ''}
                key={`${event.time}-${event.content}`}
              >
                <View>
                  <Text />
                </View>
                <View>
                  <Text>{event.time}</Text>
                  <Text>{event.content}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View className="order-logistics__empty">
            <Text>{statusIcons[order.status]}</Text>
            <View>
              <Text>{status.label}</Text>
              <Text>
                {order.status === 'pending_payment'
                  ? '完成支付后，商家将开始准备商品'
                  : order.status === 'pending_shipment'
                    ? '商家正在备货，发出后将在这里显示物流信息'
                    : status.description}
              </Text>
            </View>
          </View>
        )}
      </View>

      <View className="order-detail-card order-address-card">
        <View className="order-address-card__icon">⌖</View>
        <View>
          <Text>
            {order.consignee}　{order.phoneMasked}
          </Text>
          <Text>{order.address}</Text>
        </View>
      </View>

      <View className="order-detail-card order-detail-products">
        <View className="order-detail-card__heading">
          <Text>商品信息</Text>
          <Text>
            {order.items.length} 种 · {totalQuantity} 件
          </Text>
        </View>
        {order.items.map((item) => (
          <View className="order-detail-product" key={`${item.productId}-${item.specification}`}>
            <View
              className={`order-detail-product__art order-detail-product__art--${item.imageTone}`}
            >
              <View />
            </View>
            <View className="order-detail-product__info">
              <Text>{item.name}</Text>
              <Text>{item.specification}</Text>
              <Text>{item.needsColdChain ? '冷链配送' : '品质配送'} · 七天售后</Text>
            </View>
            <View className="order-detail-product__price">
              <Text>¥{formatFen(item.unitPriceFen)}</Text>
              <Text>×{item.quantity}</Text>
            </View>
          </View>
        ))}
      </View>

      <View className="order-detail-card order-price-card">
        <View>
          <Text>商品金额</Text>
          <Text>¥{formatFen(order.merchandiseFen)}</Text>
        </View>
        <View>
          <Text>配送运费</Text>
          <Text>{order.shippingFen === 0 ? '¥0.00' : `¥${formatFen(order.shippingFen)}`}</Text>
        </View>
        <View>
          <Text>实付金额</Text>
          <Text>¥{formatFen(order.totalFen)}</Text>
        </View>
      </View>

      <View className="order-detail-bottom-bar">
        {secondaryAction ? (
          <Button
            className="order-detail-button--secondary"
            onClick={() => void secondaryAction.run()}
          >
            {secondaryAction.label}
          </Button>
        ) : null}
        <Button onClick={() => void runPrimaryAction()}>{primaryActionLabel()}</Button>
      </View>
    </View>
  )
}

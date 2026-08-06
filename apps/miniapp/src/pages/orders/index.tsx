import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useState } from 'react'

import { findAfterSaleByOrder } from '../../lib/after-sales'
import { formatFen } from '../../lib/money'
import {
  formatOrderTime,
  orderStatusMeta,
  readOrders,
  updateOrderStatus,
  type CustomerOrder
} from '../../lib/orders'
import './index.scss'

const tabs = ['全部', '待付款', '待发货', '待收货', '已完成', '退款售后'] as const

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>('全部')
  const [allOrders, setAllOrders] = useState<CustomerOrder[]>(readOrders)
  const refreshOrders = useCallback(() => setAllOrders(readOrders()), [])

  useDidShow(refreshOrders)

  const orders =
    activeTab === '全部'
      ? allOrders
      : allOrders.filter((order) => orderStatusMeta[order.status].label === activeTab)

  const openOrder = (order: CustomerOrder) => {
    void Taro.navigateTo({ url: `/pages/order-detail/index?id=${order.id}` })
  }

  const openAfterSale = (order: CustomerOrder) => {
    const application = findAfterSaleByOrder(order.id)
    const url = application
      ? `/pages/after-sales/index?id=${encodeURIComponent(application.id)}`
      : `/pages/after-sale-apply/index?orderId=${encodeURIComponent(order.id)}`
    void Taro.navigateTo({ url })
  }

  const payOrder = async (order: CustomerOrder) => {
    const result = await Taro.showModal({
      title: '确认支付',
      content: `本次支付 ¥${formatFen(order.totalFen)}`,
      confirmText: '立即支付',
      confirmColor: '#12a150'
    })
    if (!result.confirm) return

    updateOrderStatus(order.id, 'pending_shipment')
    refreshOrders()
    await Taro.showToast({ title: '支付成功', icon: 'success' })
  }

  const confirmReceipt = async (order: CustomerOrder) => {
    const result = await Taro.showModal({
      title: '确认收货',
      content: '请确认商品已经安全送达，确认后订单将完成。',
      confirmText: '确认收货'
    })
    if (!result.confirm) return

    updateOrderStatus(order.id, 'completed')
    refreshOrders()
    await Taro.showToast({ title: '已确认收货', icon: 'success' })
  }

  const cancelOrder = async (order: CustomerOrder) => {
    const result = await Taro.showModal({
      title: '取消订单',
      content: '订单取消后将无法继续支付，确定取消吗？',
      confirmText: '取消订单',
      confirmColor: '#e5483f'
    })
    if (!result.confirm) return

    updateOrderStatus(order.id, 'canceled')
    refreshOrders()
    await Taro.showToast({ title: '订单已取消', icon: 'success' })
  }

  const repurchase = (order: CustomerOrder) => {
    const firstItem = order.items[0]
    if (!firstItem) return
    void Taro.navigateTo({ url: `/pages/product-detail/index?id=${firstItem.productId}` })
  }

  const runPrimaryAction = async (order: CustomerOrder) => {
    switch (order.status) {
      case 'pending_payment':
        await payOrder(order)
        return
      case 'pending_shipment':
        await Taro.showToast({ title: '已提醒商家发货', icon: 'success' })
        return
      case 'shipped':
        await confirmReceipt(order)
        return
      case 'completed':
      case 'canceled':
        repurchase(order)
        return
      case 'after_sale':
        openAfterSale(order)
        return
    }
  }

  const runSecondaryAction = async (order: CustomerOrder) => {
    if (order.status === 'pending_payment') {
      await cancelOrder(order)
      return
    }
    openOrder(order)
  }

  const primaryActionLabel = (order: CustomerOrder) => {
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
        return '查看进度'
    }
  }

  const secondaryActionLabel = (order: CustomerOrder) => {
    if (order.status === 'pending_payment') return '取消订单'
    if (order.status === 'shipped') return '查看物流'
    return '查看详情'
  }

  return (
    <View className="orders-page">
      <View className="order-tabs">
        <View className="order-tabs__inner">
          {tabs.map((tab) => (
            <Text
              className={activeTab === tab ? 'is-active' : ''}
              key={tab}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </Text>
          ))}
        </View>
      </View>

      <View className="orders-content">
        {orders.length > 0 ? (
          orders.map((order) => {
            const status = orderStatusMeta[order.status]
            const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0)

            return (
              <View className="order-card" key={order.id}>
                <View className="order-card__head">
                  <View>
                    <Text>海朵好物官方店</Text>
                    <Text>{formatOrderTime(order.createdAt)}</Text>
                  </View>
                  <Text className={`order-card__state order-card__state--${status.tone}`}>
                    {status.label}
                  </Text>
                </View>
                <View className="order-card__products" onClick={() => openOrder(order)}>
                  {order.items.map((item) => (
                    <View
                      className="order-card__product"
                      key={`${item.productId}-${item.specification}`}
                    >
                      <View className={`order-card__art order-card__art--${item.imageTone}`}>
                        <View />
                      </View>
                      <View className="order-card__info">
                        <Text>{item.name}</Text>
                        <Text>
                          {item.specification} · 数量 {item.quantity}
                        </Text>
                        <Text>{item.needsColdChain ? '冷链配送' : '品质配送'} · 七天售后</Text>
                      </View>
                      <Text className="order-card__price">¥{formatFen(item.unitPriceFen)}</Text>
                    </View>
                  ))}
                </View>
                <View className="order-card__summary">
                  <Text>订单号 {order.id}</Text>
                  <Text>
                    共 {totalQuantity} 件　实付 <Text>¥{formatFen(order.totalFen)}</Text>
                  </Text>
                </View>
                <View className="order-card__footer">
                  <Button
                    className="order-card__button order-card__button--secondary"
                    onClick={() => void runSecondaryAction(order)}
                  >
                    {secondaryActionLabel(order)}
                  </Button>
                  <Button
                    className="order-card__button"
                    onClick={() => void runPrimaryAction(order)}
                  >
                    {primaryActionLabel(order)}
                  </Button>
                </View>
              </View>
            )
          })
        ) : (
          <View className="orders-empty">
            <View>暂无</View>
            <Text>暂无{activeTab}订单</Text>
            <Text>去商城看看今天的海朵好物吧</Text>
            <Button onClick={() => void Taro.switchTab({ url: '/pages/catalog/index' })}>
              逛逛商城
            </Button>
          </View>
        )}
      </View>
    </View>
  )
}

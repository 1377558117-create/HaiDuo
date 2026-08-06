import { Button, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'

import './index.scss'

const tabs = ['全部', '待付款', '待发货', '待收货', '已完成', '退款售后'] as const

const orderFixtures = [
  {
    id: 'HD202608050018',
    time: '今天 15:48',
    state: '待发货',
    product: '澳洲 M9 眼肉牛排',
    spec: '200g/片 · 数量 2',
    price: '¥696.00',
    tone: 'beef',
    stateTone: 'pending-shipment',
    primaryAction: '提醒发货',
    secondaryAction: '查看详情'
  },
  {
    id: 'HD202608040086',
    time: '昨天 18:26',
    state: '待收货',
    product: '挪威三文鱼',
    spec: '500g/份 · 数量 1',
    price: '¥398.00',
    tone: 'seafood',
    stateTone: 'in-transit',
    primaryAction: '确认收货',
    secondaryAction: '查看物流'
  },
  {
    id: 'HD202608030063',
    time: '08-03 10:05',
    state: '已完成',
    product: '当季荔枝礼盒',
    spec: '2.5kg/箱 · 数量 1',
    price: '¥68.00',
    tone: 'fruit',
    stateTone: 'completed',
    primaryAction: '再次购买',
    secondaryAction: '申请售后'
  }
] as const

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>('全部')
  const orders =
    activeTab === '全部'
      ? orderFixtures
      : orderFixtures.filter((order) => order.state === activeTab)

  const runAction = async (action: string) => {
    if (action === '确认收货') {
      const result = await Taro.showModal({
        title: '确认收货',
        content: '确认后将完成订单并结算对应分销佣金。',
        confirmText: '确认收货'
      })
      if (result.confirm) await Taro.showToast({ title: '已确认收货', icon: 'success' })
      return
    }
    if (action === '再次购买') {
      await Taro.navigateTo({ url: '/pages/product-detail/index?id=sku-litchi' })
      return
    }
    const messages: Record<string, string> = {
      提醒发货: '已提醒商家发货',
      查看详情: '订单详情已打开',
      查看物流: '物流信息已更新',
      申请售后: '售后申请入口已打开'
    }
    await Taro.showToast({ title: messages[action] ?? `${action}已处理`, icon: 'none' })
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
          orders.map((order) => (
            <View className="order-card" key={order.id}>
              <View className="order-card__head">
                <View>
                  <Text>海朵好物官方店</Text>
                  <Text>{order.time}</Text>
                </View>
                <Text className={`order-card__state order-card__state--${order.stateTone}`}>
                  {order.state}
                </Text>
              </View>
              <View className="order-card__product">
                <View className={`order-card__art order-card__art--${order.tone}`}>
                  <View />
                </View>
                <View className="order-card__info">
                  <Text>{order.product}</Text>
                  <Text>{order.spec}</Text>
                  <Text>七天售后 · 冷链配送</Text>
                </View>
                <Text className="order-card__price">{order.price}</Text>
              </View>
              <View className="order-card__summary">
                <Text>订单号 {order.id}</Text>
                <Text>
                  共 1 件　实付 <Text>{order.price}</Text>
                </Text>
              </View>
              <View className="order-card__footer">
                <Button
                  className="order-card__button order-card__button--secondary"
                  onClick={() => void runAction(order.secondaryAction)}
                >
                  {order.secondaryAction}
                </Button>
                <Button
                  className="order-card__button"
                  onClick={() => void runAction(order.primaryAction)}
                >
                  {order.primaryAction}
                </Button>
              </View>
            </View>
          ))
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

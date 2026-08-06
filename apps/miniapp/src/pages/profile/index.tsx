import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

import './index.scss'

const orderEntries = [
  { label: '待付款', badge: '付' },
  { label: '待发货', badge: '备', count: 1 },
  { label: '待收货', badge: '运', count: 1 },
  { label: '已完成', badge: '✓' },
  { label: '退款售后', badge: '退' }
] as const

const services = [
  { label: '收货地址', icon: '址', tone: 'blue' },
  { label: '优惠券', icon: '券', tone: 'orange' },
  { label: '我的收藏', icon: '藏', tone: 'red' },
  { label: '浏览足迹', icon: '迹', tone: 'purple' },
  { label: '联系客服', icon: '客', tone: 'green' },
  { label: '常见问题', icon: '问', tone: 'cyan' },
  { label: '账户设置', icon: '设', tone: 'gray' },
  { label: '关于海朵', icon: '海', tone: 'navy' }
] as const

export default function ProfilePage() {
  const openDistribution = () => {
    void Taro.navigateTo({ url: '/pages/distribution/index' })
  }

  const openOrders = () => {
    void Taro.switchTab({ url: '/pages/orders/index' })
  }

  const openOrderEntry = (label: (typeof orderEntries)[number]['label']) => {
    if (label === '退款售后') {
      void Taro.navigateTo({ url: '/pages/after-sales/index' })
      return
    }
    openOrders()
  }

  const openService = (label: (typeof services)[number]['label']) => {
    if (label === '收货地址') {
      void Taro.navigateTo({ url: '/pages/addresses/index' })
      return
    }

    void Taro.showToast({
      title: label === '联系客服' ? '正在为您连接客服' : `${label}已打开`,
      icon: 'none'
    })
  }

  return (
    <View className="profile-page">
      <View className="profile-header">
        <View className="profile-header__orb profile-header__orb--one" />
        <View className="profile-header__orb profile-header__orb--two" />
        <View className="profile-user">
          <View className="profile-avatar">海</View>
          <View className="profile-user__copy">
            <View>
              <Text>海朵会员</Text>
              <Text>品质生活家</Text>
            </View>
            <Text>ID: HD20260805 · 已登录</Text>
          </View>
          <Text
            className="profile-settings"
            onClick={() => void Taro.showToast({ title: '账户设置已打开', icon: 'none' })}
          >
            ⚙
          </Text>
        </View>
        <View className="profile-stats">
          <View>
            <Text>3</Text>
            <Text>优惠券</Text>
          </View>
          <View>
            <Text>12</Text>
            <Text>收藏</Text>
          </View>
          <View>
            <Text>28</Text>
            <Text>足迹</Text>
          </View>
        </View>
      </View>

      <View className="profile-content">
        <View
          className="profile-distribution-card"
          hoverClass="profile-card--pressed"
          onClick={openDistribution}
        >
          <View className="profile-distribution-card__icon">分</View>
          <View>
            <Text>海朵分销中心</Text>
            <Text>完成首单后解锁推广与佣金权益</Text>
          </View>
          <View>
            <Text>查看权益</Text>
            <Text>›</Text>
          </View>
        </View>

        <View className="profile-panel profile-orders">
          <View className="profile-panel__heading">
            <Text>我的订单</Text>
            <Text onClick={openOrders}>查看全部订单 ›</Text>
          </View>
          <View className="profile-orders__grid">
            {orderEntries.map((entry) => (
              <View
                hoverClass="profile-item--pressed"
                key={entry.label}
                onClick={() => openOrderEntry(entry.label)}
              >
                <View className="profile-orders__icon">
                  <Text>{entry.badge}</Text>
                  {'count' in entry ? (
                    <Text className="profile-orders__count">{entry.count}</Text>
                  ) : null}
                </View>
                <Text>{entry.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="profile-panel profile-service">
          <View className="profile-panel__heading">
            <Text>常用服务</Text>
            <Text>便捷管理</Text>
          </View>
          <View className="profile-service__grid">
            {services.map((service) => (
              <View
                hoverClass="profile-item--pressed"
                key={service.label}
                onClick={() => openService(service.label)}
              >
                <Text className={`profile-service__icon profile-service__icon--${service.tone}`}>
                  {service.icon}
                </Text>
                <Text>{service.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View
          className="profile-support"
          onClick={() => void Taro.showToast({ title: '正在为您连接客服', icon: 'none' })}
        >
          <View>
            <Text>◌</Text>
            <View>
              <Text>专属客服</Text>
              <Text>工作日 09:00—18:00</Text>
            </View>
          </View>
          <Text>立即咨询 ›</Text>
        </View>

        <View className="profile-brand-footer">
          <Text>HAIDUO SELECT</Text>
          <Text>海朵好物 · 严选每一份新鲜</Text>
        </View>
      </View>
    </View>
  )
}

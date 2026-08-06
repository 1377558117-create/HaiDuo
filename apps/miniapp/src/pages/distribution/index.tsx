import { Button, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

import './index.scss'

const actions = [
  { label: '推广链接', icon: '链' },
  { label: '生成海报', icon: '图' },
  { label: '佣金明细', icon: '账' },
  { label: '我的团队', icon: '组' },
  { label: '提现申请', icon: '¥' },
  { label: '分润规则', icon: '则' }
] as const

export default function DistributionPage() {
  const runAction = (action: string) => {
    const messages: Record<string, string> = {
      推广链接: '推广链接已复制',
      生成海报: '推广海报已生成',
      佣金明细: '佣金明细已更新',
      我的团队: '团队数据已更新',
      提现申请: '提现申请面板已打开',
      分润规则: '分润规则已更新'
    }
    void Taro.showToast({ title: messages[action] ?? `${action}已打开`, icon: 'none' })
  }

  const explainEligibility = () => {
    void Taro.showModal({
      title: '分销资格说明',
      content: '用户完成首笔订单并确认收货后自动获得分销资格，资格长期有效。',
      showCancel: false
    })
  }

  return (
    <View className="page-shell distribution-page">
      <View className="distribution-hero">
        <View className="distribution-hero__head">
          <View className="distribution-avatar">海</View>
          <View>
            <Text>海朵分销员</Text>
            <Text>ID: FA000001 · 认证分销员</Text>
          </View>
          <Text className="distribution-status">已认证</Text>
        </View>
        <View className="distribution-balance">
          <View>
            <Text>可提现佣金（元）</Text>
            <Text>512.36</Text>
          </View>
          <View>
            <Text>累计佣金（元）</Text>
            <Text>3,286.75</Text>
          </View>
        </View>
        <View className="distribution-hero__footer">
          <Text>本月预计佣金 ¥368.20</Text>
          <Text onClick={() => runAction('佣金明细')}>查看明细 ›</Text>
        </View>
      </View>

      <View className="distribution-eligibility" onClick={explainEligibility}>
        <View>✓</View>
        <View>
          <Text>分销资格已生效</Text>
          <Text>首单已确认收货，可分享商品赚取佣金</Text>
        </View>
        <Text>›</Text>
      </View>

      <View className="surface-card distribution-actions">
        {actions.map((action, index) => (
          <View
            hoverClass="distribution-action--pressed"
            key={action.label}
            onClick={() => runAction(action.label)}
          >
            <Text className={`distribution-actions__icon distribution-actions__icon--${index + 1}`}>
              {action.icon}
            </Text>
            <Text>{action.label}</Text>
          </View>
        ))}
      </View>

      <View className="distribution-team-card">
        <View className="distribution-team-card__heading">
          <Text>我的团队</Text>
          <Text onClick={() => runAction('我的团队')}>查看全部 ›</Text>
        </View>
        <View className="distribution-team-card__stats">
          <View>
            <Text>12</Text>
            <Text>一级成员</Text>
          </View>
          <View>
            <Text>34</Text>
            <Text>二级成员</Text>
          </View>
          <View>
            <Text>8</Text>
            <Text>本月新增</Text>
          </View>
        </View>
      </View>

      <View className="surface-card distribution-policy">
        <View className="distribution-policy__heading">
          <Text>当前分润规则</Text>
          <Text>后台可配置</Text>
        </View>
        <View className="distribution-policy__rates">
          <View>
            <Text>一级直推</Text>
            <Text>12%</Text>
          </View>
          <View>
            <Text>二级直推</Text>
            <Text>10%</Text>
          </View>
          <View>
            <Text>团队奖励</Text>
            <Text>4%</Text>
          </View>
        </View>
        <Text className="distribution-policy__note">确认收货后结算 · 满 100 元可提现</Text>
      </View>

      <Button className="distribution-button" onClick={() => runAction('提现申请')}>
        申请提现
      </Button>
      <Text className="distribution-disclaimer">佣金数据每日更新，到账金额以结算记录为准</Text>
    </View>
  )
}

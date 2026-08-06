import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'

import {
  afterSaleStatusMeta,
  afterSaleTypeMeta,
  cancelAfterSale,
  findAfterSaleByOrder,
  formatAfterSaleTime,
  readAfterSales,
  type AfterSaleApplication,
  type AfterSaleStatus
} from '../../lib/after-sales'
import { formatFen } from '../../lib/money'
import './index.scss'

const statusIcons: Record<AfterSaleStatus, string> = {
  pending_review: '审',
  waiting_return: '寄',
  refunding: '退',
  completed: '✓',
  rejected: '!',
  canceled: '止'
}

const processingStatuses: readonly AfterSaleStatus[] = [
  'pending_review',
  'waiting_return',
  'refunding'
]

export default function AfterSalesPage() {
  const router = useRouter()
  const requestedId = router.params.id ?? ''
  const requestedOrderId = router.params.orderId ?? ''
  const detailRequested = Boolean(requestedId || requestedOrderId)
  const [applications, setApplications] = useState<AfterSaleApplication[]>(readAfterSales)
  const refreshApplications = useCallback(() => setApplications(readAfterSales()), [])

  useDidShow(refreshApplications)
  useEffect(() => {
    void Taro.setNavigationBarTitle({ title: detailRequested ? '售后详情' : '退款/售后' })
  }, [detailRequested])

  const application = requestedId
    ? applications.find((item) => item.id === requestedId)
    : requestedOrderId
      ? findAfterSaleByOrder(requestedOrderId)
      : undefined

  const openDetail = (item: AfterSaleApplication) => {
    void Taro.navigateTo({
      url: `/pages/after-sales/index?id=${encodeURIComponent(item.id)}`
    })
  }

  const openOrder = (orderId: string) => {
    void Taro.navigateTo({
      url: `/pages/order-detail/index?id=${encodeURIComponent(orderId)}`
    })
  }

  const applyForOrder = (orderId: string) => {
    void Taro.redirectTo({
      url: `/pages/after-sale-apply/index?orderId=${encodeURIComponent(orderId)}`
    })
  }

  const cancelApplication = async (item: AfterSaleApplication) => {
    const result = await Taro.showModal({
      title: '取消售后申请',
      content: '取消后订单将恢复至申请前状态，确定继续吗？',
      confirmText: '确认取消',
      confirmColor: '#e5483f'
    })
    if (!result.confirm) return

    const updated = cancelAfterSale(item.id)
    if (!updated) {
      await Taro.showToast({ title: '当前进度无法取消', icon: 'none' })
      return
    }

    refreshApplications()
    await Taro.showToast({ title: '申请已取消', icon: 'success' })
  }

  const copyApplicationId = (id: string) => {
    void Taro.setClipboardData({
      data: id,
      success: () => void Taro.showToast({ title: '申请编号已复制', icon: 'success' })
    })
  }

  if (detailRequested && !application) {
    return (
      <View className="after-sales-page after-sales-page--empty">
        <View className="after-sales-empty-icon">售</View>
        <Text>尚未找到售后记录</Text>
        <Text>可从符合条件的订单发起退款或售后申请</Text>
        {requestedOrderId ? (
          <Button onClick={() => applyForOrder(requestedOrderId)}>发起售后申请</Button>
        ) : (
          <Button onClick={() => void Taro.navigateBack()}>返回上一页</Button>
        )}
      </View>
    )
  }

  if (application) {
    const status = afterSaleStatusMeta[application.status]
    const type = afterSaleTypeMeta[application.type]

    return (
      <View className="after-sales-detail-page">
        <View className={`after-sales-hero after-sales-hero--${status.tone}`}>
          <View>{statusIcons[application.status]}</View>
          <View>
            <Text>{status.title}</Text>
            <Text>{status.description}</Text>
          </View>
        </View>

        <View className="after-sales-detail-card after-sales-progress-card">
          <View className="after-sales-card-heading">
            <Text>处理进度</Text>
            <Text>{status.label}</Text>
          </View>
          <View className="after-sales-timeline">
            {application.timeline.map((event, index) => (
              <View
                className={index === 0 ? 'is-current' : ''}
                key={`${event.time}-${event.title}`}
              >
                <View>
                  <Text />
                </View>
                <View>
                  <Text>{event.title}</Text>
                  <Text>{event.description}</Text>
                  <Text>{formatAfterSaleTime(event.time)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View className="after-sales-detail-card">
          <View className="after-sales-card-heading">
            <Text>售后商品</Text>
            <Text>{application.item.quantity} 件</Text>
          </View>
          <View className="after-sales-product">
            <View
              className={`after-sales-product__art after-sales-product__art--${application.item.imageTone}`}
            >
              <View />
            </View>
            <View className="after-sales-product__copy">
              <Text>{application.item.name}</Text>
              <Text>{application.item.specification}</Text>
              <Text>申请数量 {application.item.quantity} 件</Text>
            </View>
            <Text>¥{formatFen(application.item.unitPriceFen)}</Text>
          </View>
        </View>

        <View className="after-sales-detail-card after-sales-info-card">
          <View className="after-sales-card-heading">
            <Text>申请信息</Text>
            <Text>{type.label}</Text>
          </View>
          <View>
            <Text>服务类型</Text>
            <Text>{type.label}</Text>
          </View>
          <View>
            <Text>申请原因</Text>
            <Text>{application.reason}</Text>
          </View>
          <View>
            <Text>退款金额</Text>
            <Text className="after-sales-refund-value">¥{formatFen(application.refundFen)}</Text>
          </View>
          <View>
            <Text>申请编号</Text>
            <View>
              <Text>{application.id}</Text>
              <Text onClick={() => copyApplicationId(application.id)}>复制</Text>
            </View>
          </View>
          <View>
            <Text>申请时间</Text>
            <Text>{formatAfterSaleTime(application.createdAt)}</Text>
          </View>
        </View>

        <View className="after-sales-detail-card after-sales-description-card">
          <View className="after-sales-card-heading">
            <Text>问题说明</Text>
            <Text>{application.evidenceCount} 张凭证</Text>
          </View>
          <Text>{application.description}</Text>
          <View>
            <Text>✓</Text>
            <Text>
              {application.evidenceCount > 0
                ? `已随申请提交 ${application.evidenceCount} 张图片凭证`
                : '本次申请未附加图片凭证'}
            </Text>
          </View>
        </View>

        <View className="after-sales-help-card">
          <View>
            <Text>客</Text>
            <View>
              <Text>需要帮助？</Text>
              <Text>海朵客服工作日 09:00—18:00 在线</Text>
            </View>
          </View>
          <Text onClick={() => void Taro.showToast({ title: '正在为您连接客服', icon: 'none' })}>
            联系客服 ›
          </Text>
        </View>

        <View className="after-sales-detail-bottom">
          {application.status === 'pending_review' ? (
            <Button
              className="after-sales-button--secondary"
              onClick={() => void cancelApplication(application)}
            >
              取消申请
            </Button>
          ) : application.status === 'canceled' ? (
            <Button
              className="after-sales-button--secondary"
              onClick={() => applyForOrder(application.orderId)}
            >
              重新申请
            </Button>
          ) : null}
          <Button onClick={() => openOrder(application.orderId)}>查看订单</Button>
        </View>
      </View>
    )
  }

  const processingCount = applications.filter((item) =>
    processingStatuses.includes(item.status)
  ).length
  const completedCount = applications.filter((item) => item.status === 'completed').length

  return (
    <View className="after-sales-page">
      <View className="after-sales-list-hero">
        <View>
          <Text>售后服务</Text>
          <Text>集中查看退款、退货及商家处理进度</Text>
        </View>
        <View>售</View>
      </View>

      <View className="after-sales-summary">
        <View>
          <Text>{processingCount}</Text>
          <Text>处理中</Text>
        </View>
        <View>
          <Text>{completedCount}</Text>
          <Text>已完成</Text>
        </View>
        <View>
          <Text>{applications.length}</Text>
          <Text>全部记录</Text>
        </View>
      </View>

      <View className="after-sales-list-heading">
        <Text>售后记录</Text>
        <Text>共 {applications.length} 条</Text>
      </View>

      {applications.length > 0 ? (
        <View className="after-sales-list">
          {applications.map((item) => {
            const status = afterSaleStatusMeta[item.status]
            return (
              <View
                className="after-sales-list-card"
                key={item.id}
                onClick={() => openDetail(item)}
              >
                <View className="after-sales-list-card__head">
                  <View>
                    <Text>{afterSaleTypeMeta[item.type].label}</Text>
                    <Text>{formatAfterSaleTime(item.createdAt)}</Text>
                  </View>
                  <Text className={`after-sales-status after-sales-status--${status.tone}`}>
                    {status.label}
                  </Text>
                </View>
                <View className="after-sales-product">
                  <View
                    className={`after-sales-product__art after-sales-product__art--${item.item.imageTone}`}
                  >
                    <View />
                  </View>
                  <View className="after-sales-product__copy">
                    <Text>{item.item.name}</Text>
                    <Text>{item.item.specification}</Text>
                    <Text>申请数量 {item.item.quantity} 件</Text>
                  </View>
                  <View className="after-sales-list-card__amount">
                    <Text>¥{formatFen(item.refundFen)}</Text>
                    <Text>›</Text>
                  </View>
                </View>
                <View className="after-sales-list-card__footer">
                  <Text>申请编号 {item.id}</Text>
                  <Text>查看进度 ›</Text>
                </View>
              </View>
            )
          })}
        </View>
      ) : (
        <View className="after-sales-list-empty">
          <View>售</View>
          <Text>暂无退款或售后记录</Text>
          <Text>符合条件的订单可在订单详情中发起申请</Text>
          <Button onClick={() => void Taro.switchTab({ url: '/pages/orders/index' })}>
            查看我的订单
          </Button>
        </View>
      )}

      <View className="after-sales-assurance">
        <Text>✓</Text>
        <Text>专属客服跟进 · 处理进度透明 · 退款原路返回</Text>
      </View>
    </View>
  )
}

import { Button, Image, Picker, Text, Textarea, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useState } from 'react'

import {
  afterSaleTypeMeta,
  createAfterSale,
  findAfterSaleByOrder,
  type AfterSaleType
} from '../../lib/after-sales'
import { formatFen } from '../../lib/money'
import { findOrder } from '../../lib/orders'
import './index.scss'

const reasons = [
  '商品质量问题',
  '商品破损或变质',
  '少件、漏发或错发',
  '配送时效或温控问题',
  '不喜欢或不需要',
  '其他原因'
] as const

const serviceTypes: readonly AfterSaleType[] = ['refund_only', 'return_refund']

export default function AfterSaleApplyPage() {
  const router = useRouter()
  const orderId = router.params.orderId ?? ''
  const [order] = useState(() => findOrder(orderId))
  const [existingApplication] = useState(() => findAfterSaleByOrder(orderId))
  const refundOnly = order?.status === 'pending_shipment'
  const availableTypes = refundOnly ? serviceTypes.slice(0, 1) : serviceTypes
  const [serviceType, setServiceType] = useState<AfterSaleType>('refund_only')
  const [selectedItemIndex, setSelectedItemIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [reasonIndex, setReasonIndex] = useState(-1)
  const [description, setDescription] = useState('')
  const [evidencePaths, setEvidencePaths] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const selectedItem = order?.items[selectedItemIndex]
  const refundFen = selectedItem ? selectedItem.unitPriceFen * quantity : 0
  const eligible =
    order && ['pending_shipment', 'shipped', 'completed', 'after_sale'].includes(order.status)

  const openExistingApplication = () => {
    if (!existingApplication) return
    void Taro.redirectTo({
      url: `/pages/after-sales/index?id=${encodeURIComponent(existingApplication.id)}`
    })
  }

  const selectItem = (index: number) => {
    setSelectedItemIndex(index)
    setQuantity(1)
  }

  const chooseEvidence = async () => {
    if (evidencePaths.length >= 3) return

    try {
      const result = await Taro.chooseMedia({
        count: 3 - evidencePaths.length,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed']
      })
      const selectedPaths = result.tempFiles.map((file) => file.tempFilePath)
      setEvidencePaths((current) => [...current, ...selectedPaths].slice(0, 3))
    } catch {
      // 用户关闭图片选择器时保留已经填写的申请内容。
    }
  }

  const submit = async () => {
    if (!order || !selectedItem) return
    if (reasonIndex < 0) {
      await Taro.showToast({ title: '请选择申请原因', icon: 'none' })
      return
    }
    if (description.trim().length < 5) {
      await Taro.showToast({ title: '请补充问题说明', icon: 'none' })
      return
    }

    const result = await Taro.showModal({
      title: '确认提交申请',
      content: `${afterSaleTypeMeta[serviceType].label} · 预计退款 ¥${formatFen(refundFen)}`,
      confirmText: '确认提交',
      confirmColor: '#1677ff'
    })
    if (!result.confirm) return

    setSubmitting(true)
    try {
      const application = createAfterSale({
        orderId: order.id,
        productId: selectedItem.productId,
        specification: selectedItem.specification,
        type: serviceType,
        quantity,
        reason: reasons[reasonIndex] ?? '其他原因',
        description,
        evidenceCount: evidencePaths.length
      })
      await Taro.showToast({ title: '申请已提交', icon: 'success' })
      await Taro.redirectTo({
        url: `/pages/after-sales/index?id=${encodeURIComponent(application.id)}`
      })
    } catch (error) {
      setSubmitting(false)
      await Taro.showToast({
        title: error instanceof Error ? error.message : '提交失败，请稍后重试',
        icon: 'none'
      })
    }
  }

  if (existingApplication && existingApplication.status !== 'canceled') {
    return (
      <View className="after-sale-apply-page after-sale-apply-page--empty">
        <View className="after-sale-empty-icon">进</View>
        <Text>该订单已有售后申请</Text>
        <Text>无需重复提交，可直接查看商家处理进度</Text>
        <Button onClick={openExistingApplication}>查看售后进度</Button>
      </View>
    )
  }

  if (!order || !eligible || !selectedItem) {
    return (
      <View className="after-sale-apply-page after-sale-apply-page--empty">
        <View className="after-sale-empty-icon">!</View>
        <Text>当前订单暂不支持申请售后</Text>
        <Text>如有疑问，请联系海朵客服为您处理</Text>
        <Button onClick={() => void Taro.navigateBack()}>返回订单详情</Button>
      </View>
    )
  }

  return (
    <View className="after-sale-apply-page">
      <View className="after-sale-apply-hero">
        <View>售</View>
        <View>
          <Text>选择需要的售后服务</Text>
          <Text>资料越完整，商家处理越高效</Text>
        </View>
      </View>

      <View className="after-sale-section">
        <View className="after-sale-section__heading">
          <Text>服务类型</Text>
          {refundOnly ? <Text>商品尚未发出，仅支持退款</Text> : <Text>请选择处理方式</Text>}
        </View>
        <View className="after-sale-service-types">
          {availableTypes.map((type) => {
            const meta = afterSaleTypeMeta[type]
            return (
              <View
                className={serviceType === type ? 'is-selected' : ''}
                key={type}
                onClick={() => setServiceType(type)}
              >
                <Text>{meta.icon}</Text>
                <View>
                  <Text>{meta.label}</Text>
                  <Text>{meta.description}</Text>
                </View>
                <Text>{serviceType === type ? '✓' : ''}</Text>
              </View>
            )
          })}
        </View>
      </View>

      <View className="after-sale-section">
        <View className="after-sale-section__heading">
          <Text>选择商品</Text>
          <Text>{order.items.length} 种商品</Text>
        </View>
        <View className="after-sale-products">
          {order.items.map((item, index) => (
            <View
              className={selectedItemIndex === index ? 'is-selected' : ''}
              key={`${item.productId}-${item.specification}`}
              onClick={() => selectItem(index)}
            >
              <View className={`after-sale-product-art after-sale-product-art--${item.imageTone}`}>
                <View />
              </View>
              <View className="after-sale-product-copy">
                <Text>{item.name}</Text>
                <Text>{item.specification}</Text>
                <Text>
                  ¥{formatFen(item.unitPriceFen)} · 可申请 {item.quantity} 件
                </Text>
              </View>
              <Text className="after-sale-product-check">
                {selectedItemIndex === index ? '✓' : ''}
              </Text>
            </View>
          ))}
        </View>
        <View className="after-sale-quantity-row">
          <View>
            <Text>申请数量</Text>
            <Text>最多可申请 {selectedItem.quantity} 件</Text>
          </View>
          <View className="after-sale-stepper">
            <Text
              className={quantity <= 1 ? 'is-disabled' : ''}
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            >
              −
            </Text>
            <Text>{quantity}</Text>
            <Text
              className={quantity >= selectedItem.quantity ? 'is-disabled' : ''}
              onClick={() => setQuantity((current) => Math.min(selectedItem.quantity, current + 1))}
            >
              +
            </Text>
          </View>
        </View>
      </View>

      <View className="after-sale-section after-sale-form">
        <Picker
          mode="selector"
          range={[...reasons]}
          value={Math.max(0, reasonIndex)}
          onChange={(event) => setReasonIndex(Number(event.detail.value))}
        >
          <View className="after-sale-form__row">
            <Text>申请原因</Text>
            <View>
              <Text className={reasonIndex < 0 ? 'is-placeholder' : ''}>
                {reasonIndex < 0 ? '请选择原因' : reasons[reasonIndex]}
              </Text>
              <Text>›</Text>
            </View>
          </View>
        </Picker>
        <View className="after-sale-description">
          <View>
            <Text>问题说明</Text>
            <Text>{description.length}/200</Text>
          </View>
          <Textarea
            maxlength={200}
            placeholder="请描述商品情况、发现时间和您的处理诉求"
            value={description}
            onInput={(event) => setDescription(event.detail.value)}
          />
        </View>
      </View>

      <View className="after-sale-section after-sale-evidence">
        <View className="after-sale-section__heading">
          <Text>上传凭证</Text>
          <Text>选填，最多 3 张</Text>
        </View>
        <Text className="after-sale-evidence__tip">建议上传商品、包装及快递面单照片</Text>
        <View className="after-sale-evidence__grid">
          {evidencePaths.map((path, index) => (
            <View key={path}>
              <Image mode="aspectFill" src={path} />
              <Text
                onClick={(event) => {
                  event.stopPropagation()
                  setEvidencePaths((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index)
                  )
                }}
              >
                ×
              </Text>
            </View>
          ))}
          {evidencePaths.length < 3 ? (
            <View className="after-sale-evidence__add" onClick={() => void chooseEvidence()}>
              <Text>＋</Text>
              <Text>添加图片</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View className="after-sale-refund-card">
        <View>
          <Text>预计退款金额</Text>
          <Text>最终金额以商家审核结果为准</Text>
        </View>
        <Text>¥{formatFen(refundFen)}</Text>
      </View>

      <View className="after-sale-apply-bottom">
        <View>
          <Text>退款金额</Text>
          <Text>¥{formatFen(refundFen)}</Text>
        </View>
        <Button disabled={submitting} onClick={() => void submit()}>
          {submitting ? '提交中…' : '提交申请'}
        </Button>
      </View>
    </View>
  )
}

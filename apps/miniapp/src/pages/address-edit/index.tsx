import { Button, Input, Picker, Switch, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useEffect, useState } from 'react'

import {
  findAddress,
  saveAddress,
  selectCheckoutAddress,
  type AddressLabel
} from '../../lib/addresses'
import './index.scss'

type AddressRegion = [string, string, string]

const labels: readonly AddressLabel[] = ['家', '公司', '其他']
const defaultRegion: AddressRegion = ['广东省', '广州市', '番禺区']

export default function AddressEditPage() {
  const router = useRouter()
  const id = router.params.id
  const selecting = router.params.mode === 'select'
  const [existingAddress] = useState(() => (id ? findAddress(id) : undefined))
  const [recipient, setRecipient] = useState(existingAddress?.recipient ?? '')
  const [phone, setPhone] = useState(existingAddress?.phone ?? '')
  const [region, setRegion] = useState<AddressRegion>(() =>
    existingAddress ? [...existingAddress.region] : [...defaultRegion]
  )
  const [detail, setDetail] = useState(existingAddress?.detail ?? '')
  const [label, setLabel] = useState<AddressLabel>(existingAddress?.label ?? '家')
  const [isDefault, setIsDefault] = useState(existingAddress?.isDefault ?? false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void Taro.setNavigationBarTitle({ title: existingAddress ? '编辑收货地址' : '新增收货地址' })
  }, [existingAddress])

  const submit = async () => {
    const normalizedRecipient = recipient.trim()
    const normalizedPhone = phone.trim()
    const normalizedDetail = detail.trim()

    if (!normalizedRecipient) {
      await Taro.showToast({ title: '请填写收货人姓名', icon: 'none' })
      return
    }
    if (!/^1[3-9]\d{9}$/.test(normalizedPhone)) {
      await Taro.showToast({ title: '请填写正确的手机号', icon: 'none' })
      return
    }
    if (!normalizedDetail) {
      await Taro.showToast({ title: '请填写详细地址', icon: 'none' })
      return
    }

    setSaving(true)
    const savedAddress = saveAddress({
      id,
      recipient: normalizedRecipient,
      phone: normalizedPhone,
      region,
      detail: normalizedDetail,
      label,
      isDefault
    })
    if (selecting) selectCheckoutAddress(savedAddress.id)

    await Taro.showToast({ title: '地址已保存', icon: 'success' })
    await Taro.navigateBack({ delta: selecting ? 2 : 1 })
  }

  return (
    <View className="address-edit-page">
      <View className="address-edit-heading">
        <View className="address-edit-heading__icon">址</View>
        <View>
          <Text>{existingAddress ? '完善收货信息' : '新增常用收货地址'}</Text>
          <Text>请确保收件人与联系电话准确无误</Text>
        </View>
      </View>

      <View className="address-form">
        <View className="address-form__row">
          <Text>收货人</Text>
          <Input
            maxlength={20}
            placeholder="请填写姓名"
            value={recipient}
            onInput={(event) => setRecipient(event.detail.value)}
          />
        </View>
        <View className="address-form__row">
          <Text>手机号码</Text>
          <Input
            maxlength={11}
            placeholder="请填写常用手机号"
            type="number"
            value={phone}
            onInput={(event) => setPhone(event.detail.value)}
          />
        </View>
        <Picker
          mode="region"
          value={region}
          onChange={(event) => setRegion(event.detail.value as AddressRegion)}
        >
          <View className="address-form__row address-form__picker">
            <Text>所在地区</Text>
            <View>
              <Text>{region.join(' ')}</Text>
              <Text>›</Text>
            </View>
          </View>
        </Picker>
        <View className="address-form__row address-form__detail">
          <Text>详细地址</Text>
          <Input
            maxlength={80}
            placeholder="街道、楼栋、门牌号等"
            value={detail}
            onInput={(event) => setDetail(event.detail.value)}
          />
        </View>
      </View>

      <View className="address-preferences">
        <View className="address-preferences__labels">
          <Text>地址标签</Text>
          <View>
            {labels.map((item) => (
              <Text
                className={item === label ? 'is-selected' : ''}
                key={item}
                onClick={() => setLabel(item)}
              >
                {item}
              </Text>
            ))}
          </View>
        </View>
        <View className="address-preferences__default">
          <View>
            <Text>设为默认地址</Text>
            <Text>下单时优先使用该地址</Text>
          </View>
          <Switch
            checked={isDefault}
            color="#1677ff"
            onChange={(event) => setIsDefault(event.detail.value)}
          />
        </View>
      </View>

      <View className="address-edit-tip">
        <Text>✓</Text>
        <Text>您的收货信息仅用于订单配送与售后服务</Text>
      </View>

      <View className="address-edit-bottom">
        <Button disabled={saving} onClick={() => void submit()}>
          {saving ? '保存中…' : '保存并使用'}
        </Button>
      </View>
    </View>
  )
}

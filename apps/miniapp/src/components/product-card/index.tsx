import { Text, View } from '@tarojs/components'
import type { ProductSummary } from '@haiduo/contracts'

import { formatFen } from '../../lib/money'
import './index.scss'

interface ProductCardProps {
  readonly product: ProductSummary
  readonly compact?: boolean
  readonly onClick?: () => void
}

export function ProductCard({ product, compact = false, onClick }: ProductCardProps) {
  return (
    <View
      className={`product-card ${compact ? 'product-card--compact' : ''}`}
      hoverClass="product-card--pressed"
      hoverStayTime={80}
      onClick={onClick}
    >
      <View className={`product-card__art product-card__art--${product.imageTone}`}>
        <View className="product-card__shape" />
        <Text className="product-card__category">{product.category}</Text>
      </View>
      <View className="product-card__body">
        <Text className="product-card__name">{product.name}</Text>
        <Text className="product-card__subtitle">{product.subtitle}</Text>
        <View className="product-card__footer">
          <View>
            <Text className="product-card__currency">¥</Text>
            <Text className="product-card__price">{formatFen(product.priceFen)}</Text>
          </View>
          <Text className="product-card__sales">已售 {product.salesCount}</Text>
        </View>
        {compact ? <Text className="product-card__chevron">›</Text> : null}
      </View>
    </View>
  )
}

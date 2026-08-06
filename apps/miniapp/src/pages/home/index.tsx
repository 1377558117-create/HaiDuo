import { Button, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

import { ProductCard } from '../../components/product-card'
import { catalogSelectionStorageKey, homeCatalog } from '../../data/catalog'
import './index.scss'

export default function HomePage() {
  const openProduct = (id: string) => {
    void Taro.navigateTo({ url: `/pages/product-detail/index?id=${id}` })
  }

  const openCatalog = (category = '全部') => {
    if (category === '全部') {
      Taro.removeStorageSync(catalogSelectionStorageKey)
    } else {
      Taro.setStorageSync(catalogSelectionStorageKey, category)
    }
    void Taro.switchTab({ url: '/pages/catalog/index' })
  }

  return (
    <View className="page-shell home-page">
      <View className="home-search" hoverClass="tap-card--pressed" onClick={() => openCatalog()}>
        <Text className="home-search__icon">⌕</Text>
        <Text className="home-search__placeholder">搜索海朵好物</Text>
      </View>

      <View className="hero-card">
        <View className="hero-card__content">
          <Text className="hero-card__eyebrow">HAIDUO SELECT</Text>
          <Text className="hero-card__title">{homeCatalog.banner.title}</Text>
          <Text className="hero-card__subtitle">{homeCatalog.banner.subtitle}</Text>
          <Button
            className="hero-card__action"
            size="mini"
            onClick={() => openProduct('sku-m9-steak')}
          >
            {homeCatalog.banner.actionLabel}
          </Button>
        </View>
        <View className="hero-card__visual">
          <View className="hero-card__plate" />
          <View className="hero-card__gift-line" />
        </View>
      </View>

      <View className="category-scroll">
        <View className="category-row">
          {homeCatalog.categories.map((category, index) => (
            <View
              className="category-item"
              hoverClass="tap-card--pressed"
              key={category}
              onClick={() => openCatalog(category)}
            >
              <View className={`category-item__icon category-item__icon--${index + 1}`}>
                {category.slice(0, 1)}
              </View>
              <Text>{category}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className="home-benefits">
        <Text>
          <Text className="home-benefits__icon">✓</Text>源头严选
        </Text>
        <Text>
          <Text className="home-benefits__icon">✓</Text>冷链到家
        </Text>
        <Text>
          <Text className="home-benefits__icon">✓</Text>售后无忧
        </Text>
      </View>

      <View className="section-heading">
        <Text className="section-heading__title">为你推荐</Text>
        <Text className="section-heading__link" onClick={() => openCatalog()}>
          更多 ›
        </Text>
      </View>

      <View className="product-grid">
        {homeCatalog.products.slice(0, 5).map((product) => (
          <ProductCard product={product} key={product.id} onClick={() => openProduct(product.id)} />
        ))}
      </View>
    </View>
  )
}

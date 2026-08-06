import { Input, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useMemo, useState } from 'react'

import { ProductCard } from '../../components/product-card'
import { catalogCategoryTree, catalogSelectionStorageKey, homeCatalog } from '../../data/catalog'
import './index.scss'

const allCategories = '全部'

export default function CatalogPage() {
  const [query, setQuery] = useState('')
  const [primaryCategory, setPrimaryCategory] = useState(allCategories)
  const [secondaryCategory, setSecondaryCategory] = useState(allCategories)

  useDidShow(() => {
    const pendingCategory = Taro.getStorageSync<string>(catalogSelectionStorageKey)
    const isKnownCategory = homeCatalog.categories.includes(pendingCategory)

    if (isKnownCategory) {
      setPrimaryCategory(pendingCategory)
      setSecondaryCategory(allCategories)
    }

    Taro.removeStorageSync(catalogSelectionStorageKey)
  })

  const secondaryOptions = useMemo(() => {
    const options =
      primaryCategory === allCategories
        ? catalogCategoryTree.flatMap((category) => category.children)
        : (catalogCategoryTree.find((category) => category.name === primaryCategory)?.children ??
          [])

    return [allCategories, ...options]
  }, [primaryCategory])

  const products = useMemo(
    () =>
      homeCatalog.products.filter((product) => {
        const matchesPrimary =
          primaryCategory === allCategories || product.category === primaryCategory
        const matchesSecondary =
          secondaryCategory === allCategories || product.subcategory === secondaryCategory
        const matchesQuery =
          `${product.name}${product.subtitle}${product.category}${product.subcategory}`.includes(
            query.trim()
          )
        return matchesPrimary && matchesSecondary && matchesQuery
      }),
    [primaryCategory, query, secondaryCategory]
  )

  const selectPrimaryCategory = (category: string) => {
    setPrimaryCategory(category)
    setSecondaryCategory(allCategories)
  }

  const resultTitle =
    secondaryCategory !== allCategories
      ? secondaryCategory
      : primaryCategory !== allCategories
        ? primaryCategory
        : '全部商品'

  const openProduct = (id: string) => {
    void Taro.navigateTo({ url: `/pages/product-detail/index?id=${id}` })
  }

  return (
    <View className="page-shell catalog-page">
      <View className="catalog-search">
        <Text>⌕</Text>
        <Input
          confirmType="search"
          placeholder="搜索商品"
          value={query}
          onInput={(event) => setQuery(event.detail.value)}
        />
      </View>

      <View className="catalog-filter-panel">
        <View className="catalog-filter-section">
          <View className="catalog-filter-heading">
            <Text>一级分类</Text>
            <Text>{primaryCategory === allCategories ? '全部商品' : primaryCategory}</Text>
          </View>
          <View className="catalog-filter-row">
            {[allCategories, ...homeCatalog.categories].map((item) => (
              <Text
                className={`catalog-filter-chip ${primaryCategory === item ? 'is-active' : ''}`}
                key={item}
                onClick={() => selectPrimaryCategory(item)}
              >
                {item}
              </Text>
            ))}
          </View>
        </View>

        <View className="catalog-filter-section catalog-filter-section--secondary">
          <View className="catalog-filter-heading">
            <Text>二级分类</Text>
            <Text>{secondaryCategory === allCategories ? '全部细分' : secondaryCategory}</Text>
          </View>
          <View className="catalog-filter-row">
            {secondaryOptions.map((item) => (
              <Text
                className={`catalog-filter-chip ${secondaryCategory === item ? 'is-active' : ''}`}
                key={item}
                onClick={() => setSecondaryCategory(item)}
              >
                {item}
              </Text>
            ))}
          </View>
        </View>
      </View>

      <View className="catalog-result-heading">
        <Text>{resultTitle}</Text>
        <Text>共 {products.length} 件</Text>
      </View>

      <View className="catalog-list">
        {products.length > 0 ? (
          products.map((product) => (
            <ProductCard
              compact
              product={product}
              key={product.id}
              onClick={() => openProduct(product.id)}
            />
          ))
        ) : (
          <View className="catalog-empty">
            <Text>没有找到相关商品</Text>
            <Text>换个关键词，或选择“全部”分类试试</Text>
          </View>
        )}
      </View>
    </View>
  )
}

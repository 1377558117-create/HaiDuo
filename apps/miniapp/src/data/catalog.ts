import type { HomeCatalogResponse } from '@haiduo/contracts'

export const catalogSelectionStorageKey = 'haiduo:catalog-primary-category'

export const catalogCategoryTree = [
  { name: '牛肉', children: ['进口牛排'] },
  { name: '海鲜', children: ['冰鲜鱼类'] },
  { name: '水果', children: ['时令鲜果'] },
  { name: '粮油', children: ['大米'] },
  { name: '礼盒', children: ['节庆礼盒'] }
] satisfies HomeCatalogResponse['categoryTree']

type ProductSpecifications = readonly [string, ...string[]]

const productSpecifications: Record<string, ProductSpecifications> = {
  'sku-m9-steak': ['200g/片', '300g/片', '400g/片'],
  'sku-salmon': ['300g/份', '500g/份', '1kg/盒'],
  'sku-litchi': ['2.5kg/箱', '5kg/箱'],
  'sku-wuchang-rice': ['2.5kg/袋', '5kg/袋', '10kg/箱'],
  'sku-select-gift': ['标准礼盒', '尊享礼盒']
}

export const getProductSpecifications = (productId: string) =>
  productSpecifications[productId] ?? (['标准规格'] satisfies ProductSpecifications)

export const productNeedsColdChain = (category: string) =>
  ['牛肉', '海鲜', '水果'].includes(category)

export const homeCatalog = {
  banner: {
    title: 'M9 和牛牛排礼盒',
    subtitle: '寻味礼盒 · 限时好价',
    actionLabel: '立即选购'
  },
  categories: catalogCategoryTree.map((category) => category.name),
  categoryTree: catalogCategoryTree,
  products: [
    {
      id: 'sku-m9-steak',
      name: '澳洲 M9 眼肉牛排',
      subtitle: '200g/片 · 冷链配送',
      category: '牛肉',
      subcategory: '进口牛排',
      priceFen: 29_800,
      salesCount: 21_000,
      imageTone: 'beef'
    },
    {
      id: 'sku-salmon',
      name: '挪威三文鱼',
      subtitle: '500g/份 · 新鲜切片',
      category: '海鲜',
      subcategory: '冰鲜鱼类',
      priceFen: 39_800,
      salesCount: 6_800,
      imageTone: 'seafood'
    },
    {
      id: 'sku-litchi',
      name: '当季荔枝礼盒',
      subtitle: '产地直发 · 清甜多汁',
      category: '水果',
      subcategory: '时令鲜果',
      priceFen: 6_800,
      salesCount: 1_200,
      imageTone: 'fruit'
    },
    {
      id: 'sku-wuchang-rice',
      name: '五常有机大米',
      subtitle: '5kg/袋 · 东北原产',
      category: '粮油',
      subcategory: '大米',
      priceFen: 10_800,
      salesCount: 3_680,
      imageTone: 'grain'
    },
    {
      id: 'sku-select-gift',
      name: '海朵臻选好物礼盒',
      subtitle: '6款好物 · 节庆送礼',
      category: '礼盒',
      subcategory: '节庆礼盒',
      priceFen: 49_800,
      salesCount: 2_360,
      imageTone: 'gift'
    }
  ]
} satisfies HomeCatalogResponse

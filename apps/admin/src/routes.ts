import type { IconName } from './components/Icon'

export const routeKeys = [
  'dashboard',
  'products',
  'orders',
  'refunds',
  'distributors',
  'commissions',
  'withdrawals',
  'creatives',
  'categories',
  'banners',
  'rules',
  'settings'
] as const

export type RouteKey = (typeof routeKeys)[number]

export interface NavItem {
  readonly route: RouteKey
  readonly label: string
  readonly icon: IconName
  readonly badge?: string
}

export const navGroups: ReadonlyArray<{
  readonly title: string
  readonly items: readonly NavItem[]
}> = [
  {
    title: '交易运营',
    items: [
      { route: 'dashboard', label: '经营概览', icon: 'dashboard' },
      { route: 'products', label: '商品管理', icon: 'products' },
      { route: 'orders', label: '订单管理', icon: 'orders', badge: '18' },
      { route: 'refunds', label: '退货售后', icon: 'refunds', badge: '2' }
    ]
  },
  {
    title: '分销增长',
    items: [
      { route: 'distributors', label: '分销员管理', icon: 'distributors' },
      { route: 'commissions', label: '分润流水', icon: 'commissions' },
      { route: 'withdrawals', label: '提现审核', icon: 'withdrawals', badge: '6' },
      { route: 'creatives', label: '推广素材', icon: 'creatives' }
    ]
  },
  {
    title: '商城配置',
    items: [
      { route: 'categories', label: '分类管理', icon: 'categories' },
      { route: 'banners', label: 'Banner 管理', icon: 'banners' },
      { route: 'rules', label: '分润规则', icon: 'rules' },
      { route: 'settings', label: '系统设置', icon: 'settings' }
    ]
  }
]

export const routeMeta: Record<
  RouteKey,
  { readonly title: string; readonly eyebrow: string; readonly description: string }
> = {
  dashboard: {
    title: '经营概览',
    eyebrow: 'OVERVIEW',
    description: '掌握今日交易、履约与分销关键指标'
  },
  products: {
    title: '商品管理',
    eyebrow: 'PRODUCTS',
    description: '维护商品、库存、价格与上下架状态'
  },
  orders: { title: '订单管理', eyebrow: 'ORDERS', description: '集中处理付款、发货和已完成订单' },
  refunds: { title: '退货售后', eyebrow: 'AFTER SALES', description: '审核退款申请并跟踪售后进度' },
  distributors: {
    title: '分销员管理',
    eyebrow: 'DISTRIBUTORS',
    description: '查看资格、团队关系与累计贡献'
  },
  commissions: {
    title: '分润流水',
    eyebrow: 'COMMISSIONS',
    description: '核对每笔订单的佣金来源和状态'
  },
  withdrawals: {
    title: '提现审核',
    eyebrow: 'WITHDRAWALS',
    description: '审核提现申请并跟踪转账状态'
  },
  creatives: {
    title: '推广素材',
    eyebrow: 'CREATIVES',
    description: '管理海报、Banner 与朋友圈文案'
  },
  categories: {
    title: '分类管理',
    eyebrow: 'CATEGORIES',
    description: '调整商城分类顺序和显示状态'
  },
  banners: {
    title: 'Banner 管理',
    eyebrow: 'BANNERS',
    description: '配置小程序首页活动视觉与排期'
  },
  rules: {
    title: '分润规则',
    eyebrow: 'DISTRIBUTION RULES',
    description: '配置两级分销与团队奖励比例'
  },
  settings: { title: '系统设置', eyebrow: 'SETTINGS', description: '管理基础服务、订单与通知配置' }
}

export function isRouteKey(value: string): value is RouteKey {
  return routeKeys.includes(value as RouteKey)
}

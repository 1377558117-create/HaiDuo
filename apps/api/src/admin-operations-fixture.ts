import { adminOperationsResponseSchema, type AdminOperationsResponse } from '@haiduo/contracts'
import { DRAFT_DISTRIBUTION_POLICY } from '@haiduo/domain'

export const adminOperationsFixture: AdminOperationsResponse = adminOperationsResponseSchema.parse({
  overview: {
    todayOrders: 126,
    todaySalesFen: 1_268_050,
    pendingShipment: 18,
    pendingWithdrawals: 6,
    sevenDaySalesFen: [726_800, 894_600, 838_200, 1_068_000, 956_500, 1_248_900, 1_268_050],
    updatedAt: '2026-08-05 16:30'
  },
  products: [
    {
      id: 'sku-m9-steak',
      name: '澳洲 M9 眼肉牛排',
      category: '牛肉',
      priceFen: 29_800,
      stock: 286,
      salesCount: 21_000,
      status: 'on_sale',
      imageTone: 'beef',
      updatedAt: '08-05 15:42'
    },
    {
      id: 'sku-sirloin',
      name: 'M9 西冷牛排',
      category: '牛肉',
      priceFen: 26_800,
      stock: 168,
      salesCount: 16_700,
      status: 'on_sale',
      imageTone: 'beef',
      updatedAt: '08-05 14:28'
    },
    {
      id: 'sku-salmon',
      name: '挪威三文鱼',
      category: '海鲜',
      priceFen: 39_800,
      stock: 92,
      salesCount: 6_800,
      status: 'on_sale',
      imageTone: 'seafood',
      updatedAt: '08-05 13:16'
    },
    {
      id: 'sku-sea-cucumber',
      name: '野生淡干海参',
      category: '海鲜',
      priceFen: 69_800,
      stock: 34,
      salesCount: 3_200,
      status: 'on_sale',
      imageTone: 'seafood',
      updatedAt: '08-05 11:08'
    },
    {
      id: 'sku-litchi',
      name: '当季荔枝礼盒',
      category: '水果',
      priceFen: 6_800,
      stock: 0,
      salesCount: 1_200,
      status: 'sold_out',
      imageTone: 'fruit',
      updatedAt: '08-04 18:35'
    },
    {
      id: 'sku-gift-card',
      name: '海朵臻选礼品卡',
      category: '礼盒',
      priceFen: 50_000,
      stock: 999,
      salesCount: 860,
      status: 'draft',
      imageTone: 'fruit',
      updatedAt: '08-04 16:20'
    }
  ],
  orders: [
    {
      id: 'HD202608050018',
      buyer: '海朵会员 018',
      phoneMasked: '138****8818',
      itemSummary: '澳洲 M9 眼肉牛排 ×2',
      amountFen: 69_600,
      status: 'pending_shipment',
      createdAt: '08-05 15:48'
    },
    {
      id: 'HD202608050017',
      buyer: '海朵会员 226',
      phoneMasked: '186****2206',
      itemSummary: '挪威三文鱼 ×1',
      amountFen: 39_800,
      status: 'refund_review',
      createdAt: '08-05 15:21'
    },
    {
      id: 'HD202608050016',
      buyer: '海朵会员 093',
      phoneMasked: '159****0093',
      itemSummary: 'M9 西冷牛排 ×2、海参 ×1',
      amountFen: 109_400,
      status: 'pending_shipment',
      createdAt: '08-05 14:56'
    },
    {
      id: 'HD202608050015',
      buyer: '海朵会员 166',
      phoneMasked: '135****8166',
      itemSummary: '野生淡干海参 ×1',
      amountFen: 69_800,
      status: 'shipped',
      createdAt: '08-05 13:42'
    },
    {
      id: 'HD202608050014',
      buyer: '海朵会员 052',
      phoneMasked: '188****1052',
      itemSummary: '当季荔枝礼盒 ×2',
      amountFen: 13_600,
      status: 'completed',
      createdAt: '08-05 11:30'
    },
    {
      id: 'HD202608050013',
      buyer: '海朵会员 307',
      phoneMasked: '137****3307',
      itemSummary: '澳洲 M9 眼肉牛排 ×1',
      amountFen: 29_800,
      status: 'pending_payment',
      createdAt: '08-05 10:18'
    }
  ],
  refunds: [
    {
      id: 'RF20260805003',
      orderId: 'HD202608050017',
      buyer: '海朵会员 226',
      amountFen: 39_800,
      reason: '临时改变购买计划',
      status: 'pending',
      appliedAt: '08-05 15:36'
    },
    {
      id: 'RF20260805002',
      orderId: 'HD202608040088',
      buyer: '海朵会员 131',
      amountFen: 6_800,
      reason: '冷链包装破损',
      status: 'pending',
      appliedAt: '08-05 12:22'
    },
    {
      id: 'RF20260805001',
      orderId: 'HD202608030056',
      buyer: '海朵会员 072',
      amountFen: 26_800,
      reason: '商品错发',
      status: 'approved',
      appliedAt: '08-05 09:14'
    }
  ],
  distributors: [
    {
      id: 'FA000001',
      name: '分销员 A',
      mobileMasked: '138****8888',
      level: 'first',
      teamSize: 34,
      totalCommissionFen: 328_675,
      status: 'active',
      joinedAt: '2026-06-18'
    },
    {
      id: 'FA000018',
      name: '用户 B',
      mobileMasked: '186****2218',
      level: 'first',
      teamSize: 12,
      totalCommissionFen: 96_820,
      status: 'active',
      joinedAt: '2026-07-02'
    },
    {
      id: 'FA000026',
      name: '用户 C',
      mobileMasked: '159****0926',
      level: 'second',
      teamSize: 3,
      totalCommissionFen: 36_850,
      status: 'active',
      joinedAt: '2026-07-14'
    },
    {
      id: 'FA000031',
      name: '用户 D',
      mobileMasked: '137****0031',
      level: 'second',
      teamSize: 0,
      totalCommissionFen: 12_600,
      status: 'pending',
      joinedAt: '2026-08-04'
    }
  ],
  commissions: [
    {
      id: 'CM20260805026',
      orderId: 'HD202608040086',
      beneficiary: '分销员 A',
      source: '用户 B',
      amountFen: 8_352,
      type: 'direct',
      status: 'settled',
      occurredAt: '08-05 14:08'
    },
    {
      id: 'CM20260805025',
      orderId: 'HD202608040081',
      beneficiary: '分销员 A',
      source: '用户 C',
      amountFen: 2_792,
      type: 'team',
      status: 'settled',
      occurredAt: '08-05 13:42'
    },
    {
      id: 'CM20260805024',
      orderId: 'HD202608050014',
      beneficiary: '用户 B',
      source: '海朵会员 052',
      amountFen: 1_632,
      type: 'direct',
      status: 'pending',
      occurredAt: '08-05 11:31'
    },
    {
      id: 'CM20260805023',
      orderId: 'HD202608030063',
      beneficiary: '用户 C',
      source: '海朵会员 166',
      amountFen: 6_980,
      type: 'direct',
      status: 'settled',
      occurredAt: '08-05 10:02'
    }
  ],
  withdrawals: [
    {
      id: 'WD20260805006',
      applicant: '分销员 A',
      amountFen: 51_236,
      method: '微信零钱',
      status: 'pending',
      appliedAt: '08-05 15:02'
    },
    {
      id: 'WD20260805005',
      applicant: '用户 B',
      amountFen: 30_000,
      method: '微信零钱',
      status: 'pending',
      appliedAt: '08-05 13:16'
    },
    {
      id: 'WD20260805004',
      applicant: '用户 C',
      amountFen: 20_000,
      method: '微信零钱',
      status: 'approved',
      appliedAt: '08-05 10:28'
    },
    {
      id: 'WD20260804018',
      applicant: '分销员 A',
      amountFen: 50_000,
      method: '微信零钱',
      status: 'transferred',
      appliedAt: '08-04 16:40'
    }
  ],
  creatives: [
    {
      id: 'CR001',
      title: 'M9 牛排礼盒推广海报',
      type: 'poster',
      badge: '主推',
      updatedAt: '08-05 15:20'
    },
    {
      id: 'CR002',
      title: '七夕臻选 Banner',
      type: 'banner',
      badge: '活动',
      updatedAt: '08-05 13:08'
    },
    { id: 'CR003', title: '朋友圈推广文案', type: 'copy', badge: '文案', updatedAt: '08-04 18:22' },
    {
      id: 'CR004',
      title: '冷链品质说明海报',
      type: 'poster',
      badge: '品牌',
      updatedAt: '08-04 11:46'
    }
  ],
  categories: [
    { id: 'CAT01', name: '牛肉', productCount: 18, enabled: true, sort: 1 },
    { id: 'CAT02', name: '海鲜', productCount: 16, enabled: true, sort: 2 },
    { id: 'CAT03', name: '水果', productCount: 12, enabled: true, sort: 3 },
    { id: 'CAT04', name: '粮油', productCount: 9, enabled: true, sort: 4 },
    { id: 'CAT05', name: '礼盒', productCount: 8, enabled: true, sort: 5 }
  ],
  banners: [
    {
      id: 'BN001',
      title: 'M9 和牛牛排礼盒',
      subtitle: '寻味礼盒 · 限时好价',
      status: 'online',
      scheduledAt: '长期'
    },
    {
      id: 'BN002',
      title: '七夕臻选好礼',
      subtitle: '把心意装进礼盒',
      status: 'scheduled',
      scheduledAt: '08-08 00:00'
    },
    {
      id: 'BN003',
      title: '海味尝鲜季',
      subtitle: '冷链直达 · 新鲜到家',
      status: 'offline',
      scheduledAt: '已下线'
    }
  ],
  policy: {
    status: 'draft',
    ...DRAFT_DISTRIBUTION_POLICY
  }
})

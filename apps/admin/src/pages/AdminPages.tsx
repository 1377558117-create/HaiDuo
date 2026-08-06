import type {
  AdminCommission,
  AdminOperationsResponse,
  AdminOrder,
  AdminProduct,
  AdminRefund,
  AdminWithdrawal
} from '@haiduo/contracts'
import { useMemo, useState, type ReactNode } from 'react'

import { Icon, type IconName } from '../components/Icon'
import type { RouteKey } from '../routes'

interface PageProps {
  readonly data: AdminOperationsResponse
  readonly navigate: (route: RouteKey) => void
  readonly notify: (message: string) => void
}

const orderStatusLabels: Record<AdminOrder['status'], string> = {
  pending_payment: '待付款',
  pending_shipment: '待发货',
  shipped: '已发货',
  completed: '已完成',
  refund_review: '退款审核'
}

const orderStatusTones: Record<AdminOrder['status'], StatusTone> = {
  pending_payment: 'neutral',
  pending_shipment: 'warning',
  shipped: 'info',
  completed: 'success',
  refund_review: 'danger'
}

const productStatusLabels: Record<AdminProduct['status'], string> = {
  on_sale: '销售中',
  draft: '草稿',
  sold_out: '已售罄'
}

type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

function formatCurrency(fen: number, digits = 2) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(fen / 100)
}

function formatCount(value: number) {
  return new Intl.NumberFormat('zh-CN').format(value)
}

function Card({
  children,
  className = ''
}: {
  readonly children: ReactNode
  readonly className?: string
}) {
  return <section className={`card ${className}`}>{children}</section>
}

function StatusPill({
  children,
  tone = 'neutral'
}: {
  readonly children: ReactNode
  readonly tone?: StatusTone
}) {
  return <span className={`status-pill status-pill--${tone}`}>{children}</span>
}

function SectionHeading({
  title,
  eyebrow,
  action
}: {
  readonly title: string
  readonly eyebrow?: string
  readonly action?: ReactNode
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  )
}

function Toolbar({ children }: { readonly children: ReactNode }) {
  return <div className="toolbar">{children}</div>
}

function SearchField({
  value,
  onChange,
  placeholder
}: {
  readonly value: string
  readonly onChange: (value: string) => void
  readonly placeholder: string
}) {
  return (
    <label className="search-field">
      <Icon name="search" size={18} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  )
}

function PrimaryButton({
  children,
  icon = 'plus',
  onClick
}: {
  readonly children: ReactNode
  readonly icon?: IconName
  readonly onClick: () => void
}) {
  return (
    <button className="button button--primary" type="button" onClick={onClick}>
      <Icon name={icon} size={17} />
      {children}
    </button>
  )
}

function TextButton({
  children,
  onClick
}: {
  readonly children: ReactNode
  readonly onClick: () => void
}) {
  return (
    <button className="button button--text" type="button" onClick={onClick}>
      {children}
    </button>
  )
}

function EmptyState({ text }: { readonly text: string }) {
  return (
    <div className="empty-state">
      <Icon name="search" size={28} />
      <strong>没有匹配结果</strong>
      <span>{text}</span>
    </div>
  )
}

function MetricCard({
  label,
  value,
  note,
  icon,
  tone
}: {
  readonly label: string
  readonly value: string
  readonly note: string
  readonly icon: IconName
  readonly tone: string
}) {
  return (
    <Card className="metric-card">
      <div className={`metric-card__icon metric-card__icon--${tone}`}>
        <Icon name={icon} size={22} />
      </div>
      <div className="metric-card__body">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
    </Card>
  )
}

function DashboardPage({ data, navigate }: PageProps) {
  const maxSales = Math.max(...data.overview.sevenDaySalesFen)
  const salesLabels = ['周三', '周四', '周五', '周六', '周日', '周一', '今天']

  return (
    <>
      <div className="metric-grid">
        <MetricCard
          label="今日订单"
          value={String(data.overview.todayOrders)}
          note="较昨日 +12.5%"
          icon="trend"
          tone="blue"
        />
        <MetricCard
          label="今日销售额"
          value={formatCurrency(data.overview.todaySalesFen)}
          note="较昨日 +8.2%"
          icon="revenue"
          tone="green"
        />
        <MetricCard
          label="待发货订单"
          value={String(data.overview.pendingShipment)}
          note="建议今日 18:00 前处理"
          icon="package"
          tone="orange"
        />
        <MetricCard
          label="待审核提现"
          value={String(data.overview.pendingWithdrawals)}
          note="申请金额 ¥2,400"
          icon="pending"
          tone="purple"
        />
      </div>

      <div className="dashboard-grid">
        <Card className="sales-chart-card">
          <SectionHeading
            title="近 7 日销售趋势"
            eyebrow="SALES TREND"
            action={<TextButton onClick={() => navigate('orders')}>查看订单</TextButton>}
          />
          <div className="sales-total">
            <span>本周累计成交</span>
            <strong>
              {formatCurrency(data.overview.sevenDaySalesFen.reduce((sum, item) => sum + item, 0))}
            </strong>
          </div>
          <div className="bar-chart" aria-label="近七日销售额柱状图">
            {data.overview.sevenDaySalesFen.map((value, index) => (
              <div className="bar-chart__item" key={salesLabels[index]}>
                <span className="bar-chart__value">{Math.round(value / 10_000)}k</span>
                <div className="bar-chart__track">
                  <span style={{ height: `${Math.max(22, (value / maxSales) * 100)}%` }} />
                </div>
                <small>{salesLabels[index]}</small>
              </div>
            ))}
          </div>
        </Card>

        <Card className="policy-summary-card">
          <SectionHeading
            title="分润规则"
            eyebrow="DISTRIBUTION"
            action={<StatusPill tone="success">运行中</StatusPill>}
          />
          <div className="policy-summary__hero">
            <span>两级分销规则</span>
            <strong>
              {data.policy.firstTierDirectBps / 100}% · {data.policy.secondTierDirectBps / 100}% ·{' '}
              {data.policy.upstreamTeamBps / 100}%
            </strong>
          </div>
          <div className="policy-summary__list">
            <div>
              <span>一级直推</span>
              <strong>{data.policy.firstTierDirectBps / 100}%</strong>
            </div>
            <div>
              <span>二级直推</span>
              <strong>{data.policy.secondTierDirectBps / 100}%</strong>
            </div>
            <div>
              <span>团队奖励</span>
              <strong>{data.policy.upstreamTeamBps / 100}%</strong>
            </div>
          </div>
          <button
            className="button button--primary button--wide"
            type="button"
            onClick={() => navigate('rules')}
          >
            进入分润配置 <Icon name="chevron" size={16} />
          </button>
        </Card>
      </div>

      <Card className="dashboard-orders">
        <SectionHeading
          title="待办订单"
          eyebrow="PENDING ORDERS"
          action={<TextButton onClick={() => navigate('orders')}>查看全部</TextButton>}
        />
        <div className="data-table data-table--orders">
          <div className="data-table__head">
            <span>订单号</span>
            <span>商品</span>
            <span>买家</span>
            <span>实付</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          {data.orders.slice(0, 4).map((order) => (
            <div className="data-table__row" key={order.id}>
              <strong>{order.id}</strong>
              <span>{order.itemSummary}</span>
              <span>{order.buyer}</span>
              <span>{formatCurrency(order.amountFen)}</span>
              <StatusPill tone={orderStatusTones[order.status]}>
                {orderStatusLabels[order.status]}
              </StatusPill>
              <TextButton
                onClick={() => navigate(order.status === 'refund_review' ? 'refunds' : 'orders')}
              >
                处理
              </TextButton>
            </div>
          ))}
        </div>
      </Card>

      <Card className="quick-actions">
        <SectionHeading title="常用操作" eyebrow="QUICK ACTIONS" />
        <div className="quick-actions__grid">
          {[
            ['新增商品', 'products', 'products'],
            ['订单发货', 'orders', 'package'],
            ['审核退款', 'refunds', 'refunds'],
            ['审核提现', 'withdrawals', 'withdrawals'],
            ['配置 Banner', 'banners', 'banners'],
            ['查看分润流水', 'commissions', 'commissions']
          ].map(([label, route, icon]) => (
            <button type="button" key={label} onClick={() => navigate(route as RouteKey)}>
              <span>
                <Icon name={icon as IconName} size={20} />
              </span>
              <strong>{label}</strong>
              <Icon name="chevron" size={16} />
            </button>
          ))}
        </div>
      </Card>
    </>
  )
}

function ProductsPage({ data, notify }: PageProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | AdminProduct['status']>('all')
  const filtered = useMemo(
    () =>
      data.products.filter((product) => {
        const matchesSearch = `${product.name}${product.id}${product.category}`
          .toLowerCase()
          .includes(search.toLowerCase())
        return matchesSearch && (filter === 'all' || product.status === filter)
      }),
    [data.products, filter, search]
  )

  return (
    <Card className="page-card">
      <SectionHeading
        title={`全部商品 · ${data.products.length}`}
        eyebrow="PRODUCT LIST"
        action={
          <PrimaryButton onClick={() => notify('商品创建面板已打开')}>新增商品</PrimaryButton>
        }
      />
      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="搜索商品名称、SKU 或分类" />
        <div className="filter-tabs">
          {(
            [
              ['all', '全部'],
              ['on_sale', '销售中'],
              ['draft', '草稿'],
              ['sold_out', '已售罄']
            ] as const
          ).map(([value, label]) => (
            <button
              className={filter === value ? 'is-active' : ''}
              type="button"
              key={value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </Toolbar>
      {filtered.length === 0 ? (
        <EmptyState text="请更换搜索关键词或商品状态" />
      ) : (
        <div className="data-table data-table--products">
          <div className="data-table__head">
            <span>商品信息</span>
            <span>分类</span>
            <span>售价</span>
            <span>库存</span>
            <span>累计销量</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          {filtered.map((product) => (
            <div className="data-table__row" key={product.id}>
              <div className="product-cell">
                <span className={`product-thumb product-thumb--${product.imageTone}`} />
                <div>
                  <strong>{product.name}</strong>
                  <small>
                    {product.id} · 更新 {product.updatedAt}
                  </small>
                </div>
              </div>
              <span>{product.category}</span>
              <strong>{formatCurrency(product.priceFen, 0)}</strong>
              <span>{product.stock}</span>
              <span>{formatCount(product.salesCount)}</span>
              <StatusPill
                tone={
                  product.status === 'on_sale'
                    ? 'success'
                    : product.status === 'sold_out'
                      ? 'danger'
                      : 'neutral'
                }
              >
                {productStatusLabels[product.status]}
              </StatusPill>
              <div className="row-actions">
                <button
                  type="button"
                  title="预览"
                  onClick={() => notify(`预览商品：${product.name}`)}
                >
                  <Icon name="eye" size={17} />
                </button>
                <button
                  type="button"
                  title="编辑"
                  onClick={() => notify(`正在编辑：${product.name}`)}
                >
                  <Icon name="edit" size={17} />
                </button>
                <button
                  type="button"
                  title="更多"
                  onClick={() => notify('更多操作：复制商品、上下架、库存调整')}
                >
                  <Icon name="more" size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function OrdersPage({ data, notify }: PageProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | AdminOrder['status']>('all')
  const filtered = data.orders.filter(
    (order) =>
      `${order.id}${order.buyer}${order.itemSummary}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === 'all' || order.status === filter)
  )

  return (
    <Card className="page-card">
      <SectionHeading
        title={`订单列表 · ${data.orders.length}`}
        eyebrow="ORDER LIST"
        action={
          <PrimaryButton icon="package" onClick={() => notify('请选择需要批量发货的订单')}>
            批量发货
          </PrimaryButton>
        }
      />
      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="搜索订单号、买家或商品" />
        <div className="filter-tabs filter-tabs--scroll">
          <button
            className={filter === 'all' ? 'is-active' : ''}
            type="button"
            onClick={() => setFilter('all')}
          >
            全部
          </button>
          {(Object.keys(orderStatusLabels) as AdminOrder['status'][]).map((status) => (
            <button
              className={filter === status ? 'is-active' : ''}
              type="button"
              key={status}
              onClick={() => setFilter(status)}
            >
              {orderStatusLabels[status]}
            </button>
          ))}
        </div>
      </Toolbar>
      {filtered.length === 0 ? (
        <EmptyState text="请更换订单条件" />
      ) : (
        <div className="data-table data-table--order-list">
          <div className="data-table__head">
            <span>订单 / 时间</span>
            <span>买家</span>
            <span>商品</span>
            <span>实付</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          {filtered.map((order) => (
            <div className="data-table__row" key={order.id}>
              <div>
                <strong>{order.id}</strong>
                <small>{order.createdAt}</small>
              </div>
              <div>
                <span>{order.buyer}</span>
                <small>{order.phoneMasked}</small>
              </div>
              <span>{order.itemSummary}</span>
              <strong>{formatCurrency(order.amountFen)}</strong>
              <StatusPill tone={orderStatusTones[order.status]}>
                {orderStatusLabels[order.status]}
              </StatusPill>
              <TextButton
                onClick={() =>
                  notify(
                    order.status === 'pending_shipment'
                      ? `正在处理订单 ${order.id} 的发货信息`
                      : `正在查看订单 ${order.id}`
                  )
                }
              >
                {order.status === 'pending_shipment' ? '去发货' : '查看'}
              </TextButton>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function RefundsPage({ data, notify }: PageProps) {
  const [resolved, setResolved] = useState<Record<string, 'approved' | 'rejected'>>({})
  const resolveRefund = (refund: AdminRefund, result: 'approved' | 'rejected') => {
    setResolved((current) => ({ ...current, [refund.id]: result }))
    notify(`${refund.id} 已${result === 'approved' ? '通过' : '驳回'}`)
  }

  return (
    <>
      <div className="summary-grid summary-grid--three">
        <MetricCard
          label="待审核"
          value="2"
          note="需在 24 小时内处理"
          icon="pending"
          tone="orange"
        />
        <MetricCard label="本月退款" value="28" note="退款率 1.8%" icon="refunds" tone="blue" />
        <MetricCard
          label="退款金额"
          value="¥18,620"
          note="较上月下降 6.4%"
          icon="revenue"
          tone="green"
        />
      </div>
      <Card className="page-card page-card--spaced">
        <SectionHeading title="售后申请" eyebrow="AFTER SALES LIST" />
        <div className="data-table data-table--refunds">
          <div className="data-table__head">
            <span>售后单 / 订单</span>
            <span>买家</span>
            <span>原因</span>
            <span>退款金额</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          {data.refunds.map((refund) => {
            const state = resolved[refund.id] ?? refund.status
            return (
              <div className="data-table__row" key={refund.id}>
                <div>
                  <strong>{refund.id}</strong>
                  <small>
                    {refund.orderId} · {refund.appliedAt}
                  </small>
                </div>
                <span>{refund.buyer}</span>
                <span>{refund.reason}</span>
                <strong>{formatCurrency(refund.amountFen)}</strong>
                <StatusPill
                  tone={
                    state === 'pending' ? 'warning' : state === 'approved' ? 'success' : 'danger'
                  }
                >
                  {state === 'pending' ? '待审核' : state === 'approved' ? '已通过' : '已驳回'}
                </StatusPill>
                <div className="inline-actions">
                  {state === 'pending' ? (
                    <>
                      <button type="button" onClick={() => resolveRefund(refund, 'approved')}>
                        通过
                      </button>
                      <button
                        className="is-danger"
                        type="button"
                        onClick={() => resolveRefund(refund, 'rejected')}
                      >
                        驳回
                      </button>
                    </>
                  ) : (
                    <TextButton onClick={() => notify(`查看 ${refund.id} 处理记录`)}>
                      记录
                    </TextButton>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </>
  )
}

function DistributorsPage({ data, notify }: PageProps) {
  const active = data.distributors.filter((item) => item.status === 'active').length
  const totalCommission = data.distributors.reduce((sum, item) => sum + item.totalCommissionFen, 0)
  return (
    <>
      <div className="summary-grid summary-grid--three">
        <MetricCard
          label="有效分销员"
          value={String(active)}
          note="本月新增 18 人"
          icon="distributors"
          tone="blue"
        />
        <MetricCard
          label="团队成员"
          value={formatCount(data.distributors.reduce((sum, item) => sum + item.teamSize, 0))}
          note="仅展示两级关系"
          icon="trend"
          tone="green"
        />
        <MetricCard
          label="累计贡献佣金"
          value={formatCurrency(totalCommission, 0)}
          note="结算后进入可提现"
          icon="commissions"
          tone="purple"
        />
      </div>
      <Card className="page-card page-card--spaced">
        <SectionHeading
          title="分销员列表"
          eyebrow="DISTRIBUTOR LIST"
          action={
            <PrimaryButton onClick={() => notify('邀请分销员二维码已生成')}>
              邀请分销员
            </PrimaryButton>
          }
        />
        <div className="data-table data-table--distributors">
          <div className="data-table__head">
            <span>分销员</span>
            <span>等级</span>
            <span>团队人数</span>
            <span>累计佣金</span>
            <span>加入时间</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          {data.distributors.map((item) => (
            <div className="data-table__row" key={item.id}>
              <div className="member-cell">
                <span>{item.name.slice(-1)}</span>
                <div>
                  <strong>{item.name}</strong>
                  <small>
                    {item.id} · {item.mobileMasked}
                  </small>
                </div>
              </div>
              <StatusPill tone={item.level === 'first' ? 'info' : 'neutral'}>
                {item.level === 'first' ? '一级成员' : '二级成员'}
              </StatusPill>
              <span>{item.teamSize}</span>
              <strong>{formatCurrency(item.totalCommissionFen)}</strong>
              <span>{item.joinedAt}</span>
              <StatusPill tone={item.status === 'active' ? 'success' : 'warning'}>
                {item.status === 'active' ? '有效' : '待生效'}
              </StatusPill>
              <TextButton onClick={() => notify(`查看 ${item.name} 的团队关系`)}>
                查看团队
              </TextButton>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}

function CommissionsPage({ data, notify }: PageProps) {
  const settled = data.commissions
    .filter((item) => item.status === 'settled')
    .reduce((sum, item) => sum + item.amountFen, 0)
  const pending = data.commissions
    .filter((item) => item.status === 'pending')
    .reduce((sum, item) => sum + item.amountFen, 0)
  return (
    <>
      <div className="summary-grid summary-grid--three">
        <MetricCard
          label="已结算佣金"
          value={formatCurrency(settled)}
          note="确认收货后结算"
          icon="check"
          tone="green"
        />
        <MetricCard
          label="待结算佣金"
          value={formatCurrency(pending)}
          note="等待订单确认收货"
          icon="pending"
          tone="orange"
        />
        <MetricCard
          label="今日产生记录"
          value={String(data.commissions.length)}
          note="账目可追溯至订单"
          icon="commissions"
          tone="blue"
        />
      </div>
      <Card className="page-card page-card--spaced">
        <SectionHeading
          title="佣金流水"
          eyebrow="COMMISSION LEDGER"
          action={
            <TextButton onClick={() => notify('佣金流水 CSV 已加入导出任务')}>导出记录</TextButton>
          }
        />
        <div className="data-table data-table--commissions">
          <div className="data-table__head">
            <span>流水号 / 时间</span>
            <span>关联订单</span>
            <span>受益人</span>
            <span>来源用户</span>
            <span>类型</span>
            <span>佣金</span>
            <span>状态</span>
          </div>
          {data.commissions.map((item: AdminCommission) => (
            <div className="data-table__row" key={item.id}>
              <div>
                <strong>{item.id}</strong>
                <small>{item.occurredAt}</small>
              </div>
              <span>{item.orderId}</span>
              <strong>{item.beneficiary}</strong>
              <span>{item.source}</span>
              <StatusPill tone={item.type === 'direct' ? 'info' : 'neutral'}>
                {item.type === 'direct' ? '直推佣金' : '团队奖励'}
              </StatusPill>
              <strong className="money-positive">+{formatCurrency(item.amountFen)}</strong>
              <StatusPill tone={item.status === 'settled' ? 'success' : 'warning'}>
                {item.status === 'settled' ? '已结算' : '待结算'}
              </StatusPill>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}

function WithdrawalsPage({ data, notify }: PageProps) {
  const [approved, setApproved] = useState<Set<string>>(new Set())
  const approve = (withdrawal: AdminWithdrawal) => {
    setApproved((current) => new Set(current).add(withdrawal.id))
    notify(`${withdrawal.id} 审核通过，已进入转账队列`)
  }
  return (
    <>
      <div className="summary-grid summary-grid--three">
        <MetricCard
          label="待审核申请"
          value={String(data.withdrawals.filter((item) => item.status === 'pending').length)}
          note="共计 ¥812.36"
          icon="pending"
          tone="orange"
        />
        <MetricCard
          label="今日已审核"
          value="8"
          note="平均处理 12 分钟"
          icon="check"
          tone="green"
        />
        <MetricCard
          label="本月已提现"
          value="¥12,860"
          note="平均到账时间 8 分钟"
          icon="withdrawals"
          tone="blue"
        />
      </div>
      <Card className="page-card page-card--spaced">
        <SectionHeading title="提现申请" eyebrow="WITHDRAWAL REQUESTS" />
        <div className="data-table data-table--withdrawals">
          <div className="data-table__head">
            <span>申请单 / 时间</span>
            <span>申请人</span>
            <span>提现方式</span>
            <span>申请金额</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          {data.withdrawals.map((item) => {
            const state = approved.has(item.id) ? 'approved' : item.status
            return (
              <div className="data-table__row" key={item.id}>
                <div>
                  <strong>{item.id}</strong>
                  <small>{item.appliedAt}</small>
                </div>
                <span>{item.applicant}</span>
                <span>{item.method}</span>
                <strong>{formatCurrency(item.amountFen)}</strong>
                <StatusPill
                  tone={state === 'pending' ? 'warning' : state === 'approved' ? 'info' : 'success'}
                >
                  {state === 'pending' ? '待审核' : state === 'approved' ? '待转账' : '已到账'}
                </StatusPill>
                {state === 'pending' ? (
                  <button
                    className="button button--small"
                    type="button"
                    onClick={() => approve(item)}
                  >
                    审核通过
                  </button>
                ) : (
                  <TextButton onClick={() => notify(`查看 ${item.id} 审核记录`)}>
                    查看记录
                  </TextButton>
                )}
              </div>
            )
          })}
        </div>
        <div className="process-note">
          <Icon name="pending" size={18} />
          <span>提现审核通过后将进入微信零钱转账队列，请核对申请人和金额。</span>
        </div>
      </Card>
    </>
  )
}

function CreativesPage({ data, notify }: PageProps) {
  const [selected, setSelected] = useState(data.creatives[0]?.id ?? '')
  const active = data.creatives.find((item) => item.id === selected)
  return (
    <div className="creative-layout">
      <Card className="page-card">
        <SectionHeading
          title="素材库"
          eyebrow="CREATIVE LIBRARY"
          action={
            <PrimaryButton onClick={() => notify('新建推广素材面板已打开')}>
              生成新素材
            </PrimaryButton>
          }
        />
        <div className="creative-grid">
          {data.creatives.map((item, index) => (
            <button
              className={`creative-card creative-card--${item.type} ${selected === item.id ? 'is-active' : ''}`}
              type="button"
              onClick={() => setSelected(item.id)}
              key={item.id}
            >
              <span className="creative-card__badge">{item.badge}</span>
              <div className="creative-card__art">
                <span>海朵好物</span>
                <strong>{index === 0 ? 'M9 牛排礼盒' : item.title}</strong>
                <small>品质严选 · 冷链到家</small>
              </div>
              <div className="creative-card__meta">
                <strong>{item.title}</strong>
                <span>更新 {item.updatedAt}</span>
              </div>
            </button>
          ))}
        </div>
      </Card>
      <Card className="creative-preview">
        <SectionHeading title="素材预览" eyebrow="PREVIEW" />
        {active ? (
          <>
            <div className={`poster-preview poster-preview--${active.type}`}>
              <span>HAIDUO SELECT</span>
              <strong>{active.title}</strong>
              <p>把一份新鲜好物，分享给重要的人</p>
              <div className="poster-preview__product" />
              <small>扫码进入海朵好物</small>
            </div>
            <button
              className="button button--primary button--wide"
              type="button"
              onClick={() => notify(`${active.title} 已加入下载任务`)}
            >
              下载素材
            </button>
          </>
        ) : null}
      </Card>
    </div>
  )
}

function CategoriesPage({ data, notify }: PageProps) {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(data.categories.map((item) => [item.id, item.enabled]))
  )
  return (
    <Card className="page-card">
      <SectionHeading
        title="商品分类"
        eyebrow="CATEGORY ORDER"
        action={
          <PrimaryButton onClick={() => notify('新增分类面板已打开')}>新增分类</PrimaryButton>
        }
      />
      <div className="category-list">
        {data.categories.map((item, index) => (
          <div className="category-row" key={item.id}>
            <span className="drag-handle">⋮⋮</span>
            <span className={`category-art category-art--${index + 1}`}>
              {item.name.slice(0, 1)}
            </span>
            <div className="category-row__info">
              <strong>{item.name}</strong>
              <span>
                {item.id} · {item.productCount} 个商品
              </span>
            </div>
            <span className="sort-number">排序 {item.sort}</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={enabled[item.id] ?? false}
                onChange={(event) => {
                  setEnabled((current) => ({ ...current, [item.id]: event.target.checked }))
                  notify(`${item.name}分类已${event.target.checked ? '显示' : '隐藏'}`)
                }}
              />
              <span />
            </label>
            <button
              className="icon-button"
              type="button"
              onClick={() => notify(`编辑分类：${item.name}`)}
            >
              <Icon name="edit" size={18} />
            </button>
          </div>
        ))}
      </div>
      <div className="save-bar">
        <span>拖动可调整小程序首页分类顺序</span>
        <button
          className="button button--primary"
          type="button"
          onClick={() => notify('分类排序和显示状态已保存')}
        >
          <Icon name="check" size={17} />
          保存调整
        </button>
      </div>
    </Card>
  )
}

function BannersPage({ data, notify }: PageProps) {
  return (
    <Card className="page-card">
      <SectionHeading
        title="首页 Banner"
        eyebrow="BANNER SCHEDULE"
        action={
          <PrimaryButton onClick={() => notify('新增 Banner 编辑器已打开')}>
            新增 Banner
          </PrimaryButton>
        }
      />
      <div className="banner-list">
        {data.banners.map((item, index) => (
          <article className="banner-row" key={item.id}>
            <div className={`banner-visual banner-visual--${index + 1}`}>
              <span>海朵好物</span>
              <strong>{item.title}</strong>
              <small>{item.subtitle}</small>
            </div>
            <div className="banner-info">
              <div>
                <StatusPill
                  tone={
                    item.status === 'online'
                      ? 'success'
                      : item.status === 'scheduled'
                        ? 'info'
                        : 'neutral'
                  }
                >
                  {item.status === 'online'
                    ? '展示中'
                    : item.status === 'scheduled'
                      ? '待上线'
                      : '已下线'}
                </StatusPill>
                <strong>{item.title}</strong>
              </div>
              <span>{item.subtitle}</span>
              <small>排期：{item.scheduledAt}</small>
            </div>
            <div className="row-actions row-actions--large">
              <button type="button" onClick={() => notify(`预览 Banner：${item.title}`)}>
                <Icon name="eye" size={18} />
              </button>
              <button type="button" onClick={() => notify(`编辑 Banner：${item.title}`)}>
                <Icon name="edit" size={18} />
              </button>
              <button type="button" onClick={() => notify('Banner 排期面板已打开')}>
                <Icon name="more" size={18} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </Card>
  )
}

function RulesPage({ data, notify }: PageProps) {
  const [first, setFirst] = useState(data.policy.firstTierDirectBps / 100)
  const [second, setSecond] = useState(data.policy.secondTierDirectBps / 100)
  const [team, setTeam] = useState(data.policy.upstreamTeamBps / 100)
  const [minimum, setMinimum] = useState(data.policy.minimumWithdrawalFen / 100)
  const total = first + second + team
  return (
    <div className="rules-layout">
      <Card className="page-card">
        <SectionHeading
          title="佣金比例设置"
          eyebrow="COMMISSION RATES"
          action={<StatusPill tone="success">当前配置</StatusPill>}
        />
        <div className="rule-form">
          <label>
            <span>一级直推佣金</span>
            <small>用户由一级分销员直接邀请</small>
            <div>
              <input
                type="number"
                min="0"
                max="100"
                value={first}
                onChange={(event) => setFirst(Number(event.target.value))}
              />
              <em>%</em>
            </div>
          </label>
          <label>
            <span>二级直推佣金</span>
            <small>用户由二级关系产生的直推奖励</small>
            <div>
              <input
                type="number"
                min="0"
                max="100"
                value={second}
                onChange={(event) => setSecond(Number(event.target.value))}
              />
              <em>%</em>
            </div>
          </label>
          <label>
            <span>上级团队奖励</span>
            <small>二级成交时给予一级上级的团队奖励</small>
            <div>
              <input
                type="number"
                min="0"
                max="100"
                value={team}
                onChange={(event) => setTeam(Number(event.target.value))}
              />
              <em>%</em>
            </div>
          </label>
          <label>
            <span>最低提现金额</span>
            <small>达到该金额后可提交提现申请</small>
            <div>
              <input
                type="number"
                min="0"
                value={minimum}
                onChange={(event) => setMinimum(Number(event.target.value))}
              />
              <em>元</em>
            </div>
          </label>
        </div>
        <div className="rule-static">
          <div>
            <span>结算触发</span>
            <strong>订单确认收货后</strong>
          </div>
          <div>
            <span>推荐关系</span>
            <strong>首次点击永久绑定</strong>
          </div>
          <div>
            <span>分销层级</span>
            <strong>最多两级</strong>
          </div>
        </div>
        <div className="save-bar">
          <span>
            当前总激励比例：<strong className={total > 30 ? 'text-danger' : ''}>{total}%</strong>
          </span>
          <button
            className="button button--primary"
            type="button"
            onClick={() => notify(`分润规则已保存：${first}% / ${second}% / ${team}%`)}
          >
            <Icon name="check" size={17} />
            保存规则
          </button>
        </div>
      </Card>
      <Card className="rules-preview">
        <SectionHeading title="规则示例" eyebrow="EXAMPLE" />
        <div className="example-order">
          <span>示例订单实付</span>
          <strong>¥1,000.00</strong>
        </div>
        <div className="example-flow">
          <div>
            <span>消费者</span>
            <small>完成并确认收货</small>
          </div>
          <i />
          <div>
            <span>二级分销员</span>
            <strong>+¥{((1_000 * second) / 100).toFixed(2)}</strong>
          </div>
          <i />
          <div>
            <span>一级上级</span>
            <strong>+¥{((1_000 * team) / 100).toFixed(2)}</strong>
          </div>
        </div>
        <p>规则调整后将影响后续新订单，历史订单继续按原结算规则处理。</p>
      </Card>
    </div>
  )
}

function SettingsPage({ notify }: PageProps) {
  const items = [
    ['微信小程序', '应用配置正常', 'success'],
    ['业务服务', '运行状态正常', 'success'],
    ['数据安全', '每日自动备份', 'success'],
    ['支付渠道', '微信支付', 'success'],
    ['物流服务', '顺丰冷链', 'success'],
    ['消息通知', '订单与售后通知', 'success']
  ] as const
  return (
    <div className="settings-grid">
      <Card className="page-card">
        <SectionHeading title="服务配置" eyebrow="SERVICE STATUS" />
        <div className="settings-list">
          {items.map(([label, value, tone]) => (
            <div key={label}>
              <span>
                <Icon name={tone === 'success' ? 'check' : 'pending'} size={18} />
              </span>
              <div>
                <strong>{label}</strong>
                <small>{value}</small>
              </div>
              <StatusPill tone={tone}>运行正常</StatusPill>
            </div>
          ))}
        </div>
      </Card>
      <Card className="page-card">
        <SectionHeading title="运营规则" eyebrow="OPERATIONS" />
        <div className="setting-notes">
          <div>
            <span>01</span>
            <p>
              <strong>订单设置</strong>待付款订单超过 30 分钟自动关闭。
            </p>
          </div>
          <div>
            <span>02</span>
            <p>
              <strong>售后设置</strong>订单完成后 7 天内可提交售后申请。
            </p>
          </div>
          <div>
            <span>03</span>
            <p>
              <strong>分销结算</strong>订单确认收货后进入佣金结算流程。
            </p>
          </div>
        </div>
        <button
          className="button button--secondary button--wide"
          type="button"
          onClick={() => notify('系统设置已保存')}
        >
          <Icon name="check" size={17} />
          保存系统设置
        </button>
      </Card>
    </div>
  )
}

export function AdminPage({ route, ...props }: PageProps & { readonly route: RouteKey }) {
  switch (route) {
    case 'dashboard':
      return <DashboardPage {...props} />
    case 'products':
      return <ProductsPage {...props} />
    case 'orders':
      return <OrdersPage {...props} />
    case 'refunds':
      return <RefundsPage {...props} />
    case 'distributors':
      return <DistributorsPage {...props} />
    case 'commissions':
      return <CommissionsPage {...props} />
    case 'withdrawals':
      return <WithdrawalsPage {...props} />
    case 'creatives':
      return <CreativesPage {...props} />
    case 'categories':
      return <CategoriesPage {...props} />
    case 'banners':
      return <BannersPage {...props} />
    case 'rules':
      return <RulesPage {...props} />
    case 'settings':
      return <SettingsPage {...props} />
  }
}

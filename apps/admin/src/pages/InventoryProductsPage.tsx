import type { InventoryLifecycleStatus, InventoryReasonCode, InventorySku } from '@haiduo/contracts'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Icon } from '../components/Icon'
import {
  adjustInventory,
  fetchInventoryLedger,
  fetchInventorySkus,
  isInventoryApiClientError
} from '../lib/api'
import { CatalogImportDialog } from './CatalogImportDialog'
import { CatalogProductDrawer } from './CatalogProductDrawer'

interface InventoryProductsPageProps {
  readonly notify: (message: string) => void
}

type FilterKey = 'all' | InventoryLifecycleStatus | 'sold_out'
type AdjustmentDirection = 'in' | 'out'

const lifecycleLabels: Record<InventoryLifecycleStatus, string> = {
  draft: '草稿',
  on_sale: '销售中',
  off_sale: '已下架'
}

const reasonLabels: Record<InventoryReasonCode, string> = {
  purchase_in: '采购入库',
  damage_out: '报损出库',
  return_in: '退货入库',
  manual_correction: '盘点修正',
  other: '其他原因'
}

const inboundReasons: InventoryReasonCode[] = [
  'purchase_in',
  'return_in',
  'manual_correction',
  'other'
]
const outboundReasons: InventoryReasonCode[] = ['damage_out', 'manual_correction', 'other']

function formatCurrency(fen: number) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(fen / 100)
}

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(new Date(value))
}

function createRequestKey() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `inventory-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function InventoryProductsPage({ notify }: InventoryProductsPageProps) {
  const [items, setItems] = useState<InventorySku[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterKey>('all')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [selected, setSelected] = useState<InventorySku | null>(null)
  const [ledger, setLedger] = useState<Awaited<ReturnType<typeof fetchInventoryLedger>>>([])
  const [ledgerLoading, setLedgerLoading] = useState(false)
  const [direction, setDirection] = useState<AdjustmentDirection>('in')
  const [quantity, setQuantity] = useState('')
  const [reasonCode, setReasonCode] = useState<InventoryReasonCode>('purchase_in')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [productEditorOpen, setProductEditorOpen] = useState(false)
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const retryRequest = useRef<{ fingerprint: string; key: string } | null>(null)

  const closeProductEditor = useCallback(() => setProductEditorOpen(false), [])
  const handleCatalogChanged = useCallback(() => setRefreshKey((value) => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoading(true)
      setLoadError('')
      void fetchInventorySkus(
        {
          query: search.trim() || undefined,
          status:
            filter !== 'all' && filter !== 'sold_out'
              ? (filter as InventoryLifecycleStatus)
              : undefined,
          availability: filter === 'sold_out' ? 'sold_out' : undefined
        },
        controller.signal
      )
        .then((nextItems) => {
          setItems(nextItems)
          setSelected((current) => {
            if (!current) return null
            return nextItems.find((item) => item.id === current.id) ?? current
          })
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          setLoadError('商品与库存数据暂时无法载入，请确认 API 服务已启动。')
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }, 220)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [filter, refreshKey, search])

  useEffect(() => {
    if (!selected) {
      setLedger([])
      return
    }

    const controller = new AbortController()
    setLedgerLoading(true)
    void fetchInventoryLedger(selected.id, selected.locationId, controller.signal)
      .then(setLedger)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        notify('库存流水暂时无法载入')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLedgerLoading(false)
      })
    return () => controller.abort()
  }, [notify, selected?.id, selected?.locationId, selected?.version])

  const summary = useMemo(
    () => ({
      skuCount: items.length,
      available: items.reduce((sum, item) => sum + item.availableQuantity, 0),
      reserved: items.reduce((sum, item) => sum + item.reservedQuantity, 0),
      soldOut: items.filter((item) => item.availability === 'sold_out').length
    }),
    [items]
  )

  const parsedQuantity = Number(quantity)
  const signedDelta =
    Number.isInteger(parsedQuantity) && parsedQuantity > 0
      ? direction === 'in'
        ? parsedQuantity
        : -parsedQuantity
      : 0
  const nextStocked = selected ? selected.stockedQuantity + signedDelta : 0
  const nextAvailable = selected ? nextStocked - selected.reservedQuantity : 0
  const canSubmit =
    selected !== null &&
    signedDelta !== 0 &&
    nextStocked >= selected.reservedQuantity &&
    (reasonCode !== 'other' || note.trim().length > 0) &&
    !submitting

  function openAdjustment(item: InventorySku) {
    setProductEditorOpen(false)
    setImportOpen(false)
    setSelected(item)
    setDirection('in')
    setQuantity('')
    setReasonCode('purchase_in')
    setNote('')
    retryRequest.current = null
  }

  function openProductEditor(productId: string | null) {
    setSelected(null)
    setImportOpen(false)
    setEditingProductId(productId)
    setProductEditorOpen(true)
  }

  function openImport() {
    setSelected(null)
    setProductEditorOpen(false)
    setImportOpen(true)
  }

  function changeDirection(nextDirection: AdjustmentDirection) {
    setDirection(nextDirection)
    setReasonCode(nextDirection === 'in' ? 'purchase_in' : 'damage_out')
    retryRequest.current = null
  }

  async function submitAdjustment() {
    if (!selected || !canSubmit) return

    const body = {
      locationId: selected.locationId,
      delta: signedDelta,
      reasonCode,
      note: note.trim(),
      expectedVersion: selected.version
    }
    const fingerprint = JSON.stringify({ skuId: selected.id, ...body })
    if (!retryRequest.current || retryRequest.current.fingerprint !== fingerprint) {
      retryRequest.current = { fingerprint, key: createRequestKey() }
    }

    setSubmitting(true)
    try {
      const result = await adjustInventory(selected.id, body, retryRequest.current.key)
      const updatedSelected: InventorySku = {
        ...selected,
        stockedQuantity: result.stockedQuantity,
        reservedQuantity: result.reservedQuantity,
        availableQuantity: result.availableQuantity,
        availability: result.availableQuantity > 0 ? 'in_stock' : 'sold_out',
        sellable:
          selected.productStatus === 'on_sale' &&
          selected.skuStatus === 'on_sale' &&
          result.availableQuantity > 0,
        version: result.version,
        updatedAt: result.adjustedAt
      }
      setSelected(updatedSelected)
      setItems((current) =>
        current.map((item) => (item.id === updatedSelected.id ? updatedSelected : item))
      )
      setQuantity('')
      setNote('')
      retryRequest.current = null
      notify(`${selected.productName}库存已更新`)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      if (isInventoryApiClientError(error)) {
        notify(error.message)
        if (error.code === 'INVENTORY_VERSION_CONFLICT') {
          retryRequest.current = null
          setRefreshKey((value) => value + 1)
        }
      } else {
        notify('网络连接异常，本次请求可安全重试')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <section className="card page-card inventory-page">
        <div className="section-heading inventory-heading">
          <div>
            <p className="eyebrow">PRODUCT & INVENTORY</p>
            <h2>商品与库存</h2>
            <span>按商品规格管理可售库存，所有调整均保留流水记录。</span>
          </div>
          <div className="inventory-heading__actions">
            <button className="button button--secondary" type="button" onClick={openImport}>
              <Icon name="products" size={17} />
              批量导入
            </button>
            <button
              className="button button--primary"
              type="button"
              onClick={() => openProductEditor(null)}
            >
              <Icon name="plus" size={17} />
              新增商品
            </button>
            <button
              className="button button--secondary"
              type="button"
              onClick={() => setRefreshKey((value) => value + 1)}
            >
              <Icon name="trend" size={17} />
              刷新数据
            </button>
          </div>
        </div>

        <div className="inventory-summary">
          <div>
            <span>当前规格</span>
            <strong>{summary.skuCount}</strong>
            <small>当前筛选结果</small>
          </div>
          <div>
            <span>可用库存</span>
            <strong>{summary.available}</strong>
            <small>账面库存减预留</small>
          </div>
          <div>
            <span>预留库存</span>
            <strong>{summary.reserved}</strong>
            <small>订单占用数量</small>
          </div>
          <div>
            <span>售罄规格</span>
            <strong>{summary.soldOut}</strong>
            <small>按可用库存计算</small>
          </div>
        </div>

        <div className="toolbar inventory-toolbar">
          <label className="search-field">
            <Icon name="search" size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索商品名称、SKU 编码或分类"
            />
          </label>
          <div className="filter-tabs filter-tabs--scroll">
            {(
              [
                ['all', '全部'],
                ['on_sale', '销售中'],
                ['draft', '草稿'],
                ['off_sale', '已下架'],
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
        </div>

        {loading ? (
          <div className="inventory-state">
            <span className="loading-spinner" />
            <strong>正在读取商品库存</strong>
          </div>
        ) : loadError ? (
          <div className="inventory-state inventory-state--error">
            <Icon name="pending" size={28} />
            <strong>数据载入失败</strong>
            <span>{loadError}</span>
            <button
              className="button button--secondary"
              type="button"
              onClick={() => setRefreshKey((value) => value + 1)}
            >
              重新载入
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="inventory-state">
            <Icon name="search" size={28} />
            <strong>没有符合条件的商品规格</strong>
            <span>请更换关键词或筛选条件。</span>
          </div>
        ) : (
          <div className="inventory-table-wrap">
            <div className="inventory-table">
              <div className="inventory-table__head">
                <span>商品信息</span>
                <span>售价</span>
                <span>账面</span>
                <span>预留</span>
                <span>可用</span>
                <span>状态</span>
                <span>操作</span>
              </div>
              {items.map((item) => (
                <div className="inventory-table__row" key={item.id}>
                  <div className="product-cell">
                    <span className={`product-thumb product-thumb--${item.imageTone}`} />
                    <div>
                      <strong>{item.productName}</strong>
                      <small>{item.specification}</small>
                      <small>{item.code}</small>
                    </div>
                  </div>
                  <strong>{formatCurrency(item.priceFen)}</strong>
                  <span>{item.stockedQuantity}</span>
                  <span>{item.reservedQuantity}</span>
                  <strong className={item.availableQuantity === 0 ? 'text-danger' : ''}>
                    {item.availableQuantity}
                  </strong>
                  <div className="inventory-status-stack">
                    <span className={`inventory-status inventory-status--${item.skuStatus}`}>
                      {lifecycleLabels[item.skuStatus]}
                    </span>
                    {item.availability === 'sold_out' ? (
                      <small className="text-danger">已售罄</small>
                    ) : (
                      <small>{item.sellable ? '可售' : '不可售'}</small>
                    )}
                  </div>
                  <div className="inventory-row-actions">
                    <button
                      className="button button--secondary inventory-adjust-button"
                      type="button"
                      onClick={() => openProductEditor(item.productId)}
                    >
                      编辑商品
                    </button>
                    <button
                      className="button button--secondary inventory-adjust-button"
                      type="button"
                      onClick={() => openAdjustment(item)}
                    >
                      调整库存
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <div
        className={`inventory-drawer-backdrop ${selected ? 'is-visible' : ''}`}
        onClick={() => setSelected(null)}
      />
      <aside className={`inventory-drawer ${selected ? 'is-open' : ''}`} aria-hidden={!selected}>
        {selected ? (
          <>
            <header className="inventory-drawer__header">
              <div>
                <p className="eyebrow">INVENTORY ADJUSTMENT</p>
                <h2>调整库存</h2>
                <span>
                  {selected.productName} · {selected.specification}
                </span>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="关闭库存调整">
                <Icon name="close" size={20} />
              </button>
            </header>

            <div className="inventory-drawer__body">
              <div className="inventory-current">
                <div>
                  <span>账面库存</span>
                  <strong>{selected.stockedQuantity}</strong>
                </div>
                <div>
                  <span>订单预留</span>
                  <strong>{selected.reservedQuantity}</strong>
                </div>
                <div>
                  <span>当前可用</span>
                  <strong>{selected.availableQuantity}</strong>
                </div>
              </div>

              <section className="inventory-form-section">
                <h3>本次调整</h3>
                <div className="inventory-direction">
                  <button
                    className={direction === 'in' ? 'is-active' : ''}
                    type="button"
                    onClick={() => changeDirection('in')}
                  >
                    入库增加
                  </button>
                  <button
                    className={direction === 'out' ? 'is-active' : ''}
                    type="button"
                    onClick={() => changeDirection('out')}
                  >
                    出库减少
                  </button>
                </div>
                <label className="inventory-field">
                  <span>调整数量</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={quantity}
                    onChange={(event) => {
                      setQuantity(event.target.value)
                      retryRequest.current = null
                    }}
                    placeholder="请输入正整数"
                  />
                </label>
                <label className="inventory-field">
                  <span>调整原因</span>
                  <select
                    value={reasonCode}
                    onChange={(event) => {
                      setReasonCode(event.target.value as InventoryReasonCode)
                      retryRequest.current = null
                    }}
                  >
                    {(direction === 'in' ? inboundReasons : outboundReasons).map((reason) => (
                      <option key={reason} value={reason}>
                        {reasonLabels[reason]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="inventory-field">
                  <span>备注{reasonCode === 'other' ? '（必填）' : '（选填）'}</span>
                  <textarea
                    maxLength={300}
                    value={note}
                    onChange={(event) => {
                      setNote(event.target.value)
                      retryRequest.current = null
                    }}
                    placeholder="填写到货批次、盘点说明等信息"
                  />
                </label>

                <div className={`inventory-preview ${nextAvailable < 0 ? 'is-invalid' : ''}`}>
                  <span>调整后预计</span>
                  <strong>
                    账面 {nextStocked} · 可用 {nextAvailable}
                  </strong>
                  {nextAvailable < 0 ? <small>不能低于已预留的库存数量</small> : null}
                </div>
                <button
                  className="button button--primary button--wide"
                  type="button"
                  disabled={!canSubmit}
                  onClick={() => void submitAdjustment()}
                >
                  {submitting ? '正在提交' : '确认调整'}
                </button>
              </section>

              <section className="inventory-ledger">
                <div>
                  <h3>库存流水</h3>
                  <span>最近 {ledger.length} 条</span>
                </div>
                {ledgerLoading ? (
                  <p>正在读取流水…</p>
                ) : ledger.length === 0 ? (
                  <p>暂无库存调整记录</p>
                ) : (
                  ledger.map((entry) => (
                    <article key={entry.id}>
                      <span className={entry.delta > 0 ? 'is-positive' : 'is-negative'}>
                        {entry.delta > 0 ? '+' : ''}
                        {entry.delta}
                      </span>
                      <div>
                        <strong>{reasonLabels[entry.reasonCode]}</strong>
                        <small>
                          {entry.beforeQuantity} → {entry.afterQuantity} ·{' '}
                          {formatTimestamp(entry.createdAt)}
                        </small>
                        {entry.note ? <p>{entry.note}</p> : null}
                      </div>
                    </article>
                  ))
                )}
              </section>
            </div>
          </>
        ) : null}
      </aside>

      <CatalogProductDrawer
        open={productEditorOpen}
        productId={editingProductId}
        notify={notify}
        onClose={closeProductEditor}
        onSaved={handleCatalogChanged}
      />
      <CatalogImportDialog
        open={importOpen}
        notify={notify}
        onClose={() => setImportOpen(false)}
        onCommitted={handleCatalogChanged}
      />
    </>
  )
}

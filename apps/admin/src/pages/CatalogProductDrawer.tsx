import type {
  CatalogImageTone,
  CatalogProductCreateRequest,
  CatalogProductDetail,
  CatalogProductUpdateRequest,
  InventoryLifecycleStatus
} from '@haiduo/contracts'
import { useEffect, useState } from 'react'

import { Icon } from '../components/Icon'
import {
  createCatalogProduct,
  fetchCatalogProduct,
  isInventoryApiClientError,
  updateCatalogProduct
} from '../lib/api'

interface CatalogProductDrawerProps {
  readonly open: boolean
  readonly productId: string | null
  readonly notify: (message: string) => void
  readonly onClose: () => void
  readonly onSaved: () => void
}

interface SkuFormValue {
  id: string
  code: string
  specification: string
  priceYuan: string
  status: InventoryLifecycleStatus
  openingStock: string
  existing: boolean
  stockedQuantity: number
}

interface ProductFormValue {
  id: string
  name: string
  subtitle: string
  category: string
  subcategory: string
  imageTone: CatalogImageTone
  coverImageUrl: string
  status: InventoryLifecycleStatus
  version: number
  skus: SkuFormValue[]
}

const statusOptions: Array<{ label: string; value: InventoryLifecycleStatus }> = [
  { label: '草稿', value: 'draft' },
  { label: '销售中', value: 'on_sale' },
  { label: '已下架', value: 'off_sale' }
]

const imageToneOptions: Array<{ label: string; value: CatalogImageTone }> = [
  { label: '牛肉', value: 'beef' },
  { label: '海鲜', value: 'seafood' },
  { label: '水果', value: 'fruit' },
  { label: '粮油', value: 'grain' },
  { label: '礼盒', value: 'gift' }
]

function uniqueSuffix() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function newSku(): SkuFormValue {
  return {
    id: `sku-${uniqueSuffix()}`,
    code: '',
    specification: '',
    priceYuan: '',
    status: 'draft',
    openingStock: '0',
    existing: false,
    stockedQuantity: 0
  }
}

function emptyForm(): ProductFormValue {
  return {
    id: `prod-${uniqueSuffix()}`,
    name: '',
    subtitle: '',
    category: '',
    subcategory: '',
    imageTone: 'gift',
    coverImageUrl: '',
    status: 'draft',
    version: 0,
    skus: [newSku()]
  }
}

function detailToForm(product: CatalogProductDetail): ProductFormValue {
  return {
    id: product.id,
    name: product.name,
    subtitle: product.subtitle,
    category: product.category,
    subcategory: product.subcategory,
    imageTone: product.imageTone,
    coverImageUrl: product.coverImageUrl,
    status: product.status,
    version: product.version,
    skus: product.skus.map((sku) => ({
      id: sku.id,
      code: sku.code,
      specification: sku.specification,
      priceYuan: (sku.priceFen / 100).toFixed(2),
      status: sku.status,
      openingStock: '0',
      existing: true,
      stockedQuantity: sku.stockedQuantity
    }))
  }
}

function validPrice(value: string) {
  return /^\d+(?:\.\d{1,2})?$/.test(value) && Number(value) >= 0
}

export function CatalogProductDrawer({
  open,
  productId,
  notify,
  onClose,
  onSaved
}: CatalogProductDrawerProps) {
  const [form, setForm] = useState<ProductFormValue>(emptyForm)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const editing = productId !== null

  useEffect(() => {
    if (!open) return
    if (!productId) {
      setForm(emptyForm())
      setLoading(false)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    void fetchCatalogProduct(productId, controller.signal)
      .then((product) => setForm(detailToForm(product)))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        notify(isInventoryApiClientError(error) ? error.message : '商品资料载入失败')
        onClose()
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [notify, onClose, open, productId])

  function updateSku(index: number, patch: Partial<SkuFormValue>) {
    setForm((current) => ({
      ...current,
      skus: current.skus.map((sku, skuIndex) => (skuIndex === index ? { ...sku, ...patch } : sku))
    }))
  }

  function removeSku(index: number) {
    setForm((current) => ({
      ...current,
      skus: current.skus.filter((_, skuIndex) => skuIndex !== index)
    }))
  }

  function validate() {
    if (!form.name.trim()) return '请填写商品名称'
    if (!form.category.trim()) return '请填写一级分类'
    if (form.coverImageUrl && !/^https:\/\//i.test(form.coverImageUrl)) {
      return '封面图片地址需要使用 HTTPS'
    }
    if (form.skus.length === 0) return '至少需要保留一个商品规格'
    const codes = new Set<string>()
    for (const [index, sku] of form.skus.entries()) {
      if (!sku.code.trim()) return `请填写第 ${index + 1} 个 SKU 编码`
      if (!sku.specification.trim()) return `请填写第 ${index + 1} 个规格名称`
      if (!validPrice(sku.priceYuan)) return `第 ${index + 1} 个规格价格格式不正确`
      if (!sku.existing && (!/^\d+$/.test(sku.openingStock) || Number(sku.openingStock) < 0)) {
        return `第 ${index + 1} 个规格期初库存需要填写非负整数`
      }
      const code = sku.code.trim().toLowerCase()
      if (codes.has(code)) return `SKU 编码不能重复：${sku.code}`
      codes.add(code)
    }
    return ''
  }

  async function submit() {
    const error = validate()
    if (error) {
      notify(error)
      return
    }

    const skus = form.skus.map((sku) => ({
      id: sku.id,
      code: sku.code.trim(),
      specification: sku.specification.trim(),
      priceFen: Math.round(Number(sku.priceYuan) * 100),
      status: sku.status,
      openingStock: sku.existing ? 0 : Number(sku.openingStock)
    }))
    setSubmitting(true)
    try {
      if (editing) {
        const input: CatalogProductUpdateRequest = {
          name: form.name.trim(),
          subtitle: form.subtitle.trim(),
          category: form.category.trim(),
          subcategory: form.subcategory.trim(),
          imageTone: form.imageTone,
          coverImageUrl: form.coverImageUrl.trim(),
          status: form.status,
          expectedVersion: form.version,
          skus
        }
        await updateCatalogProduct(form.id, input)
        notify(`${form.name}资料已更新`)
      } else {
        const input: CatalogProductCreateRequest = {
          id: form.id,
          name: form.name.trim(),
          subtitle: form.subtitle.trim(),
          category: form.category.trim(),
          subcategory: form.subcategory.trim(),
          imageTone: form.imageTone,
          coverImageUrl: form.coverImageUrl.trim(),
          status: form.status,
          skus
        }
        await createCatalogProduct(input)
        notify(`${form.name}已创建`)
      }
      onSaved()
      onClose()
    } catch (error) {
      notify(isInventoryApiClientError(error) ? error.message : '商品资料保存失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className={`catalog-editor-backdrop ${open ? 'is-visible' : ''}`} onClick={onClose} />
      <aside className={`catalog-editor ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <header className="catalog-editor__header">
          <div>
            <p className="eyebrow">PRODUCT INFORMATION</p>
            <h2>{editing ? '编辑商品' : '新增商品'}</h2>
            <span>{editing ? form.id : '新商品默认保存为草稿，可确认资料后再上架。'}</span>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭商品编辑">
            <Icon name="close" size={20} />
          </button>
        </header>

        {loading ? (
          <div className="catalog-editor__loading">
            <span className="loading-spinner" />
            <strong>正在读取商品资料</strong>
          </div>
        ) : (
          <div className="catalog-editor__body">
            <section className="catalog-form-card">
              <div className="catalog-form-card__title">
                <h3>基本信息</h3>
                <span>商品版本 {form.version}</span>
              </div>
              <div className="catalog-form-grid">
                <label className="inventory-field catalog-field--wide">
                  <span>商品名称</span>
                  <input
                    value={form.name}
                    maxLength={100}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, name: event.target.value }))
                    }
                    placeholder="例如：海朵精选有机大米"
                  />
                </label>
                <label className="inventory-field catalog-field--wide">
                  <span>商品副标题</span>
                  <input
                    value={form.subtitle}
                    maxLength={160}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, subtitle: event.target.value }))
                    }
                    placeholder="简要说明产地、品质或配送特点"
                  />
                </label>
                <label className="inventory-field">
                  <span>一级分类</span>
                  <input
                    value={form.category}
                    maxLength={50}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, category: event.target.value }))
                    }
                    placeholder="例如：粮油"
                  />
                </label>
                <label className="inventory-field">
                  <span>二级分类</span>
                  <input
                    value={form.subcategory}
                    maxLength={50}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, subcategory: event.target.value }))
                    }
                    placeholder="例如：大米"
                  />
                </label>
                <label className="inventory-field">
                  <span>视觉类型</span>
                  <select
                    value={form.imageTone}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        imageTone: event.target.value as CatalogImageTone
                      }))
                    }
                  >
                    {imageToneOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="inventory-field">
                  <span>商品状态</span>
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        status: event.target.value as InventoryLifecycleStatus
                      }))
                    }
                  >
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="inventory-field catalog-field--wide">
                  <span>封面图片地址（选填）</span>
                  <input
                    value={form.coverImageUrl}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, coverImageUrl: event.target.value }))
                    }
                    placeholder="https://..."
                  />
                  <small>可填写已获授权的 HTTPS 图片地址，留空后仍可保存草稿。</small>
                </label>
              </div>
            </section>

            <section className="catalog-form-card">
              <div className="catalog-form-card__title">
                <div>
                  <h3>商品规格</h3>
                  <span>已有规格的库存需在库存调整中修改。</span>
                </div>
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() =>
                    setForm((current) => ({ ...current, skus: [...current.skus, newSku()] }))
                  }
                >
                  <Icon name="plus" size={15} /> 新增规格
                </button>
              </div>
              <div className="catalog-sku-list">
                {form.skus.map((sku, index) => (
                  <article className="catalog-sku-card" key={sku.id}>
                    <header>
                      <div>
                        <strong>规格 {index + 1}</strong>
                        <span>{sku.existing ? `当前库存 ${sku.stockedQuantity}` : '新规格'}</span>
                      </div>
                      {!sku.existing && form.skus.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => removeSku(index)}
                          aria-label={`删除规格 ${index + 1}`}
                        >
                          <Icon name="close" size={15} />
                        </button>
                      ) : null}
                    </header>
                    <div className="catalog-sku-grid">
                      <label className="inventory-field">
                        <span>SKU 编码</span>
                        <input
                          value={sku.code}
                          maxLength={64}
                          onChange={(event) => updateSku(index, { code: event.target.value })}
                          placeholder="例如：RICE-2500"
                        />
                      </label>
                      <label className="inventory-field">
                        <span>规格名称</span>
                        <input
                          value={sku.specification}
                          maxLength={100}
                          onChange={(event) =>
                            updateSku(index, { specification: event.target.value })
                          }
                          placeholder="例如：2.5kg/袋"
                        />
                      </label>
                      <label className="inventory-field">
                        <span>销售价格（元）</span>
                        <input
                          value={sku.priceYuan}
                          inputMode="decimal"
                          onChange={(event) => updateSku(index, { priceYuan: event.target.value })}
                          placeholder="0.00"
                        />
                      </label>
                      <label className="inventory-field">
                        <span>SKU 状态</span>
                        <select
                          value={sku.status}
                          onChange={(event) =>
                            updateSku(index, {
                              status: event.target.value as InventoryLifecycleStatus
                            })
                          }
                        >
                          {statusOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {!sku.existing ? (
                        <label className="inventory-field">
                          <span>期初库存</span>
                          <input
                            value={sku.openingStock}
                            inputMode="numeric"
                            onChange={(event) =>
                              updateSku(index, { openingStock: event.target.value })
                            }
                            placeholder="0"
                          />
                        </label>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        <footer className="catalog-editor__footer">
          <button className="button button--secondary" type="button" onClick={onClose}>
            取消
          </button>
          <button
            className="button button--primary"
            type="button"
            disabled={loading || submitting}
            onClick={() => void submit()}
          >
            {submitting ? '正在保存' : editing ? '保存修改' : '创建商品'}
          </button>
        </footer>
      </aside>
    </>
  )
}

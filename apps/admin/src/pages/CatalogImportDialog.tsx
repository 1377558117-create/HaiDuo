import {
  createCatalogCsvTemplate,
  parseCatalogCsv,
  type CatalogImportPreviewResponse
} from '@haiduo/contracts'
import { useRef, useState, type ChangeEvent } from 'react'

import { Icon } from '../components/Icon'
import { commitCatalogImport, isInventoryApiClientError, previewCatalogImport } from '../lib/api'

interface CatalogImportDialogProps {
  readonly open: boolean
  readonly notify: (message: string) => void
  readonly onClose: () => void
  readonly onCommitted: () => void
}

const issueFieldLabels: Record<string, string> = {
  productId: '商品编码',
  productName: '商品名称',
  subtitle: '商品副标题',
  category: '一级分类',
  subcategory: '二级分类',
  imageTone: '视觉类型',
  coverImageUrl: '封面图片地址',
  productStatus: '商品状态',
  skuId: 'SKU ID',
  skuCode: 'SKU 编码',
  specification: '规格名称',
  priceFen: '销售价格',
  skuStatus: 'SKU 状态',
  openingStock: '期初库存',
  row: '整行'
}

export function CatalogImportDialog({
  open,
  notify,
  onClose,
  onCommitted
}: CatalogImportDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<unknown[]>([])
  const [preview, setPreview] = useState<CatalogImportPreviewResponse['data'] | null>(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [committing, setCommitting] = useState(false)

  function reset() {
    setFileName('')
    setRows([])
    setPreview(null)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  function close() {
    reset()
    onClose()
  }

  function downloadTemplate() {
    const blob = new Blob([createCatalogCsvTemplate()], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = '海朵商品导入模板.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    notify('商品导入模板已下载')
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    reset()
    setFileName(file.name)
    if (file.size > 2 * 1024 * 1024) {
      setError('CSV 文件不能超过 2MB。')
      return
    }
    try {
      const parsed = parseCatalogCsv(await file.text())
      if (parsed.rowCount === 0) throw new Error('CSV 文件中没有商品数据。')
      setRows(parsed.rows)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'CSV 文件读取失败。')
    }
  }

  async function checkFile() {
    if (rows.length === 0) return
    setChecking(true)
    setError('')
    setPreview(null)
    try {
      setPreview(await previewCatalogImport(rows))
    } catch (error) {
      setError(isInventoryApiClientError(error) ? error.message : '商品资料预检失败。')
    } finally {
      setChecking(false)
    }
  }

  async function commit() {
    if (!preview?.valid || !preview.batchId) return
    setCommitting(true)
    try {
      const result = await commitCatalogImport(preview.batchId)
      notify(`已导入 ${result.productCount} 个商品、${result.skuCount} 个 SKU`)
      onCommitted()
      close()
    } catch (error) {
      notify(isInventoryApiClientError(error) ? error.message : '商品导入失败，请重试')
    } finally {
      setCommitting(false)
    }
  }

  return open ? (
    <div className="catalog-import-layer" role="dialog" aria-modal="true" aria-label="批量导入商品">
      <div className="catalog-import-dialog">
        <header>
          <div>
            <p className="eyebrow">PRODUCT IMPORT</p>
            <h2>批量导入商品</h2>
            <span>上传 CSV 后先进行预检，确认无误才会写入商品与期初库存。</span>
          </div>
          <button type="button" onClick={close} aria-label="关闭批量导入">
            <Icon name="close" size={20} />
          </button>
        </header>

        <div className="catalog-import-dialog__body">
          <section className="catalog-import-guide">
            <div>
              <strong>1. 下载模板</strong>
              <span>按模板填写商品和 SKU，每个 SKU 占一行。</span>
            </div>
            <button className="button button--secondary" type="button" onClick={downloadTemplate}>
              下载 CSV 模板
            </button>
          </section>
          <section className="catalog-import-guide">
            <div>
              <strong>2. 选择文件</strong>
              <span>
                状态可填写草稿、销售中、已下架；视觉类型可填写牛肉、海鲜、水果、粮油、礼盒。
              </span>
            </div>
            <label className="button button--secondary catalog-file-button">
              选择 CSV 文件
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => void chooseFile(event)}
              />
            </label>
          </section>

          {fileName ? (
            <div className="catalog-selected-file">
              <Icon name="products" size={20} />
              <div>
                <strong>{fileName}</strong>
                <span>{rows.length > 0 ? `已读取 ${rows.length} 行商品规格` : '等待修正文件'}</span>
              </div>
            </div>
          ) : null}
          {error ? <div className="catalog-import-error">{error}</div> : null}

          {rows.length > 0 && !preview ? (
            <button
              className="button button--primary button--wide"
              type="button"
              disabled={checking}
              onClick={() => void checkFile()}
            >
              {checking ? '正在预检' : '开始预检'}
            </button>
          ) : null}

          {preview ? (
            <section
              className={`catalog-import-result ${preview.valid ? 'is-valid' : 'is-invalid'}`}
            >
              <div className="catalog-import-result__summary">
                <div>
                  <span>商品</span>
                  <strong>{preview.productCount}</strong>
                </div>
                <div>
                  <span>SKU</span>
                  <strong>{preview.skuCount}</strong>
                </div>
                <div>
                  <span>数据行</span>
                  <strong>{preview.rowCount}</strong>
                </div>
              </div>
              <div className="catalog-import-result__status">
                <Icon name={preview.valid ? 'check' : 'pending'} size={18} />
                <div>
                  <strong>
                    {preview.valid
                      ? '预检通过，可以确认导入'
                      : `发现 ${preview.issues.length} 项问题`}
                  </strong>
                  <span>
                    {preview.valid
                      ? '确认后商品、SKU 和期初库存将在同一事务中写入。'
                      : '请根据行号修正 CSV 后重新选择文件。'}
                  </span>
                </div>
              </div>
              {preview.issues.length > 0 ? (
                <div className="catalog-import-issues">
                  {preview.issues.slice(0, 30).map((issue, index) => (
                    <div key={`${issue.rowNumber}-${issue.field}-${index}`}>
                      <strong>第 {issue.rowNumber} 行</strong>
                      <span>{issueFieldLabels[issue.field] ?? issue.field}</span>
                      <p>{issue.message}</p>
                    </div>
                  ))}
                  {preview.issues.length > 30 ? (
                    <small>另有 {preview.issues.length - 30} 项问题，请继续修正文件。</small>
                  ) : null}
                </div>
              ) : null}
            </section>
          ) : null}
        </div>

        <footer>
          <button className="button button--secondary" type="button" onClick={close}>
            取消
          </button>
          {preview?.valid ? (
            <button
              className="button button--primary"
              type="button"
              disabled={committing}
              onClick={() => void commit()}
            >
              {committing ? '正在导入' : '确认导入'}
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  ) : null
}

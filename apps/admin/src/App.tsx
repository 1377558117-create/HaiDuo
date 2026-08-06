import type { AdminOperationsResponse } from '@haiduo/contracts'
import { useCallback, useEffect, useRef, useState } from 'react'

import { BrandMark, Icon } from './components/Icon'
import { fetchAdminOperations, fetchApiHealth } from './lib/api'
import { AdminPage } from './pages/AdminPages'
import { isRouteKey, navGroups, routeMeta, type RouteKey } from './routes'

type ApiState = 'checking' | 'online' | 'offline'

function readRoute(): RouteKey {
  const value = window.location.hash.replace(/^#\/?/, '')
  return isRouteKey(value) ? value : 'dashboard'
}

export function App() {
  const [route, setRoute] = useState<RouteKey>(readRoute)
  const [apiState, setApiState] = useState<ApiState>('checking')
  const [data, setData] = useState<AdminOperationsResponse | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(readRoute())
      setMenuOpen(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/dashboard')
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    document.title = `${routeMeta[route].title} · 海朵好物运营中心`
  }, [route])

  useEffect(() => {
    const controller = new AbortController()
    setApiState('checking')
    setLoadError(false)

    void fetchApiHealth(controller.signal)
      .then(() => setApiState('online'))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setApiState('offline')
      })

    void fetchAdminOperations(controller.signal)
      .then(setData)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setLoadError(true)
      })

    return () => controller.abort()
  }, [retryKey])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const notify = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 3_200)
  }, [])

  const navigate = useCallback(
    (nextRoute: RouteKey) => {
      if (route === nextRoute) {
        setMenuOpen(false)
        return
      }
      window.location.hash = `/${nextRoute}`
    },
    [route]
  )

  const meta = routeMeta[route]

  return (
    <div className="app-shell">
      <button
        className="mobile-menu-button"
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-label="打开导航"
      >
        <Icon name="menu" size={22} />
      </button>
      <div
        className={`sidebar-backdrop ${menuOpen ? 'is-visible' : ''}`}
        onClick={() => setMenuOpen(false)}
      />
      <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`}>
        <button
          className="mobile-close-button"
          type="button"
          onClick={() => setMenuOpen(false)}
          aria-label="关闭导航"
        >
          <Icon name="close" size={20} />
        </button>
        <button className="brand" type="button" onClick={() => navigate('dashboard')}>
          <span className="brand__mark">
            <BrandMark />
          </span>
          <span className="brand__copy">
            <strong>海朵好物</strong>
            <span>HAIDUO COMMERCE</span>
          </span>
        </button>

        <nav className="navigation" aria-label="运营后台导航">
          {navGroups.map((group) => (
            <section className="navigation__group" key={group.title}>
              <p>{group.title}</p>
              {group.items.map((item) => (
                <button
                  className={route === item.route ? 'is-active' : ''}
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                >
                  <span className="navigation__icon">
                    <Icon name={item.icon} size={19} />
                  </span>
                  <span>{item.label}</span>
                  {item.badge ? <small>{item.badge}</small> : null}
                  <Icon name="chevron" size={14} />
                </button>
              ))}
            </section>
          ))}
        </nav>

        <div className="sidebar__footer">
          <span className={`connection-light connection-light--${apiState}`} />
          <div>
            <strong>
              {apiState === 'online'
                ? '系统服务正常'
                : apiState === 'offline'
                  ? '系统服务未连接'
                  : '正在连接系统服务'}
            </strong>
            <span>HaiDuo Commerce · 运营中心</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar__title">
            <p className="eyebrow">{meta.eyebrow}</p>
            <h1>{meta.title}</h1>
            <span>{meta.description}</span>
          </div>
          <div className="topbar__actions">
            <div className="system-chip">
              <span />
              运营管理平台
            </div>
            <button
              className="notification-button"
              type="button"
              aria-label="查看通知"
              onClick={() => notify('暂无新的系统通知')}
            >
              <Icon name="bell" size={20} />
              <span>3</span>
            </button>
            <button
              className="account-button"
              type="button"
              onClick={() => notify('当前账号：海朵运营中心')}
            >
              <span className="account-button__avatar">海</span>
              <span>
                <strong>海朵运营</strong>
                <small>运营负责人</small>
              </span>
              <Icon name="chevron" size={14} />
            </button>
          </div>
        </header>

        <div className="update-strip">
          <span>数据中心 · 实时概览</span>
          <span>最后更新：{data?.overview.updatedAt ?? '连接中'}</span>
        </div>

        {data ? (
          <AdminPage route={route} data={data} navigate={navigate} notify={notify} />
        ) : loadError ? (
          <section className="load-state load-state--error">
            <span>
              <Icon name="pending" size={30} />
            </span>
            <h2>系统服务暂不可用</h2>
            <p>经营数据暂时无法载入，请检查服务状态后重试。</p>
            <button
              className="button button--primary"
              type="button"
              onClick={() => setRetryKey((value) => value + 1)}
            >
              重新连接
            </button>
          </section>
        ) : (
          <section className="load-state">
            <span className="loading-spinner" />
            <h2>正在加载经营数据</h2>
            <p>商品、订单和分销数据正在同步。</p>
          </section>
        )}
      </main>

      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">
        <span>
          <Icon name="check" size={17} />
        </span>
        {toast}
      </div>
    </div>
  )
}

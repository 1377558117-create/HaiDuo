import type { ReactNode } from 'react'

export type IconName =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'refunds'
  | 'distributors'
  | 'commissions'
  | 'withdrawals'
  | 'creatives'
  | 'categories'
  | 'banners'
  | 'rules'
  | 'settings'
  | 'search'
  | 'plus'
  | 'bell'
  | 'menu'
  | 'close'
  | 'chevron'
  | 'trend'
  | 'revenue'
  | 'package'
  | 'pending'
  | 'check'
  | 'eye'
  | 'edit'
  | 'more'

const drawings: Record<IconName, ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  products: (
    <>
      <path d="m4 8 8-4 8 4-8 4-8-4Z" />
      <path d="m4 8 8 4 8-4v8l-8 4-8-4V8Z" />
      <path d="M12 12v8" />
    </>
  ),
  orders: (
    <>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M15 3v5h4M9 12h6M9 16h6" />
    </>
  ),
  refunds: (
    <>
      <path d="M4 8V4m0 0h4M4 4l4 4" />
      <path d="M5.5 15.5a8 8 0 1 0 1-9" />
      <path d="M9 12h6" />
    </>
  ),
  distributors: (
    <>
      <circle cx="9" cy="8" r="3" />
      <circle cx="17" cy="10" r="2.5" />
      <path d="M3.5 20v-2a5.5 5.5 0 0 1 11 0v2M14 16a4.5 4.5 0 0 1 6.5 4" />
    </>
  ),
  commissions: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3 10h18M8 15h3" />
    </>
  ),
  withdrawals: (
    <>
      <path d="M12 3v12m0 0-4-4m4 4 4-4" />
      <path d="M5 17v3h14v-3" />
    </>
  ),
  creatives: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="9" cy="9" r="2" />
      <path d="m5 18 5-5 3 3 2-2 4 4" />
    </>
  ),
  categories: (
    <>
      <path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z" />
    </>
  ),
  banners: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M7 9h6M7 13h10M7 16h7" />
    </>
  ),
  rules: (
    <>
      <path d="M5 6h14M5 12h14M5 18h14" />
      <circle cx="9" cy="6" r="2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
      <circle cx="10" cy="18" r="2" fill="currentColor" stroke="none" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path
        d="M19 13.5v-3l-2-.6a7 7 0 0 0-.8-1.9l1-1.8-2.1-2.1-1.8 1a7 7 0 0 0-1.9-.8L10.5 2h-3l-.6 2a7 7 0 0 0-1.9.8l-1.8-1-2.1 2.1 1 1.8a7 7 0 0 0-.8 1.9L0 10.5v3l2 .6a7 7 0 0 0 .8 1.9l-1 1.8 2.1 2.1 1.8-1a7 7 0 0 0 1.9.8l.9 2.3h3l.6-2a7 7 0 0 0 1.9-.8l1.8 1 2.1-2.1-1-1.8a7 7 0 0 0 .8-1.9l2.3-.9Z"
        transform="translate(1.5) scale(.88)"
      />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  bell: (
    <>
      <path d="M6 17h12l-1.5-2V10a4.5 4.5 0 0 0-9 0v5L6 17Z" />
      <path d="M10 20h4" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  trend: (
    <>
      <path d="m4 16 5-5 4 3 7-8" />
      <path d="M15 6h5v5" />
    </>
  ),
  revenue: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 8h8M8 12h8M12 8v9" />
    </>
  ),
  package: (
    <>
      <path d="m4 8 8-4 8 4-8 4-8-4Z" />
      <path d="M4 8v8l8 4 8-4V8M12 12v8" />
    </>
  ),
  pending: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  eye: (
    <>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  edit: (
    <>
      <path d="m4 20 4.5-1 10-10-3.5-3.5-10 10L4 20Z" />
      <path d="m13.5 7 3.5 3.5" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1" fill="currentColor" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="19" cy="12" r="1" fill="currentColor" />
    </>
  )
}

export function Icon({ name, size = 20 }: { readonly name: IconName; readonly size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="ui-icon"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
        {drawings[name]}
      </g>
    </svg>
  )
}

export function BrandMark() {
  return (
    <svg aria-hidden="true" className="brand-mark" viewBox="0 0 56 56">
      <defs>
        <linearGradient id="brandGradient" x1="8" x2="49" y1="6" y2="52">
          <stop stopColor="#65b8ff" />
          <stop offset="1" stopColor="#216dff" />
        </linearGradient>
      </defs>
      <rect width="56" height="56" rx="18" fill="url(#brandGradient)" />
      <path
        d="M10 32c7-7 14-7 21 0s12 7 17 2"
        fill="none"
        stroke="#fff"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <path
        d="M11 40c7-5 13-5 19 0s11 5 16 2"
        fill="none"
        opacity=".7"
        stroke="#dff2ff"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <circle cx="31" cy="18" r="4" fill="#fff" />
      <circle cx="25" cy="20" r="3.5" fill="#fff" opacity=".88" />
      <circle cx="36" cy="23" r="3.5" fill="#fff" opacity=".88" />
      <circle cx="29" cy="24" r="3.2" fill="#fff" opacity=".78" />
    </svg>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/',         label: '오늘',  icon: '🏠' },
  { href: '/orders',   label: '주문',  icon: '📋' },
  { href: '/sales',    label: '매출',  icon: '📊' },
  { href: '/settings', label: '설정',  icon: '⚙️' },
]

export default function BottomNav() {
  const pathname = usePathname()

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  return (
    <nav
      className="bottom-nav"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: 58,
        borderTop: '1px solid #eee',
        background: '#fff',
        display: 'flex',
        zIndex: 50,
      }}
    >
      {TABS.map(({ href, label, icon }) => {
        const active = isActive(href)
        return (
          <Link
            key={href}
            href={href}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              textDecoration: 'none',
              color: active ? 'var(--ink)' : 'var(--soft)',
            }}
          >
            <span style={{ fontSize: 25 }}>{icon}</span>
            <span style={{ fontSize: 13, fontWeight: active ? 600 : 400 }}>
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}

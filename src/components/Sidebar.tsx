'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/',         label: '오늘 현황', icon: '🏠' },
  { href: '/orders',   label: '주문 관리', icon: '📋' },
  { href: '/sales',    label: '매출 정리', icon: '📊' },
  { href: '/settings', label: '설정',      icon: '⚙️' },
]

export default function Sidebar() {
  const pathname = usePathname()

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  return (
    <aside style={{
      width: 220,
      minHeight: '100vh',
      borderRight: '1px solid var(--line2)',
      background: '#fff',
      display: 'flex',
      flexDirection: 'column',
      padding: '28px 0 24px',
      position: 'sticky',
      top: 0,
      flexShrink: 0,
    }}>
      {/* 로고 */}
      <div style={{ padding: '0 22px 28px', borderBottom: '1px solid var(--line2)' }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink)', letterSpacing: -0.3 }}>
          🍱 맘스테이블
        </div>
        <div style={{ fontSize: 11, color: 'var(--soft)', marginTop: 3 }}>주문 관리 시스템</div>
      </div>

      {/* 네비 */}
      <nav style={{ padding: '16px 12px', flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {TABS.map(({ href, label, icon }) => {
          const active = isActive(href)
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 10,
                textDecoration: 'none',
                background: active ? 'var(--fill)' : 'transparent',
                color: active ? 'var(--ink)' : 'var(--muted)',
                fontWeight: active ? 600 : 400,
                fontSize: 14,
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 17 }}>{icon}</span>
              {label}
            </Link>
          )
        })}
      </nav>

      {/* 하단 정보 */}
      <div style={{ padding: '0 22px', fontSize: 11, color: 'var(--soft)' }}>
        관리자 · 지원
      </div>
    </aside>
  )
}

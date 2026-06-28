'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import ChannelBadge from '@/components/ChannelBadge'
import type { Order, SalesByMenu } from '@/types'
import { format } from 'date-fns'

interface Props {
  orders: Order[]
  byMenu: SalesByMenu[]
  totalOrders: number
  totalRevenue: number
  today: string
}

export default function HomeClient({ orders, byMenu, totalOrders, totalRevenue, today }: Props) {
  const router = useRouter()
  const [syncing, setSyncing] = useState(false)
  const [lastSynced, setLastSynced] = useState<string | null>(null)

  const dateLabel = format(new Date(today + 'T00:00:00'), 'M월 d일')

  async function handleSync() {
    setSyncing(true)
    try {
      const res = await fetch('/api/sync', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setLastSynced(format(new Date(), 'HH:mm'))
      toast.success(`동기화 완료 — 주문 ${data.orders}건`)
      router.refresh()
    } catch (e) {
      toast.error(`동기화 실패: ${e}`)
    } finally {
      setSyncing(false)
    }
  }

  const recent = orders.slice(0, 5)

  return (
    <div style={{ padding: '0 18px 24px' }}>
      {/* 앱바 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0 10px' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>오늘 현황</div>
          <div style={{ fontSize: 11, color: 'var(--soft)', marginTop: 1 }}>{dateLabel}</div>
        </div>
        <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--fill)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🏍️</div>
      </div>

      {/* 요약 카드 */}
      <div style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: 18, display: 'flex', gap: 14, marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>총 주문</div>
          <div style={{ fontSize: 30, fontWeight: 700, color: 'var(--ink)', letterSpacing: -0.5 }}>
            {totalOrders}<span style={{ fontSize: 14, fontWeight: 500, color: 'var(--muted)' }}> 건</span>
          </div>
        </div>
        <div style={{ width: 1, background: '#eee' }} />
        <div style={{ flex: 1.4 }}>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>총 매출</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--ink)', letterSpacing: -0.5 }}>
            {totalRevenue.toLocaleString()}<span style={{ fontSize: 14, fontWeight: 500, color: 'var(--muted)' }}> 원</span>
          </div>
        </div>
      </div>

      {/* 동기화 상태 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, padding: '10px 14px', background: 'var(--fill2)', borderRadius: 10 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: syncing ? '#ff385c' : '#bbb', flexShrink: 0 }} />
        <div style={{ fontSize: 12, color: 'var(--body)', flex: 1 }}>
          밴드 동기화 · {lastSynced ? `${lastSynced} 완료` : '07:00 자동 예정'}
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          style={{ fontSize: 12, color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 999, padding: '4px 12px', background: 'white', cursor: syncing ? 'not-allowed' : 'pointer', flexShrink: 0 }}
        >
          {syncing ? '동기화 중…' : '동기화'}
        </button>
      </div>

      {/* 메뉴별 주문건수 */}
      {byMenu.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--soft)', letterSpacing: '0.06em' }}>메뉴별 주문건수 (오늘)</div>
            <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#bbb' }}>건수 · 매출</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {byMenu.map((m, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '9px 0', borderBottom: i < byMenu.length - 1 ? '1px solid #f0f0f0' : 'none', fontSize: 14 }}>
                <span style={{ flex: 1, color: 'var(--body)' }}>{m.menu_name}</span>
                <span style={{ color: 'var(--ink)', fontWeight: 700, marginRight: 14 }}>{m.quantity}건</span>
                <span style={{ color: 'var(--muted)', width: 72, textAlign: 'right' }}>{m.revenue.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 최근 주문 */}
      {recent.length > 0 ? (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--soft)', letterSpacing: '0.06em', marginBottom: 8 }}>최근 주문 5건</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recent.map(o => (
              <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <ChannelBadge channel={o.channel} />
                <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{o.customer_name}</span>
                <span style={{ color: 'var(--muted)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {o.items.map(i => `${i.menu_name} ×${i.quantity}`).join(' · ')}
                </span>
                <span style={{ color: 'var(--ink)', flexShrink: 0 }}>{o.total_price.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--soft)', fontSize: 14 }}>
          오늘 동기화된 주문이 없습니다
        </div>
      )}

      {/* CTA 버튼 */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => router.push('/orders')}
          style={{ flex: 1, height: 42, borderRadius: 8, background: '#555', color: '#fff', fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer' }}
        >
          전체 주문 보기
        </button>
        <button
          onClick={() => router.push('/print')}
          style={{ flex: 1, height: 42, borderRadius: 8, border: '1.5px solid var(--line)', color: 'var(--ink)', fontSize: 13, fontWeight: 600, background: 'white', cursor: 'pointer' }}
        >
          주문서 인쇄
        </button>
      </div>
    </div>
  )
}

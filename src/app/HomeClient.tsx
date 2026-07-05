'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import ChannelBadge from '@/components/ChannelBadge'
import type { Order, SalesByMenu } from '@/types'
import { format } from 'date-fns'

interface Props {
  orders: Order[]
  totalOrders: number
  totalRevenue: number
  today: string
}

// 희망시간 텍스트에서 13시 이전 준비가 필요한 주문인지 판별.
// 숫자만 있으면 배달 업종 특성상 오후로 간주(1~11시 → +12), "이른/빠른/첫"이 있으면 우선 준비, "미표기"는 13시 이후로 취급.
function isBeforeNoon1(desiredTime?: string): boolean {
  const t = (desiredTime || '').trim()
  if (!t || t === '미표기') return false
  if (/이른|빠른|첫/.test(t)) return true
  const m = t.match(/(\d{1,2})/)
  if (!m) return false
  let hour = Number(m[1])
  if (hour >= 1 && hour <= 11) hour += 12
  return hour < 13
}

function aggregateMenu(orders: Order[]): SalesByMenu[] {
  const map: Record<string, { quantity: number; revenue: number }> = {}
  for (const o of orders) {
    for (const it of o.items) {
      if (!map[it.menu_name]) map[it.menu_name] = { quantity: 0, revenue: 0 }
      map[it.menu_name].quantity += it.quantity
      map[it.menu_name].revenue += it.subtotal
    }
  }
  return Object.entries(map)
    .map(([menu_name, v]) => ({ menu_name, ...v }))
    .sort((a, b) => b.quantity - a.quantity)
}

export default function HomeClient({ orders, totalOrders, totalRevenue, today }: Props) {
  const router = useRouter()
  const [syncing, setSyncing] = useState(false)
  const [lastSynced, setLastSynced] = useState<string | null>(null)

  const dateLabel = format(new Date(today + 'T00:00:00'), 'M월 d일')
  const urgentMenu = aggregateMenu(orders.filter(o => isBeforeNoon1(o.desired_time)))
  const normalMenu = aggregateMenu(orders.filter(o => !isBeforeNoon1(o.desired_time)))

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
          <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--ink)' }}>오늘 현황</div>
          <div style={{ fontSize: 14, color: 'var(--soft)', marginTop: 1 }}>{dateLabel}</div>
        </div>
        <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--fill)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🏍️</div>
      </div>

      {/* 요약 카드 */}
      <div style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: 18, display: 'flex', gap: 14, marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>총 주문</div>
          <div style={{ fontSize: 38, fontWeight: 700, color: 'var(--ink)', letterSpacing: -0.5 }}>
            {totalOrders}<span style={{ fontSize: 18, fontWeight: 500, color: 'var(--text-muted)' }}> 건</span>
          </div>
        </div>
        <div style={{ width: 1, background: '#eee' }} />
        <div style={{ flex: 1.4 }}>
          <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>총 매출</div>
          <div style={{ fontSize: 33, fontWeight: 700, color: 'var(--ink)', letterSpacing: -0.5 }}>
            {totalRevenue.toLocaleString()}<span style={{ fontSize: 18, fontWeight: 500, color: 'var(--text-muted)' }}> 원</span>
          </div>
        </div>
      </div>

      {/* 동기화 상태 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, padding: '10px 14px', background: 'var(--fill2)', borderRadius: 10 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: syncing ? '#ff385c' : '#bbb', flexShrink: 0 }} />
        <div style={{ fontSize: 15, color: 'var(--body)', flex: 1 }}>
          밴드 동기화 · {lastSynced ? `${lastSynced} 완료` : '07:00 자동 예정'}
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          style={{ fontSize: 15, color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 999, padding: '4px 12px', background: 'white', cursor: syncing ? 'not-allowed' : 'pointer', flexShrink: 0 }}
        >
          {syncing ? '동기화 중…' : '동기화'}
        </button>
      </div>

      {/* 메뉴별 주문현황 — 13시 이전 준비 / 13시 이후 좌우 2단 */}
      {(urgentMenu.length > 0 || normalMenu.length > 0) && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <div style={{ flex: 1, minWidth: 0, border: '1.5px solid #ffd9df', borderRadius: 10, padding: '10px 10px 4px', background: '#fff8f9' }}>
            <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--rausch)', letterSpacing: '0.04em', fontWeight: 700, marginBottom: 6 }}>
              ⏰ 13시 이전
            </div>
            {urgentMenu.length === 0 ? (
              <div style={{ fontSize: 15, color: 'var(--soft)', padding: '4px 0 10px' }}>없음</div>
            ) : (
              urgentMenu.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 6, padding: '6px 0', borderBottom: i < urgentMenu.length - 1 ? '1px solid #ffe6ea' : 'none', fontSize: 16 }}>
                  <span style={{ color: 'var(--body)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.menu_name}</span>
                  <span style={{ color: 'var(--ink)', fontWeight: 700, flexShrink: 0 }}>{m.quantity}개</span>
                </div>
              ))
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0, border: '1.5px solid var(--line)', borderRadius: 10, padding: '10px 10px 4px' }}>
            <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', letterSpacing: '0.04em', marginBottom: 6 }}>
              13시 이후
            </div>
            {normalMenu.length === 0 ? (
              <div style={{ fontSize: 15, color: 'var(--soft)', padding: '4px 0 10px' }}>없음</div>
            ) : (
              normalMenu.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 6, padding: '6px 0', borderBottom: i < normalMenu.length - 1 ? '1px solid #f0f0f0' : 'none', fontSize: 16 }}>
                  <span style={{ color: 'var(--body)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.menu_name}</span>
                  <span style={{ color: 'var(--ink)', fontWeight: 700, flexShrink: 0 }}>{m.quantity}개</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 최근 주문 */}
      {recent.length > 0 ? (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', letterSpacing: '0.06em', marginBottom: 8 }}>최근 주문 5건</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recent.map(o => (
              <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 16 }}>
                <ChannelBadge channel={o.channel} />
                <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{o.customer_name}</span>
                <span style={{ color: 'var(--text-muted)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {o.items.map(i => `${i.menu_name} ×${i.quantity}`).join(' · ')}
                </span>
                <span style={{ color: 'var(--ink)', flexShrink: 0 }}>{o.total_price.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--soft)', fontSize: 18 }}>
          오늘 동기화된 주문이 없습니다
        </div>
      )}

      {/* CTA 버튼 */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => router.push('/orders')}
          style={{ flex: 1, height: 42, borderRadius: 8, background: 'var(--maroon)', color: '#fff', fontSize: 16, fontWeight: 600, border: 'none', cursor: 'pointer' }}
        >
          전체 주문 보기
        </button>
        <button
          onClick={() => router.push('/print')}
          style={{ flex: 1, height: 42, borderRadius: 8, border: '1.5px solid var(--line)', color: 'var(--ink)', fontSize: 16, fontWeight: 600, background: 'white', cursor: 'pointer' }}
        >
          주문서 인쇄
        </button>
      </div>
    </div>
  )
}

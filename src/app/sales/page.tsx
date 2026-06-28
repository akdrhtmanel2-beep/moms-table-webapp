'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { Sales } from '@/types'
import { format, addDays, subDays, parseISO } from 'date-fns'

export default function SalesPage() {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [sales, setSales] = useState<Sales | null>(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/sales?date=${date}`)
      .then(r => r.json())
      .then(setSales)
      .catch(() => toast.error('매출 데이터를 불러오지 못했습니다'))
      .finally(() => setLoading(false))
  }, [date])

  async function handleExport() {
    setDownloading(true)
    try {
      const res = await fetch(`/api/export?date=${date}`)
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `맘스테이블_${date}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('다운로드에 실패했습니다')
    } finally {
      setDownloading(false)
    }
  }

  const total = sales?.total_revenue ?? 0
  const totalOrders = sales?.total_orders ?? 0
  const avg = totalOrders > 0 ? Math.round(total / totalOrders) : 0
  const byChannel = sales?.by_channel ?? { band: 0, phone: 0, walk_in: 0 }
  const channelTotal = byChannel.band + byChannel.phone + byChannel.walk_in || 1

  const pct = (v: number) => Math.round((v / channelTotal) * 100)

  const dateLabel = format(parseISO(date), 'M/d')

  return (
    <div style={{ padding: '0 18px 24px' }}>
      {/* 헤더 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0 12px' }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>매출 정리</div>
        {/* 날짜 선택 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid var(--line)', borderRadius: 8, padding: '6px 12px', fontSize: 13 }}>
          <button onClick={() => setDate(format(subDays(parseISO(date), 1), 'yyyy-MM-dd'))} style={{ color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>◀</button>
          <span style={{ color: 'var(--ink)' }}>{dateLabel}</span>
          <button onClick={() => setDate(format(addDays(parseISO(date), 1), 'yyyy-MM-dd'))} style={{ color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>▶</button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--soft)' }}>불러오는 중…</div>
      ) : !sales || sales.total_orders === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--soft)', fontSize: 14 }}>
          해당 날짜의 매출 데이터가 없습니다
        </div>
      ) : (
        <>
          {/* 총 매출 카드 */}
          <div style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: 18, marginBottom: 20 }}>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>오늘 총 매출</div>
            <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--ink)', letterSpacing: -0.6, marginTop: 2 }}>
              {total.toLocaleString()}<span style={{ fontSize: 15, fontWeight: 500, color: 'var(--muted)' }}> 원</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--soft)', marginTop: 2 }}>
              {totalOrders}건 · 평균 {avg.toLocaleString()}원
            </div>
          </div>

          {/* 경로별 비중 */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8 }}>주문 경로별 비중</div>
            <div style={{ display: 'flex', height: 14, borderRadius: 999, overflow: 'hidden', marginBottom: 8 }}>
              <div style={{ width: `${pct(byChannel.band)}%`, background: '#cf95a3' }} />
              <div style={{ width: `${pct(byChannel.phone)}%`, background: '#94a9cc' }} />
              <div style={{ width: `${pct(byChannel.walk_in)}%`, background: '#8fb8a0' }} />
            </div>
            <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--body)' }}>
              <span>● 밴드 {pct(byChannel.band)}%</span>
              <span>● 전화 {pct(byChannel.phone)}%</span>
              <span>● 현장 {pct(byChannel.walk_in)}%</span>
            </div>
          </div>

          {/* 메뉴별 판매 */}
          {sales.by_menu.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8 }}>메뉴별 판매</div>
              <div>
                {sales.by_menu.map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: i < sales.by_menu.length - 1 ? '1px solid #f0f0f0' : 'none', fontSize: 13 }}>
                    <span style={{ color: 'var(--body)' }}>{m.menu_name}</span>
                    <span style={{ color: 'var(--muted)' }}>{m.quantity}개</span>
                    <span style={{ color: 'var(--ink)', fontWeight: 600, width: 80, textAlign: 'right' }}>{m.revenue.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 버튼 */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              style={{ flex: 1, height: 44, borderRadius: 8, border: '1.5px solid var(--line)', color: 'var(--ink)', background: 'white', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
            >
              수동 수정
            </button>
            <button
              onClick={handleExport}
              disabled={downloading}
              style={{ flex: 1.4, height: 44, borderRadius: 8, background: '#555', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
            >
              {downloading ? '생성 중…' : '엑셀 다운로드'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

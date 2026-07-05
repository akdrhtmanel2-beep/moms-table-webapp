'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { Sales } from '@/types'
import {
  format, addDays, subDays, parseISO,
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths,
} from 'date-fns'

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

function DateCalendar({
  selected,
  today,
  onSelect,
  onClose,
}: {
  selected: string
  today: string | null
  onSelect: (date: string) => void
  onClose: () => void
}) {
  const [month, setMonth] = useState(() => parseISO(selected))
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month)),
    end: endOfWeek(endOfMonth(month)),
  })

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute', top: '110%', right: 0, zIndex: 100,
        background: '#fff', border: '1px solid var(--line)', borderRadius: 12,
        padding: 14, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', width: 280,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <button onClick={() => setMonth(m => subMonths(m, 1))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, padding: 4 }}>‹</button>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>{format(month, 'yyyy년 M월')}</div>
        <button onClick={() => setMonth(m => addMonths(m, 1))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, padding: 4 }}>›</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 4 }}>
        {WEEKDAY_LABELS.map(w => (
          <div key={w} style={{ textAlign: 'center', fontSize: 11, color: 'var(--soft)', padding: '4px 0' }}>{w}</div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
        {days.map(day => {
          const dayStr = format(day, 'yyyy-MM-dd')
          const inMonth = isSameMonth(day, month)
          const isToday = today !== null && isSameDay(day, parseISO(today))
          const isSelected = isSameDay(day, parseISO(selected))
          return (
            <button
              key={dayStr}
              onClick={() => { onSelect(dayStr); onClose() }}
              style={{
                height: 32, borderRadius: 8, border: isSelected ? '1.5px solid var(--maroon)' : 'none',
                background: isSelected ? 'transparent' : isToday ? '#ffd9e6' : 'transparent',
                color: !inMonth ? 'var(--soft)' : isSelected ? 'var(--maroon)' : 'var(--ink)',
                fontWeight: isSelected || isToday ? 700 : 400,
                fontSize: 13, cursor: 'pointer',
              }}
            >
              {format(day, 'd')}
            </button>
          )
        })}
      </div>
      {today && (
        <button
          onClick={() => { onSelect(today); onClose() }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, width: '100%',
            marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--line2)',
            borderLeft: 'none', borderRight: 'none', borderBottom: 'none',
            background: 'none', cursor: 'pointer',
          }}
        >
          <span
            style={{
              width: 16, height: 16, borderRadius: 4, flexShrink: 0,
              border: isSameDay(parseISO(selected), parseISO(today)) ? 'none' : '1.5px solid var(--line)',
              background: isSameDay(parseISO(selected), parseISO(today)) ? 'var(--maroon)' : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 11, fontWeight: 700,
            }}
          >
            {isSameDay(parseISO(selected), parseISO(today)) ? '✓' : ''}
          </span>
          <span style={{ fontSize: 14, color: 'var(--ink)' }}>오늘</span>
        </button>
      )}
    </div>
  )
}

export default function SalesPage() {
  const [date, setDate] = useState<string | null>(null)
  // 캘린더의 "오늘" 표시는 게시글 기준 날짜가 아니라 실시간 시스템 날짜를 사용
  const realToday = format(new Date(), 'yyyy-MM-dd')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [sales, setSales] = useState<Sales | null>(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    fetch('/api/today').then(r => r.json()).then(d => setDate(d.date))
  }, [])

  useEffect(() => {
    if (!date) return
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

  const dateLabel = date ? format(parseISO(date), 'M/d') : ''

  return (
    <div style={{ padding: '0 18px 24px' }}>
      {/* 헤더 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0 12px' }}>
        <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--ink)' }}>매출 정리</div>
        {/* 날짜 선택 */}
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid var(--line)', borderRadius: 8, padding: '6px 12px', fontSize: 16 }}>
            <button onClick={() => date && setDate(format(subDays(parseISO(date), 1), 'yyyy-MM-dd'))} style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}>◀</button>
            <span onClick={() => setCalendarOpen(v => !v)} style={{ color: 'var(--ink)', cursor: 'pointer' }}>{dateLabel}</span>
            <button onClick={() => date && setDate(format(addDays(parseISO(date), 1), 'yyyy-MM-dd'))} style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}>▶</button>
          </div>
          {calendarOpen && date && (
            <DateCalendar
              selected={date}
              today={realToday}
              onSelect={setDate}
              onClose={() => setCalendarOpen(false)}
            />
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--soft)' }}>불러오는 중…</div>
      ) : !sales || sales.total_orders === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--soft)', fontSize: 18 }}>
          해당 날짜의 매출 데이터가 없습니다
        </div>
      ) : (
        <>
          {/* 총 매출 카드 */}
          <div style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: 18, marginBottom: 20 }}>
            <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>오늘 총 매출</div>
            <div style={{ fontSize: 43, fontWeight: 700, color: 'var(--ink)', letterSpacing: -0.6, marginTop: 2 }}>
              {total.toLocaleString()}<span style={{ fontSize: 19, fontWeight: 500, color: 'var(--text-muted)' }}> 원</span>
            </div>
            <div style={{ fontSize: 15, color: 'var(--soft)', marginTop: 2 }}>
              {totalOrders}건 · 평균 {avg.toLocaleString()}원
            </div>
          </div>

          {/* 경로별 비중 */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8 }}>주문 경로별 비중</div>
            <div style={{ display: 'flex', height: 14, borderRadius: 999, overflow: 'hidden', marginBottom: 8 }}>
              <div style={{ width: `${pct(byChannel.band)}%`, background: '#cf95a3' }} />
              <div style={{ width: `${pct(byChannel.phone)}%`, background: '#94a9cc' }} />
              <div style={{ width: `${pct(byChannel.walk_in)}%`, background: '#8fb8a0' }} />
            </div>
            <div style={{ display: 'flex', gap: 14, fontSize: 14, color: 'var(--body)' }}>
              <span>● 밴드 {pct(byChannel.band)}%</span>
              <span>● 전화 {pct(byChannel.phone)}%</span>
              <span>● 현장 {pct(byChannel.walk_in)}%</span>
            </div>
          </div>

          {/* 메뉴별 판매 */}
          {sales.by_menu.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8 }}>메뉴별 판매</div>
              <div>
                {sales.by_menu.map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: i < sales.by_menu.length - 1 ? '1px solid #f0f0f0' : 'none', fontSize: 16 }}>
                    <span style={{ color: 'var(--body)' }}>{m.menu_name}</span>
                    <span style={{ color: 'var(--text-muted)' }}>{m.quantity}개</span>
                    <span style={{ color: 'var(--ink)', fontWeight: 600, width: 80, textAlign: 'right' }}>{m.revenue.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 버튼 */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              style={{ flex: 1, height: 44, borderRadius: 8, border: '1.5px solid var(--line)', color: 'var(--ink)', background: 'white', cursor: 'pointer', fontSize: 16, fontWeight: 600 }}
            >
              수동 수정
            </button>
            <button
              onClick={handleExport}
              disabled={downloading}
              style={{ flex: 1.4, height: 44, borderRadius: 8, background: 'var(--maroon)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 16, fontWeight: 600 }}
            >
              {downloading ? '생성 중…' : '엑셀 다운로드'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

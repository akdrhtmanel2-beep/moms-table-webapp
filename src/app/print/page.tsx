'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Order } from '@/types'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

const cell: React.CSSProperties = { border: '1px solid #333', padding: '4px 7px' }

// A4(210×297mm), 인쇄 여백 10mm 기준 — 실측 슬립 높이로 페이지당 건수 계산
const MM_TO_PX = 96 / 25.4
const A4_WIDTH_PX = 210 * MM_TO_PX
const A4_HEIGHT_PX = 297 * MM_TO_PX
const PAGE_PADDING_PX = 10 * MM_TO_PX
const PAGE_USABLE_HEIGHT_PX = A4_HEIGHT_PX - PAGE_PADDING_PX * 2
const SLIP_GRID_GAP_PX = 0 // 슬립끼리 간격 없이 붙여서 절취선을 공유(가위질 최소화)

function OrderSlip({ order }: { order: Order }) {
  return (
    <div style={{ padding: '8px 10px', boxSizing: 'border-box', height: '100%' }}>
      {/* 제목 영역 — 왼쪽: 주문자/배달방식/희망시간, 오른쪽: 배달 날짜(요일) */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, padding: '2px 1px 5px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 19, fontWeight: 700 }}>{order.customer_name}</span>
          <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            ({[order.delivery_type ?? '미표기', order.desired_time || null].filter(Boolean).join(' / ')})
          </span>
        </div>
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--maroon)' }}>
          {format(new Date(order.date + 'T00:00:00'), 'M/d(EEEEE)', { locale: ko })}
        </span>
      </div>

      {/* 메뉴/수량/금액/확인란 표 */}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, tableLayout: 'fixed' }}>
        <colgroup>
          <col />
          <col style={{ width: '14%' }} />
          <col style={{ width: '24%' }} />
          <col style={{ width: '20%' }} />
        </colgroup>
        <thead>
          <tr>
            <th style={{ ...cell, background: '#eee' }}>메뉴</th>
            <th style={{ ...cell, background: '#eee' }}>수량</th>
            <th style={{ ...cell, background: '#eee' }}>금액</th>
            <th style={{ ...cell, background: '#eee' }}>확인란</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((it, idx) => (
            <tr key={idx}>
              <td style={cell}>{it.menu_name}</td>
              <td style={{ ...cell, textAlign: 'center' }}>{it.quantity}</td>
              <td style={{ ...cell, textAlign: 'right' }}>{it.subtotal.toLocaleString()}</td>
              <td style={cell}></td>
            </tr>
          ))}
          <tr>
            <td colSpan={2} style={{ ...cell, fontWeight: 700, textAlign: 'right' }}>합계</td>
            <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{order.total_price.toLocaleString()}</td>
            <td style={cell}></td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function OrderSlips({
  orders,
  slipRefs,
  indexOffset = 0,
}: {
  orders: Order[]
  slipRefs?: React.MutableRefObject<(HTMLDivElement | null)[]>
  indexOffset?: number
}) {
  const totalRows = Math.ceil(orders.length / 2)
  return (
    <div className="slip-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)' }}>
      {orders.map((o, i) => {
        const isLeftCol = i % 2 === 0
        const isLastRow = Math.floor(i / 2) === totalRows - 1
        return (
          <div
            key={o.id}
            className="slip"
            ref={slipRefs ? (el => { slipRefs.current[indexOffset + i] = el }) : undefined}
            style={{
              borderRight: isLeftCol ? '1px dashed #999' : 'none',
              borderBottom: !isLastRow ? '1px dashed #999' : 'none',
            }}
          >
            <OrderSlip order={o} />
          </div>
        )
      })}
    </div>
  )
}

export default function PrintPage() {
  const router = useRouter()
  const [today, setToday] = useState<string | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const measureRefs = useRef<(HTMLDivElement | null)[]>([])
  const [pageStarts, setPageStarts] = useState<number[]>([])
  const [pageCounts, setPageCounts] = useState<number[]>([])
  const previewWrapRef = useRef<HTMLDivElement>(null)
  const [previewWidth, setPreviewWidth] = useState(0)

  useEffect(() => {
    fetch('/api/today').then(r => r.json()).then(d => setToday(d.date))
  }, [])

  useEffect(() => {
    if (!today) return
    fetch(`/api/orders?date=${today}`)
      .then(r => r.json())
      .then(setOrders)
      .finally(() => setLoading(false))
  }, [today])

  // 미리보기 폭 실시간 관찰 → A4 실제 크기(210mm) 대비 축소 비율 계산
  // (미리보기 div는 orders가 로드된 후에야 DOM에 나타나므로 orders를 의존성에 포함)
  useEffect(() => {
    const el = previewWrapRef.current
    if (!el) return
    const update = () => setPreviewWidth(el.clientWidth)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [orders])

  // 실측 슬립 높이(210mm 폭 기준, 화면 밖에 렌더)로 A4 한 장당 몇 건이 들어가는지 계산
  useEffect(() => {
    if (orders.length === 0) {
      setPageStarts([])
      setPageCounts([])
      return
    }
    const raf = requestAnimationFrame(() => {
      const starts: number[] = [0]
      const counts: number[] = []
      let usedHeight = 0
      let countInPage = 0

      for (let i = 0; i < orders.length; i += 2) {
        const h1 = measureRefs.current[i]?.offsetHeight ?? 0
        const h2 = measureRefs.current[i + 1]?.offsetHeight ?? 0
        const rowHeight = Math.max(h1, h2)
        const addHeight = rowHeight + (countInPage > 0 ? SLIP_GRID_GAP_PX : 0)

        if (countInPage > 0 && usedHeight + addHeight > PAGE_USABLE_HEIGHT_PX) {
          counts.push(countInPage)
          starts.push(i)
          usedHeight = rowHeight
          countInPage = h2 ? 2 : 1
        } else {
          usedHeight += addHeight
          countInPage += h2 ? 2 : 1
        }
      }
      counts.push(countInPage)

      setPageStarts(starts)
      setPageCounts(counts)
    })
    return () => cancelAnimationFrame(raf)
  }, [orders])

  const starts = pageStarts.length > 0 ? pageStarts : [0]
  const pageGroups: Order[][] = orders.length === 0
    ? []
    : starts.map((start, idx) => orders.slice(start, starts[idx + 1] ?? orders.length))

  // 카드 비율은 항상 3열 기준으로 고정 — 페이지가 3장 미만이면 빈 칸으로 채우고,
  // 3장을 넘으면 가로 스크롤로 나머지 페이지를 확인
  const PREVIEW_GAP_PX = 10
  const PREVIEW_FIXED_COLUMNS = 3
  const previewCardWidth = previewWidth > 0
    ? (previewWidth - PREVIEW_GAP_PX * (PREVIEW_FIXED_COLUMNS - 1)) / PREVIEW_FIXED_COLUMNS
    : 0
  const previewScale = previewCardWidth > 0 ? previewCardWidth / A4_WIDTH_PX : 0
  const previewBlankSlots = Math.max(0, PREVIEW_FIXED_COLUMNS - pageGroups.length)

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { padding-bottom: 0 !important; background: white !important; }
          nav.bottom-nav { display: none !important; }
          .app-shell aside { display: none !important; }
          .app-shell { display: block !important; }
          .app-main { max-width: none !important; margin: 0 !important; }
          .print-area {
            display: block !important;
            position: static !important;
            width: 210mm !important;
            max-width: none !important;
            padding: 10mm !important;
            margin: 0 !important;
          }
          .slip { page-break-inside: avoid; }
        }
      `}</style>

      {/* 헤더 — 인쇄 시 숨김 */}
      <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => router.back()} style={{ fontSize: 23, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>←</button>
          <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--ink)' }}>주문서 인쇄</div>
        </div>
        <button
          onClick={() => window.print()}
          style={{ fontSize: 15, color: '#fff', background: 'var(--maroon)', borderRadius: 8, padding: '7px 16px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
        >
          인쇄
        </button>
      </div>

      {/* A4 프리뷰 + 실제 인쇄 영역 */}
      <div style={{ padding: '0 18px 24px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--soft)' }}>불러오는 중…</div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ fontSize: 18, color: 'var(--soft)', marginBottom: 12 }}>오늘 주문이 없습니다</div>
            <button onClick={() => router.push('/orders')} style={{ fontSize: 16, color: 'var(--rausch)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
              주문 관리로 이동
            </button>
          </div>
        ) : (
          <>
            {/* 화면용 프리뷰 — 한글/워드 인쇄 미리보기처럼 페이지별 A4 카드로 표시 */}
            <div className="no-print" style={{ background: 'var(--fill2)', borderRadius: 12, padding: 14, marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8 }}>
                A4 미리보기 · 슬립 {orders.length}개
                {pageCounts.length > 0 && (
                  <> · 총 {pageCounts.length}페이지 ({pageCounts.map(c => `${c}건`).join(' + ')})</>
                )}
              </div>
              <div
                ref={previewWrapRef}
                style={{ display: 'flex', gap: PREVIEW_GAP_PX, overflowX: 'auto', paddingBottom: pageGroups.length > PREVIEW_FIXED_COLUMNS ? 6 : 0 }}
              >
                {pageGroups.map((pageOrders, pageIdx) => (
                  <div key={pageIdx} style={{ width: previewCardWidth || undefined, flex: previewCardWidth > 0 ? `0 0 ${previewCardWidth}px` : '1 0 0', minWidth: 0 }}>
                    <div style={{ fontSize: 12, color: 'var(--soft)', marginBottom: 6, textAlign: 'center' }}>
                      {pageIdx + 1} / {pageGroups.length} 페이지 · {pageOrders.length}건
                    </div>
                    <div
                      style={{
                        width: '100%',
                        height: previewScale > 0 ? A4_HEIGHT_PX * previewScale : undefined,
                        aspectRatio: previewScale > 0 ? undefined : '210 / 297',
                        background: '#fff',
                        border: '1px solid var(--line)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                        overflow: 'hidden',
                        position: 'relative',
                      }}
                    >
                      {previewScale > 0 && (
                        <div
                          style={{
                            width: A4_WIDTH_PX,
                            height: A4_HEIGHT_PX,
                            padding: PAGE_PADDING_PX,
                            boxSizing: 'border-box',
                            transform: `scale(${previewScale})`,
                            transformOrigin: 'top left',
                          }}
                        >
                          <OrderSlips orders={pageOrders} />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {Array.from({ length: previewBlankSlots }).map((_, blankIdx) => (
                  <div
                    key={`blank-${blankIdx}`}
                    style={{ width: previewCardWidth || undefined, flex: previewCardWidth > 0 ? `0 0 ${previewCardWidth}px` : '1 0 0', minWidth: 0 }}
                  >
                    <div style={{ fontSize: 12, color: 'var(--soft)', marginBottom: 6, textAlign: 'center' }}>&nbsp;</div>
                    <div
                      style={{
                        width: '100%',
                        height: previewScale > 0 ? A4_HEIGHT_PX * previewScale : undefined,
                        aspectRatio: previewScale > 0 ? undefined : '210 / 297',
                        background: 'var(--fill2)',
                        border: '1px dashed var(--line)',
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 페이지 수 계산용 실측 렌더 (실제 인쇄 폭 210mm 기준, 화면 밖에 위치) */}
            <div style={{ position: 'fixed', top: 0, left: '-99999px', width: '210mm', padding: '10mm', boxSizing: 'border-box' }}>
              <OrderSlips orders={orders} slipRefs={measureRefs} />
            </div>

            {/* 실제 인쇄 영역 (화면에선 숨김, @media print에서 표시) */}
            <div className="print-area" style={{ display: 'none', position: 'absolute', top: 0, left: 0 }}>
              <OrderSlips orders={orders} />
            </div>
          </>
        )}
      </div>
    </>
  )
}

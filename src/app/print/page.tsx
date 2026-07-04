'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Order } from '@/types'
import { format } from 'date-fns'

const cell: React.CSSProperties = { border: '1px solid #333', padding: '4px 7px' }

function OrderSlip({ order }: { order: Order }) {
  return (
    <div className="slip">
      {/* 제목 영역 — 주문자 / 배달방식 / 희망시간 */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, padding: '4px 2px 6px' }}>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{order.customer_name}</span>
        <span style={{ fontSize: 12, color: '#444' }}>{order.delivery_type ?? '미표기'}</span>
        <span style={{ fontSize: 12, color: '#444' }}>{order.desired_time || ''}</span>
      </div>

      {/* 메뉴/수량/금액/확인란 표 */}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, tableLayout: 'fixed' }}>
        <colgroup>
          <col />
          <col style={{ width: '15%' }} />
          <col style={{ width: '22%' }} />
          <col style={{ width: '18%' }} />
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

function OrderSlips({ orders }: { orders: Order[] }) {
  return (
    <>
      {orders.map((o, idx) => (
        <div key={o.id}>
          <OrderSlip order={o} />
          {idx < orders.length - 1 && (
            <div style={{ borderTop: '1px dashed #aaa', position: 'relative', margin: '6px 0 14px' }}>
              <span style={{ position: 'absolute', top: -7, left: '50%', transform: 'translateX(-50%)', background: '#fff', padding: '0 6px', fontSize: 8, color: '#aaa', fontFamily: 'monospace' }}>
                ✂ 절취선
              </span>
            </div>
          )}
        </div>
      ))}
    </>
  )
}

export default function PrintPage() {
  const router = useRouter()
  const today = format(new Date(), 'yyyy-MM-dd')
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/orders?date=${today}`)
      .then(r => r.json())
      .then(setOrders)
      .finally(() => setLoading(false))
  }, [today])

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { padding-bottom: 0 !important; background: white !important; }
          nav.bottom-nav { display: none !important; }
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
          <button onClick={() => router.back()} style={{ fontSize: 18, color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>←</button>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>주문서 인쇄</div>
        </div>
        <button
          onClick={() => window.print()}
          style={{ fontSize: 12, color: '#fff', background: '#555', borderRadius: 8, padding: '7px 16px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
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
            <div style={{ fontSize: 14, color: 'var(--soft)', marginBottom: 12 }}>오늘 주문이 없습니다</div>
            <button onClick={() => router.push('/orders')} style={{ fontSize: 13, color: 'var(--rausch)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
              주문 관리로 이동
            </button>
          </div>
        ) : (
          <>
            {/* 화면용 프리뷰 */}
            <div className="no-print" style={{ background: 'var(--fill2)', borderRadius: 12, padding: 14, marginBottom: 16 }}>
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8 }}>
                A4 미리보기 · 슬립 {orders.length}개
              </div>
              <div style={{ background: '#fff', border: '1px solid var(--line)', padding: 12, maxHeight: 480, overflow: 'hidden' }}>
                <OrderSlips orders={orders} />
              </div>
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

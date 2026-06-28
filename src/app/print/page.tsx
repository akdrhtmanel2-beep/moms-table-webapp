'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Order } from '@/types'
import { format } from 'date-fns'

export default function PrintPage() {
  const router = useRouter()
  const today = format(new Date(), 'yyyy-MM-dd')
  const dateLabel = format(new Date(today + 'T00:00:00'), 'M/d')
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
            padding: 8mm !important;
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
            {/* 화면용 A4 프리뷰 */}
            <div className="no-print" style={{ background: 'var(--fill2)', borderRadius: 12, padding: 14, marginBottom: 16 }}>
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8 }}>
                A4 미리보기 · 슬립 {orders.length}개
              </div>
              <div style={{ background: '#fff', border: '1px solid var(--line)', padding: 12, maxHeight: 420, overflow: 'hidden' }}>
                {orders.map((o, idx) => (
                  <div key={o.id}>
                    <div style={{ paddingBottom: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>{o.customer_name}</div>
                        <div style={{ fontSize: 9, color: 'var(--soft)' }}>{dateLabel}</div>
                      </div>
                      <div style={{ fontSize: 9, color: 'var(--body)', marginTop: 3, lineHeight: 1.6 }}>
                        {o.items.map((i, ii) => (
                          <span key={ii}>{i.menu_name} ×{i.quantity} · {i.subtotal.toLocaleString()}{ii < o.items.length - 1 ? <br /> : ''}</span>
                        ))}
                        {o.memo && <><br /><span style={{ color: 'var(--soft)' }}>메모: {o.memo}</span></>}
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--ink)', textAlign: 'right', marginTop: 2 }}>
                        합계 {o.total_price.toLocaleString()}원
                      </div>
                    </div>
                    {idx < orders.length - 1 && (
                      <div style={{ borderTop: '1px dashed #aaa', position: 'relative', margin: '2px 0 10px' }}>
                        <span style={{ position: 'absolute', top: -7, left: '50%', transform: 'translateX(-50%)', background: '#fff', padding: '0 6px', fontSize: 8, color: '#aaa', fontFamily: 'monospace' }}>
                          ✂ 절취선
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 실제 인쇄 영역 (화면에선 숨김, @media print에서 표시) */}
            <div className="print-area" style={{ display: 'none', position: 'absolute', top: 0, left: 0 }}>
              {orders.map((o, idx) => (
                <div key={o.id} className="slip">
                  <div style={{ padding: '8px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>{o.customer_name}</div>
                      <div style={{ fontSize: 10, color: '#666' }}>{dateLabel}</div>
                    </div>
                    <div style={{ fontSize: 11, color: '#444', marginTop: 4, lineHeight: 1.7 }}>
                      {o.items.map((i, ii) => (
                        <div key={ii}>{i.menu_name} ×{i.quantity} — {i.subtotal.toLocaleString()}원</div>
                      ))}
                      {o.memo && <div style={{ color: '#888', marginTop: 2 }}>메모: {o.memo}</div>}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, textAlign: 'right', marginTop: 4 }}>
                      합계 {o.total_price.toLocaleString()}원
                    </div>
                  </div>
                  {idx < orders.length - 1 && (
                    <div style={{ borderTop: '1px dashed #aaa', position: 'relative', margin: '4px 0 8px' }}>
                      <span style={{ position: 'absolute', top: -7, left: '50%', transform: 'translateX(-50%)', background: 'white', padding: '0 6px', fontSize: 8, color: '#aaa', fontFamily: 'monospace' }}>
                        ✂ 절취선
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}

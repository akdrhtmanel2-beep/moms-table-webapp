'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import ChannelBadge from '@/components/ChannelBadge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import type { Order } from '@/types'
import { format } from 'date-fns'

export default function OrdersPage() {
  const router = useRouter()
  const [today, setToday] = useState<string | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    fetch('/api/today').then(r => r.json()).then(d => setToday(d.date))
  }, [])

  useEffect(() => {
    if (!today) return
    fetch(`/api/orders?date=${today}`)
      .then(r => r.json())
      .then(setOrders)
      .catch(() => toast.error('주문을 불러오지 못했습니다'))
      .finally(() => setLoading(false))
  }, [today])

  const total = orders.reduce((s, o) => s + o.total_price, 0)
  const displayed = expanded ? orders : orders.slice(0, 4)
  const hidden = orders.length - 4

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/orders/${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      setOrders(prev => prev.filter(o => o.id !== deleteTarget.id))
      toast.success('주문이 삭제되었습니다')
    } catch {
      toast.error('삭제에 실패했습니다')
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  return (
    <div style={{ padding: '0 18px 24px' }}>
      {/* 헤더 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0 12px' }}>
        <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--ink)' }}>주문 관리</div>
        <button
          onClick={() => router.push('/orders/new')}
          style={{ fontSize: 15, color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 999, padding: '5px 14px', fontWeight: 600, background: 'white', cursor: 'pointer' }}
        >
          + 주문 추가
        </button>
      </div>

      {/* 합계 바 */}
      <div style={{ margin: '0 0 14px', padding: '12px 16px', background: 'var(--fill2)', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 15, color: 'var(--text-muted)' }}>전체 합계 · {orders.length}건</div>
        <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--ink)' }}>{total.toLocaleString()}원</div>
      </div>

      {/* 주문 목록 */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--soft)' }}>불러오는 중…</div>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div style={{ fontSize: 18, color: 'var(--soft)', marginBottom: 12 }}>오늘 주문이 없습니다</div>
          <button
            onClick={() => router.push('/orders/new')}
            style={{ fontSize: 16, color: 'var(--rausch)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
          >
            주문 추가하기
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {displayed.map(o => (
            <div
              key={o.id}
              style={{ border: '1px solid #e6e6e6', borderRadius: 12, padding: '12px 14px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <ChannelBadge channel={o.channel} />
                <span style={{ fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>{o.customer_name}</span>
                <span style={{ marginLeft: 'auto', fontSize: 14, color: 'var(--soft)' }}>
                  {o.created_at ? format(new Date(o.created_at), 'HH:mm') : ''}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 16, color: 'var(--body)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>
                  {o.items.map(i => `${i.menu_name} ×${i.quantity}`).join(' · ')}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span style={{ fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>{o.total_price.toLocaleString()}</span>
                  <button
                    onClick={() => setDeleteTarget(o)}
                    style={{ fontSize: 14, color: 'var(--soft)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}
                  >
                    삭제
                  </button>
                </div>
              </div>
              {o.memo && (
                <div style={{ fontSize: 14, color: 'var(--soft)', marginTop: 6 }}>📝 {o.memo}</div>
              )}
            </div>
          ))}

          {!expanded && hidden > 0 && (
            <div style={{ textAlign: 'center', marginTop: 4 }}>
              <button
                onClick={() => setExpanded(true)}
                style={{ fontSize: 16, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
              >
                + {hidden}건 더 보기
              </button>
            </div>
          )}
        </div>
      )}

      {/* 인쇄 이동 */}
      {orders.length > 0 && (
        <button
          onClick={() => router.push('/print')}
          style={{ width: '100%', marginTop: 16, height: 44, borderRadius: 8, background: 'var(--maroon)', color: '#fff', fontSize: 16, fontWeight: 600, border: 'none', cursor: 'pointer' }}
        >
          주문서 인쇄
        </button>
      )}

      {/* 삭제 확인 다이얼로그 */}
      <Dialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>주문 삭제</DialogTitle>
          </DialogHeader>
          <p style={{ fontSize: 18, color: 'var(--body)' }}>
            <b>{deleteTarget?.customer_name}</b>님의 주문을 삭제하시겠습니까?
            <br />
            <span style={{ color: 'var(--rausch)', fontSize: 15 }}>삭제 후 복구할 수 없습니다.</span>
          </p>
          <DialogFooter>
            <button
              onClick={() => setDeleteTarget(null)}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--line)', background: 'white', cursor: 'pointer', fontSize: 18 }}
            >
              취소
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              style={{ padding: '8px 16px', borderRadius: 8, background: 'var(--rausch)', color: 'white', border: 'none', cursor: 'pointer', fontSize: 18, fontWeight: 600 }}
            >
              {deleting ? '삭제 중…' : '삭제'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

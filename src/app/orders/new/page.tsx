'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import type { Menu, Channel, DeliveryType, OrderItem } from '@/types'

interface ItemRow {
  menu_id: string
  menu_name: string
  price: number
  quantity: number
}

export default function NewOrderPage() {
  const router = useRouter()
  const [today, setToday] = useState<string | null>(null)
  const [menus, setMenus] = useState<Menu[]>([])
  const [customerName, setCustomerName] = useState('')
  const [channel, setChannel] = useState<Channel>('phone')
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('미표기')
  const [desiredTime, setDesiredTime] = useState('')
  const [items, setItems] = useState<ItemRow[]>([{ menu_id: '', menu_name: '', price: 0, quantity: 1 }])
  const [memo, setMemo] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/today').then(r => r.json()).then(d => setToday(d.date))
  }, [])

  useEffect(() => {
    if (!today) return
    fetch(`/api/menus?date=${today}`)
      .then(r => r.json())
      .then(setMenus)
      .catch(() => toast.error('메뉴를 불러오지 못했습니다'))
  }, [today])

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0)

  function setItem(index: number, field: keyof ItemRow, value: string | number) {
    setItems(prev => prev.map((it, i) => {
      if (i !== index) return it
      if (field === 'menu_id') {
        const m = menus.find(m => m.id === value)
        return m ? { ...it, menu_id: m.id, menu_name: m.name, price: m.price } : it
      }
      return { ...it, [field]: value }
    }))
  }

  function addItem() {
    setItems(prev => [...prev, { menu_id: '', menu_name: '', price: 0, quantity: 1 }])
  }

  function removeItem(index: number) {
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  async function handleSave() {
    if (!customerName.trim()) { toast.error('고객명을 입력해주세요'); return }
    const validItems = items.filter(i => i.menu_id)
    if (validItems.length === 0) { toast.error('메뉴를 선택해주세요'); return }

    setSaving(true)
    try {
      const orderItems: OrderItem[] = validItems.map(i => ({
        menu_id: i.menu_id,
        menu_name: i.menu_name,
        price: i.price,
        quantity: i.quantity,
        subtotal: i.price * i.quantity,
      }))

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName.trim(), channel,
          delivery_type: deliveryType, desired_time: desiredTime.trim() || undefined,
          items: orderItems, memo: memo.trim() || undefined,
        }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      toast.success('주문이 저장되었습니다')
      router.push('/orders')
    } catch (e) {
      toast.error(`저장 실패: ${e}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ padding: '0 18px 24px' }}>
      {/* 헤더 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0 16px' }}>
        <button onClick={() => router.back()} style={{ fontSize: 23, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>←</button>
        <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--ink)' }}>주문 입력</div>
      </div>

      {/* 고객명 */}
      <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 6 }}>고객명 *</div>
      <input
        value={customerName}
        onChange={e => setCustomerName(e.target.value)}
        placeholder="고객 이름 입력"
        style={{ width: '100%', height: 48, border: '1.5px solid var(--line)', borderRadius: 8, padding: '0 14px', fontSize: 18, color: 'var(--ink)', outline: 'none', marginBottom: 16, fontFamily: 'Pretendard, sans-serif' }}
      />

      {/* 주문 경로 */}
      <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 6 }}>주문 경로 *</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {(['phone', 'walk_in'] as Channel[]).map(ch => (
          <button
            key={ch}
            onClick={() => setChannel(ch)}
            style={{ flex: 1, height: 42, borderRadius: 8, border: `1.5px solid ${channel === ch ? 'var(--maroon)' : 'var(--line)'}`, fontWeight: channel === ch ? 600 : 400, color: channel === ch ? 'var(--ink)' : 'var(--text-muted)', background: 'white', cursor: 'pointer', fontSize: 16 }}
          >
            {ch === 'phone' ? '전화' : '현장'}
          </button>
        ))}
      </div>

      {/* 배달/픽업 */}
      <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 6 }}>배달/픽업</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {(['배달', '픽업', '미표기'] as DeliveryType[]).map(dt => (
          <button
            key={dt}
            onClick={() => setDeliveryType(dt)}
            style={{ flex: 1, height: 42, borderRadius: 8, border: `1.5px solid ${deliveryType === dt ? 'var(--maroon)' : 'var(--line)'}`, fontWeight: deliveryType === dt ? 600 : 400, color: deliveryType === dt ? 'var(--ink)' : 'var(--text-muted)', background: 'white', cursor: 'pointer', fontSize: 16 }}
          >
            {dt}
          </button>
        ))}
      </div>

      {/* 희망시간 */}
      <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 6 }}>희망시간 (선택)</div>
      <input
        value={desiredTime}
        onChange={e => setDesiredTime(e.target.value)}
        placeholder="예: 5시, 가장 빠른 시간"
        style={{ width: '100%', height: 48, border: '1.5px solid var(--line)', borderRadius: 8, padding: '0 14px', fontSize: 18, color: 'var(--ink)', outline: 'none', marginBottom: 16, fontFamily: 'Pretendard, sans-serif' }}
      />

      {/* 메뉴 선택 */}
      <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 6 }}>메뉴 선택 + 수량 *</div>
      {menus.length === 0 ? (
        <div style={{ padding: '12px 14px', background: 'var(--fill2)', borderRadius: 8, fontSize: 16, color: 'var(--soft)', marginBottom: 8 }}>
          오늘의 메뉴가 아직 동기화되지 않았습니다
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
          {items.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <select
                value={item.menu_id}
                onChange={e => setItem(idx, 'menu_id', e.target.value)}
                style={{ flex: 1, height: 44, border: '1.5px solid var(--line)', borderRadius: 8, padding: '0 12px', fontSize: 16, color: item.menu_id ? 'var(--ink)' : 'var(--soft)', background: 'white', fontFamily: 'Pretendard, sans-serif' }}
              >
                <option value="">메뉴 선택</option>
                {menus.map(m => (
                  <option key={m.id} value={m.id}>{m.name} · {m.price.toLocaleString()}</option>
                ))}
              </select>
              {/* 수량 stepper */}
              <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--line)', borderRadius: 8, height: 44 }}>
                <button onClick={() => setItem(idx, 'quantity', Math.max(1, item.quantity - 1))} style={{ width: 34, textAlign: 'center', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>−</button>
                <span style={{ width: 28, textAlign: 'center', fontSize: 18, fontWeight: 600 }}>{item.quantity}</span>
                <button onClick={() => setItem(idx, 'quantity', item.quantity + 1)} style={{ width: 34, textAlign: 'center', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>+</button>
              </div>
              {items.length > 1 && (
                <button onClick={() => removeItem(idx)} style={{ fontSize: 18, color: 'var(--soft)', background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px' }}>✕</button>
              )}
            </div>
          ))}
        </div>
      )}
      <button
        onClick={addItem}
        style={{ width: '100%', height: 42, border: '1.5px dashed var(--line)', borderRadius: 8, color: 'var(--text-muted)', background: 'none', cursor: 'pointer', fontSize: 16, marginBottom: 16 }}
      >
        + 메뉴 추가
      </button>

      {/* 메모 */}
      <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 6 }}>메모 (선택)</div>
      <textarea
        value={memo}
        onChange={e => setMemo(e.target.value)}
        placeholder="특이사항 입력…"
        rows={2}
        style={{ width: '100%', border: '1.5px solid var(--line)', borderRadius: 8, padding: '10px 14px', fontSize: 16, color: 'var(--ink)', resize: 'none', fontFamily: 'Pretendard, sans-serif', outline: 'none', marginBottom: 16 }}
      />

      {/* 합계 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid #eee', marginBottom: 14 }}>
        <span style={{ fontSize: 16, color: 'var(--text-muted)' }}>합계</span>
        <span style={{ fontSize: 25, fontWeight: 700, color: 'var(--ink)' }}>{total.toLocaleString()}원</span>
      </div>

      {/* 버튼 */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => router.back()}
          style={{ flex: 1, height: 46, borderRadius: 8, border: '1.5px solid var(--line)', color: 'var(--ink)', background: 'white', cursor: 'pointer', fontSize: 18, fontWeight: 600 }}
        >
          취소
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{ flex: 1.6, height: 46, borderRadius: 8, background: 'var(--maroon)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 18, fontWeight: 600 }}
        >
          {saving ? '저장 중…' : '저장'}
        </button>
      </div>
    </div>
  )
}

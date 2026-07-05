'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { AppSettings } from '@/types'

export default function SettingsPage() {
  const [form, setForm] = useState<AppSettings>({
    band_access_token: '',
    band_post_url: '',
    email_recipients: [],
    auto_send_time: '07:00',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(setForm)
      .finally(() => setLoading(false))
  }, [])

  async function handleSave() {
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error()
      toast.success('설정이 저장되었습니다')
    } catch {
      toast.error('저장에 실패했습니다')
    } finally {
      setSaving(false)
    }
  }

  const needsSetup = !form.band_access_token || !form.band_post_url

  return (
    <div style={{ padding: '0 18px 24px' }}>
      {/* 헤더 */}
      <div style={{ padding: '14px 0 6px' }}>
        <div style={{ fontSize: 23, fontWeight: 700, color: 'var(--ink)' }}>설정</div>
        <div style={{ fontSize: 14, color: 'var(--soft)', marginTop: 1 }}>관리자 (지원)</div>
      </div>

      {/* 미설정 경고 */}
      {!loading && needsSetup && (
        <div style={{ background: '#fff8e1', borderRadius: 10, padding: '12px 14px', marginBottom: 16, fontSize: 16, color: '#b45309' }}>
          ⚠️ 밴드 연동 설정이 필요합니다
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--soft)' }}>불러오는 중…</div>
      ) : (
        <>
          {/* 밴드 연동 */}
          <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8, marginTop: 8 }}>밴드 연동</div>

          <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 4 }}>밴드 API 토큰 *</div>
          <input
            type="password"
            value={form.band_access_token}
            onChange={e => setForm(p => ({ ...p, band_access_token: e.target.value }))}
            placeholder="발급된 액세스 토큰"
            style={{ width: '100%', height: 48, border: '1.5px solid var(--line)', borderRadius: 8, padding: '0 14px', fontSize: 18, marginBottom: 12, fontFamily: 'Pretendard, sans-serif', outline: 'none' }}
          />

          <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 4 }}>밴드 게시글 URL *</div>
          <input
            type="url"
            value={form.band_post_url}
            onChange={e => setForm(p => ({ ...p, band_post_url: e.target.value }))}
            placeholder="band.us/band/…"
            style={{ width: '100%', height: 48, border: '1.5px solid var(--line)', borderRadius: 8, padding: '0 14px', fontSize: 16, marginBottom: 20, fontFamily: 'Pretendard, sans-serif', outline: 'none', color: 'var(--ink)' }}
          />

          {/* 이메일 알림 */}
          <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 8 }}>아침 알림 이메일</div>

          <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 4 }}>이메일 수신자 *</div>
          <input
            type="email"
            value={form.email_recipients[0] ?? ''}
            onChange={e => setForm(p => ({ ...p, email_recipients: [e.target.value] }))}
            placeholder="example@gmail.com"
            style={{ width: '100%', height: 48, border: '1.5px solid var(--line)', borderRadius: 8, padding: '0 14px', fontSize: 16, marginBottom: 12, fontFamily: 'Pretendard, sans-serif', outline: 'none', color: 'var(--ink)' }}
          />

          <div style={{ fontSize: 13, fontFamily: 'monospace', color: 'var(--soft)', marginBottom: 4 }}>자동 발송 시간 *</div>
          <input
            type="time"
            value={form.auto_send_time}
            onChange={e => setForm(p => ({ ...p, auto_send_time: e.target.value }))}
            style={{ width: '100%', height: 48, border: '1.5px solid var(--line)', borderRadius: 8, padding: '0 14px', fontSize: 18, marginBottom: 22, fontFamily: 'Pretendard, sans-serif', outline: 'none', color: 'var(--ink)' }}
          />

          <button
            onClick={handleSave}
            disabled={saving}
            style={{ width: '100%', height: 48, borderRadius: 8, background: 'var(--maroon)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 18, fontWeight: 600 }}
          >
            {saving ? '저장 중…' : '저장'}
          </button>
        </>
      )}
    </div>
  )
}

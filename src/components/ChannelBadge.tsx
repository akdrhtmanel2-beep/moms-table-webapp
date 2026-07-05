import type { Channel } from '@/types'

const CONFIG: Record<Channel, { label: string; bg: string; text: string }> = {
  band:     { label: '밴드', bg: '#f0e3e6', text: '#b03a55' },
  phone:    { label: '전화', bg: '#e3e9f2', text: '#3a5fa0' },
  walk_in:  { label: '현장', bg: '#e2efe7', text: '#2f7a52' },
}

export default function ChannelBadge({ channel }: { channel: Channel }) {
  const { label, bg, text } = CONFIG[channel]
  return (
    <span
      style={{
        background: bg,
        color: text,
        borderRadius: 999,
        fontSize: 13,
        fontWeight: 600,
        padding: '3px 9px',
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
      }}
    >
      {label}
    </span>
  )
}

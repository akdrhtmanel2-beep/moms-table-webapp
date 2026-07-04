export type Channel = 'band' | 'phone' | 'walk_in'
export type DeliveryType = '배달' | '픽업' | '미표기'

export interface Menu {
  id: string
  date: string        // YYYY-MM-DD
  name: string
  price: number
  source: string
  created_at: string
}

export interface Customer {
  id: string
  name: string
  phone?: string
  address?: string
  note?: string
}

export interface OrderItem {
  menu_id: string
  menu_name: string
  price: number
  quantity: number
  subtotal: number
}

export interface Order {
  id: string
  date: string        // YYYY-MM-DD
  customer_id: string
  customer_name: string
  channel: Channel
  delivery_type?: DeliveryType
  desired_time?: string
  items: OrderItem[]
  total_price: number
  memo?: string
  created_at: string
}

export interface SalesByMenu {
  menu_name: string
  quantity: number
  revenue: number
}

export interface Sales {
  date: string
  total_orders: number
  total_revenue: number
  by_channel: { band: number; phone: number; walk_in: number }
  by_menu: SalesByMenu[]
  adjusted?: boolean
  adjusted_memo?: string
}

export interface AppSettings {
  band_access_token: string
  band_post_url: string
  email_recipients: string[]
  auto_send_time: string  // "HH:mm"
}

export interface SyncStatus {
  last_synced_at: string | null
  status: 'idle' | 'syncing' | 'error'
  error?: string
}

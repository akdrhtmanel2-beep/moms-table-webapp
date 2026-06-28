/**
 * Google Sheets 연동 레이어
 * gws CLI 대신 googleapis 직접 사용.
 * 토큰: ~/.config/google-unified/unified_token.pickle → Service Account JSON 방식은
 * 환경변수 GOOGLE_SHEETS_ID + GOOGLE_SERVICE_ACCOUNT_JSON 으로 설정.
 *
 * 개발/테스트 시에는 MOCK_MODE=true 환경변수로 목업 데이터 반환.
 */
import { google } from 'googleapis'
import type { Customer, Menu, Order, OrderItem, Sales } from '@/types'
import { format } from 'date-fns'

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_ID ?? ''
const MOCK_MODE = process.env.MOCK_MODE === 'true' || !SPREADSHEET_ID

// ─── 탭 이름 ─────────────────────────────────────────────
const SHEET = {
  MENU: '메뉴',
  CUSTOMER: '고객',
  ORDER: '주문',
  SALES: '매출',
} as const

// ─── Auth ─────────────────────────────────────────────────
function getAuth() {
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_JSON
  if (!key) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON 환경변수가 설정되지 않았습니다.')
  const credentials = JSON.parse(key)
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })
  return auth
}

async function getSheets() {
  const auth = getAuth()
  return google.sheets({ version: 'v4', auth })
}

// ─── Mock 데이터 ──────────────────────────────────────────
const today = format(new Date(), 'yyyy-MM-dd')

const MOCK_MENUS: Menu[] = [
  { id: '1', date: today, name: '된장찌개 도시락', price: 8000, source: 'band', created_at: `${today}T07:00:00` },
  { id: '2', date: today, name: '김치찌개 도시락', price: 8000, source: 'band', created_at: `${today}T07:00:00` },
  { id: '3', date: today, name: '제육볶음 도시락', price: 9000, source: 'band', created_at: `${today}T07:00:00` },
]

const MOCK_CUSTOMERS: Customer[] = [
  { id: 'c1', name: '김철수', phone: '010-1234-5678', address: '송파구 올림픽로 100' },
  { id: 'c2', name: '이영희', phone: '010-9876-5432' },
  { id: 'c3', name: '박민준', address: '송파구 백제고분로 200' },
]

const MOCK_ORDERS: Order[] = [
  {
    id: 'o1', date: today, customer_id: 'c1', customer_name: '김철수',
    channel: 'band',
    items: [
      { menu_id: '1', menu_name: '된장찌개 도시락', price: 8000, quantity: 2, subtotal: 16000 },
      { menu_id: '3', menu_name: '제육볶음 도시락', price: 9000, quantity: 1, subtotal: 9000 },
    ],
    total_price: 25000, created_at: `${today}T07:05:00`,
  },
  {
    id: 'o2', date: today, customer_id: 'c2', customer_name: '이영희',
    channel: 'band',
    items: [{ menu_id: '2', menu_name: '김치찌개 도시락', price: 8000, quantity: 3, subtotal: 24000 }],
    total_price: 24000, created_at: `${today}T07:08:00`,
  },
  {
    id: 'o3', date: today, customer_id: 'c3', customer_name: '박민준',
    channel: 'phone',
    items: [{ menu_id: '1', menu_name: '된장찌개 도시락', price: 8000, quantity: 1, subtotal: 8000 }],
    total_price: 8000, memo: '문 앞에 놓아주세요', created_at: `${today}T08:30:00`,
  },
]

// ─── 메뉴 ──────────────────────────────────────────────────
export async function getMenusByDate(date: string): Promise<Menu[]> {
  if (MOCK_MODE) return MOCK_MENUS.filter(m => m.date === date)

  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.MENU}!A2:F`,
  })
  const rows = res.data.values ?? []
  return rows
    .filter(r => r[1] === date)
    .map(r => ({
      id: r[0], date: r[1], name: r[2],
      price: Number(r[3]), source: r[4], created_at: r[5],
    }))
}

export async function saveMenus(menus: Omit<Menu, 'id' | 'created_at'>[]): Promise<void> {
  if (MOCK_MODE) return

  const sheets = await getSheets()
  const now = new Date().toISOString()
  const rows = menus.map((m, i) => [
    `menu_${Date.now()}_${i}`, m.date, m.name, m.price, m.source, now,
  ])
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.MENU}!A1`,
    valueInputOption: 'RAW',
    requestBody: { values: rows },
  })
}

// ─── 고객 ──────────────────────────────────────────────────
export async function getCustomers(): Promise<Customer[]> {
  if (MOCK_MODE) return MOCK_CUSTOMERS

  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.CUSTOMER}!A2:E`,
  })
  const rows = res.data.values ?? []
  return rows.map(r => ({
    id: r[0], name: r[1], phone: r[2] || undefined,
    address: r[3] || undefined, note: r[4] || undefined,
  }))
}

export async function upsertCustomer(customer: Omit<Customer, 'id'>): Promise<Customer> {
  if (MOCK_MODE) {
    return { id: `c${Date.now()}`, ...customer }
  }

  const sheets = await getSheets()
  const existing = await getCustomers()
  const found = existing.find(c => c.name === customer.name)
  if (found) return found

  const id = `c${Date.now()}`
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.CUSTOMER}!A1`,
    valueInputOption: 'RAW',
    requestBody: { values: [[id, customer.name, customer.phone ?? '', customer.address ?? '', customer.note ?? '']] },
  })
  return { id, ...customer }
}

// ─── 주문 ──────────────────────────────────────────────────
export async function getOrdersByDate(date: string): Promise<Order[]> {
  if (MOCK_MODE) return MOCK_ORDERS.filter(o => o.date === date)

  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.ORDER}!A2:J`,
  })
  const rows = res.data.values ?? []
  return rows
    .filter(r => r[1] === date)
    .map(r => ({
      id: r[0], date: r[1], customer_id: r[2], customer_name: r[3],
      channel: r[4] as Order['channel'],
      items: JSON.parse(r[5] || '[]') as OrderItem[],
      total_price: Number(r[6]),
      memo: r[7] || undefined,
      created_at: r[8],
    }))
}

export async function createOrder(order: Omit<Order, 'id' | 'created_at'>): Promise<Order> {
  const id = `o${Date.now()}`
  const created_at = new Date().toISOString()

  if (MOCK_MODE) {
    const newOrder = { id, ...order, created_at }
    MOCK_ORDERS.push(newOrder)
    return newOrder
  }

  const sheets = await getSheets()
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.ORDER}!A1`,
    valueInputOption: 'RAW',
    requestBody: {
      values: [[
        id, order.date, order.customer_id, order.customer_name,
        order.channel, JSON.stringify(order.items),
        order.total_price, order.memo ?? '', created_at,
      ]],
    },
  })
  return { id, ...order, created_at }
}

export async function deleteOrder(orderId: string): Promise<void> {
  if (MOCK_MODE) {
    const idx = MOCK_ORDERS.findIndex(o => o.id === orderId)
    if (idx !== -1) MOCK_ORDERS.splice(idx, 1)
    return
  }

  // Sheets에서 행 삭제: 먼저 행 번호를 찾아서 삭제
  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.ORDER}!A2:A`,
  })
  const rows = res.data.values ?? []
  const rowIndex = rows.findIndex(r => r[0] === orderId)
  if (rowIndex === -1) return

  // 시트 ID 확인 후 행 삭제
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID })
  const sheet = meta.data.sheets?.find(s => s.properties?.title === SHEET.ORDER)
  const sheetId = sheet?.properties?.sheetId ?? 0

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [{
        deleteDimension: {
          range: {
            sheetId,
            dimension: 'ROWS',
            startIndex: rowIndex + 1, // +1 for header
            endIndex: rowIndex + 2,
          },
        },
      }],
    },
  })
}

// ─── 매출 ──────────────────────────────────────────────────
export async function computeSales(date: string): Promise<Sales> {
  const orders = await getOrdersByDate(date)

  const by_channel = { band: 0, phone: 0, walk_in: 0 }
  const menuMap: Record<string, { quantity: number; revenue: number }> = {}

  for (const o of orders) {
    by_channel[o.channel] += o.total_price
    for (const item of o.items) {
      if (!menuMap[item.menu_name]) menuMap[item.menu_name] = { quantity: 0, revenue: 0 }
      menuMap[item.menu_name].quantity += item.quantity
      menuMap[item.menu_name].revenue += item.subtotal
    }
  }

  return {
    date,
    total_orders: orders.length,
    total_revenue: orders.reduce((s, o) => s + o.total_price, 0),
    by_channel,
    by_menu: Object.entries(menuMap).map(([menu_name, v]) => ({ menu_name, ...v })),
  }
}

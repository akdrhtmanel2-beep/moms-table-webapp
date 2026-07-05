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
import { MOCK_EFFECTIVE_DATE } from './band'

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
const today = MOCK_EFFECTIVE_DATE

// 아래 메뉴·고객·주문 mock 데이터는 실제 주문 시트(구글시트 "주문내역" 탭, 2026-07-04 기준 21건)를
// 테스트용으로 옮겨온 것. 품목별 단가는 실제 밴드 메뉴 공지(7/3 금요일 메뉴안내) 원문 가격을 그대로 사용함.
const MOCK_MENUS: Menu[] = [
  { name: '한우알배추된장국', price: 9000 },
  { name: '마파두부', price: 6000 },
  { name: '양념갈비살', price: 22000 },
  { name: '연어데리야끼구이', price: 18000 },
  { name: '무뼈닭발', price: 15000 },
  { name: '무뼈닭발&주먹밥', price: 15000 },
  { name: '오징어무조림', price: 13000 },
  { name: '묵은지닭볶음탕', price: 13000 },
  { name: '황태강정', price: 10000 },
  { name: '전복솥밥', price: 10000 },
  { name: '전복솥밥(전복 2개 추가, 간장 별도)', price: 16000 },
  { name: '더덕구이', price: 10000 },
  { name: '열무얼갈이김치', price: 12000 },
  { name: '오이지무침', price: 7000 },
  { name: '비빔밥재료', price: 7000 },
  { name: '제육볶음', price: 11000 },
  { name: '두부구이', price: 4000 },
  { name: '우엉조림', price: 4000 },
  { name: '아몬드멸치볶음', price: 4000 },
  { name: '시금치', price: 4000 },
  { name: '콩나물', price: 3000 },
].map((m, i) => ({ id: `m${i + 1}`, date: today, name: m.name, price: m.price, source: 'band', created_at: `${today}T07:00:00` }))

const MENU_PRICE: Record<string, number> = Object.fromEntries(MOCK_MENUS.map(m => [m.name, m.price]))

const MOCK_CUSTOMER_NAMES = [
  'helen', '이미선', '초롱이', '지민사랑', '김마리아', '제은주', '귀요미 아들', '부선희', '헌연맘', '박진영',
  '킹쇼', '가든파이브', '김승연', 'PHJ', '엘리', '홍경화', '이형지', '지인', '봄이네', '라온별', '레위시아',
]

const MOCK_CUSTOMERS: Customer[] = MOCK_CUSTOMER_NAMES.map((name, i) => ({ id: `c${i + 1}`, name }))

interface RawOrder {
  delivery_type: Order['delivery_type']
  desired_time: string
  itemsText: string
  total: number
  memo?: string
  created: string
}

const RAW_ORDERS: RawOrder[] = [
  { delivery_type: '미표기', desired_time: '6시 이후', itemsText: '한우알배추된장국x2\n더덕구이x1\n오징어무조림x1', total: 41000, memo: '매진품목(한우알배추된장국) 주문 - 확인필요', created: '07:00:00' },
  { delivery_type: '배달', desired_time: '5:30', itemsText: '마파두부x1\n무뼈닭발x1\n묵은지닭볶음탕x1\n전복솥밥x1\n더덕구이x1\n비빔밥재료x1', total: 61000, memo: '매진품목(묵은지닭볶음탕) 주문 - 확인필요', created: '07:07:00' },
  { delivery_type: '배달', desired_time: '가장 이른 시간', itemsText: '전복솥밥x2(전복 2개 추가, 간장 별도)', total: 32000, memo: '가격 문의: 16000x2=32000 맞는지 확인요청 / 계란장조림 증정 거절함', created: '07:14:00' },
  { delivery_type: '배달', desired_time: '5시', itemsText: '전복솥밥x1\n황태강정x1\n더덕구이x1', total: 30000, created: '07:21:00' },
  { delivery_type: '배달', desired_time: '가장 늦은 시간', itemsText: '한우알배추된장국x2\n연어데리야끼구이x1', total: 36000, memo: '매진품목(한우알배추된장국) 주문 - 확인필요 / 아이스팩 요청', created: '07:28:00' },
  { delivery_type: '배달', desired_time: '5시', itemsText: '전복솥밥x2\n황태강정x1\n마파두부x1\n콩나물x2', total: 42000, created: '07:35:00' },
  { delivery_type: '미표기', desired_time: '가장 빠른 시간', itemsText: '열무얼갈이김치x1\n콩나물x1\n더덕구이x1\n오이지무침x1', total: 32000, created: '08:42:00' },
  { delivery_type: '배달', desired_time: '제일 늦은 시간', itemsText: '전복솥밥x3\n제육볶음x1', total: 41000, created: '08:49:00' },
  { delivery_type: '배달', desired_time: '5시까지', itemsText: '한우알배추된장국x1\n무뼈닭발&주먹밥x1\n콩나물x1\n시금치x1', total: 31000, memo: '매진품목(한우알배추된장국) 주문 - 확인필요', created: '08:56:00' },
  { delivery_type: '배달', desired_time: '빠른 시간', itemsText: '연어데리야끼구이x2\n전복솥밥x2\n더덕구이x1', total: 66000, created: '08:03:00' },
  { delivery_type: '배달', desired_time: '5시', itemsText: '양념갈비살x1\n더덕구이x1\n제육볶음x1\n비빔밥재료x1', total: 50000, created: '08:10:00' },
  { delivery_type: '배달', desired_time: '첫타임', itemsText: '마파두부x1\n오징어무조림x1\n전복솥밥x2\n더덕구이x1\n열무얼갈이김치x1', total: 61000, created: '08:17:00' },
  { delivery_type: '배달', desired_time: '6시쯤', itemsText: '한우알배추된장국x1\n마파두부x1\n양념갈비살x1\n전복솥밥x2\n열무얼갈이김치x1', total: 69000, memo: '매진품목(한우알배추된장국) 주문 - 확인필요', created: '09:24:00' },
  { delivery_type: '배달', desired_time: '4시쯤', itemsText: '한우알배추된장국x1\n오징어무조림x1\n두부구이x1', total: 26000, memo: '매진품목(한우알배추된장국) 주문 - 확인필요', created: '09:31:00' },
  { delivery_type: '배달', desired_time: '6시까지', itemsText: '마파두부x1\n연어데리야끼구이x1\n콩나물x1', total: 27000, created: '09:38:00' },
  { delivery_type: '배달', desired_time: '4시반', itemsText: '양념갈비살x1\n묵은지닭볶음탕x1', total: 35000, memo: '매진품목(묵은지닭볶음탕) 주문 - 확인필요', created: '09:45:00' },
  { delivery_type: '배달', desired_time: '5시 전', itemsText: '한우알배추된장국x1\n묵은지닭볶음탕x1\n전복솥밥x1', total: 32000, memo: '매진품목 2건(한우알배추된장국, 묵은지닭볶음탕) 주문 - 확인필요', created: '09:52:00' },
  { delivery_type: '배달', desired_time: '가능한 시간', itemsText: '양념갈비살x1\n비빔밥재료x1', total: 29000, memo: '동일주문 재확인 요청함 - 답변필요', created: '09:59:00' },
  { delivery_type: '픽업', desired_time: '6:30', itemsText: '연어데리야끼구이x1\n황태강정x1\n전복솥밥x1', total: 38000, created: '10:06:00' },
  { delivery_type: '배달', desired_time: '6시경', itemsText: '열무얼갈이김치x2\n비빔밥재료x1', total: 31000, created: '10:13:00' },
  { delivery_type: '배달', desired_time: '미표기', itemsText: '연어데리야끼구이x1\n우엉조림x1\n아몬드멸치볶음x1\n시금치x1', total: 30000, created: '10:20:00' },
]

function parseRawItems(text: string): OrderItem[] {
  const lines = text.split('\n').filter(Boolean)
  return lines.map(line => {
    const m = line.match(/^(.+?)x(\d+)(.*)$/)
    const name = m ? m[1] + (m[3] || '') : line
    const qty = m ? Number(m[2]) : 1
    const price = MENU_PRICE[name]
    if (price === undefined) throw new Error(`메뉴 단가를 찾을 수 없습니다: ${name}`)
    return { menu_id: '', menu_name: name, price, quantity: qty, subtotal: price * qty }
  })
}

const MOCK_ORDERS: Order[] = RAW_ORDERS.map((r, i) => ({
  id: `o${i + 1}`,
  date: today,
  customer_id: `c${i + 1}`,
  customer_name: MOCK_CUSTOMER_NAMES[i],
  channel: 'band',
  delivery_type: r.delivery_type,
  desired_time: r.desired_time,
  items: parseRawItems(r.itemsText),
  total_price: r.total,
  memo: r.memo,
  created_at: `${today}T${r.created}`,
}))

// ─── 오늘(effective date) ────────────────────────────────
// 시스템 캘린더 날짜가 아니라, 가장 최근 동기화된 메뉴 게시글의 날짜를 앱 전체의 "오늘"로 취급.
// 메뉴는 동기화 때마다 append되므로 마지막 행이 가장 최근 게시글의 날짜.
export async function getEffectiveDate(): Promise<string> {
  if (MOCK_MODE) return MOCK_EFFECTIVE_DATE

  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET.MENU}!A2:F`,
  })
  const rows = res.data.values ?? []
  if (rows.length === 0) return format(new Date(), 'yyyy-MM-dd')
  return rows[rows.length - 1][1]
}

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
    range: `${SHEET.ORDER}!A2:K`,
  })
  const rows = res.data.values ?? []
  return rows
    .filter(r => r[1] === date)
    .map(r => ({
      id: r[0], date: r[1], customer_id: r[2], customer_name: r[3],
      channel: r[4] as Order['channel'],
      delivery_type: (r[5] || undefined) as Order['delivery_type'],
      desired_time: r[6] || undefined,
      items: JSON.parse(r[7] || '[]') as OrderItem[],
      total_price: Number(r[8]),
      memo: r[9] || undefined,
      created_at: r[10],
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
        order.channel, order.delivery_type ?? '미표기', order.desired_time ?? '',
        JSON.stringify(order.items),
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

/**
 * 네이버 밴드 API 래퍼
 * BAND_ACCESS_TOKEN 환경변수 없으면 mock 반환.
 * 실제 API 심사 완료 후 아래 fetchBand* 함수만 구현하면 됨.
 */
import type { Menu, Order } from '@/types'
import { format } from 'date-fns'

const TOKEN = process.env.BAND_ACCESS_TOKEN
const MOCK = !TOKEN

const today = format(new Date(), 'yyyy-MM-dd')

// ── Mock 데이터 ──────────────────────────────────────────
const MOCK_MENUS: Omit<Menu, 'id' | 'created_at'>[] = [
  { date: today, name: '소불고기 도시락', price: 12000, source: 'band' },
  { date: today, name: '김치찜 도시락',  price: 10000, source: 'band' },
  { date: today, name: '잡채 도시락',    price: 8000,  source: 'band' },
]

const MOCK_PARSED_ORDERS: Pick<Order, 'customer_name' | 'items'>[] = [
  {
    customer_name: '김영희',
    items: [
      { menu_id: '', menu_name: '소불고기 도시락', price: 12000, quantity: 2, subtotal: 24000 },
      { menu_id: '', menu_name: '잡채 도시락',    price: 8000,  quantity: 1, subtotal: 8000 },
    ],
  },
  {
    customer_name: '정미경',
    items: [
      { menu_id: '', menu_name: '소불고기 도시락', price: 12000, quantity: 1, subtotal: 12000 },
    ],
  },
]

// ── 밴드 게시글 본문 → 메뉴 파싱 ────────────────────────
export async function parseBandMenus(postUrl: string, accessToken: string): Promise<Omit<Menu, 'id' | 'created_at'>[]> {
  if (MOCK) return MOCK_MENUS

  // TODO: 밴드 API 심사 완료 후 구현
  // const res = await fetch(`https://openapi.band.us/v2/band/post?...`)
  // 게시글 본문에서 "메뉴명: 가격" 패턴 추출
  void postUrl; void accessToken
  return []
}

// ── 밴드 댓글 → 주문 파싱 ────────────────────────────────
export async function parseBandOrders(postUrl: string, accessToken: string): Promise<Pick<Order, 'customer_name' | 'items'>[]> {
  if (MOCK) return MOCK_PARSED_ORDERS

  // TODO: 밴드 API 심사 완료 후 구현
  void postUrl; void accessToken
  return []
}

export const isMockMode = MOCK

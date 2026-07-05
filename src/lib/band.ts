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

// 배포 테스트용 — 실제 공유받은 밴드 게시글 본문 (parsePostDate 동작 확인용)
const SAMPLE_POST_BODY = `금요일 (7.3)  메뉴안내입니다.

7월 첫주말메뉴 소개해드릴께요 ^^`

// 게시글에 적힌 날짜 — lib/sheets.ts의 mock 데이터도 이 값을 공유해서 날짜를 통일함
export const MOCK_EFFECTIVE_DATE = parsePostDate(SAMPLE_POST_BODY) ?? today
const mockDate = MOCK_EFFECTIVE_DATE

// ── Mock 데이터 ──────────────────────────────────────────
const MOCK_MENUS: Omit<Menu, 'id' | 'created_at'>[] = [
  { date: mockDate, name: '소불고기 도시락', price: 12000, source: 'band' },
  { date: mockDate, name: '김치찜 도시락',  price: 10000, source: 'band' },
  { date: mockDate, name: '잡채 도시락',    price: 8000,  source: 'band' },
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

// ── 게시글 본문 → 적용 날짜 파싱 ─────────────────────────
// 본문 첫 줄이 "금요일 (7.3)  메뉴안내입니다." 형태로 시작 —
// 괄호 안 "월.일"을 적용 날짜로 사용 (시스템 날짜가 아닌 게시글에 적힌 날짜 기준)
export function parsePostDate(body: string, referenceDate: Date = new Date()): string | null {
  const match = body.match(/\((\d{1,2})\s*\.\s*(\d{1,2})\)/)
  if (!match) return null

  const month = Number(match[1])
  const day = Number(match[2])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null

  let year = referenceDate.getFullYear()
  // 연말/연초 경계 보정: 12월에 1월 날짜가 적혀있으면 다음 해, 반대는 전 해로 간주
  if (referenceDate.getMonth() === 11 && month === 1) year += 1
  if (referenceDate.getMonth() === 0 && month === 12) year -= 1

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// ── 밴드 게시글 본문 → 메뉴 파싱 ────────────────────────
export async function parseBandMenus(postUrl: string, accessToken: string): Promise<Omit<Menu, 'id' | 'created_at'>[]> {
  if (MOCK) return MOCK_MENUS

  // TODO: 밴드 API 심사 완료 후 구현
  // const res = await fetch(`https://openapi.band.us/v2/band/post?...`)
  // const postBody = ... (응답에서 게시글 본문 추출)
  // const date = parsePostDate(postBody) ?? today  — 게시글에 적힌 날짜 우선, 못 찾으면 시스템 날짜로 대체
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

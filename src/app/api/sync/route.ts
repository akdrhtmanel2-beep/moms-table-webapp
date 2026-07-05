import { parseBandMenus, parseBandOrders, isMockMode } from '@/lib/band'
import { saveMenus, createOrder, upsertCustomer, getMenusByDate } from '@/lib/sheets'
import { readSettings } from '@/lib/settings'
import { format } from 'date-fns'

export async function POST() {
  const today = format(new Date(), 'yyyy-MM-dd')
  const settings = readSettings()

  try {
    // 메뉴 파싱 후 저장
    const parsedMenus = await parseBandMenus(settings.band_post_url, settings.band_access_token)
    if (parsedMenus.length > 0) {
      await saveMenus(parsedMenus)
    }

    // 게시글 본문에 적힌 날짜(parsePostDate) 우선 사용 — 못 찾으면 시스템 날짜로 대체
    const effectiveDate = parsedMenus[0]?.date ?? today

    // 해당 날짜 메뉴 조회 (ID 매핑용)
    const todayMenus = await getMenusByDate(effectiveDate)
    const menuMap = Object.fromEntries(todayMenus.map(m => [m.name, m]))

    // 댓글 주문 파싱 후 저장
    const parsedOrders = await parseBandOrders(settings.band_post_url, settings.band_access_token)
    let created = 0
    for (const po of parsedOrders) {
      const customer = await upsertCustomer({ name: po.customer_name })
      const items = po.items.map(item => ({
        ...item,
        menu_id: menuMap[item.menu_name]?.id ?? '',
      }))
      const total_price = items.reduce((s, i) => s + i.subtotal, 0)
      await createOrder({
        date: effectiveDate,
        customer_id: customer.id,
        customer_name: po.customer_name,
        channel: 'band',
        items,
        total_price,
      })
      created++
    }

    return Response.json({
      ok: true,
      mock: isMockMode,
      menus: parsedMenus.length,
      orders: created,
      synced_at: new Date().toISOString(),
    })
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

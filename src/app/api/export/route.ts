import { NextRequest } from 'next/server'
import { getOrdersByDate, computeSales } from '@/lib/sheets'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date') ?? format(new Date(), 'yyyy-MM-dd')

  try {
    const [orders, sales] = await Promise.all([getOrdersByDate(date), computeSales(date)])

    // Sheet1: 주문 내역
    const orderRows = orders.flatMap(o =>
      o.items.map(item => ({
        날짜: o.date,
        고객명: o.customer_name,
        채널: o.channel === 'band' ? '밴드' : o.channel === 'phone' ? '전화' : '현장',
        메뉴명: item.menu_name,
        단가: item.price,
        수량: item.quantity,
        소계: item.subtotal,
        주문메모: o.memo ?? '',
        주문시간: o.created_at,
      }))
    )

    // Sheet2: 매출 요약
    const salesRows = [
      { 항목: '날짜', 값: sales.date },
      { 항목: '총 주문 수', 값: sales.total_orders },
      { 항목: '총 매출 (원)', 값: sales.total_revenue },
      { 항목: '밴드 매출', 값: sales.by_channel.band },
      { 항목: '전화 매출', 값: sales.by_channel.phone },
      { 항목: '현장 매출', 값: sales.by_channel.walk_in },
      {},
      ...sales.by_menu.map(m => ({ 항목: m.menu_name, 값: `${m.quantity}개 / ${m.revenue.toLocaleString()}원` })),
    ]

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(orderRows), '주문내역')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(salesRows), '매출요약')

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

    return new Response(buf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="맘스테이블_${date}.xlsx"`,
      },
    })
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

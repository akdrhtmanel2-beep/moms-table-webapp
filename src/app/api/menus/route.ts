import { NextRequest } from 'next/server'
import { getMenusByDate, getEffectiveDate } from '@/lib/sheets'

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date') ?? await getEffectiveDate()
  try {
    const menus = await getMenusByDate(date)
    return Response.json(menus)
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

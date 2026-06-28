import { NextRequest } from 'next/server'
import { getMenusByDate } from '@/lib/sheets'
import { format } from 'date-fns'

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date') ?? format(new Date(), 'yyyy-MM-dd')
  try {
    const menus = await getMenusByDate(date)
    return Response.json(menus)
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

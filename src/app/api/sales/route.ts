import { NextRequest } from 'next/server'
import { computeSales } from '@/lib/sheets'
import { format } from 'date-fns'

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date') ?? format(new Date(), 'yyyy-MM-dd')
  try {
    const sales = await computeSales(date)
    return Response.json(sales)
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

import { NextRequest } from 'next/server'
import { computeSales, getEffectiveDate } from '@/lib/sheets'

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date') ?? await getEffectiveDate()
  try {
    const sales = await computeSales(date)
    return Response.json(sales)
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

import { getEffectiveDate } from '@/lib/sheets'

export async function GET() {
  const date = await getEffectiveDate()
  return Response.json({ date })
}

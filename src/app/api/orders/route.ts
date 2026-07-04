import { NextRequest } from 'next/server'
import { getOrdersByDate, createOrder, upsertCustomer } from '@/lib/sheets'
import { format } from 'date-fns'

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date') ?? format(new Date(), 'yyyy-MM-dd')
  try {
    const orders = await getOrdersByDate(date)
    return Response.json(orders)
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { customer_name, channel, delivery_type, desired_time, items, memo, date } = body

    const customer = await upsertCustomer({ name: customer_name })
    const total_price = items.reduce((s: number, i: { subtotal: number }) => s + i.subtotal, 0)

    const order = await createOrder({
      date: date ?? format(new Date(), 'yyyy-MM-dd'),
      customer_id: customer.id,
      customer_name,
      channel,
      delivery_type,
      desired_time,
      items,
      total_price,
      memo,
    })
    return Response.json(order, { status: 201 })
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

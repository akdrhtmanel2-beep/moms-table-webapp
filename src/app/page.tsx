import { getOrdersByDate, getEffectiveDate } from '@/lib/sheets'
import HomeClient from './HomeClient'

export default async function HomePage() {
  const today = await getEffectiveDate()
  const orders = await getOrdersByDate(today)
  const totalRevenue = orders.reduce((s, o) => s + o.total_price, 0)

  return (
    <HomeClient
      orders={orders}
      totalOrders={orders.length}
      totalRevenue={totalRevenue}
      today={today}
    />
  )
}

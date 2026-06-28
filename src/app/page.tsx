import { getOrdersByDate, computeSales } from '@/lib/sheets'
import { format } from 'date-fns'
import HomeClient from './HomeClient'

export default async function HomePage() {
  const today = format(new Date(), 'yyyy-MM-dd')
  const [orders, sales] = await Promise.all([
    getOrdersByDate(today),
    computeSales(today),
  ])
  const totalRevenue = orders.reduce((s, o) => s + o.total_price, 0)

  return (
    <HomeClient
      orders={orders}
      byMenu={sales.by_menu}
      totalOrders={orders.length}
      totalRevenue={totalRevenue}
      today={today}
    />
  )
}

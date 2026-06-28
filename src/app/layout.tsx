import type { Metadata } from 'next'
import './globals.css'
import BottomNav from '@/components/BottomNav'
import Sidebar from '@/components/Sidebar'
import { Toaster } from '@/components/ui/sonner'

export const metadata: Metadata = {
  title: '맘스테이블 주문 관리',
  description: '밴드 주문 자동 취합 · 주문서 인쇄 · 매출 집계',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-white">
        <div className="app-shell">
          <Sidebar />
          <main className="app-main">
            {children}
          </main>
        </div>
        <BottomNav />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  )
}

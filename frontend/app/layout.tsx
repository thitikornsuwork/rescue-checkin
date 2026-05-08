import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ระบบเช็คชื่ออาสาสมัครกู้ภัย',
  description: 'ระบบเช็คชื่อพร้อม GPS สำหรับอาสาสมัครกู้ภัย',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600;700&subset=thai&display=swap" rel="stylesheet" />
      </head>
      <body style={{ fontFamily: "'Kanit', sans-serif" }}>{children}</body>
    </html>
  )
}

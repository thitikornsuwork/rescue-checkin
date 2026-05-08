'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '../lib/store'

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
  { href: '/admin/report', label: 'รายงาน', icon: '📋' },
  { href: '/admin/users', label: 'จัดการอาสา', icon: '👥' },
  { href: '/admin/settings', label: 'ตั้งค่า', icon: '⚙️' },
]

function Sidebar({ admin, pathname, onClose, onLogout }: any) {
  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-100">
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center text-xl">🚑</div>
          <div>
            <p className="font-bold text-slate-800 text-sm leading-tight">ระบบเช็คชื่อ</p>
            <p className="text-xs text-slate-400">อาสาสมัครกู้ภัย</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href)
          return (
              <a
              key={item.href}
              href={item.href}
              className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
              onClick={onClose}
            >
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
            </a>
          )
        })}
      </nav>
      <div className="p-3 border-t border-slate-100">
        <div className="px-4 py-3 rounded-xl bg-slate-50 mb-2">
          <p className="text-xs font-medium text-slate-700">{admin?.full_name}</p>
          <p className="text-xs text-slate-400">{admin?.is_super_admin ? 'Super Admin' : 'Admin'}</p>
        </div>
        <button onClick={onLogout} className="sidebar-link w-full text-red-500 hover:bg-red-50 hover:text-red-600">
          <span>🚪</span><span>ออกจากระบบ</span>
        </button>
        <a href="/" className="sidebar-link mt-1">
          <span>🏠</span><span>หน้าเช็คชื่อ</span>
        </a>
      </div>
    </div>
  )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { token, admin, logout, initFromStorage } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [checked, setChecked] = useState(false)

  const isLoginPage = pathname === '/admin/login'

  useEffect(() => {
    initFromStorage()
    setChecked(true)
  }, [])

  useEffect(() => {
    if (!checked) return
    if (!isLoginPage && !token) {
      router.replace('/admin/login')
    }
  }, [checked, token, isLoginPage])

  // หน้า login ให้ render ตรงๆ เลย ไม่ต้องการ sidebar
  if (isLoginPage) {
    return <>{children}</>
  }

  if (!checked) return null
  if (!token) return null

  const handleLogout = () => {
    logout()
    router.push('/admin/login')
  }

  return (
    <div className="flex h-screen bg-surface-secondary overflow-hidden">
      <div className="hidden md:flex flex-col w-56 flex-shrink-0">
        <Sidebar admin={admin} pathname={pathname} onClose={() => {}} onLogout={handleLogout} />
      </div>

      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-50 w-64 flex flex-col">
            <Sidebar admin={admin} pathname={pathname} onClose={() => setSidebarOpen(false)} onLogout={handleLogout} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="md:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-slate-100">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-xl hover:bg-slate-100 text-slate-600">
            ☰
          </button>
          <div className="flex items-center gap-2">
            <span className="text-lg">🚑</span>
            <span className="font-semibold text-slate-800 text-sm">
              {navItems.find((n) => pathname.startsWith(n.href))?.label || 'Admin'}
            </span>
          </div>
        </div>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
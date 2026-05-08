'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import api from '../../lib/api'
import alert from '../../lib/alert'
import { useAuthStore } from '../../lib/store'

export default function LoginPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()
  const [form, setForm] = useState({ username: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.username || !form.password) {
      alert.warning('กรุณากรอกข้อมูลให้ครบ')
      return
    }
    setLoading(true)
    try {
      const res = await api.post('/auth/login', form)
      if (res.data.success) {
        setAuth(res.data.token, res.data.admin)
        await alert.success('ล็อกอินสำเร็จ', `ยินดีต้อนรับ ${res.data.admin.full_name}`)
        router.push('/admin/dashboard')
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'เกิดข้อผิดพลาด'
      alert.error('ล็อกอินไม่สำเร็จ', msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm animate-scale-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-600 mb-4">
            <span className="text-3xl">🛡️</span>
          </div>
          <h1 className="text-xl font-bold text-white">ระบบผู้ดูแล</h1>
          <p className="text-slate-400 text-sm mt-1">เช็คชื่ออาสาสมัครกู้ภัย</p>
        </div>

        <div className="bg-white rounded-3xl shadow-card-lg p-7">
          <h2 className="text-lg font-semibold text-slate-800 mb-6">เข้าสู่ระบบ</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="label">ชื่อผู้ใช้</label>
              <input
                type="text"
                className="input"
                placeholder="ชื่อผู้ใช้"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                autoComplete="username"
              />
            </div>
            <div>
              <label className="label">รหัสผ่าน</label>
              <input
                type="password"
                className="input"
                placeholder="รหัสผ่าน"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="current-password"
              />
            </div>
            <button type="submit" className="btn-primary w-full btn-lg mt-2" disabled={loading}>
              {loading ? '⏳ กำลังเข้าสู่ระบบ...' : '🔑 เข้าสู่ระบบ'}
            </button>
          </form>
        </div>

        <div className="text-center mt-4">
          <a href="/" className="text-slate-400 hover:text-slate-300 text-sm transition-colors">
            ← กลับหน้าเช็คชื่อ
          </a>
        </div>
      </div>
    </div>
  )
}
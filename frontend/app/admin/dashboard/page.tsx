'use client'
import { useState, useEffect } from 'react'
import api from '../../lib/api'

interface DashboardData {
  total_active: number
  checked_this_month: number
  below_minimum: number
  min_checkins: number
  top_checkers: { volunteer_code: string; first_name: string; nickname: string; check_count: number }[]
  least_active: { volunteer_code: string; first_name: string; nickname: string; last_check_date: string | null; days_since: number | null }[]
  month: string
}

function StatCard({ icon, label, value, sub, color }: any) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-slate-500 text-sm leading-tight">{label}</p>
        <p className="text-2xl font-bold text-slate-800 mt-0.5">{value.toLocaleString()}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard').then((res) => {
      if (res.data.success) setData(res.data.data)
    }).catch(console.error).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse-soft">
        <div className="h-8 bg-slate-200 rounded-xl w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-28 bg-slate-200 rounded-2xl" />)}
        </div>
      </div>
    )
  }

  if (!data) return <div className="text-red-500">ไม่สามารถโหลดข้อมูลได้</div>

  const notChecked = data.total_active - data.checked_this_month

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 text-sm">{data.month} — อัพเดตแบบ Real-time</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          icon="👥"
          label="อาสาสมัครที่ใช้งานได้"
          value={data.total_active}
          sub="คนที่สถานะ เปิดใช้งาน"
          color="bg-secondary-50 text-secondary-600"
        />
        <StatCard
          icon="✅"
          label="เช็คชื่อแล้วในเดือนนี้"
          value={data.checked_this_month}
          sub={`ยังไม่เช็ค ${notChecked} คน`}
          color="bg-success-50 text-success-600"
        />
        <StatCard
          icon="⚠️"
          label="เช็คชื่อน้อยกว่าขั้นต่ำ"
          value={data.below_minimum}
          sub={`ขั้นต่ำ ${data.min_checkins} ครั้ง/เดือน`}
          color="bg-red-50 text-red-500"
        />
      </div>

      {/* Two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top 5 */}
        <div className="card-lg">
          <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <span>🏆</span> 5 อันดับเช็คชื่อบ่อยสุด
          </h2>
          {data.top_checkers.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-6">ยังไม่มีข้อมูล</p>
          ) : (
            <div className="space-y-3">
              {data.top_checkers.map((v, i) => (
                <div key={v.volunteer_code} className="flex items-center gap-3">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                      ${i === 0 ? 'bg-yellow-100 text-yellow-700' :
                        i === 1 ? 'bg-slate-100 text-slate-600' :
                        i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-50 text-slate-500'}`}
                  >
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-700 text-sm truncate">
                      {v.first_name} <span className="text-slate-400">({v.nickname})</span>
                    </p>
                    <p className="text-xs text-slate-400">{v.volunteer_code}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div
                      className="h-2 bg-primary-500 rounded-full"
                      style={{
                        width: `${Math.max(20, (v.check_count / (data.top_checkers[0]?.check_count || 1)) * 80)}px`,
                      }}
                    />
                    <span className="text-sm font-bold text-primary-600 w-8 text-right">
                      {v.check_count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Least active */}
        <div className="card-lg">
          <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <span>📅</span> 5 อันดับไม่ได้เช็คชื่อนานที่สุด
          </h2>
          {data.least_active.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-6">ยังไม่มีข้อมูล</p>
          ) : (
            <div className="space-y-3">
              {data.least_active.map((v) => (
                <div key={v.volunteer_code} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center text-base flex-shrink-0">
                    😴
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-700 text-sm truncate">
                      {v.first_name} <span className="text-slate-400">({v.nickname})</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      {v.last_check_date
                        ? `ครั้งล่าสุด: ${new Date(v.last_check_date).toLocaleDateString('th-TH')}`
                        : 'ยังไม่เคยเช็คชื่อ'}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span
                      className={`badge ${
                        !v.days_since || v.days_since > 30
                          ? 'badge-danger'
                          : v.days_since > 14
                          ? 'badge-warning'
                          : 'badge-gray'
                      }`}
                    >
                      {v.days_since ? `${v.days_since} วัน` : 'ไม่มีข้อมูล'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <a href="/admin/report" className="card flex items-center gap-3 hover:shadow-card-md transition-shadow">
          <span className="text-2xl">📋</span>
          <div>
            <p className="font-semibold text-slate-700 text-sm">ดูรายงาน</p>
            <p className="text-xs text-slate-400">รายละเอียดรายคน</p>
          </div>
        </a>
        <a href="/admin/users" className="card flex items-center gap-3 hover:shadow-card-md transition-shadow">
          <span className="text-2xl">👥</span>
          <div>
            <p className="font-semibold text-slate-700 text-sm">จัดการอาสา</p>
            <p className="text-xs text-slate-400">เพิ่ม/แก้ไข/ลบ</p>
          </div>
        </a>
      </div>
    </div>
  )
}

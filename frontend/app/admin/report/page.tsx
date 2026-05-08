'use client'
import { useState, useEffect, useCallback } from 'react'
import api from '../../lib/api'
import alert from '../../lib/alert'
import { exportReportToExcel, exportDetailToExcel } from '../../lib/excel'

interface VolunteerReport {
  id: number
  volunteer_code: string
  first_name: string
  nickname: string
  vehicle_type_name: string
  vehicle_code: string
  check_count: number
}

interface CheckIn {
  id: number
  check_date: string
  check_time: string
}

interface DetailData {
  volunteer: any
  checkins: CheckIn[]
}

function MonthPicker({ year, month, onChange }: any) {
  const months = [
    'มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
    'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'
  ]
  const years = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - i)

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <select className="select w-auto text-sm py-2"
        value={month} onChange={e => onChange(year, parseInt(e.target.value))}>
        {months.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
      </select>
      <select className="select w-auto text-sm py-2"
        value={year} onChange={e => onChange(parseInt(e.target.value), month)}>
        {years.map(y => <option key={y} value={y}>{y + 543}</option>)}
      </select>
      <button className="btn-outline text-sm py-2 px-3"
        onClick={() => { const n = new Date(); onChange(n.getFullYear(), n.getMonth()+1) }}>
        เดือนนี้
      </button>
      <button className="btn-outline text-sm py-2 px-3"
        onClick={() => {
          const n = new Date(); n.setMonth(n.getMonth()-1)
          onChange(n.getFullYear(), n.getMonth()+1)
        }}>
        เดือนที่แล้ว
      </button>
    </div>
  )
}

export default function ReportPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [filter, setFilter] = useState('')
  const [data, setData] = useState<VolunteerReport[]>([])
  const [minCheckins, setMinCheckins] = useState(4)
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<DetailData | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  const loadReport = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/dashboard/report', { params: { year, month, filter } })
      if (res.data.success) {
        setData(res.data.data)
        setMinCheckins(res.data.meta.min_checkins)
      }
    } catch { alert.error('เกิดข้อผิดพลาด') }
    finally { setLoading(false) }
  }, [year, month, filter])

  useEffect(() => { loadReport() }, [loadReport])

  const openDetail = async (id: number) => {
    try {
      const res = await api.get(`/dashboard/volunteer/${id}/detail`, { params: { year, month } })
      if (res.data.success) {
        setDetail(res.data.data)
        setDetailOpen(true)
      }
    } catch { alert.error('ไม่สามารถโหลดข้อมูลได้') }
  }

  const monthNames = ['','มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
    'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม']

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-slate-800">รายงานการเช็คชื่อ</h1>
        <p className="text-slate-500 text-sm">รายละเอียดการเช็คชื่อรายบุคคล</p>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
          <MonthPicker year={year} month={month} onChange={(y:number,m:number)=>{ setYear(y); setMonth(m) }} />
          <select className="select w-auto text-sm py-2 ml-auto"
            value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">ทั้งหมด</option>
            <option value="above">เกินขั้นต่ำ ({minCheckins}+ ครั้ง)</option>
            <option value="below">น้อยกว่าขั้นต่ำ ({'<'}{minCheckins} ครั้ง)</option>
          </select>
          <button
            className="btn-success text-sm py-2"
            onClick={() => exportReportToExcel(data, year, month, minCheckins)}
          >
            📥 Export Excel
          </button>
        </div>
      </div>

      {/* Summary badges */}
      <div className="flex gap-3 flex-wrap">
        <span className="badge badge-info">ทั้งหมด {data.length} คน</span>
        <span className="badge badge-success">
          ผ่าน {data.filter(v => v.check_count >= minCheckins).length} คน
        </span>
        <span className="badge badge-danger">
          ไม่ผ่าน {data.filter(v => v.check_count < minCheckins).length} คน
        </span>
        <span className="badge badge-gray">ขั้นต่ำ {minCheckins} ครั้ง/{monthNames[month]}</span>
      </div>

      {/* Table */}
      {loading ? (
        <div className="card text-center py-12 text-slate-400 animate-pulse-soft">กำลังโหลด...</div>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>รหัส</th>
                <th>ชื่อจริง</th>
                <th>ชื่อเล่น</th>
                <th className="text-center">ครั้งที่เช็ค</th>
                <th>ประเภทรถ</th>
                <th className="text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {data.length === 0 && (
                <tr><td colSpan={6} className="text-center py-12 text-slate-400">ไม่มีข้อมูล</td></tr>
              )}
              {data.map((v) => {
                const isBad = v.check_count < minCheckins
                return (
                  <tr key={v.id} className={isBad ? 'table-row-red' : ''}>
                    <td className="font-mono font-medium">{v.volunteer_code}</td>
                    <td>{v.first_name}</td>
                    <td>{v.nickname}</td>
                    <td className="text-center">
                      <span className={`badge ${isBad ? 'badge-danger' : 'badge-success'}`}>
                        {v.check_count} ครั้ง
                      </span>
                    </td>
                    <td className="text-slate-500 text-sm">{v.vehicle_type_name || '-'}</td>
                    <td className="text-center">
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => openDetail(v.id)}
                      >
                        รายละเอียด
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {detailOpen && detail && (
        <div className="modal-overlay" onClick={() => setDetailOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-lg font-semibold text-slate-800">รายละเอียด</h3>
              <button
                onClick={() => setDetailOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xl leading-none p-1"
              >×</button>
            </div>

            <div className="modal-body space-y-5">
              {/* Info section */}
              <div className="bg-slate-50 rounded-2xl p-4 grid grid-cols-2 gap-3">
                {[
                  ['รหัส', detail.volunteer.volunteer_code],
                  ['ชื่อจริง', detail.volunteer.first_name],
                  ['ชื่อเล่น', detail.volunteer.nickname],
                  ['ประเภทรถ', detail.volunteer.vehicle_type_name || '-'],
                  ['รหัสรถ', detail.volunteer.vehicle_code || '-'],
                  ['เช็คชื่อทั้งหมด', `${detail.checkins.length} ครั้ง`],
                ].map(([k, v]) => (
                  <div key={k}>
                    <p className="text-xs text-slate-500">{k}</p>
                    <p className="font-semibold text-slate-800 text-sm">{v}</p>
                  </div>
                ))}
              </div>

              {/* Checkins table */}
              <div>
                <h4 className="font-semibold text-slate-700 mb-3 text-sm">
                  ประวัติเช็คชื่อ — {monthNames[month]} {year + 543}
                </h4>
                <div className="table-wrapper max-h-64 overflow-y-auto">
                  <table className="table">
                    <thead className="sticky top-0">
                      <tr>
                        <th>ครั้งที่</th>
                        <th>วันที่</th>
                        <th>เวลา</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.checkins.length === 0 && (
                        <tr><td colSpan={3} className="text-center py-8 text-slate-400">ไม่มีข้อมูลการเช็คชื่อ</td></tr>
                      )}
                      {detail.checkins.map((c, i) => (
                        <tr key={c.id}>
                          <td className="text-slate-500">{i + 1}</td>
                          <td>{new Date(c.check_date).toLocaleDateString('th-TH')}</td>
                          <td className="font-mono">{c.check_time.substring(0, 5)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-outline"
                onClick={() => exportDetailToExcel(detail.volunteer, detail.checkins, year, month)}
              >
                📥 Export Excel
              </button>
              <button className="btn-primary" onClick={() => setDetailOpen(false)}>ปิด</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

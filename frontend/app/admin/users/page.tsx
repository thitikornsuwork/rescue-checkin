'use client'
import { useState, useEffect, useCallback } from 'react'
import api from '../../lib/api'
import alert from '../../lib/alert'

interface Volunteer {
  id: number
  volunteer_code: string
  first_name: string
  nickname: string
  vehicle_type_id: number | null
  vehicle_type_name: string
  vehicle_code: string | null
  status: 'active' | 'suspended'
}

interface VehicleType { id: number; type_name: string }

const emptyForm = {
  volunteer_code: '', first_name: '', nickname: '',
  vehicle_type_id: '', vehicle_code: '',
}

export default function UsersPage() {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([])
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([])
  const [search, setSearch] = useState('')
  const [filterVehicle, setFilterVehicle] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState({ ...emptyForm })
  const [newVehicleType, setNewVehicleType] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [vRes, vtRes] = await Promise.all([
        api.get('/volunteers', { params: { search, vehicle_type_id: filterVehicle, status: filterStatus } }),
        api.get('/settings/vehicle-types'),
      ])
      if (vRes.data.success) setVolunteers(vRes.data.data)
      if (vtRes.data.success) setVehicleTypes(vtRes.data.data)
    } catch { alert.error('เกิดข้อผิดพลาด') }
    finally { setLoading(false) }
  }, [search, filterVehicle, filterStatus])

  useEffect(() => {
    const timer = setTimeout(loadData, 300)
    return () => clearTimeout(timer)
  }, [loadData])

  const openCreate = () => {
    setEditId(null)
    setForm({ ...emptyForm })
    setModalOpen(true)
  }

  const openEdit = (v: Volunteer) => {
    setEditId(v.id)
    setForm({
      volunteer_code: v.volunteer_code,
      first_name: v.first_name,
      nickname: v.nickname,
      vehicle_type_id: v.vehicle_type_id ? String(v.vehicle_type_id) : '',
      vehicle_code: v.vehicle_code || '',
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.volunteer_code || !form.first_name || !form.nickname) {
      alert.warning('กรุณากรอกข้อมูลที่จำเป็น')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        vehicle_type_id: form.vehicle_type_id || null,
        vehicle_code: form.vehicle_code || null,
      }
      if (editId) {
        await api.put(`/volunteers/${editId}`, payload)
        alert.success('แก้ไขข้อมูลสำเร็จ')
      } else {
        await api.post('/volunteers', payload)
        alert.success('เพิ่มอาสาสมัครสำเร็จ')
      }
      setModalOpen(false)
      loadData()
    } catch (err: any) {
      alert.error('เกิดข้อผิดพลาด', err.response?.data?.message)
    } finally { setSaving(false) }
  }

  const handleToggleStatus = async (v: Volunteer) => {
    const newStatus = v.status === 'active' ? 'suspended' : 'active'
    const label = newStatus === 'active' ? 'เปิดใช้งาน' : 'ระงับการใช้งาน'
    const res = await alert.confirm(`เปลี่ยนสถานะเป็น "${label}"?`, v.first_name)
    if (!res.isConfirmed) return
    try {
      await api.patch(`/volunteers/${v.id}/status`, { status: newStatus })
      alert.success('เปลี่ยนสถานะสำเร็จ')
      loadData()
    } catch { alert.error('เกิดข้อผิดพลาด') }
  }

  const handleDelete = async (v: Volunteer) => {
    const res = await alert.confirmDelete(`${v.first_name} (${v.nickname})`)
    if (!res.isConfirmed) return
    try {
      await api.delete(`/volunteers/${v.id}`)
      alert.success('ลบข้อมูลสำเร็จ')
      loadData()
    } catch { alert.error('เกิดข้อผิดพลาด') }
  }

  const handleAddVehicleType = async () => {
    if (!newVehicleType.trim()) return
    try {
      const res = await api.post('/settings/vehicle-types', { type_name: newVehicleType.trim() })
      if (res.data.success) {
        setVehicleTypes([...vehicleTypes, res.data.data])
        setNewVehicleType('')
        alert.success('เพิ่มประเภทรถสำเร็จ')
      }
    } catch (err: any) {
      alert.error('เกิดข้อผิดพลาด', err.response?.data?.message)
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">จัดการอาสาสมัคร</h1>
          <p className="text-slate-500 text-sm">เพิ่ม แก้ไข จัดการข้อมูลอาสาสมัคร</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ เพิ่มอาสาสมัคร</button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
          <input
            className="input flex-1 min-w-48 text-sm py-2"
            placeholder="🔍 ค้นหา รหัส ชื่อ ชื่อเล่น ประเภทรถ..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select className="select w-auto text-sm py-2" value={filterVehicle}
            onChange={e => setFilterVehicle(e.target.value)}>
            <option value="">ประเภทรถทั้งหมด</option>
            {vehicleTypes.map(vt => <option key={vt.id} value={vt.id}>{vt.type_name}</option>)}
          </select>
          <select className="select w-auto text-sm py-2" value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}>
            <option value="">สถานะทั้งหมด</option>
            <option value="active">เปิดใช้งาน</option>
            <option value="suspended">ระงับการใช้งาน</option>
          </select>
        </div>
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
                <th>ประเภทรถ</th>
                <th>รหัสรถ</th>
                <th>สถานะ</th>
                <th className="text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {volunteers.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">ไม่พบข้อมูล</td></tr>
              )}
              {volunteers.map((v) => (
                <tr key={v.id}>
                  <td className="font-mono font-medium">{v.volunteer_code}</td>
                  <td>{v.first_name}</td>
                  <td>{v.nickname}</td>
                  <td className="text-slate-500 text-sm">{v.vehicle_type_name || '-'}</td>
                  <td className="font-mono text-sm text-slate-500">{v.vehicle_code || '-'}</td>
                  <td>
                    <span className={`badge ${v.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                      {v.status === 'active' ? '● เปิดใช้งาน' : '● ระงับ'}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      <button
                        className={`btn-sm ${v.status === 'active' ? 'btn-warning' : 'btn-success'}`}
                        onClick={() => handleToggleStatus(v)}
                      >
                        {v.status === 'active' ? 'ระงับ' : 'เปิด'}
                      </button>
                      <button className="btn-sm btn-secondary" onClick={() => openEdit(v)}>แก้ไข</button>
                      <button className="btn-sm btn-danger" onClick={() => handleDelete(v)}>ลบ</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-lg font-semibold text-slate-800">
                {editId ? 'แก้ไขข้อมูลอาสาสมัคร' : 'เพิ่มอาสาสมัครใหม่'}
              </h3>
              <button onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xl p-1">×</button>
            </div>

            <div className="modal-body space-y-4">
              <div>
                <label className="label">รหัสประจำตัว <span className="text-red-500">*</span></label>
                <input className="input" placeholder="เช่น 001 หรือ อาสา"
                  value={form.volunteer_code}
                  onChange={e => setForm({ ...form, volunteer_code: e.target.value })} />
                <p className="text-xs text-slate-400 mt-1">ใส่เป็นตัวเลข หรือคำว่า "อาสา"</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">ชื่อจริง <span className="text-red-500">*</span></label>
                  <input className="input" placeholder="ชื่อ-นามสกุล"
                    value={form.first_name}
                    onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div>
                  <label className="label">ชื่อเล่น <span className="text-red-500">*</span></label>
                  <input className="input" placeholder="ชื่อเล่น"
                    value={form.nickname}
                    onChange={e => setForm({ ...form, nickname: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="label">ประเภทรถ</label>
                <div className="flex gap-2">
                  <select className="select flex-1"
                    value={form.vehicle_type_id}
                    onChange={e => setForm({ ...form, vehicle_type_id: e.target.value })}>
                    <option value="">ไม่ระบุ</option>
                    {vehicleTypes.map(vt => (
                      <option key={vt.id} value={vt.id}>{vt.type_name}</option>
                    ))}
                  </select>
                </div>
                {/* Add vehicle type inline */}
                <div className="flex gap-2 mt-2">
                  <input className="input text-sm py-2 flex-1" placeholder="+ เพิ่มประเภทรถใหม่..."
                    value={newVehicleType}
                    onChange={e => setNewVehicleType(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddVehicleType()} />
                  <button className="btn-outline text-sm py-2 px-3 flex-shrink-0"
                    onClick={handleAddVehicleType}>เพิ่ม</button>
                </div>
              </div>

              <div>
                <label className="label">รหัสประจำรถ</label>
                <input className="input" placeholder="เช่น 30-01"
                  value={form.vehicle_code}
                  onChange={e => setForm({ ...form, vehicle_code: e.target.value })} />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>ยกเลิก</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? '⏳ กำลังบันทึก...' : editId ? '💾 บันทึกการแก้ไข' : '✅ เพิ่มอาสาสมัคร'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

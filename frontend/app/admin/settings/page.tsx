'use client'
import { useState, useEffect } from 'react'
import api from '../../lib/api'
import alert from '../../lib/alert'

interface Setting {
  id: number
  setting_key: string
  setting_value: string
  setting_label: string
  setting_description: string
  setting_type: 'number' | 'text' | 'boolean' | 'select'
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([])
  const [values, setValues] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [vehicleTypes, setVehicleTypes] = useState<{ id: number; type_name: string }[]>([])
  const [newType, setNewType] = useState('')
  const [password, setPassword] = useState({ current: '', new: '', confirm: '' })
  const [savingPass, setSavingPass] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [sRes, vtRes] = await Promise.all([
        api.get('/settings'),
        api.get('/settings/vehicle-types'),
      ])
      if (sRes.data.success) {
        setSettings(sRes.data.data)
        const v: Record<string, string> = {}
        sRes.data.data.forEach((s: Setting) => (v[s.setting_key] = s.setting_value))
        setValues(v)
      }
      if (vtRes.data.success) setVehicleTypes(vtRes.data.data)
    } catch { alert.error('เกิดข้อผิดพลาด') }
    finally { setLoading(false) }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.put('/settings', values)
      alert.success('บันทึกการตั้งค่าสำเร็จ')
    } catch { alert.error('เกิดข้อผิดพลาด') }
    finally { setSaving(false) }
  }

  const handleAddVehicleType = async () => {
    if (!newType.trim()) return
    try {
      const res = await api.post('/settings/vehicle-types', { type_name: newType.trim() })
      if (res.data.success) {
        setVehicleTypes([...vehicleTypes, res.data.data])
        setNewType('')
        alert.success('เพิ่มสำเร็จ')
      }
    } catch (err: any) {
      alert.error('เกิดข้อผิดพลาด', err.response?.data?.message)
    }
  }

  const handleDeleteVehicleType = async (id: number, name: string) => {
    const res = await alert.confirmDelete(name)
    if (!res.isConfirmed) return
    try {
      await api.delete(`/settings/vehicle-types/${id}`)
      setVehicleTypes(vehicleTypes.filter(v => v.id !== id))
      alert.success('ลบสำเร็จ')
    } catch (err: any) {
      alert.error('ไม่สามารถลบได้', err.response?.data?.message)
    }
  }

  const handleChangePassword = async () => {
    if (!password.current || !password.new || !password.confirm) {
      alert.warning('กรุณากรอกข้อมูลให้ครบ')
      return
    }
    if (password.new !== password.confirm) {
      alert.error('รหัสผ่านใหม่ไม่ตรงกัน')
      return
    }
    if (password.new.length < 6) {
      alert.error('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร')
      return
    }
    setSavingPass(true)
    try {
      await api.post('/auth/change-password', {
        current_password: password.current,
        new_password: password.new,
      })
      alert.success('เปลี่ยนรหัสผ่านสำเร็จ')
      setPassword({ current: '', new: '', confirm: '' })
    } catch (err: any) {
      alert.error('เกิดข้อผิดพลาด', err.response?.data?.message)
    } finally { setSavingPass(false) }
  }

  const renderInput = (s: Setting) => {
    if (s.setting_type === 'boolean') {
      return (
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input type="checkbox"
              className="sr-only peer"
              checked={values[s.setting_key] === 'true'}
              onChange={e => setValues({ ...values, [s.setting_key]: e.target.checked ? 'true' : 'false' })}
            />
            <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:bg-primary-600 
              after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white 
              after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
          </div>
          <span className="text-sm text-slate-600">
            {values[s.setting_key] === 'true' ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
          </span>
        </label>
      )
    }
    return (
      <input
        type={s.setting_type === 'number' ? 'number' : 'text'}
        className="input"
        value={values[s.setting_key] || ''}
        onChange={e => setValues({ ...values, [s.setting_key]: e.target.value })}
      />
    )
  }

  // จัดกลุ่ม settings
  // จัดกลุ่ม settings
  const gpsSettings = settings.filter(s => s.setting_key.startsWith('gps_'))
  const otherSettings = settings.filter(s => s.setting_key === 'allow_duplicate_daily' || s.setting_key.includes('hour'))
  const generalSettings = settings.filter(s => 
    !s.setting_key.startsWith('gps_') && 
    s.setting_key !== 'allow_duplicate_daily' && 
    !s.setting_key.includes('hour')
  )

  if (loading) return <div className="card text-center py-12 text-slate-400 animate-pulse-soft">กำลังโหลด...</div>

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-slate-800">ตั้งค่าระบบ</h1>
        <p className="text-slate-500 text-sm">กำหนดค่าต่างๆ สำหรับระบบเช็คชื่อ</p>
      </div>

      {/* General settings */}
      <div className="card-lg space-y-5">
        <h2 className="font-semibold text-slate-700 flex items-center gap-2">
          <span>🏢</span> ข้อมูลสถานี & การเช็คชื่อ
        </h2>
        {generalSettings.map(s => (
          <div key={s.setting_key}>
            <label className="label">{s.setting_label}</label>
            {renderInput(s)}
            {s.setting_description && (
              <p className="text-xs text-slate-400 mt-1">{s.setting_description}</p>
            )}
          </div>
        ))}
      </div>

      {/* Time & duplicate settings */}
      <div className="card-lg space-y-5">
        <h2 className="font-semibold text-slate-700 flex items-center gap-2">
          <span>🕐</span> เวลาและการเช็คชื่อซ้ำ
        </h2>
        {otherSettings.map(s => (
          <div key={s.setting_key}>
            <label className="label">{s.setting_label}</label>
            {renderInput(s)}
            {s.setting_description && (
              <p className="text-xs text-slate-400 mt-1">{s.setting_description}</p>
            )}
          </div>
        ))}
      </div>

      {/* GPS settings */}
      <div className="card-lg space-y-5">
        <h2 className="font-semibold text-slate-700 flex items-center gap-2">
          <span>📍</span> ตั้งค่าพื้นที่ GPS
        </h2>
        {gpsSettings.map(s => (
          <div key={s.setting_key}>
            <label className="label">{s.setting_label}</label>
            {renderInput(s)}
            {s.setting_description && (
              <p className="text-xs text-slate-400 mt-1">{s.setting_description}</p>
            )}
          </div>
        ))}
        <div className="bg-secondary-50 rounded-xl p-3 text-xs text-secondary-700">
          💡 <strong>วิธีหาพิกัด:</strong> เปิด Google Maps → คลิกขวาที่จุดที่ต้องการ → คัดลอกพิกัด (ค่าแรก = ละติจูด, ค่าที่สอง = ลองจิจูด)
        </div>
      </div>

      {/* Save button */}
      <button className="btn-primary btn-lg w-full" onClick={handleSave} disabled={saving}>
        {saving ? '⏳ กำลังบันทึก...' : '💾 บันทึกการตั้งค่า'}
      </button>

      {/* Vehicle Types */}
      <div className="card-lg space-y-4">
        <h2 className="font-semibold text-slate-700 flex items-center gap-2">
          <span>🚗</span> จัดการประเภทรถ
        </h2>
        <div className="flex gap-2">
          <input className="input flex-1" placeholder="ชื่อประเภทรถใหม่ เช่น น.เขต"
            value={newType}
            onChange={e => setNewType(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddVehicleType()} />
          <button className="btn-primary px-4 py-2.5" onClick={handleAddVehicleType}>+ เพิ่ม</button>
        </div>
        <div className="space-y-2">
          {vehicleTypes.map(vt => (
            <div key={vt.id} className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-xl">
              <span className="text-sm text-slate-700">{vt.type_name}</span>
              <button className="text-red-400 hover:text-red-600 text-xs transition-colors"
                onClick={() => handleDeleteVehicleType(vt.id, vt.type_name)}>
                ลบ
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Change password */}
      <div className="card-lg space-y-4">
        <h2 className="font-semibold text-slate-700 flex items-center gap-2">
          <span>🔑</span> เปลี่ยนรหัสผ่าน Admin
        </h2>
        <div>
          <label className="label">รหัสผ่านปัจจุบัน</label>
          <input type="password" className="input" placeholder="รหัสผ่านปัจจุบัน"
            value={password.current}
            onChange={e => setPassword({ ...password, current: e.target.value })} />
        </div>
        <div>
          <label className="label">รหัสผ่านใหม่</label>
          <input type="password" className="input" placeholder="อย่างน้อย 6 ตัวอักษร"
            value={password.new}
            onChange={e => setPassword({ ...password, new: e.target.value })} />
        </div>
        <div>
          <label className="label">ยืนยันรหัสผ่านใหม่</label>
          <input type="password" className="input" placeholder="ยืนยันรหัสผ่านใหม่"
            value={password.confirm}
            onChange={e => setPassword({ ...password, confirm: e.target.value })} />
        </div>
        <button className="btn-outline w-full" onClick={handleChangePassword} disabled={savingPass}>
          {savingPass ? '⏳ กำลังเปลี่ยน...' : '🔒 เปลี่ยนรหัสผ่าน'}
        </button>
      </div>
    </div>
  )
}

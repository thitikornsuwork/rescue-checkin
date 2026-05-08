'use client'
import { useState, useEffect } from 'react'
import api from './lib/api'
import alert from './lib/alert'

export default function HomePage() {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [stationName, setStationName] = useState('สถานีกู้ภัย')
  const [time, setTime] = useState('')

  useEffect(() => {
    // โหลดชื่อสถานี
    api.get('/settings/public').then((res) => {
      if (res.data.success) setStationName(res.data.data.station_name || 'สถานีกู้ภัย')
    }).catch(() => {})

    // อัพเดตเวลาทุกวินาที
    const tick = setInterval(() => {
      const now = new Date()
      setTime(now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    }, 1000)
    return () => clearInterval(tick)
  }, [])

  const getGPS = (): Promise<{ latitude: number; longitude: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('เบราว์เซอร์ไม่รองรับ GPS'))
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        (err) => {
          let msg = 'ไม่สามารถรับพิกัด GPS ได้'
          if (err.code === 1) msg = 'กรุณาอนุญาตการเข้าถึงตำแหน่ง GPS'
          if (err.code === 2) msg = 'ไม่พบสัญญาณ GPS กรุณาลองใหม่'
          reject(new Error(msg))
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      )
    })
  }

  const handleCheckin = async () => {
    if (!input.trim()) {
      alert.warning('กรุณากรอกรหัสหรือชื่อ')
      return
    }

    setLoading(true)
    alert.loading('กำลังตรวจสอบ GPS...')

    try {
      let coords: { latitude: number; longitude: number }
      try {
        coords = await getGPS()
      } catch (gpsErr: any) {
        alert.close()
        alert.error('ไม่สามารถรับพิกัด GPS', gpsErr.message)
        setLoading(false)
        return
      }

      alert.loading('กำลังเช็คชื่อ...')
      const res = await api.post('/checkin', {
        input: input.trim(),
        latitude: coords.latitude,
        longitude: coords.longitude,
      })

      alert.close()
      if (res.data.success) {
        alert.checkinSuccess(res.data.data)
        setInput('')
      }
    } catch (err: any) {
      alert.close()
      const msg = err.response?.data?.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่'
      const code = err.response?.data?.code
      if (code === 'OUT_OF_AREA') {
        alert.error('คุณไม่ได้อยู่ในพื้นที่จุดบริการ', msg)
      } else if (code === 'SUSPENDED') {
        alert.error('ไม่สามารถเช็คชื่อได้', 'ไม่สามารถเช็คชื่อได้ กรุณาติดต่อกรรมการจุด')
      } else {
        alert.error('เกิดข้อผิดพลาด', msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleCheckCount = async () => {
    if (!input.trim()) {
      alert.warning('กรุณากรอกรหัสหรือชื่อ')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/checkin/count', { input: input.trim() })
      if (res.data.success) {
        const d = res.data.data
        const monthNames = [
          '', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
          'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
        ]
        const now = new Date()
        const monthName = monthNames[now.getMonth() + 1]
        const yearBE = now.getFullYear() + 543

        import('sweetalert2').then(({ default: Swal }) => {
          Swal.fire({
            icon: d.is_sufficient ? 'success' : 'warning',
            title: `${d.first_name} (${d.nickname})`,
            html: `
              <div class="text-left space-y-2 mt-3">
                <div class="flex justify-between py-2 border-b border-slate-100">
                  <span class="text-slate-500 text-sm">รหัสประจำตัว</span>
                  <span class="font-semibold">${d.volunteer_code}</span>
                </div>
                <div class="flex justify-between py-2 border-b border-slate-100">
                  <span class="text-slate-500 text-sm">เดือน</span>
                  <span class="font-semibold">${monthName} ${yearBE}</span>
                </div>
                <div class="flex justify-between py-2 border-b border-slate-100">
                  <span class="text-slate-500 text-sm">จำนวนครั้งที่เช็คชื่อ</span>
                  <span class="font-bold text-xl ${d.is_sufficient ? 'text-green-600' : 'text-red-500'}">${d.check_count} ครั้ง</span>
                </div>
                <div class="flex justify-between py-2">
                  <span class="text-slate-500 text-sm">ขั้นต่ำที่กำหนด</span>
                  <span class="font-semibold">${d.min_required} ครั้ง</span>
                </div>
                ${!d.is_sufficient ? `<div class="mt-3 p-3 bg-red-50 rounded-xl text-red-600 text-sm text-center">ยังขาดอีก ${d.min_required - d.check_count} ครั้ง</div>` : `<div class="mt-3 p-3 bg-green-50 rounded-xl text-green-600 text-sm text-center">ผ่านขั้นต่ำแล้ว ✓</div>`}
              </div>
            `,
            confirmButtonText: 'ปิด',
            customClass: {
              popup: 'rounded-3xl font-kanit',
              confirmButton: 'btn-primary rounded-xl px-6 py-2.5',
            },
            buttonsStyling: false,
          })
        })
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'ไม่พบข้อมูล'
      alert.error('ไม่พบข้อมูล', msg)
    } finally {
      setLoading(false)
    }
  }

  const today = new Date().toLocaleDateString('th-TH', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 flex flex-col">
      {/* Header */}
      <div className="text-center pt-12 pb-4 px-4">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white/20 backdrop-blur-sm mb-4">
          <span className="text-4xl">🚑</span>
        </div>
        <h1 className="text-2xl font-bold text-white">{stationName}</h1>
        <p className="text-primary-200 text-sm mt-1">สว่างขอนแก่นสามัคคีอุทิศ</p>
      </div>

      {/* Time display */}
      <div className="text-center py-2">
        <p className="text-4xl font-bold text-white tracking-widest">{time}</p>
        <p className="text-primary-200 text-xs mt-1">{today}</p>
      </div>

      {/* Main Card */}
      <div className="flex-1 flex items-start justify-center px-4 pt-6 pb-8">
        <div className="w-full max-w-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-card-lg p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-5 text-center">
              กรอกรหัสหรือชื่อเพื่อเช็คชื่อ
            </h2>

            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  className="input text-center text-lg font-medium tracking-wide"
                  placeholder="เช่น 301 หรือ อาสาจอร์จ"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCheckin()}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <p className="text-xs text-slate-400 text-center mt-2">
                  กรอกรหัสตัวเลข หรือ อาสา+ชื่อเล่น (เช่น อาสาแนน)
                </p>
              </div>

              <button
                className="btn-primary w-full btn-lg text-base gap-2"
                onClick={handleCheckin}
                disabled={loading}
              >
                {loading ? (
                  <span className="animate-spin">⏳</span>
                ) : (
                  <span></span>
                )}
                เช็คชื่อเข้าปฏิบัติหน้าที่
              </button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-slate-400">หรือ</span>
                </div>
              </div>

              <button
                className="btn-outline w-full gap-2"
                onClick={handleCheckCount}
                disabled={loading}
              >
                
                เช็คจำนวนครั้งในเดือนนี้
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>📡</span>
                <span>ระบบจะตรวจสอบตำแหน่ง GPS ของคุณอัตโนมัติ</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-1.5">
                <span>🔒</span>
                <span>ต้องอยู่ในพื้นที่จุดบริการเท่านั้น</span>
              </div>
            </div>
          </div>

          {/* Admin link */}
          <div className="text-center mt-6">
            <a
              href="/admin/login"
              className="text-primary-200 hover:text-white text-sm transition-colors"
            >
              เข้าสู่ระบบผู้ดูแล →
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

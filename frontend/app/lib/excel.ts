import * as XLSX from 'xlsx'

export function exportToExcel(data: any[], filename: string, sheetName: string = 'Sheet1') {
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  XLSX.writeFile(wb, `${filename}.xlsx`)
}

export function exportReportToExcel(
  volunteers: any[],
  year: number,
  month: number,
  minCheckins: number
) {
  const monthNames = [
    '', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
  ]
  const data = volunteers.map((v) => ({
    รหัสประจำตัว: v.volunteer_code,
    ชื่อจริง: v.first_name,
    ชื่อเล่น: v.nickname,
    จำนวนครั้งที่เช็คชื่อ: v.check_count,
    สถานะ: v.check_count >= minCheckins ? 'ผ่าน' : 'ไม่ผ่าน',
  }))
  exportToExcel(data, `รายงานเช็คชื่อ_${monthNames[month]}_${year + 543}`, 'รายงาน')
}

export function exportDetailToExcel(volunteer: any, checkins: any[], year: number, month: number) {
  const monthNames = [
    '', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
  ]
  const data = checkins.map((c, i) => ({
    ครั้งที่: i + 1,
    วันที่: new Date(c.check_date).toLocaleDateString('th-TH'),
    เวลา: c.check_time,
  }))
  exportToExcel(
    data,
    `รายละเอียด_${volunteer.nickname}_${monthNames[month]}_${year + 543}`,
    'รายละเอียด'
  )
}

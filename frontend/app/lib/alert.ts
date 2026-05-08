'use client'
import Swal from 'sweetalert2'

// ตั้งค่า default สำหรับ SweetAlert2 ให้ใช้ font Kanit
const swalBase = Swal.mixin({
  customClass: {
    container: 'font-kanit',
    popup: 'rounded-3xl font-kanit',
    title: 'text-xl font-semibold',
    confirmButton: 'btn-primary rounded-xl px-6 py-2.5',
    cancelButton: 'btn-outline rounded-xl px-6 py-2.5',
    denyButton: 'btn-danger rounded-xl px-6 py-2.5',
  },
  buttonsStyling: false,
  fontFamily: 'Kanit, sans-serif',
})

export const alert = {
  success: (title: string, text?: string) =>
    swalBase.fire({ icon: 'success', title, text, timer: 2500, showConfirmButton: false }),

  error: (title: string, text?: string) =>
    swalBase.fire({ icon: 'error', title, text }),

  warning: (title: string, text?: string) =>
    swalBase.fire({ icon: 'warning', title, text }),

  info: (title: string, text?: string) =>
    swalBase.fire({ icon: 'info', title, text }),

  confirm: (title: string, text?: string) =>
    swalBase.fire({
      icon: 'question',
      title,
      text,
      showCancelButton: true,
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก',
    }),

  confirmDelete: (name?: string) =>
    swalBase.fire({
      icon: 'warning',
      title: 'ยืนยันการลบ',
      text: name ? `ต้องการลบ "${name}" ใช่หรือไม่?` : 'ต้องการลบข้อมูลนี้ใช่หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#e11d48',
    }),

  loading: (title: string = 'กำลังโหลด...') =>
    swalBase.fire({
      title,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    }),

  close: () => Swal.close(),

  checkinSuccess: (data: {
    first_name: string
    nickname: string
    check_datetime_display: string
  }) =>
    swalBase.fire({
      icon: 'success',
      title: 'เช็คชื่อสำเร็จ! ✅',
      html: `
        <div class="text-center space-y-1 mt-2">
          <p class="text-lg font-semibold text-slate-800">${data.first_name} (${data.nickname})</p>
          <p class="text-sm text-slate-500">${data.check_datetime_display}</p>
        </div>
      `,
      timer: 3000,
      showConfirmButton: false,
    }),
}

export default alert

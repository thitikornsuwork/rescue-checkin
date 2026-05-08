const express = require('express');
const router = express.Router();
const db = require('../config/db');
const moment = require('moment-timezone');

const TZ = 'Asia/Bangkok';

// Helper: แปลงรหัสหรือชื่อ -> ค้นหาอาสา
async function findVolunteer(input) {
  const trimmed = input.trim();
  let query, params;

  // ถ้าเป็นตัวเลขล้วน -> ค้นหาจาก volunteer_code
  if (/^\d+$/.test(trimmed)) {
    query = `SELECT * FROM volunteers WHERE volunteer_code = ? AND deleted_at IS NULL LIMIT 1`;
    params = [trimmed];
  } else {
    // ถ้ามีคำว่า "อาสา" ขึ้นต้น -> ตัดออกแล้วค้นหาจาก nickname
    let nickname = trimmed;
    if (trimmed.startsWith('อาสา')) {
      nickname = trimmed.substring(3).trim();
    }
    query = `SELECT * FROM volunteers WHERE nickname = ? AND deleted_at IS NULL LIMIT 1`;
    params = [nickname];
  }

  const [rows] = await db.execute(query, params);
  return rows[0] || null;
}

// Helper: คำนวณระยะห่าง GPS (Haversine)
function getDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// POST /api/checkin - เช็คชื่อ
router.post('/', async (req, res) => {
  try {
    const { input, latitude, longitude } = req.body;

    if (!input || input.trim() === '') {
      return res.status(400).json({ success: false, message: 'กรุณากรอกรหัสหรือชื่อ' });
    }

    // โหลด settings
    const [settingRows] = await db.execute('SELECT setting_key, setting_value FROM settings');
    const settings = {};
    settingRows.forEach((r) => (settings[r.setting_key] = r.setting_value));

    const centerLat = parseFloat(settings.gps_center_lat);
    const centerLng = parseFloat(settings.gps_center_lng);
    const radius = parseFloat(settings.gps_radius_meters);
    const allowDuplicate = settings.allow_duplicate_daily === 'true';
    const startHour = parseInt(settings.checkin_start_hour);
    const endHour = parseInt(settings.checkin_end_hour);

    // ตรวจสอบ GPS
    if (latitude == null || longitude == null) {
      return res.status(400).json({ success: false, message: 'ไม่สามารถรับพิกัด GPS ได้ กรุณาเปิดอนุญาต Location' });
    }

    const distance = getDistanceMeters(latitude, longitude, centerLat, centerLng);
    if (distance > radius) {
      return res.status(400).json({
        success: false,
        message: `คุณไม่ได้อยู่ในพื้นที่จุดบริการ (ห่าง ${Math.round(distance)} เมตร)`,
        code: 'OUT_OF_AREA',
      });
    }

    // ค้นหาอาสา
    const volunteer = await findVolunteer(input);
    if (!volunteer) {
      return res.status(404).json({ success: false, message: 'ไม่พบข้อมูลอาสาสมัครในระบบ' });
    }

    // ตรวจสอบสถานะ
    if (volunteer.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'ไม่สามารถเช็คชื่อได้ กรุณาติดต่อกรรมการจุด',
        code: 'SUSPENDED',
      });
    }

    const now = moment().tz(TZ);
    const currentHour = now.hour();

    // ตรวจสอบเวลา
    if (currentHour < startHour || currentHour > endHour) {
      return res.status(400).json({
        success: false,
        message: `เช็คชื่อได้เฉพาะช่วง ${startHour}:00 - ${endHour}:59 น.`,
      });
    }

    const todayDate = now.format('YYYY-MM-DD');

    // ตรวจสอบเช็คชื่อซ้ำ
    if (!allowDuplicate) {
      const [existRows] = await db.execute(
        'SELECT id FROM check_ins WHERE volunteer_id = ? AND check_date = ? LIMIT 1',
        [volunteer.id, todayDate]
      );
      if (existRows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'คุณได้เช็คชื่อในวันนี้แล้ว',
          code: 'ALREADY_CHECKED',
        });
      }
    }

    // บันทึกการเช็คชื่อ
    const checkTime = now.format('HH:mm:ss');
    await db.execute(
      'INSERT INTO check_ins (volunteer_id, check_date, check_time, latitude, longitude) VALUES (?, ?, ?, ?, ?)',
      [volunteer.id, todayDate, checkTime, latitude, longitude]
    );

    return res.json({
      success: true,
      message: 'เช็คชื่อสำเร็จ',
      data: {
        volunteer_code: volunteer.volunteer_code,
        first_name: volunteer.first_name,
        nickname: volunteer.nickname,
        check_date: now.format('DD/MM/YYYY'),
        check_time: now.format('HH:mm:ss'),
        check_datetime_display: now.format('วันที่ DD/MM/YYYY เวลา HH:mm น.'),
      },
    });
  } catch (err) {
    console.error('Check-in error:', err);
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด กรุณาลองใหม่' });
  }
});

// POST /api/checkin/count - เช็คจำนวนครั้งในเดือน
router.post('/count', async (req, res) => {
  try {
    const { input } = req.body;

    if (!input || input.trim() === '') {
      return res.status(400).json({ success: false, message: 'กรุณากรอกรหัสหรือชื่อ' });
    }

    const volunteer = await findVolunteer(input);
    if (!volunteer) {
      return res.status(404).json({ success: false, message: 'ไม่พบข้อมูลอาสาสมัครในระบบ' });
    }

    const now = moment().tz(TZ);
    const year = now.year();
    const month = now.month() + 1;

    const [countRows] = await db.execute(
      `SELECT COUNT(*) as count FROM check_ins 
       WHERE volunteer_id = ? AND YEAR(check_date) = ? AND MONTH(check_date) = ?`,
      [volunteer.id, year, month]
    );

    const [settingRows] = await db.execute(
      "SELECT setting_value FROM settings WHERE setting_key = 'min_checkins_per_month'"
    );
    const minCheckins = parseInt(settingRows[0]?.setting_value || 4);
    const count = countRows[0].count;

    return res.json({
      success: true,
      data: {
        volunteer_code: volunteer.volunteer_code,
        first_name: volunteer.first_name,
        nickname: volunteer.nickname,
        month: now.format('MMMM YYYY'),
        check_count: count,
        min_required: minCheckins,
        is_sufficient: count >= minCheckins,
      },
    });
  } catch (err) {
    console.error('Count error:', err);
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด กรุณาลองใหม่' });
  }
});

module.exports = router;

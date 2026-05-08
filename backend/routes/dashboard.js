const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/auth');
const moment = require('moment-timezone');

const TZ = 'Asia/Bangkok';

// GET /api/dashboard - ข้อมูล Dashboard
router.get('/', authMiddleware, async (req, res) => {
  try {
    const now = moment().tz(TZ);
    const year = now.year();
    const month = now.month() + 1;

    const [settingRows] = await db.execute(
      "SELECT setting_value FROM settings WHERE setting_key = 'min_checkins_per_month'"
    );
    const minCheckins = parseInt(settingRows[0]?.setting_value || 4);

    // 1. จำนวนอาสาทั้งหมดที่ active
    const [[totalRow]] = await db.execute(
      "SELECT COUNT(*) as total FROM volunteers WHERE status='active' AND deleted_at IS NULL"
    );

    // 2. จำนวนคนที่เช็คชื่อในเดือนนี้ (active)
    const [[checkedRow]] = await db.execute(
      `SELECT COUNT(DISTINCT ci.volunteer_id) as total
       FROM check_ins ci
       JOIN volunteers v ON ci.volunteer_id = v.id
       WHERE YEAR(ci.check_date) = ? AND MONTH(ci.check_date) = ?
         AND v.status = 'active' AND v.deleted_at IS NULL`,
      [year, month]
    );

    // 3. จำนวนคนที่เช็คชื่อน้อยกว่าขั้นต่ำ (active)
    const [belowMinRows] = await db.execute(
      `SELECT v.id,
        COUNT(ci.id) as check_count
       FROM volunteers v
       LEFT JOIN check_ins ci ON v.id = ci.volunteer_id
         AND YEAR(ci.check_date) = ? AND MONTH(ci.check_date) = ?
       WHERE v.status = 'active' AND v.deleted_at IS NULL
       GROUP BY v.id
       HAVING check_count < ?`,
      [year, month, minCheckins]
    );

    // 4. Top 5 เช็คชื่อบ่อยสุดในเดือนนี้
    const [topCheckers] = await db.execute(
      `SELECT v.volunteer_code, v.first_name, v.nickname, COUNT(ci.id) as check_count
       FROM check_ins ci
       JOIN volunteers v ON ci.volunteer_id = v.id
       WHERE YEAR(ci.check_date) = ? AND MONTH(ci.check_date) = ?
         AND v.status = 'active' AND v.deleted_at IS NULL
       GROUP BY v.id
       ORDER BY check_count DESC
       LIMIT 5`,
      [year, month]
    );

    // 5. Top 5 คนที่ไม่ได้เช็คชื่อนานที่สุด (active)
    const [leastActive] = await db.execute(
      `SELECT v.volunteer_code, v.first_name, v.nickname,
        MAX(ci.check_date) as last_check_date,
        DATEDIFF(CURDATE(), MAX(ci.check_date)) as days_since
       FROM volunteers v
       LEFT JOIN check_ins ci ON v.id = ci.volunteer_id
       WHERE v.status = 'active' AND v.deleted_at IS NULL
       GROUP BY v.id
       ORDER BY last_check_date IS NOT NULL ASC, last_check_date ASC, days_since DESC
       LIMIT 5`
    );

    return res.json({
      success: true,
      data: {
        total_active: totalRow.total,
        checked_this_month: checkedRow.total,
        below_minimum: belowMinRows.length,
        min_checkins: minCheckins,
        top_checkers: topCheckers,
        least_active: leastActive,
        month: now.format('MMMM YYYY'),
      },
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// GET /api/dashboard/report - รายงานรายคน
router.get('/report', authMiddleware, async (req, res) => {
  try {
    const { year, month, filter } = req.query;
    const now = moment().tz(TZ);
    const targetYear = parseInt(year || now.year());
    const targetMonth = parseInt(month || now.month() + 1);

    const [settingRows] = await db.execute(
      "SELECT setting_value FROM settings WHERE setting_key = 'min_checkins_per_month'"
    );
    const minCheckins = parseInt(settingRows[0]?.setting_value || 4);

    let query = `
      SELECT v.id, v.volunteer_code, v.first_name, v.nickname,
             vt.type_name as vehicle_type_name, v.vehicle_code,
             COUNT(ci.id) as check_count
      FROM volunteers v
      LEFT JOIN vehicle_types vt ON v.vehicle_type_id = vt.id
      LEFT JOIN check_ins ci ON v.id = ci.volunteer_id
        AND YEAR(ci.check_date) = ? AND MONTH(ci.check_date) = ?
      WHERE v.deleted_at IS NULL AND v.status = 'active'
      GROUP BY v.id
    `;
    const params = [targetYear, targetMonth];

    if (filter === 'above') {
      query += ` HAVING check_count >= ?`;
      params.push(minCheckins);
    } else if (filter === 'below') {
      query += ` HAVING check_count < ?`;
      params.push(minCheckins);
    }

    query += ` ORDER BY v.volunteer_code ASC`;

    const [rows] = await db.execute(query, params);
    return res.json({
      success: true,
      data: rows,
      meta: { year: targetYear, month: targetMonth, min_checkins: minCheckins },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// GET /api/dashboard/volunteer/:id/detail - รายละเอียดเช็คชื่อรายคน
router.get('/volunteer/:id/detail', authMiddleware, async (req, res) => {
  try {
    const { year, month } = req.query;
    const now = moment().tz(TZ);
    const targetYear = parseInt(year || now.year());
    const targetMonth = parseInt(month || now.month() + 1);

    const [vRows] = await db.execute(
      `SELECT v.*, vt.type_name as vehicle_type_name FROM volunteers v
       LEFT JOIN vehicle_types vt ON v.vehicle_type_id = vt.id
       WHERE v.id = ? AND v.deleted_at IS NULL`,
      [req.params.id]
    );
    if (vRows.length === 0) return res.status(404).json({ success: false, message: 'ไม่พบข้อมูล' });

    const [checkins] = await db.execute(
      `SELECT id, check_date, check_time FROM check_ins
       WHERE volunteer_id = ? AND YEAR(check_date) = ? AND MONTH(check_date) = ?
       ORDER BY check_date ASC, check_time ASC`,
      [req.params.id, targetYear, targetMonth]
    );

    return res.json({
      success: true,
      data: { volunteer: vRows[0], checkins },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

module.exports = router;

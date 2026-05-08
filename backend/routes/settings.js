const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/auth');

// GET /api/settings
router.get('/', authMiddleware, async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM settings ORDER BY id');
  return res.json({ success: true, data: rows });
});

// PUT /api/settings - อัพเดตหลายค่าพร้อมกัน
router.put('/', authMiddleware, async (req, res) => {
  try {
    const updates = req.body; // { key: value, ... }
    for (const [key, value] of Object.entries(updates)) {
      await db.execute('UPDATE settings SET setting_value = ? WHERE setting_key = ?', [
        String(value),
        key,
      ]);
    }
    return res.json({ success: true, message: 'บันทึกการตั้งค่าสำเร็จ' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// GET /api/settings/public - ค่าที่หน้า public ใช้ได้
router.get('/public', async (req, res) => {
  const [rows] = await db.execute(
    "SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('station_name','gps_center_lat','gps_center_lng','gps_radius_meters')"
  );
  const data = {};
  rows.forEach((r) => (data[r.setting_key] = r.setting_value));
  return res.json({ success: true, data });
});

// ===== Vehicle Types =====

// GET /api/settings/vehicle-types
router.get('/vehicle-types', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM vehicle_types ORDER BY type_name');
  return res.json({ success: true, data: rows });
});

// POST /api/settings/vehicle-types
router.post('/vehicle-types', authMiddleware, async (req, res) => {
  try {
    const { type_name } = req.body;
    if (!type_name) return res.status(400).json({ success: false, message: 'กรุณากรอกชื่อประเภทรถ' });

    const [exist] = await db.execute('SELECT id FROM vehicle_types WHERE type_name = ?', [type_name]);
    if (exist.length > 0) return res.status(400).json({ success: false, message: 'ประเภทรถนี้มีอยู่แล้ว' });

    const [result] = await db.execute('INSERT INTO vehicle_types (type_name) VALUES (?)', [type_name]);
    return res.json({ success: true, data: { id: result.insertId, type_name } });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// DELETE /api/settings/vehicle-types/:id
router.delete('/vehicle-types/:id', authMiddleware, async (req, res) => {
  try {
    await db.execute('DELETE FROM vehicle_types WHERE id = ?', [req.params.id]);
    return res.json({ success: true, message: 'ลบสำเร็จ' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'ไม่สามารถลบได้ อาจมีข้อมูลอาสาที่ใช้ประเภทนี้อยู่' });
  }
});

module.exports = router;

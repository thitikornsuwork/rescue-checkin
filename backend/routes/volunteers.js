const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/auth');

// GET /api/volunteers - รายชื่ออาสา (admin)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { search, vehicle_type_id, status } = req.query;
    let query = `
      SELECT v.*, vt.type_name as vehicle_type_name
      FROM volunteers v
      LEFT JOIN vehicle_types vt ON v.vehicle_type_id = vt.id
      WHERE v.deleted_at IS NULL
    `;
    const params = [];

    if (search) {
      query += ` AND (v.volunteer_code LIKE ? OR v.first_name LIKE ? OR v.nickname LIKE ? OR v.vehicle_code LIKE ? OR vt.type_name LIKE ?)`;
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }
    if (vehicle_type_id) {
      query += ` AND v.vehicle_type_id = ?`;
      params.push(vehicle_type_id);
    }
    if (status) {
      query += ` AND v.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY v.volunteer_code ASC`;

    const [rows] = await db.execute(query, params);
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// GET /api/volunteers/:id
router.get('/:id', authMiddleware, async (req, res) => {
  const [rows] = await db.execute(
    `SELECT v.*, vt.type_name as vehicle_type_name FROM volunteers v
     LEFT JOIN vehicle_types vt ON v.vehicle_type_id = vt.id
     WHERE v.id = ? AND v.deleted_at IS NULL`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ success: false, message: 'ไม่พบข้อมูล' });
  return res.json({ success: true, data: rows[0] });
});

// POST /api/volunteers - สร้าง
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { volunteer_code, first_name, nickname, vehicle_type_id, vehicle_code } = req.body;

    if (!volunteer_code || !first_name || !nickname) {
      return res.status(400).json({ success: false, message: 'กรุณากรอกข้อมูลที่จำเป็น' });
    }

    const [exist] = await db.execute(
      'SELECT id FROM volunteers WHERE volunteer_code = ? AND deleted_at IS NULL',
      [volunteer_code]
    );
    if (exist.length > 0) {
      return res.status(400).json({ success: false, message: 'รหัสประจำตัวนี้มีอยู่แล้ว' });
    }

    const [result] = await db.execute(
      `INSERT INTO volunteers (volunteer_code, first_name, nickname, vehicle_type_id, vehicle_code, status)
       VALUES (?, ?, ?, ?, ?, 'active')`,
      [volunteer_code, first_name, nickname, vehicle_type_id || null, vehicle_code || null]
    );

    return res.json({ success: true, message: 'สร้างข้อมูลสำเร็จ', data: { id: result.insertId } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// PUT /api/volunteers/:id - แก้ไข
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { volunteer_code, first_name, nickname, vehicle_type_id, vehicle_code } = req.body;
    const { id } = req.params;

    const [exist] = await db.execute(
      'SELECT id FROM volunteers WHERE volunteer_code = ? AND id != ? AND deleted_at IS NULL',
      [volunteer_code, id]
    );
    if (exist.length > 0) {
      return res.status(400).json({ success: false, message: 'รหัสประจำตัวนี้มีอยู่แล้ว' });
    }

    await db.execute(
      `UPDATE volunteers SET volunteer_code=?, first_name=?, nickname=?, 
       vehicle_type_id=?, vehicle_code=? WHERE id=? AND deleted_at IS NULL`,
      [volunteer_code, first_name, nickname, vehicle_type_id || null, vehicle_code || null, id]
    );

    return res.json({ success: true, message: 'แก้ไขข้อมูลสำเร็จ' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// PATCH /api/volunteers/:id/status - เปลี่ยนสถานะ
router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'สถานะไม่ถูกต้อง' });
    }
    await db.execute('UPDATE volunteers SET status=? WHERE id=? AND deleted_at IS NULL', [
      status,
      req.params.id,
    ]);
    return res.json({ success: true, message: 'เปลี่ยนสถานะสำเร็จ' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// DELETE /api/volunteers/:id - Soft delete
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await db.execute('UPDATE volunteers SET deleted_at=NOW() WHERE id=?', [req.params.id]);
    return res.json({ success: true, message: 'ลบข้อมูลสำเร็จ' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// GET /api/volunteers/:id/checkins - ประวัติเช็คชื่อ
router.get('/:id/checkins', authMiddleware, async (req, res) => {
  try {
    const { year, month } = req.query;
    let query = `SELECT * FROM check_ins WHERE volunteer_id = ?`;
    const params = [req.params.id];

    if (year && month) {
      query += ` AND YEAR(check_date) = ? AND MONTH(check_date) = ?`;
      params.push(year, month);
    }
    query += ` ORDER BY check_date DESC, check_time DESC`;

    const [rows] = await db.execute(query, params);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

module.exports = router;

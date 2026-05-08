-- =============================================
-- ระบบเช็คชื่ออาสาสมัครกู้ภัย
-- Database Schema - MySQL
-- =============================================

CREATE DATABASE IF NOT EXISTS rescue_checkin CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE rescue_checkin;

-- ตาราง settings (การตั้งค่าระบบ)
CREATE TABLE settings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  setting_label VARCHAR(200) NOT NULL,
  setting_description TEXT,
  setting_type ENUM('number','text','boolean','select') DEFAULT 'text',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ตาราง vehicle_types (ประเภทรถ)
CREATE TABLE vehicle_types (
  id INT PRIMARY KEY AUTO_INCREMENT,
  type_name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ตาราง volunteers (อาสาสมัคร)
CREATE TABLE volunteers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  volunteer_code VARCHAR(50) NOT NULL UNIQUE COMMENT 'รหัสประจำตัว (ตัวเลขหรือ อาสา+ชื่อ)',
  first_name VARCHAR(100) NOT NULL,
  nickname VARCHAR(100) NOT NULL,
  vehicle_type_id INT NULL,
  vehicle_code VARCHAR(50) NULL COMMENT 'รหัสประจำรถ เช่น 30-01',
  status ENUM('active','suspended') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  FOREIGN KEY (vehicle_type_id) REFERENCES vehicle_types(id) ON DELETE SET NULL
);

-- ตาราง check_ins (การเช็คชื่อ)
CREATE TABLE check_ins (
  id INT PRIMARY KEY AUTO_INCREMENT,
  volunteer_id INT NOT NULL,
  check_date DATE NOT NULL,
  check_time TIME NOT NULL,
  latitude DECIMAL(10, 8) NULL COMMENT 'พิกัด GPS',
  longitude DECIMAL(11, 8) NULL COMMENT 'พิกัด GPS',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (volunteer_id) REFERENCES volunteers(id) ON DELETE CASCADE,
  INDEX idx_volunteer_date (volunteer_id, check_date),
  INDEX idx_check_date (check_date)
);

-- ตาราง admins (ผู้ดูแลระบบ)
CREATE TABLE admins (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
  full_name VARCHAR(200),
  is_super_admin BOOLEAN DEFAULT FALSE,
  last_login TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =============================================
-- ข้อมูลเริ่มต้น
-- =============================================

-- ค่า settings เริ่มต้น
INSERT INTO settings (setting_key, setting_value, setting_label, setting_description, setting_type) VALUES
('min_checkins_per_month', '4', 'จำนวนขั้นต่ำต่อเดือน', 'จำนวนครั้งขั้นต่ำที่อาสาต้องเช็คชื่อในแต่ละเดือน', 'number'),
('gps_center_lat', '17.364853', 'ละติจูดจุดศูนย์กลาง', 'ละติจูดของจุดที่อนุญาตให้เช็คชื่อ', 'text'),
('gps_center_lng', '102.815651', 'ลองจิจูดจุดศูนย์กลาง', 'ลองจิจูดของจุดที่อนุญาตให้เช็คชื่อ', 'text'),
('gps_radius_meters', '500', 'รัศมีที่อนุญาต (เมตร)', 'รัศมีในหน่วยเมตรที่อนุญาตให้เช็คชื่อได้', 'number'),
('station_name', 'สถานีกู้ภัย', 'ชื่อสถานี', 'ชื่อสถานีที่แสดงบนหน้าเว็บ', 'text'),
('allow_duplicate_daily', 'false', 'อนุญาตเช็คชื่อซ้ำในวันเดียว', 'อนุญาตให้เช็คชื่อมากกว่า 1 ครั้งต่อวัน', 'boolean'),
('checkin_start_hour', '0', 'เวลาเริ่มต้นที่อนุญาต (ชั่วโมง)', 'เวลาแรกสุดที่อนุญาตให้เช็คชื่อ (0-23)', 'number'),
('checkin_end_hour', '23', 'เวลาสิ้นสุดที่อนุญาต (ชั่วโมง)', 'เวลาสุดท้ายที่อนุญาตให้เช็คชื่อ (0-23)', 'number');

-- ประเภทรถเริ่มต้น
INSERT INTO vehicle_types (type_name) VALUES
('รถกู้ภัย'),
('รถพยาบาล'),
('รถบรรทุกน้ำ'),
('น.เขต'),
('รถส่วนตัว');

-- Admin เริ่มต้น (password: admin1234)
-- bcrypt hash ของ "admin1234"
INSERT INTO admins (username, password_hash, full_name, is_super_admin) VALUES
('admin', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ผู้ดูแลระบบ', TRUE);

-- ข้อมูล volunteers ตัวอย่าง
INSERT INTO volunteers (volunteer_code, first_name, nickname, vehicle_type_id, vehicle_code, status) VALUES
('001', 'สมชาย', 'จอร์จ', 1, '30-01', 'active'),
('002', 'สมหญิง', 'แนน', 2, '30-02', 'active'),
('003', 'ประสิทธิ์', 'อ๊อด', 1, '30-03', 'active'),
('004', 'วิไล', 'แอ๋ม', 3, NULL, 'active'),
('005', 'มานะ', 'โบ้ท', 4, '30-04', 'active'),
('006', 'สุนีย์', 'นิ้ง', NULL, NULL, 'suspended');

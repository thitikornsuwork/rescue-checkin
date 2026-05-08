const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'rescue_checkin',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+07:00',
  decimalNumbers: true,
});

pool.getConnection().then(conn => {
  conn.execute("SET NAMES 'utf8mb4'");
  conn.execute("SET CHARACTER SET utf8mb4");
  conn.release();
}).catch(console.error);

module.exports = pool;

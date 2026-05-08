const bcrypt = require('bcrypt')

async function test() {
  const password = 'admin1234'
  const hash = await bcrypt.hash(password, 10)
  console.log('New hash:', hash)
  
  const result = await bcrypt.compare(password, hash)
  console.log('Compare result:', result)
  
  // ทดสอบกับ hash ในฐานข้อมูล
  const db = require('./config/db')
  const [rows] = await db.execute('SELECT password_hash FROM admins WHERE username = ?', ['admin'])
  console.log('Hash in DB:', rows[0].password_hash)
  
  const dbResult = await bcrypt.compare(password, rows[0].password_hash)
  console.log('Compare with DB hash:', dbResult)
  
  process.exit(0)
}

test().catch(console.error)

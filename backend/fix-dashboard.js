const fs = require('fs')
let content = fs.readFileSync('./routes/dashboard.js', 'utf8')
content = content.replace(
  'ORDER BY last_check_date ASC NULLS FIRST, days_since DESC',
  'ORDER BY last_check_date IS NOT NULL ASC, last_check_date ASC, days_since DESC'
)
fs.writeFileSync('./routes/dashboard.js', content)
console.log('Fixed!')

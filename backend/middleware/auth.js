const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'ไม่พบ Token กรุณาล็อกอินใหม่' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Token ไม่ถูกต้องหรือหมดอายุ กรุณาล็อกอินใหม่' });
  }
};

module.exports = authMiddleware;

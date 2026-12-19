const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const config = require('../config/env');
const { verifyPassword } = require('../utils/password');

async function login(req, res, next) {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Missing credentials' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT username, password, role FROM admin_users WHERE username = $1',
      [String(username).trim()]
    );

    const user = rows[0];
    if (!user || !verifyPassword(password, user.password)) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const role = user.role || 'Administrator';
    const token = jwt.sign(
      { username: user.username, role },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    return res.json({
      success: true,
      session: 'active',
      token,
      username: user.username,
      role
    });
  } catch (err) {
    return next(err);
  }
}

function getCurrentUser(req, res) {
  return res.json({
    success: true,
    user: {
      username: req.user.username,
      role: req.user.role || 'Administrator'
    }
  });
}

module.exports = {
  login,
  getCurrentUser
};

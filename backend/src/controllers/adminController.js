const { pool } = require('../config/db');
const { hashPassword } = require('../utils/password');

async function getAdmins(_req, res, next) {
  try {
    const { rows } = await pool.query(
      'SELECT username, role FROM admin_users ORDER BY username'
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
}

async function createAdmin(req, res, next) {
  const { username, password, role = 'Administrator' } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: 'Missing username or password' });
  }

  try {
    const trimmedUsername = String(username).trim();
    const existing = await pool.query(
      'SELECT COUNT(*)::int AS count FROM admin_users WHERE username = $1',
      [trimmedUsername]
    );
    if (existing.rows[0].count > 0) {
      return res.status(409).json({ message: 'Username already exists' });
    }

    const hashed = hashPassword(String(password));
    await pool.query(
      'INSERT INTO admin_users (username, password, role) VALUES ($1, $2, $3)',
      [trimmedUsername, hashed, role]
    );
    return res.status(201).json({ success: true });
  } catch (err) {
    return next(err);
  }
}

async function updateAdmin(req, res, next) {
  const { username } = req.params;
  const { password, role } = req.body || {};

  if (!role) {
    return res.status(400).json({ message: 'Missing role' });
  }

  try {
    let result;
    if (password) {
      const hashed = hashPassword(String(password));
      result = await pool.query(
        'UPDATE admin_users SET password = $1, role = $2 WHERE username = $3',
        [hashed, role, username]
      );
    } else {
      result = await pool.query(
        'UPDATE admin_users SET role = $1 WHERE username = $2',
        [role, username]
      );
    }

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

async function deleteAdmin(req, res, next) {
  const { username } = req.params;
  if (username === 'admin') {
    return res.status(403).json({ message: 'Cannot delete default admin user' });
  }

  try {
    const result = await pool.query('DELETE FROM admin_users WHERE username = $1', [username]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Admin user not found' });
    }
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdmins,
  createAdmin,
  updateAdmin,
  deleteAdmin
};

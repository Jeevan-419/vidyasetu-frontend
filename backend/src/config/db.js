const { Pool } = require('pg');
const config = require('./env');

const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  ssl: config.db.ssl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

/**
 * Non-destructively ensures required tables exist and preserves all existing data.
 */
async function ensureSchema() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS admin_users (
        username VARCHAR(50) PRIMARY KEY,
        password VARCHAR(50) NOT NULL,
        role VARCHAR(50) DEFAULT 'Administrator'
      )
    `);
    await client.query(`
      ALTER TABLE admin_users
      ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'Administrator'
    `);
    await client.query(`
      ALTER TABLE admin_users
      ALTER COLUMN password TYPE VARCHAR(255)
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS students (
        id VARCHAR(50) PRIMARY KEY,
        roll_number INT UNIQUE NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        middle_name VARCHAR(100),
        last_name VARCHAR(100) NOT NULL,
        class VARCHAR(50) NOT NULL,
        section VARCHAR(50) NOT NULL,
        aadhaar VARCHAR(50),
        parent_name VARCHAR(150),
        parent_phone VARCHAR(50),
        address TEXT,
        attendance_pct INT DEFAULT 100,
        cgpa VARCHAR(50),
        pending_fees INT DEFAULT 0,
        grades TEXT
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS attendance (
        attendance_date DATE NOT NULL,
        student_id VARCHAR(50) NOT NULL,
        status VARCHAR(5) NOT NULL,
        PRIMARY KEY (attendance_date, student_id),
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS payment_history (
        invoice_no VARCHAR(50) PRIMARY KEY,
        student_name VARCHAR(200) NOT NULL,
        roll_number INT NOT NULL,
        fee_type VARCHAR(100) NOT NULL,
        amount_paid INT NOT NULL,
        payment_date DATE NOT NULL,
        tx_id VARCHAR(100) UNIQUE NOT NULL,
        status VARCHAR(50) NOT NULL
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS teachers (
        teacher_id VARCHAR(50) PRIMARY KEY,
        teacher_name VARCHAR(150) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        subject VARCHAR(100) NOT NULL,
        assigned_class VARCHAR(20) NOT NULL,
        section VARCHAR(20) NOT NULL,
        email VARCHAR(150),
        phone VARCHAR(50) NOT NULL,
        qualification VARCHAR(150),
        experience INT DEFAULT 0,
        status VARCHAR(50) DEFAULT 'Available',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS ptm_meetings (
        id VARCHAR(60) PRIMARY KEY,
        student_id VARCHAR(50) NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        student_name VARCHAR(200) NOT NULL,
        parent_name VARCHAR(150),
        parent_phone VARCHAR(50) NOT NULL DEFAULT '',
        scheduled_date DATE NOT NULL,
        scheduled_time VARCHAR(20) DEFAULT '10:00',
        notes TEXT DEFAULT '',
        status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Ensure default admin exists only if missing
    const { rows } = await client.query(
      'SELECT COUNT(*)::int AS count FROM admin_users WHERE username = $1',
      ['admin']
    );
    if (rows[0].count === 0) {
      await client.query(
        'INSERT INTO admin_users (username, password, role) VALUES ($1, $2, $3)',
        ['admin', 'admin123', 'Administrator']
      );
      console.log('Default admin user ensured.');
    }
  } finally {
    client.release();
  }
}

module.exports = {
  pool,
  ensureSchema
};

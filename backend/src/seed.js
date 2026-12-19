require('dotenv').config();
const { ensureSchema, pool } = require('./config/db');
const { hashPassword } = require('./utils/password');

async function seedTestAdmin() {
  const username = process.env.TEST_USER;
  const password = process.env.TEST_PASSWORD;

  if (!username || !password) {
    console.log('TEST_USER or TEST_PASSWORD not set; skipping test admin seed.');
    return;
  }

  await ensureSchema();
  const hashed = hashPassword(password);

  await pool.query(
    `INSERT INTO admin_users (username, password, role)
     VALUES ($1, $2, 'Administrator')
     ON CONFLICT (username) DO UPDATE SET password = EXCLUDED.password`,
    [username.trim(), hashed]
  );

  console.log(`Seeded test admin user: ${username}`);
}

seedTestAdmin()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Failed to seed test admin:', err);
    await pool.end();
    process.exit(1);
  });

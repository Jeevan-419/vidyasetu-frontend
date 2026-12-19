const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  port: parseInt(process.env.PORT, 10) || 5000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    database: process.env.DB_NAME || 'gurukul_dashboard',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'vidyasetu_dev_fallback_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '12h'
  },
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
};

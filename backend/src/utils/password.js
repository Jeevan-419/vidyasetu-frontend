const crypto = require('crypto');

const SCRYPT_PREFIX = 'scrypt$';

/**
 * Hashes a plaintext password using Node's built-in crypto.scryptSync.
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

/**
 * Verifies a plaintext password against either a scrypt hash or a legacy plaintext password.
 */
function verifyPassword(plainPassword, storedPassword) {
  if (!plainPassword || !storedPassword) return false;

  if (storedPassword.startsWith(SCRYPT_PREFIX)) {
    const parts = storedPassword.split('$');
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    const derived = crypto.scryptSync(plainPassword, salt, 32);
    const storedBuf = Buffer.from(hashHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  }

  const plainBuf = Buffer.from(String(plainPassword), 'utf8');
  const storedBuf = Buffer.from(String(storedPassword), 'utf8');
  if (plainBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(plainBuf, storedBuf);
}

module.exports = {
  hashPassword,
  verifyPassword
};

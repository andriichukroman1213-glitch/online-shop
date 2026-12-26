import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { hashPassword } from '../src/services/password.js';

const password = process.env.ADMIN_PASSWORD;

try {
  if (!config.adminEmail) throw new Error('Заповніть ADMIN_EMAIL у .env');
  if (!password || password.length < 8 || password === 'change-this-to-a-strong-unique-password') {
    throw new Error('Впишіть у .env власний ADMIN_PASSWORD (від 8 символів)');
  }
  await pool.query(
    `INSERT INTO users (email, password_hash, is_admin) VALUES (?, ?, TRUE)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), is_admin = TRUE`,
    [config.adminEmail, await hashPassword(password)]
  );
  console.log(`Адміністратор готовий: ${config.adminEmail}`);
} finally {
  await pool.end();
}

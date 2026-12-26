import { Router } from 'express';
import { config } from '../config.js';
import { pool } from '../db.js';
import { hashPassword, verifyPassword } from '../services/password.js';
import { startSession, endSession, getUser } from '../middleware/session.js';

export const authRouter = Router();

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

// Не більше 10 спроб за 15 хвилин з однієї адреси.
const attempts = new Map();
setInterval(() => attempts.clear(), 15 * 60 * 1000).unref();

function limit(req) {
  const count = (attempts.get(req.ip) ?? 0) + 1;
  attempts.set(req.ip, count);
  if (count > 10) throw fail('Забагато спроб. Спробуйте пізніше.', 429);
}

function credentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body?.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail('Вкажіть правильний email');
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw fail('Пароль має містити від 8 до 128 символів');
  }
  return { email, password };
}

authRouter.post('/register', async (req, res) => {
  limit(req);
  const { email, password } = credentials(req.body);
  if (email === config.adminEmail) throw fail('Ця адреса зарезервована', 409);

  try {
    const [result] = await pool.query('INSERT INTO users (email, password_hash) VALUES (?, ?)', [
      email, await hashPassword(password),
    ]);
    startSession(res, result.insertId);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw fail('Такий email уже зареєстрований', 409);
    throw err;
  }
  res.status(201).json({ ok: true });
});

authRouter.post('/login', async (req, res) => {
  limit(req);
  const { email, password } = credentials(req.body);
  const [[user]] = await pool.query('SELECT id, password_hash FROM users WHERE email = ?', [email]);
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw fail('Неправильний email або пароль', 401);
  }
  startSession(res, user.id);
  res.json({ ok: true });
});

authRouter.post('/logout', (req, res) => {
  endSession(res);
  res.json({ ok: true });
});

authRouter.get('/me', async (req, res) => {
  const user = await getUser(req);
  res.json(user ? { email: user.email, isAdmin: Boolean(user.is_admin) } : null);
});

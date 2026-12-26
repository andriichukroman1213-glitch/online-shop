import { createHmac, timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';
import { pool } from '../db.js';

const COOKIE = 'session';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const options = { httpOnly: true, sameSite: 'lax', secure: config.appUrl.startsWith('https://'), path: '/' };

function sign(value) {
  if (!config.sessionSecret) throw new Error('Заповніть SESSION_SECRET у .env');
  return createHmac('sha256', config.sessionSecret).update(value).digest('base64url');
}

export function startSession(res, userId) {
  const value = `${userId}.${Date.now() + MAX_AGE}`;
  res.cookie(COOKIE, `${value}.${sign(value)}`, { ...options, maxAge: MAX_AGE });
}

export function endSession(res) {
  res.clearCookie(COOKIE, options);
}

export async function getUser(req) {
  const token = req.headers.cookie?.split('; ').find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [id, expires, signature] = token?.split('.') ?? [];
  if (!signature || Number(expires) < Date.now()) return null;

  const expected = Buffer.from(sign(`${id}.${expires}`));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  const [[user]] = await pool.query('SELECT id, email, is_admin FROM users WHERE id = ?', [id]);
  return user ?? null;
}

export async function requireAdmin(req, res, next) {
  const user = await getUser(req);
  if (!user?.is_admin) return res.status(403).json({ error: 'Доступ лише для адміністратора' });
  next();
}

import express, { Router } from 'express';
import { pool } from '../db.js';
import { requireAdmin } from '../middleware/session.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

const fail = (message) => Object.assign(new Error(message), { status: 400 });

// Фото: або завантажене до нас, або зовнішнє посилання https://
const isImageUrl = (url) =>
  typeof url === 'string' && url.length <= 500 && (/^\/images\/\d+$/.test(url) || url.startsWith('https://'));

// Тип визначаємо за вмістом файлу, а не за назвою.
function detectMime(data) {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (data.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'image/png';
  if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

adminRouter.post('/images', express.raw({ type: 'image/*', limit: '2mb' }), async (req, res) => {
  const mime = Buffer.isBuffer(req.body) && detectMime(req.body);
  if (!mime) throw fail('Підтримуються лише JPG, PNG та WEBP');
  const [result] = await pool.query('INSERT INTO images (mime, data) VALUES (?, ?)', [mime, req.body]);
  res.status(201).json({ url: `/images/${result.insertId}` });
});

adminRouter.get('/products', async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, price_cents, currency, stock, is_active, image_url FROM products ORDER BY id DESC');
  res.json(rows);
});

adminRouter.post('/products', async (req, res) => {
  const { name, description = '', price, stock, imageUrl = '' } = req.body ?? {};
  const priceCents = Math.round(Number(price) * 100);
  if (typeof name !== 'string' || !name.trim() || name.length > 200) throw fail('Вкажіть назву (до 200 символів)');
  if (typeof description !== 'string' || description.length > 5000) throw fail('Опис задовгий');
  if (!Number.isInteger(priceCents) || priceCents < 1 || priceCents > 100_000_000) throw fail('Неправильна ціна');
  if (!Number.isInteger(Number(stock)) || stock < 0 || stock > 1_000_000) throw fail('Неправильна кількість');
  if (imageUrl !== '' && !isImageUrl(imageUrl)) throw fail('Неправильне фото');

  const [result] = await pool.query(
    'INSERT INTO products (name, description, price_cents, stock, image_url) VALUES (?, ?, ?, ?, ?)',
    [name.trim(), description.trim(), priceCents, Number(stock), imageUrl || null]
  );
  res.status(201).json({ id: String(result.insertId) });
});

// Ховаємо замість видалення, щоб не зламати старі замовлення.
adminRouter.patch('/products/:id', async (req, res) => {
  const { isActive, imageUrl } = req.body ?? {};
  if (typeof isActive === 'boolean') {
    await pool.query('UPDATE products SET is_active = ? WHERE id = ?', [isActive, req.params.id]);
  } else if (isImageUrl(imageUrl)) {
    await pool.query('UPDATE products SET image_url = ? WHERE id = ?', [imageUrl, req.params.id]);
  } else {
    throw fail('Неправильний запит');
  }
  res.json({ ok: true });
});

// Товар, який уже купували, лише ховаємо: інакше зламається історія замовлень.
adminRouter.delete('/products/:id', async (req, res) => {
  const { id } = req.params;
  const [[ordered]] = await pool.query('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1', [id]);
  if (ordered) {
    await pool.query('UPDATE products SET is_active = FALSE WHERE id = ?', [id]);
    return res.json({ deleted: false });
  }
  await pool.query('DELETE FROM products WHERE id = ?', [id]);
  res.json({ deleted: true });
});

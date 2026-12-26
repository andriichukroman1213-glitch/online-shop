import { Router } from 'express';
import { pool } from '../db.js';
import { createPayPalOrder, capturePayPalOrder, formatAmount } from '../services/paypal.js';
import { sendOrderNotification } from '../services/mail.js';

export const checkoutRouter = Router();

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

async function inTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

// Від браузера беремо лише id і кількість. Ціни завжди з бази.
checkoutRouter.post('/', async (req, res) => {
  const { email, items } = req.body ?? {};
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw fail('Вкажіть правильний email');
  }
  const entries = Object.entries(items ?? {});
  const valid = entries.every(([id, q]) => /^\d+$/.test(id) && Number.isInteger(q) && q > 0 && q <= 100);
  if (!entries.length || entries.length > 50 || !valid) throw fail('Неправильний вміст кошика');

  const [products] = await pool.query(
    'SELECT id, price_cents, currency, stock FROM products WHERE is_active = TRUE AND id IN (?)',
    [entries.map(([id]) => id)]
  );

  const lines = entries.map(([id, quantity]) => {
    const product = products.find((p) => String(p.id) === id);
    if (!product || product.stock < quantity) throw fail('Деяких товарів уже немає. Оновіть кошик.', 409);
    return { product, quantity };
  });

  const { currency } = lines[0].product;
  if (lines.some((l) => l.product.currency !== currency)) throw fail('Товари в різних валютах');
  const totalCents = lines.reduce((sum, l) => sum + l.product.price_cents * l.quantity, 0);

  const orderId = await inTransaction(async (db) => {
    const [result] = await db.query(
      'INSERT INTO orders (email, total_cents, currency) VALUES (?, ?, ?)',
      [email, totalCents, currency]
    );
    await db.query('INSERT INTO order_items (order_id, product_id, quantity, price_cents) VALUES ?', [
      lines.map((l) => [result.insertId, l.product.id, l.quantity, l.product.price_cents]),
    ]);
    return result.insertId;
  });

  const paypalOrder = await createPayPalOrder({ orderId, totalCents, currency });
  await pool.query('UPDATE orders SET paypal_order_id = ? WHERE id = ?', [paypalOrder.id, orderId]);

  const link = paypalOrder.links.find((l) => l.rel === 'payer-action' || l.rel === 'approve');
  res.json({ url: link.href });
});

checkoutRouter.post('/capture', async (req, res) => {
  const paypalOrderId = req.body?.paypalOrderId;
  if (typeof paypalOrderId !== 'string') throw fail('Немає номера платежу');

  const [[order]] = await pool.query('SELECT * FROM orders WHERE paypal_order_id = ?', [paypalOrderId]);
  if (!order) throw fail('Замовлення не знайдено', 404);
  if (order.status === 'paid') return res.json({ orderId: String(order.id) });

  const [items] = await pool.query(
    `SELECT i.product_id, i.quantity, i.price_cents, p.name, p.stock
       FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = ?`,
    [order.id]
  );

  const result = await capturePayPalOrder(paypalOrderId);
  const unit = result.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];

  if (capture?.status !== 'COMPLETED') throw fail('PayPal ще не підтвердив платіж. Не платіть повторно.', 409);
  if (capture.amount.value !== formatAmount(order.total_cents) || capture.amount.currency_code !== order.currency) {
    throw new Error(`Сума платежу не збігається, замовлення ${order.id}`);
  }

  const firstTime = await inTransaction(async (db) => {
    const [update] = await db.query(
      `UPDATE orders SET status = 'paid', paypal_capture_id = ?, paid_at = NOW()
        WHERE id = ? AND status = 'pending'`,
      [capture.id, order.id]
    );
    if (!update.affectedRows) return false;

    for (const item of items) {
      await db.query('UPDATE products SET stock = IF(stock >= ?, stock - ?, 0) WHERE id = ?', [
        item.quantity, item.quantity, item.product_id,
      ]);
    }
    return true;
  });

  if (firstTime) {
    // Помилка пошти не повинна скасовувати вже оплачене замовлення.
    sendOrderNotification({ order, items, shipping: unit.shipping })
      .catch((err) => console.error(`Лист про замовлення №${order.id} не надіслано:`, err.message));
  }

  res.json({ orderId: String(order.id) });
});

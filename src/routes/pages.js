import { Router } from 'express';
import { pool } from '../db.js';
import { getUser } from '../middleware/session.js';

export const pagesRouter = Router();

// Старі адреси .html ведуть на нові сторінки (параметри PayPal зберігаються).
pagesRouter.get(['/index.html', '/cart.html', '/account.html', '/admin.html', '/success.html'], (req, res) => {
  const path = req.path === '/index.html' ? '/' : req.path.replace('.html', '');
  res.redirect(301, path + req.originalUrl.slice(req.path.length));
});

async function loadUser(req, res, next) {
  res.locals.user = await getUser(req);
  next();
}

const money = (cents, currency) =>
  new Intl.NumberFormat('uk-UA', { style: 'currency', currency }).format(cents / 100);

pagesRouter.get('/', loadUser, async (req, res) => {
  const [products] = await pool.query(
    `SELECT id, name, description, price_cents, currency, stock, image_url
       FROM products WHERE is_active = TRUE ORDER BY id DESC`
  );
  res.render('home', { title: 'Магазин', script: 'home', products, money });
});

pagesRouter.get('/cart', loadUser, (req, res) => res.render('cart', { title: 'Кошик', script: 'cart-page' }));
pagesRouter.get('/success', loadUser, (req, res) => res.render('success', { title: 'Оплата', script: 'success' }));

pagesRouter.get('/account', loadUser, (req, res) => {
  if (res.locals.user) return res.redirect('/');
  res.render('account', { title: 'Вхід', script: 'account' });
});

pagesRouter.get('/admin', loadUser, (req, res) => {
  if (!res.locals.user?.is_admin) return res.redirect('/account');
  res.render('admin', { title: 'Адмін-панель', script: 'admin' });
});

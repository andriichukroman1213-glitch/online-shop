import { pool } from '../src/db.js';

const products = [
  ['Чашка', 'Керамічна, 350 мл', 1200, 25],
  ['Футболка', 'Бавовна, унісекс', 2200, 15],
  ['Блокнот', 'А5, 120 сторінок', 800, 40],
  ['Шопер', 'Щільна тканина', 1500, 20],
];

try {
  const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM products');
  if (count > 0) {
    console.log('Товари вже є, нічого не додано.');
  } else {
    await pool.query('INSERT INTO products (name, description, price_cents, stock) VALUES ?', [products]);
    console.log(`Додано тестових товарів: ${products.length}`);
  }
} finally {
  await pool.end();
}

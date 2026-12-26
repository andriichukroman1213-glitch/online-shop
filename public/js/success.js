import { updateCount } from './cart.js';

const status = document.querySelector('#status');
const paypalOrderId = new URLSearchParams(location.search).get('token');

try {
  const res = await fetch('/api/checkout/capture', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paypalOrderId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  localStorage.removeItem('cart');
  updateCount();
  status.textContent = `Дякуємо! Замовлення №${data.orderId} оплачено.`;
} catch (err) {
  status.textContent = `${err.message}. Оновіть сторінку, щоб перевірити ще раз.`;
}

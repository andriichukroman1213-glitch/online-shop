// Кошик зберігається в браузері як { id товару: кількість }.
// Ціни тут не зберігаються: їх завжди дає сервер.
const KEY = 'cart';

export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

export function setQuantity(id, quantity) {
  const cart = getCart();
  if (quantity > 0) cart[id] = quantity;
  else delete cart[id];
  localStorage.setItem(KEY, JSON.stringify(cart));
  updateCount();
}

export function updateCount() {
  const total = Object.values(getCart()).reduce((sum, q) => sum + q, 0);
  document.querySelector('#cart-count').textContent = total;
}

export async function loadProducts() {
  const res = await fetch('/api/products');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function money(cents, currency) {
  return new Intl.NumberFormat('uk-UA', { style: 'currency', currency }).format(cents / 100);
}

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

updateCount();
window.addEventListener('storage', updateCount);

export async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

document.querySelector('#logout')?.addEventListener('click', async () => {
  await api('/api/auth/logout', 'POST');
  location.assign('/');
});

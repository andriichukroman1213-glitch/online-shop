import { getCart, setQuantity, loadProducts, money, el } from './cart.js';

const list = document.querySelector('#items');
const status = document.querySelector('#status');
const summary = document.querySelector('#summary');
let products = [];

function render() {
  const cart = getCart();
  let total = 0;
  let currency = 'EUR';
  const rows = [];

  for (const [id, saved] of Object.entries(cart)) {
    const product = products.find((p) => String(p.id) === id);
    const quantity = Math.min(saved, product?.stock ?? 0);
    if (quantity !== saved) setQuantity(id, quantity);
    if (!quantity) continue;

    total += product.price_cents * quantity;
    currency = product.currency;

    const change = (value) => { setQuantity(id, value); render(); };
    rows.push(el('li', {},
      product.image_url ? el('img', { className: 'thumb', src: product.image_url, alt: '' }) : '',
      el('span', { className: 'name', textContent: product.name }),
      el('button', { textContent: '−', ariaLabel: 'Менше', onclick: () => change(quantity - 1) }),
      el('span', { textContent: quantity }),
      el('button', { textContent: '+', ariaLabel: 'Більше', disabled: quantity >= product.stock, onclick: () => change(quantity + 1) }),
      el('strong', { textContent: money(product.price_cents * quantity, currency) }),
      el('button', { textContent: 'Видалити', onclick: () => change(0) }),
    ));
  }

  list.replaceChildren(...rows);
  status.textContent = rows.length ? '' : 'Кошик порожній.';
  summary.hidden = !rows.length;
  document.querySelector('#total').textContent = money(total, currency);
}

const form = document.querySelector('#checkout');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button');
  const error = document.querySelector('#error');
  button.disabled = true;
  error.textContent = '';
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.email.value, items: getCart() }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    location.assign(data.url);
  } catch (err) {
    error.textContent = err.message;
    button.disabled = false;
  }
});

try {
  products = await loadProducts();
  render();
  window.addEventListener('storage', render);
} catch {
  status.textContent = 'Не вдалося завантажити кошик. Спробуйте пізніше.';
}

import { getCart, setQuantity } from './cart.js';

// Картки малює сервер (EJS), тут лише кнопки «До кошика».
for (const button of document.querySelectorAll('[data-id]')) {
  const id = button.dataset.id;
  const stock = Number(button.dataset.stock);
  const refresh = () => {
    const inCart = getCart()[id] ?? 0;
    button.disabled = inCart >= stock;
    button.textContent = stock === 0 ? 'Немає в наявності' : inCart ? `У кошику: ${inCart} (+1)` : 'До кошика';
  };
  button.addEventListener('click', () => {
    setQuantity(id, (getCart()[id] ?? 0) + 1);
    refresh();
  });
  window.addEventListener('storage', refresh);
  refresh();
}

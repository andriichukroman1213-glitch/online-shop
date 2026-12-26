import { api, money, el } from './cart.js';

const form = document.querySelector('#add');
const list = document.querySelector('#items');
const status = document.querySelector('#status');

// Зменшуємо фото до 1200 px, щоб знімки з телефону не були завеликими.
async function upload(file) {
  if (!file?.type.startsWith('image/')) throw new Error('Виберіть файл зображення');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = el('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));

  const res = await fetch('/api/admin/images', { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data.url;
}

const drop = document.querySelector('#drop');
const fileInput = document.querySelector('#file');
const preview = document.querySelector('#preview');
const submit = form.querySelector('button');

function showPhoto(url) {
  form.imageUrl.value = url;
  preview.hidden = !url;
  if (url) preview.src = url;
  else preview.removeAttribute('src');
  document.querySelector('#drop-text').textContent = url
    ? 'Щоб замінити, перетягніть інше фото'
    : 'Перетягніть фото сюди або натисніть, щоб вибрати';
}

async function choose(file) {
  if (!file) return;
  submit.disabled = true;
  status.textContent = 'Завантажуємо фото…';
  try {
    showPhoto(await upload(file));
    status.textContent = 'Фото завантажено.';
  } catch (err) {
    status.textContent = err.message;
  } finally {
    submit.disabled = false;
    fileInput.value = '';
  }
}

fileInput.addEventListener('change', () => choose(fileInput.files[0]));

// Щоб браузер не відкривав файл, якщо його кинули повз поле.
for (const type of ['dragover', 'drop']) window.addEventListener(type, (e) => e.preventDefault());
drop.addEventListener('dragover', () => drop.classList.add('over'));
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (event) => {
  drop.classList.remove('over');
  choose(event.dataTransfer.files[0]);
});

// Заміна фото в уже доданого товару.
function photoButton(product) {
  const input = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
  input.addEventListener('change', async () => {
    try {
      const imageUrl = await upload(input.files[0]);
      await api(`/api/admin/products/${product.id}`, 'PATCH', { imageUrl });
      status.textContent = 'Фото оновлено.';
      await load();
    } catch (err) {
      status.textContent = err.message;
    }
  });
  return el('span', {}, el('button', { type: 'button', textContent: 'Фото', onclick: () => input.click() }), input);
}

async function load() {
  const products = await api('/api/admin/products');
  list.replaceChildren(...products.map((p) => el('li', {},
    p.image_url ? el('img', { className: 'thumb', src: p.image_url, alt: '' }) : '',
    el('span', { className: 'name', textContent: p.name }),
    el('span', { textContent: `${p.stock} шт.` }),
    el('strong', { textContent: money(p.price_cents, p.currency) }),
    photoButton(p),
    el('button', {
      textContent: p.is_active ? 'Сховати' : 'Показати',
      onclick: async () => {
        try {
          await api(`/api/admin/products/${p.id}`, 'PATCH', { isActive: !p.is_active });
          await load();
        } catch (err) {
          status.textContent = err.message;
        }
      },
    }),
    el('button', {
      textContent: 'Видалити',
      onclick: async () => {
        if (!confirm(`Видалити «${p.name}»?`)) return;
        try {
          const { deleted } = await api(`/api/admin/products/${p.id}`, 'DELETE');
          status.textContent = deleted ? 'Товар видалено.' : 'Цей товар уже купували, тому його лише сховано.';
          await load();
        } catch (err) {
          status.textContent = err.message;
        }
      },
    }),
  )));
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await api('/api/admin/products', 'POST', Object.fromEntries(new FormData(form)));
    form.reset();
    showPhoto('');
    status.textContent = 'Товар додано.';
    await load();
  } catch (err) {
    status.textContent = err.message;
  }
});

load().catch((err) => {
  form.hidden = true;
  status.textContent = err.message;
});

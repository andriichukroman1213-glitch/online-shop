import { api } from './cart.js';

const form = document.querySelector('#auth');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const action = event.submitter?.value ?? 'login';
  try {
    await api(`/api/auth/${action}`, 'POST', { email: form.email.value, password: form.password.value });
    location.assign('/');
  } catch (err) {
    document.querySelector('#error').textContent = err.message;
  }
});

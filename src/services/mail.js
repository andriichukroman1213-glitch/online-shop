import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { formatAmount } from './paypal.js';

const { user, password, notifyEmail } = config.mail;

const transport = user && password
  ? nodemailer.createTransport({ service: 'gmail', auth: { user, pass: password } })
  : null;

export async function sendOrderNotification({ order, items, shipping }) {
  if (!transport || !notifyEmail) {
    console.warn(`Пошта не налаштована: лист про замовлення №${order.id} не надіслано.`);
    return;
  }

  const lines = items.map(
    (i) => `- ${i.name} × ${i.quantity} = ${formatAmount(i.price_cents * i.quantity)} ${order.currency}`
  );
  const address = shipping?.address
    ? [shipping.name?.full_name, ...Object.values(shipping.address)].filter(Boolean).join(', ')
    : 'не вказана';

  await transport.sendMail({
    from: user,
    to: notifyEmail,
    replyTo: order.email,
    subject: `Нова покупка: замовлення №${order.id}`,
    text: [
      `Замовлення №${order.id} оплачено.`,
      '',
      ...lines,
      '',
      `Разом: ${formatAmount(order.total_cents)} ${order.currency}`,
      `Email покупця: ${order.email}`,
      `Адреса доставки: ${address}`,
    ].join('\n'),
  });
}

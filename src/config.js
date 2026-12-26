import 'dotenv/config';

const required = ['DB_HOST', 'DB_USER', 'DB_NAME'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  throw new Error(`Не заповнені змінні у .env: ${missing.join(', ')}`);
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  appUrl: (process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, ''),
  paypal: {
    baseUrl: process.env.PAYPAL_BASE_URL || 'https://api-m.sandbox.paypal.com',
    clientId: process.env.PAYPAL_CLIENT_ID,
    clientSecret: process.env.PAYPAL_CLIENT_SECRET,
  },
  mail: {
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    notifyEmail: process.env.ORDER_NOTIFY_EMAIL,
  },
  sessionSecret: process.env.SESSION_SECRET,
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 4000,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL !== 'false',
  },
};

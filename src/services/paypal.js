import { config } from '../config.js';

const { baseUrl, clientId, clientSecret } = config.paypal;

async function getToken() {
  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`PayPal auth: HTTP ${res.status}`);
  return (await res.json()).access_token;
}

async function request(path, { method = 'GET', body, requestId } = {}) {
  const headers = {
    Authorization: `Bearer ${await getToken()}`,
    'Content-Type': 'application/json',
  };
  if (requestId) headers['PayPal-Request-Id'] = requestId;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json();
  if (!res.ok) {
    const error = new Error(`PayPal HTTP ${res.status}: ${JSON.stringify(data)}`);
    error.issue = data.details?.[0]?.issue;
    throw error;
  }
  return data;
}

export const formatAmount = (cents) => (cents / 100).toFixed(2);

export function createPayPalOrder({ orderId, totalCents, currency }) {
  return request('/v2/checkout/orders', {
    method: 'POST',
    requestId: `create-${orderId}-${Date.now()}`,
    body: {
      intent: 'CAPTURE',
      purchase_units: [{
        custom_id: String(orderId),
        amount: { currency_code: currency, value: formatAmount(totalCents) },
      }],
      payment_source: {
        paypal: {
          experience_context: {
            user_action: 'PAY_NOW',
            return_url: `${config.appUrl}/success`,
            cancel_url: `${config.appUrl}/cart`,
          },
        },
      },
    },
  });
}

export async function capturePayPalOrder(paypalOrderId) {
  const path = `/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`;
  try {
    return await request(`${path}/capture`, {
      method: 'POST',
      requestId: `capture-${paypalOrderId}`,
      body: {},
    });
  } catch (err) {
    // Гроші вже списані раніше (наприклад, сторінку оновили): читаємо результат.
    if (err.issue === 'ORDER_ALREADY_CAPTURED') return request(path);
    throw err;
  }
}

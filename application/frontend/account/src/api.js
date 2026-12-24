// The token lives only in this variable. Closing or reloading the page signs
// the customer out, and injected scripts find nothing in the browser's storage.
let token = null;

export const signOut = () => {
  token = null;
};

async function call(path, { body, headers } = {}) {
  let reply;
  try {
    reply = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('No connection. Please try again.');
  }
  const data = await reply.json().catch(() => ({}));
  if (!reply.ok) {
    throw Object.assign(new Error(message(reply, data)), {
      status: reply.status,
      requestId: reply.headers.get('X-Request-ID'),
    });
  }
  return data;
}

function message(reply, data) {
  if (reply.status === 429) return 'Too many attempts. Please wait a minute.';
  if (Array.isArray(data.detail)) {
    return data.detail.map((d) => d.problem ?? d.msg).join('. ');
  }
  return data.detail ?? 'Something went wrong. Please try again.';
}

export const register = (email, password) =>
  call('/auth/register', { body: { email, password } });

export async function signIn(email, password) {
  const reply = await call('/auth/login', { body: { email, password } });
  token = reply.access_token;
}

export const getWallet = () => call('/wallet');

export const topUp = (amount, key) =>
  call('/wallet/top-ups', { body: { amount }, headers: { 'Idempotency-Key': key } });

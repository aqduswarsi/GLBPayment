import * as SecureStore from 'expo-secure-store';

export async function bankApi(path, body) {
  const token = await SecureStore.getItemAsync('user_token');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('https://glbpay-master.onrender.com/api/app/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.msg || 'Unable to load bank details.');
      error.definitive = [400, 401, 403, 429].includes(response.status);
      throw error;
    }
    return result;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadSources() {
  const result = await bankApi('get-all-active-upi');
  return result.paymentId && result.data?.length ? result : null;
}

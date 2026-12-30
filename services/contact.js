function mobile(value) {
  const digits = String(value || '').replace(/[\s()-]/g, '');
  return /^(?:\+?91|0)?([6-9]\d{9})$/.exec(digits)?.[1] || '';
}

async function lookup(phone, token, request = fetch) {
  if (!token) throw new Error('Sign in again to check this number.');
  let response;
  try {
    response = await request('https://glbpay-master.onrender.com/api/app/contact-recipient', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    });
  } catch {
    throw new Error('Check your connection and try again.');
  }
  if (response.status === 409) throw new Error('No unique active GLB account. Ask for the recipient’s QR code.');
  if (response.status === 429) throw new Error('Wait a minute before checking again.');
  if (response.ok) {
    const data = await response.json().catch(() => null);
    if (data?.kind === 'external') return { kind: 'external' };
    if (data?.kind === 'glb' && typeof data.upiId === 'string' &&
        data.upiId.endsWith('@glbpay') && mobile(data.upiId.split('@')[0]) === phone &&
        /^\d+@glbpay$/.test(data.upiId)) {
      return { kind: 'glb', pa: data.upiId, pn: typeof data.name === 'string' ? data.name : '' };
    }
  }
  throw new Error('Could not check this number. Try again or scan the recipient’s QR code.');
}

module.exports = { mobile, lookup };

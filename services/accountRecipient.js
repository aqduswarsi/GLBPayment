function validAccount(value) {
  return typeof value === 'string' && /^[1-9]\d{0,15}$/.test(value) && Number.isSafeInteger(Number(value));
}

async function lookupAccount(accountNumber, token, signal, request = fetch) {
  if (!validAccount(accountNumber)) throw new Error('Enter a valid GLB account number.');
  if (!token) throw new Error('Sign in again to check this account.');
  const response = await request('https://glbpay-master.onrender.com/api/app/account-recipient', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountNumber }),
    signal,
  });
  if (response.status === 401) throw new Error('Sign in again to check this account.');
  if (response.status === 409) throw new Error('No unique active GLB account found. Check the number.');
  if (response.status === 429) throw new Error('Wait a minute before checking again.');
  const data = response.ok && await response.json().catch(() => null);
  if (data?.accountNumber !== accountNumber || typeof data.name !== 'string' || !data.name.trim()) {
    throw new Error('Could not verify the GLB account. Please try again.');
  }
  return data.name.trim();
}

module.exports = { validAccount, lookupAccount };

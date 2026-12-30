// Only keep the fields needed to display and select the member's accounts.
async function loadSavingsAccounts(token, request = fetch) {
  if (!token) throw new Error('Session unavailable');
  const response = await request('https://glbpay-master.onrender.com/api/home/my-accounts', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  if (response.status === 404 && result?.msg === 'No accounts found for this consumer') return [];
  if (!response.ok || !Array.isArray(result?.data)) throw new Error('Accounts unavailable');
  return result.data.map(({ _id, saving_number, account_holder, branch, isUpiActive }) => {
    if (!saving_number) throw new Error('Missing account number');
    return { _id, saving_number, account_holder, branch, isUpiActive: isUpiActive === true };
  });
}

module.exports = { loadSavingsAccounts };

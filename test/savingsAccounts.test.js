const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSavingsAccounts } = require('../services/savingsAccounts');

function response(status, body) {
  return async (url, options) => {
    assert.ok(url.endsWith('/api/home/my-accounts'));
    assert.equal(options.headers.Authorization, 'Bearer token');
    return { status, ok: status === 200, json: async () => body };
  };
}

test('Money includes active, inactive and older accounts without balance data', async () => {
  const accounts = await loadSavingsAccounts('token', response(200, { data: [
    { saving_number: 1, isUpiActive: true, balance: 100 },
    { saving_number: 2, isUpiActive: false },
    { saving_number: 3 },
  ] }));
  assert.deepEqual(accounts.map(a => a.isUpiActive), [true, false, false]);
  assert.ok(!('balance' in accounts[0]));
});

test('only a confirmed empty membership counts as no accounts on 404', async () => {
  assert.deepEqual(await loadSavingsAccounts('token', response(404, { msg: 'No accounts found for this consumer' })), []);
  for (const status of [401, 404, 500, 200]) {
    await assert.rejects(loadSavingsAccounts('token', response(status, {})), /Accounts unavailable/);
  }
});

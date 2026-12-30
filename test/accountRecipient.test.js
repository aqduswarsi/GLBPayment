const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupAccount, validAccount } = require('../services/accountRecipient');

test('account lookup preserves the exact GLB number and requires a session', async () => {
  for (const value of ['', '0', '012', '123x', '1.1', '9007199254740992', 111]) {
    assert.equal(validAccount(value), false);
  }
  await assert.rejects(lookupAccount('111', ''), /Sign in/);
  const name = await lookupAccount('111', 'session', undefined, async (url, options) => {
    assert.match(url, /\/account-recipient$/);
    assert.equal(options.headers.Authorization, 'Bearer session');
    assert.deepEqual(JSON.parse(options.body), { accountNumber: '111' });
    return { ok: true, json: async () => ({ accountNumber: '111', name: ' Alice ' }) };
  });
  assert.equal(name, 'Alice');
});

test('unmatched, blank, inactive or unavailable recipients cannot proceed', async () => {
  for (const result of [{ accountNumber: '222', name: 'Bob' }, { accountNumber: '111', name: ' ' }, null]) {
    await assert.rejects(lookupAccount('111', 'session', undefined,
      async () => ({ ok: true, json: async () => result })), /verify/);
  }
  for (const status of [401, 409, 429, 503]) {
    await assert.rejects(lookupAccount('111', 'session', undefined, async () => ({ status })));
  }
});

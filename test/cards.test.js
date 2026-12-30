const test = require('node:test');
const assert = require('node:assert/strict');
const { accountCard } = require('../data/cards');
const { specialQrUpiId } = require('../utils/accountQr');

test('only the original member and account suffix select the PNG payee', () => {
  const account = { membership_id: 8061479601, saving_number: 721485 };
  assert.match(specialQrUpiId(account), /@okicici$/);
  assert.equal(specialQrUpiId({ ...account, membership_id: '987' }), null);
  assert.equal(specialQrUpiId({ ...account, saving_number: '721486' }), null);
  assert.equal(specialQrUpiId(null), null);
});

test('the app displays only backend numbers and preserves all digits', () => {
  const card = { id: 'a', displayCode: '635', number: '9274618293674917', last4: '4917', status: 'Active' };
  assert.equal(accountCard(card).displayCode, '635');
  assert.equal(accountCard({ ...card, displayCode: '22' }).displayCode, null);
  assert.equal(accountCard({ ...card, status: 'Blocked' }).displayCode, null);
  assert.equal(accountCard(card).number, card.number);
  assert.throws(() => accountCard({ ...card, number: null }));
  assert.throws(() => accountCard({ ...card, number: '4917' }));
  assert.equal(accountCard({ ...card, status: 'Blocked' }).number, null);
});

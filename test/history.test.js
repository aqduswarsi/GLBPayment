const test = require('node:test');
const assert = require('node:assert/strict');
const { repeatRoute, receiptDetails } = require('../services/history');
const { paymentRequest } = require('../services/payment');
const item = { type: 'DEBIT', account: '12345678', id: 'tx1', amount: 10000, name: 'Alice',
  channel: 'upi', address: 'alice@glbpay', date: '2026-12-30T06:09:00Z' };

test('repeat starts a new payment without reusing an amount or PIN', () => {
  const route = repeatRoute({ ...item, upiPin: '9999' });
  assert.deepEqual(route.params, { upiData: item.address });
  assert.equal(paymentRequest(route.params).amount, '');
  assert.deepEqual(repeatRoute({ ...item, type: 'CREDIT', channel: 'bank', address: '222' }),
    { pathname: '/bank-transfer', params: { repeatAccount: '222' } });
});

test('unknown, unsent and malformed entries have no repeat action', () => {
  for (const change of [{ notSent: true }, { channel: 'ledger' }, { address: null },
    { address: 'alice@glbpay?am=10' }, { channel: 'bank', address: '123x' }]) {
    assert.equal(repeatRoute({ ...item, ...change }), null);
  }
});

test('shared details mask the account and distinguish debits from verified delivery', () => {
  const tx = receiptDetails(item);
  assert.match(tx.message, /5678/);
  assert.match(tx.message, /₹10,000.00/);
  assert.doesNotMatch(tx.message, /12345678|alice@glbpay|successful/i);
  assert.match(receiptDetails({ ...item, notSent: true }).message, /UPI not sent/);
  assert.equal(receiptDetails({ ...item, type: 'CREDIT' }).status, 'Money received');
});

test('other bank receipts never repeat as a GLB transfer', () => {
  const debit = { ...item, channel: 'otherBank', address: '123456789' };
  assert.equal(repeatRoute(debit), null);
  assert.equal(receiptDetails(debit).method, 'Other bank transfer');
});

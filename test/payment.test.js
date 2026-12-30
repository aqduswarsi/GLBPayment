const test = require('node:test');
const assert = require('node:assert/strict');
const { paymentRequest, validAmount, confirmed } = require('../services/payment');

test('QR, gallery JSON, manual and bank payment requests', () => {
  const qr = paymentRequest({ upiData: 'upi://pay?pa=a%40glbpay&pn=Test+User&am=12.30&cu=INR' });
  assert.deepEqual(qr, { internal: true, amount: '12.30', name: 'Test User', recipient: 'a@glbpay' });
  assert.equal(paymentRequest({ upiData: '{"pa":"a@glbpay","am":5}' }).amount, '5');
  assert.equal(paymentRequest({ upiData: 'a@glbpay' }).amount, '');
  assert.equal(paymentRequest({ upiData: 'a@another' }).internal, false);
  assert.equal(paymentRequest({ flowType: 'bank', destination: 'glb', accountNumber: '789' }).internal, true);
  for (const query of ['am=1&am=2', 'am=5.123', 'cu=USD', 'pa=b@glbpay', 'am=3junk']) {
    assert.ok(paymentRequest({ upiData: 'upi://pay?pa=a@glbpay&' + query }).error);
  }
  for (const value of ['0', '0.99', '200000.01', 'Infinity', '1e2', '1.999']) assert.equal(validAmount(value), false);
});

test('only a matching completed debit and credit can open the success screen', () => {
  const req = { receiverUpiId: 'a@glbpay', senderUpiId: 'b@glbpay', amount: 25 };
  const tx = { transactionId: 'debit', creditId: 'credit', amount: 25,
    to: { upiId: req.receiverUpiId, status: 'completed' }, from: { upiId: req.senderUpiId } };
  assert.ok(confirmed(200, tx, req));
  for (const code of [202, 400, 500]) assert.equal(confirmed(code, tx, req), false);
  for (const change of [{ creditId: null }, { amount: 24 }, { to: { status: 'outside_bank' } },
      { to: { ...tx.to, upiId: 'other@glbpay' } }, { to: { status: 'pending' } }]) {
    assert.equal(confirmed(200, { ...tx, ...change }, req), false);
  }
});

test('receipt is only available for the matching confirmed reference and excludes request secrets', () => {
  const { prepareReceipt, getReceipt, clearReceipt } = require('../services/payment');
  const request = { senderAccountNumber: 1, receiverAccountNumber: '2', amount: 10, upiPin: 'test' };
  const tx = { from: { account: 1 }, to: { status: 'completed', account: 2 }, amount: 10,
    transactionId: 'debit', creditId: 'credit', timestamp: new Date().toISOString() };
  assert.equal(prepareReceipt(202, tx, request), false);
  assert.equal(getReceipt('debit'), null);
  assert.ok(prepareReceipt(200, tx, request));
  assert.equal(getReceipt('invalid'), null);
  assert.equal(getReceipt('debit').amount, 10);
  assert.equal(getReceipt('debit').upiPin, undefined);
  clearReceipt('debit');
  assert.equal(getReceipt('debit'), null);
});

test('a GLB-only debit has a distinct receipt and never confirms UPI delivery', () => {
  const { prepareReceipt, getReceipt, clearReceipt } = require('../services/payment');
  const req = { localDebit: true, paymentId: 'order', senderUpiId: 'a@glbpay', receiverUpiId: '9452919272@axl', amount: 20 };
  const tx = { paymentId: 'order', transactionId: 'debit', debitStatus: 'posted', remainingBalance: 5,
    from: { upiId: req.senderUpiId }, to: { upiId: req.receiverUpiId, status: 'not_sent' }, amount: 20 };
  assert.equal(confirmed(200, tx, req), false);
  assert.equal(prepareReceipt(200, tx, { ...req, localDebit: false }), false);
  assert.equal(prepareReceipt(200, { ...tx, amount: 19 }, req), false);
  assert.equal(prepareReceipt(200, { ...tx, paymentId: 'other' }, req), false);
  assert.equal(prepareReceipt(200, tx, req), true);
  assert.equal(getReceipt('debit').localDebit, true);
  assert.equal(getReceipt('debit').remainingBalance, 5);
  clearReceipt('debit');
});

test('external receipts require a completed payout with matching order, parties and amount', () => {
  const request = { paymentId: 'order', senderUpiId: 'a@glbpay', receiverUpiId: '9452919272@ibl', amount: 10 };
  const tx = { paymentId: 'order', transactionId: 'debit', externalReference: 'TEST123',
    from: { upiId: request.senderUpiId }, to: { upiId: request.receiverUpiId, status: 'completed' }, amount: 10 };
  assert.equal(confirmed(200, tx, request), true);
  assert.equal(confirmed(202, tx, request), false);
  for (const delta of [{ externalReference: null }, { creditId: 'fake' }, { paymentId: 'other' },
    { amount: 9 }, { to: { ...tx.to, status: 'outside_bank' } }, { from: { upiId: 'other@glbpay' } }]) {
    assert.equal(confirmed(200, { ...tx, ...delta }, request), false);
  }
});

test('payment preview uses the combined balance once, net of holds and minimum for spending', () => {
  const { paymentBalance, money } = require('../utils/balance');
  assert.deepEqual(paymentBalance({ balance: '125.35', minimum: '5', held: 10 }, 110.35),
    { total: 125.35, available: 110.35, insufficient: false, remaining: 15 });
  assert.ok(paymentBalance({ balance: '125.35', minimum: '5', held: 10 }, 110.36).insufficient);
  for (const v of [null, NaN, 'bad', undefined]) assert.equal(money(v), 0);
});

test('QR display name stays separate from the verified UPI destination', () => {
  const { prepareReceipt, getReceipt, clearReceipt } = require('../services/payment');
  const req = { paymentId: 'test-order', senderUpiId: 'sender@glbpay', receiverUpiId: 'test@bank', amount: 100 };
  const tx = { transactionId: 'test-posting', paymentId: req.paymentId, externalReference: 'test-ref',
    amount: 100, from: { upiId: req.senderUpiId }, to: { upiId: req.receiverUpiId, status: 'completed' } };
  assert.ok(prepareReceipt(200, tx, req, 'Test Shop'));
  assert.equal(getReceipt(tx.transactionId).qrName, 'Test Shop');
  assert.equal(getReceipt(tx.transactionId).receiverUpiId, 'test@bank');
  clearReceipt(tx.transactionId);
});

test('manual receipt requires posted debit and matching request, without a UTR', () => {
  const { prepareReceipt, getReceipt } = require('../services/payment');
  const req = { paymentId: 'review', manualSettlement: true, amount: 55,
    senderUpiId: 'a@glbpay', receiverUpiId: 'b@bank' };
  const tx = { paymentId: 'review', transactionId: 'entry', amount: 55,
    debitStatus: 'posted', settlement: 'manual', from: { upiId: req.senderUpiId },
    to: { upiId: req.receiverUpiId, status: 'confirmed_manually' } };
  for (const code of [202, 422, 500]) assert.equal(prepareReceipt(code, tx, req), false);
  for (const patch of [{ amount: 56 }, { paymentId: 'other' }, { debitStatus: 'pending' },
    { to: { upiId: 'c@bank', status: 'confirmed_manually' } }]) {
    assert.equal(prepareReceipt(200, { ...tx, ...patch }, req), false);
  }
  assert.equal(prepareReceipt(200, tx, req), true);
  assert.equal(getReceipt('entry').manual, true);
});

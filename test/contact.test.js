const test = require('node:test');
const assert = require('node:assert/strict');
const { mobile, lookup } = require('../services/contact');
const { paymentRequest } = require('../services/payment');

const phone = '9876543210';
const reply = (status, data) => async () => ({ status, ok: status === 200, json: async () => data });

test('contact phone formats and invalid inputs', () => {
  for (const input of [phone, '+91 98765-43210', '09876543210']) assert.equal(mobile(input), phone);
  for (const input of ['+1 9876543210', '1234', '9876543210x1']) assert.equal(mobile(input), '');
});

test('matched address takes the same route as an internal QR', async () => {
  const upiId = '91' + phone + '@glbpay';
  const recipient = await lookup(phone, 'token', reply(200, { kind: 'glb', upiId, name: 'Test' }));
  const payment = paymentRequest({ upiData: JSON.stringify(recipient), flowType: 'upi' });
  assert.equal(payment.recipient, upiId);
  assert.equal(payment.internal, true);
  assert.equal(payment.name, 'Test');
});

test('only explicit no-match offers external UPI', async () => {
  assert.equal((await lookup(phone, 'token', reply(200, { kind: 'external' }))).kind, 'external');
  for (const status of [401, 404, 409, 429, 503]) {
    await assert.rejects(lookup(phone, 'token', reply(status, { kind: 'external' })));
  }
  await assert.rejects(lookup(phone, 'token', reply(200, { kind: 'glb', upiId: '9876543211@glbpay' })));
});

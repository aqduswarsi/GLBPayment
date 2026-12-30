const { validAccount } = require('./accountRecipient');

function repeatRoute(item) {
  if (item.notSent || !['CREDIT', 'DEBIT'].includes(item.type)) return null;
  const { address, channel } = item;
  if (channel === 'bank' && validAccount(address)) {
    return { pathname: '/bank-transfer', params: { repeatAccount: address } };
  }
  if (channel === 'upi' && typeof address === 'string' && /^[\w.-]+@[\w.-]+$/.test(address)) {
    return { pathname: '/upi-screen', params: { upiData: address } };
  }
  return null;
}

function money(value) {
  return '₹' + Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function receiptDetails(item) {
  const credit = item.type === 'CREDIT';
  const date = new Date(item.date);
  const timestamp = Number.isNaN(date.getTime()) ? 'Date unavailable' :
    date.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric',
      hour: 'numeric', minute: '2-digit', hour12: true });
  const status = item.notSent ? 'Debited · UPI not sent' : credit ? 'Money received' : 'Amount debited';
  const method = item.channel === 'otherBank' ? 'Other bank transfer' : item.channel === 'bank' ? 'GLB bank transfer' : item.channel === 'upi' ? 'UPI' : 'Account entry';
  const reference = String(item.transactionId || item.id || '');
  const account = item.account ? 'GLB Pay •••• ' + String(item.account).slice(-4) : 'GLB Pay';
  const name = item.name || 'Account entry';
  const amount = money(item.amount);
  const note = item.notSent ? 'This amount was debited from GLB. No UPI payment was sent.' :
    credit ? '' : 'This receipt confirms the debit from your account only.';
  const message = ['GLB Pay', status + ' · ' + amount, timestamp, name, method, account,
    reference && 'Transaction ID: ' + reference, note].filter(Boolean).join('\n');
  return { credit, status, timestamp, amount, account, name, method, reference, note, message };
}

module.exports = { repeatRoute, money, receiptDetails };

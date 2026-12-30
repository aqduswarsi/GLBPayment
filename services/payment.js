function validAmount(value) {
  return typeof value === 'string' && /^\d{1,6}(?:\.\d{1,2})?$/.test(value)
    && Number(value) >= 1 && Number(value) <= 200000;
}

function paymentRequest(params) {
  const bank = params.flowType === 'bank';
  const raw = String(params.upiData || '').trim();
  let recipient = bank ? params.accountNumber || raw : raw;
  let name = bank ? params.receiverName : '';
  let amount = params.amount ?? params.initialAmount;
  if (!bank && raw.startsWith('{')) {
    try {
      const qr = JSON.parse(raw);
      if (qr.cu && qr.cu !== 'INR') return { error: 'Unsupported currency.' };
      recipient = qr.pa;
      name = typeof qr.pn === 'string' ? qr.pn : '';
      if (qr.am != null) amount = String(qr.am);
    } catch {
      return { error: 'Invalid payment QR.' };
    }
  } else if (!bank && /^(?:upi:\/\/)?pay\?/i.test(raw)) {
    const query = new URLSearchParams(raw.slice(raw.indexOf('?') + 1));
    if (Array.from(query.keys()).some(key => /^(pa|am|cu)$/i.test(key) && key !== key.toLowerCase())
        || ['pa', 'am', 'cu'].some(key => query.getAll(key).length > 1)
        || (query.get('cu') || 'INR').toUpperCase() !== 'INR') {
      return { error: 'Invalid or unsupported payment QR.' };
    }
    recipient = query.get('pa');
    name = query.get('pn');
    amount = query.get('am') ?? amount;
  }
  if (amount != null && !validAmount(amount)) return { error: 'Invalid requested payment amount.' };
  if (typeof recipient !== "string") return { error: "Invalid payment recipient." };
  if (bank ? !/^[1-9]\d*$/.test(recipient) : !/^[\w.-]+@[\w.-]+$/.test(recipient)) {
    return { error: 'Invalid payment recipient.' };
  }
  const internal = bank ? params.destination === 'glb' && !params.ifscCode : /@glbpay$/i.test(recipient);
  return { recipient, name: name || recipient.split('@')[0], amount: amount || '', internal };
}

function confirmed(status, transaction, request) {
  if (status !== 200 || transaction?.to?.status !== 'completed' ||
      !transaction.transactionId ||
      transaction.amount !== request.amount) return false;
  if (request.receiverUpiId && !/@glbpay$/i.test(request.receiverUpiId)) {
    return Boolean(request.paymentId && transaction.paymentId === request.paymentId &&
      transaction.externalReference && !transaction.creditId &&
      transaction.to.upiId === request.receiverUpiId && transaction.from?.upiId === request.senderUpiId);
  }
  if (!transaction.creditId || transaction.transactionId === transaction.creditId) return false;
  if (request.receiverUpiId) {
    return transaction.to.upiId === request.receiverUpiId && transaction.from?.upiId === request.senderUpiId;
  }
  return String(transaction.to.account) === String(request.receiverAccountNumber) &&
    String(transaction.from?.account) === String(request.senderAccountNumber);
}

// Keep only the last confirmed receipt in memory. Route parameters alone
// cannot establish payment success. Never retain the request or its PIN.
let receipt;

function prepareReceipt(status, tx, request, qrName) {
  const manual = Boolean(request.manualSettlement === true && request.paymentId &&
    status === 200 && tx?.settlement === 'manual' && tx.debitStatus === 'posted' &&
    tx.transactionId && tx.paymentId === request.paymentId && !tx.creditId && !tx.externalReference &&
    tx.to?.status === 'confirmed_manually' && tx.amount === request.amount &&
    request.receiverUpiId && !/@glbpay$/i.test(request.receiverUpiId) &&
    tx.to.upiId === request.receiverUpiId && tx.from?.upiId === request.senderUpiId);
  const localDebit = Boolean(request.localDebit && request.receiverUpiId &&
    !/@glbpay$/i.test(request.receiverUpiId) && status === 200 && tx?.transactionId &&
    request.paymentId && tx.paymentId === request.paymentId && tx.debitStatus === 'posted' &&
    tx.to?.status === 'not_sent' && !tx.creditId && !tx.externalReference &&
    tx.to.upiId === request.receiverUpiId && tx.from?.upiId === request.senderUpiId &&
    tx.amount === request.amount && Number.isFinite(tx.remainingBalance));
  if (!manual && !localDebit && !confirmed(status, tx, request)) return false;
  receipt = {
    localDebit, manual,
    qrName: typeof qrName === 'string' && qrName !== tx.to.upiId?.split('@')[0]
      ? qrName.trim().slice(0, 80) : '',
    remainingBalance: tx.remainingBalance,
    transactionId: tx.transactionId,
    externalReference: tx.externalReference,
    amount: tx.amount,
    timestamp: tx.timestamp,
    merchantName: tx.to.name || 'GLB Pay account',
    receiverUpiId: tx.to.upiId || '•••• ' + String(tx.to.account).slice(-4),
    senderUpiId: tx.from.upiId || '•••• ' + String(tx.from.account).slice(-4),
  };
  return true;
}

function getReceipt(id) {
  return receipt?.transactionId === id ? receipt : null;
}

function clearReceipt(id) {
  if (receipt?.transactionId === id) receipt = null;
}

module.exports = { paymentRequest, validAmount, confirmed, prepareReceipt, getReceipt, clearReceipt };

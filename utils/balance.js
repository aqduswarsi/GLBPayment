function money(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function paymentBalance(data, amount) {
  const paise = value => Math.round(money(value) * 100);
  const total = paise(data.balance);
  const available = Math.max(0, total - Math.max(0, paise(data.minimum)) - Math.max(0, paise(data.held)));
  return {
    total: total / 100,
    available: available / 100,
    insufficient: paise(amount) > available,
    remaining: (total - paise(amount)) / 100,
  };
}

module.exports = { money, paymentBalance };

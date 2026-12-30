function accountCard(card) {
  const blocked = card?.status === 'Blocked';
  if (!card?.id || !/^\d{4}$/.test(card.last4) ||
      (!blocked && (card.status !== 'Active' || typeof card.number !== 'string' ||
        !/^\d{16}$/.test(card.number) || !card.number.endsWith(card.last4)))) {
    throw new Error('Invalid card response');
  }
  return {
    ...card,
    displayCode: !blocked && typeof card.displayCode === 'string' && /^[1-9]\d{2}$/.test(card.displayCode)
      ? card.displayCode : null,
    number: blocked ? null : card.number,
    type: 'Debit / Virtual',
    limits: { atm: '₹25,000', online: '₹50,000' },
    controls: { online: true, international: false, contactless: true, atm: true },
  };
}

module.exports = { accountCard };

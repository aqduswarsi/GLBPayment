// Demo only. Keep complete numbers out of the card catalogue.
export const sampleCode = '2468';

export function sampleCard(index, accountLast4, holder) {
  return {
    id: 'sample-' + (index + 1),
    accountLast4,
    holder: holder || 'Sample Holder',
    last4: String((1234 + index * 137) % 10000).padStart(4, '0'),
    type: 'Debit / Virtual',
    status: index % 2 ? 'Blocked' : 'Active',
    issued: '01 Jan 2026',
    expiry: '01/31',
    limits: { atm: '₹25,000', online: '₹50,000' },
    controls: { online: true, international: false, contactless: true, atm: true },
  };
}

export function sampleNumber(card, pin) {
  if (card?.status !== 'Active' || pin !== sampleCode) return null;
  return '0000'.repeat(3) + card.last4;
}

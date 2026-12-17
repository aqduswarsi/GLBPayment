export const groups = [
  { title: 'Banking', kind: 'placeholder', items: [
    { id: 'send', label: 'Send Money', icon: 'send-outline', route: '/pay-with-upi' },
    { id: 'contact', label: 'Pay to Contact', icon: 'account-outline' },
    { id: 'transfer', label: 'Bank Transfer', icon: 'bank-transfer', route: '/bank-transfer' },
    { id: 'request', label: 'Request Money', icon: 'cash-plus' },
    { id: 'passbook', label: 'Passbook', icon: 'book-open-page-variant-outline', route: '/money' },
  ] },
  { title: 'Recharge', kind: 'recharge', items: [
    { id: 'mobile', label: 'Mobile Recharge', icon: 'cellphone', route: '/mobile-recharge', field: 'Mobile number', modes: ['Prepaid', 'Postpaid'] },
    { id: 'dth', label: 'DTH', icon: 'satellite-variant', field: 'Subscriber number' },
    { id: 'fastag', label: 'FASTag', icon: 'car-outline', field: 'Vehicle registration number' },
  ] },
  { title: 'Bill Payments', kind: 'bill', items: [
    { id: 'electricity', label: 'Electricity', icon: 'lightning-bolt-outline' },
    { id: 'water', label: 'Water', icon: 'water-outline' },
    { id: 'gas', label: 'Gas', icon: 'gas-cylinder', modes: ['Piped', 'Cylinder'] },
    { id: 'broadband', label: 'Broadband', icon: 'wifi' },
    { id: 'landline', label: 'Landline', icon: 'phone-classic' },
    { id: 'insurance', label: 'Insurance Premium', icon: 'shield-check-outline' },
    { id: 'emi', label: 'Loan EMI', icon: 'calendar-month-outline' },
    { id: 'credit-card', label: 'Credit Card Bill', icon: 'credit-card-outline' },
    { id: 'municipal', label: 'Municipal Tax', icon: 'office-building-outline' },
  ] },
  { title: 'Travel', kind: 'placeholder', items: [
    { id: 'bus', label: 'Bus', icon: 'bus' },
    { id: 'train', label: 'Train', icon: 'train' },
    { id: 'flight', label: 'Flight', icon: 'airplane' },
  ] },
  { title: 'Invest', kind: 'invest', items: [
    { id: 'gold', label: 'Digital Gold', icon: 'gold' },
    { id: 'silver', label: 'Digital Silver', icon: 'circle-multiple-outline' },
    { id: 'stocks', label: 'Stocks', icon: 'chart-line' },
    { id: 'funds', label: 'Mutual Funds', icon: 'chart-pie' },
  ] },
];

export const circles = ['Delhi NCR', 'Mumbai', 'Karnataka', 'Gujarat', 'UP East', 'UP West', 'Other'];
export const operators = {
  mobile: ['Airtel', 'Jio', 'Vi', 'BSNL'],
  dth: ['Tata Play', 'Dish TV', 'Airtel Digital TV'],
  fastag: ['City Bank', 'Valley Bank', 'Metro Bank'],
};
export const plans = {
  Prepaid: [[199, '28 days · 2 GB total'], [349, '28 days · 2 GB/day'], [849, '84 days · 1.5 GB/day']],
  Postpaid: [[399, 'Monthly · 40 GB'], [599, 'Monthly · 75 GB']],
  dth: [[250, 'Essential · 30 days'], [450, 'Family HD · 30 days']],
  fastag: [[200, 'Top up'], [500, 'Top up'], [1000, 'Top up']],
};
export const unavailable = { message: 'Coming soon' };

export const providers = {
  electricity: ['City Power', 'Metro Electricity'],
  water: ['Municipal Water Board', 'City Water'],
  Piped: ['Metro Gas', 'City Gas'],
  Cylinder: ['Home LPG', 'Valley LPG'],
  broadband: ['City Fibre', 'Metro Connect'],
  landline: ['Metro Telecom', 'City Telephone'],
  insurance: ['Horizon Life', 'Vista Insurance'],
  emi: ['City Finance', 'Metro Housing'],
  'credit-card': ['Valley Cards', 'City Cards'],
  municipal: ['City Council', 'Metro Corporation'],
};
export const sampleBill = { reference: 'DEMO-1042', due: '15 Jan 2027', amount: 1250 };

export const extras = [
  { id: 'pocket', label: 'Pocket Money', icon: 'wallet-outline', kind: 'placeholder' },
  { id: 'rewards', label: 'Rewards', icon: 'trophy-outline', kind: 'placeholder' },
];

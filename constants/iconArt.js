// Each 32-unit illustration has a shaded body, white engraving and gold detail.
const dot = (x,y,r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 -${2*r} 0Z`;
const box = (x,y,w,h,r=2) => `M${x+r} ${y}h${w-2*r}q${r} 0 ${r} ${r}v${h-2*r}q0 ${r} -${r} ${r}h-${w-2*r}q-${r} 0 -${r} -${r}v-${h-2*r}q0 -${r} ${r} -${r}Z`;
const card = box(2,6,28,21,4);
const bank = 'M2 10L15 3Q16 2 17 3L30 10V12H2ZM5 14H9V24H5ZM14 14H18V24H14ZM23 14H27V24H23ZM3 26H29L30 29H2Z';
const qr = box(3,3,11,11)+box(18,3,11,11)+box(3,18,11,11)+'M18 18h5v5h-5ZM25 21h4v8h-8v-4h4Z';
const art = {
  home: ['M3 14L14 4Q16 2 18 4L29 14V25Q29 29 25 29H7Q3 29 3 25Z','M12 28V19H20V28',dot(16,12,2.5)],
  'account-outline': [dot(16,10,7)+'M3 27Q4 19 16 19T29 27Q29 29 26 29H6Q3 29 3 27Z','M12 11Q16 15 20 11',dot(25,24,4)],
  bank: [bank,'',dot(16,8.5,2.3)],
  'bank-transfer': [bank,'','M15 17H25V13L31 19L25 25V21H15Z'],
  'bank-plus': [bank,'', 'M21 15H25V20H30V24H25V29H21V24H16V20H21Z'],
  upi: ['M1 10L10 2V7H27L23 13H10V18Z','','M31 22L22 30V25H5L9 19H22V14Z'],
  wallet: ['M3 11Q3 8 7 7L22 3Q26 2 26 6V10H27Q30 10 30 14V25Q30 29 26 29H7Q3 29 3 25Z','M7 11H25',box(19,15,12,9,4),dot(23,19.5,1.5)],
  'credit-card': [card,'M3 13H29M7 21H13',dot(21,21,3)+dot(25,21,3)],
  card: [card,'M7 22H11M15 22H18M22 22H25M21 12Q23 14 21 16M24 10Q27 14 24 18',box(6,10,9,7)],
  'lightning-bolt': [dot(16,16,13),'','M18 1L6 19H14L12 31L26 12H18Z'],
  'qrcode-scan': [qr,'M8 8H9M23 8H24M8 23H9',box(1,14.4,30,3.2,1.6)],
  qrcode: [qr,'M8 8H9M23 8H24M8 23H9',box(18,18,5,5,1)],
  cellphone: [box(7,1,18,30,4),'M13 5H19M14 27H18','M18 8L11 18H16L15 24L22 14H17Z'],
  'shield-check-outline': ['M16 2Q22 6 29 6Q30 24 16 30Q2 24 3 6Q10 6 16 2Z','M9 16L14 21L23 11',dot(25,23,3.5)],
  history: [dot(16,16,13),'M16 8V16L22 20','M1 4L5 8L11 5L8 15L1 11Z'],
  trophy: ['M7 4H25V11Q25 20 18 21V25H23L25 29H7L9 25H14V21Q7 20 7 11ZM7 7H1Q1 16 9 17L8 14Q5 13 4 10H7ZM25 7H31Q31 16 23 17L24 14Q27 13 28 10H25Z','','M16 6L18 10L22 10L19 13L20 17L16 15L12 17L13 13L10 10L14 10Z'],
  'send-outline': ['M2 13L28 3Q31 2 30 5L22 29L13 20L7 25L8 17Z','M10 17L23 10','M8 17L23 10L13 20L7 25Z'],
  'cash-plus': [card,'M8 16H8M20 16A5 5 0 1 1 10 16A5 5 0 1 1 20 16','M23 16H27V21H32V25H27V30H23V25H18V21H23Z'],
  'book-open-page-variant-outline': ['M2 6Q9 3 16 7Q23 3 30 6V27Q23 24 16 28Q9 24 2 27Z','M16 7V27M6 12L11 13M6 17L11 18','M21 4H26V18L23.5 15L21 18Z'],
  'satellite-variant': ['M3 5L26 23Q19 29 12 24L10 27H17V30H3L8 21Q1 16 3 5Z','M8 15L14 20','M16 2Q30 2 30 16H27Q27 5 16 5ZM16 8Q24 8 24 16H21Q21 11 16 11Z'+dot(16,15,2)],
  'car-outline': ['M3 15L7 6Q8 4 11 4H21Q24 4 25 6L29 15V27H23V24H9V27H3Z','M8 13L10 8H22L24 13Z',box(5,17,6,3,1)+box(21,17,6,3,1)],
  'water-outline': ['M16 1Q28 14 28 19A12 12 0 0 1 4 19Q4 14 16 1Z','M9 19Q9 24 15 25',dot(23,10,3)],
  'gas-cylinder': [box(7,7,18,23,5)+box(11,2,10,6),'M11 26H21','M17 10Q16 14 20 16Q24 23 16 24Q8 23 12 15L14 18Z'],
  wifi: ['M1 10Q16 -3 31 10L28 14Q16 4 4 14ZM6 17Q16 8 26 17L23 21Q16 15 9 21Z','',dot(16,25,4)],
  'phone-classic': ['M2 14Q0 3 16 3T30 14L23 13L22 9H10L9 13ZM4 24L11 13H21L28 24V29H4Z','',dot(16,21,4)],
  'calendar-month-outline': [box(3,5,26,24,4),'M4 12H28M9 18H10M15 18H16M21 18H22M9 23H10M15 23H16',box(8,2,4,8)+box(20,2,4,8)+dot(22,23,2)],
  'office-building-outline': ['M4 29V7L19 2V12H28V29Z','M9 10H13M9 16H13M9 22H13M22 17H23M22 22H23',box(12,24,6,5,1)],
  bus: [box(5,3,22,24,5)+box(7,24,5,6)+box(20,24,5,6),'M9 9H23V17H9Z',dot(10,22,2)+dot(22,22,2)],
  train: [box(6,2,20,23,6)+'M10 24H14L10 30H5ZM18 24H22L27 30H22Z','M10 9H22V15H10Z',dot(11,20,2)+dot(21,20,2)+box(13,4,6,2,1)],
  airplane: ['M2 13L5 10L15 12L24 3Q31 0 29 7L20 16L22 27L19 30L14 20L8 25L8 29L3 24L7 24L12 17Z','','M5 10L15 12L12 17L2 13Z'],
  gold: ['M2 26L5 16H14L17 26ZM17 26L20 16H28L31 26Z','','M9 14L12 5H21L24 14Z'],
  'circle-multiple-outline': [dot(12,19,10)+dot(20,12,10),'M7 17Q10 11 16 15',dot(21,12,7)],
  'chart-line': [box(3,18,6,11)+box(13,14,6,15)+box(23,9,6,20),'','M2 13L12 5L17 8L24 3L22 1H30V9L27 6L17 12L12 9L4 16Z'],
  'chart-pie': ['M14 3A13 13 0 1 0 29 18H14Z','','M17 2A13 13 0 0 1 30 15H17Z'],
  autorenew: ['M3 16A13 13 0 0 1 25 7L29 3V15H17L22 10A9 9 0 0 0 7 16Z','','M29 16A13 13 0 0 1 7 25L3 29V17H15L10 22A9 9 0 0 0 25 16Z'],
  'cog-outline': ['M13 2H19L20 6L22 7L26 5L30 10L27 14V18L30 22L26 27L22 25L20 26L19 30H13L12 26L10 25L6 27L2 22L5 18V14L2 10L6 5L10 7L12 6Z',dot(16,16,6),dot(16,16,3)],
  'bell-outline': ['M3 24L6 19V13A10 10 0 0 1 26 13V19L29 24ZM12 26H20Q16 34 12 26Z','M10 14Q10 9 15 8',dot(25,7,5)],
  'lock-reset': [box(4,13,24,17,4)+'M8 14V10A8 8 0 0 1 24 10V14H20V10A4 4 0 0 0 12 10V14Z','M16 21V25',dot(16,20,3)],
  dialpad: [box(5,2,22,28,4),'M11 9h.2M16 9h.2M21 9h.2M11 15h.2M16 15h.2M21 15h.2M11 21h.2M16 21h.2M21 21h.2',dot(16,26,2)],
};
const aliases = {
  'wallet-outline': 'wallet', 'shield-checkmark-outline': 'shield-check-outline',
  'time-outline': 'history', 'credit-card-outline': 'credit-card', 'bank-transfer-in': 'bank-transfer',
  'lightning-bolt-outline': 'lightning-bolt', 'trophy-outline': 'trophy',
};
module.exports = { art, aliases };

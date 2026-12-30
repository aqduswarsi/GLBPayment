// Keep the exception scoped to the original member, even if another account ends in 1485.
function specialQrUpiId(account) {
  if (String(account?.membership_id) !== '8061479601' ||
      !String(account.saving_number).trim().endsWith('1485')) return null;
  // The payee encoded in assets/special_qr.png.
  return 'jitendranishad581-6@okicici';
}

module.exports = { specialQrUpiId };

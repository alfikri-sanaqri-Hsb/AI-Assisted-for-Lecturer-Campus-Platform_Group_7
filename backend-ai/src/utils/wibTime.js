// Waktu WIB sebagai teks "YYYY-MM-DD HH:mm:ss".
// Jadwal (kolom DATETIME) ditulis dalam WIB, sedangkan jam server database/hosting biasanya UTC,
// jadi perbandingan waktu dibuat dari teks WIB ini, bukan dari NOW() milik MySQL.
function toWibDateTime(date = new Date()) {
  return date.toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' });
}

module.exports = { toWibDateTime };

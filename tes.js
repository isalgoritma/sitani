import { hitungHST, tambahHari, hitungPanen } from './src/hitung.js';

console.log('HST:', hitungHST('2026-11-10', '2026-12-21')); // 41
console.log('Pupuk ke-3:', tambahHari('2026-11-10', 45)); // 2026-12-25
console.log('Panen:', tambahHari('2026-11-10', 100)); // 2027-02-18
console.log(
  hitungPanen({
    hasilKg: 1000,
    hargaPerKg: 6500,
    bawon: 1 / 8,
    jumlahBuruh: 4,
    biayaLain: 2000000,
  }),
); // labaBersih: 3687500

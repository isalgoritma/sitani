import { db } from './db';
// Format tanggal 'YYYY-MM-DD' menjadi '10 Nov 2026' (atau '10 Nov' tanpa tahun)
export function fmtTanggal(iso, denganTahun = true) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    ...(denganTahun ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });
}

// Tanggal hari ini (waktu HP/laptop) dalam format 'YYYY-MM-DD'
export function hariIniISO() {
  const d = new Date();
  const dua = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}

// Tahap pertumbuhan: [mulai HST, nama tahap]. Angka awal, bisa disesuaikan.
const TAHAP = {
  padi: [[0, 'Vegetatif'], [45, 'Reproduktif'], [65, 'Pematangan']],
  jagung: [[0, 'Vegetatif'], [50, 'Berbunga'], [65, 'Pengisian biji']],
  kedelai: [[0, 'Vegetatif'], [35, 'Berbunga'], [50, 'Pengisian polong'], [70, 'Pematangan']],
};

export function namaTahap(tanamanId, hst, hstPanen) {
  if (hst < 0) return 'Belum tanam';
  if (hstPanen && hst >= hstPanen) return 'Siap panen';
  const daftar = TAHAP[tanamanId];
  if (!daftar) return 'Berjalan';
  let nama = daftar[0][1];
  for (const [mulai, tahap] of daftar) {
    if (hst >= mulai) nama = tahap;
  }
  return nama;
}

// Padi, jagung, kedelai tampil lebih dulu, tanaman buatan sendiri di belakangnya
const URUTAN = ['padi', 'jagung', 'kedelai'];
export function urutkanTanaman(daftar) {
  const posisi = (t) => (URUTAN.includes(t.id) ? URUTAN.indexOf(t.id) : URUTAN.length);
  return [...daftar].sort((a, b) => posisi(a) - posisi(b) || a.nama.localeCompare(b.nama));
}

export function namaTanamanLengkap(tanaman, varietas) {
  return `${tanaman ? tanaman.nama : 'Tanaman'}${varietas ? ' ' + varietas : ''}`;
}

// Kategori transaksi (sesuai desain)
export const KATEGORI = {
  keluar: ['Bibit', 'Pupuk', 'Obat', 'Air', 'Upah', 'Lain'],
  masuk: ['Lainnya'],
};

export function fmtRupiah(angka) {
  return 'Rp' + angka.toLocaleString('id-ID');
}

// Jumlah semua transaksi berjenis 'keluar' atau 'masuk'
export function totalJenis(daftar, jenis) {
  return daftar.filter((t) => t.jenis === jenis).reduce((jumlah, t) => jumlah + t.nominal, 0);
}

// Semua musim beserta nama lahan dan tanamannya
export async function ambilMusim() {
  const musim = await db.musimTanam.toArray();
  const lahan = await db.lahan.toArray();
  const tanaman = await db.tanaman.toArray();
  return musim.map((m) => ({
    ...m,
    namaLahan: lahan.find((l) => l.id === m.lahanId)?.nama || 'Lahan',
    namaTanaman: namaTanamanLengkap(tanaman.find((t) => t.id === m.tanamanId), m.varietas),
  }));
}

export const fmtKg = (kg) => kg.toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' kg';

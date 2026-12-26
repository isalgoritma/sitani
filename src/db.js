import Dexie from 'dexie';

// Tiap akun punya database sendiri di HP. Akun pertama mewarisi data lama ('sitani').
export const bacaId = () => {
  try {
    const isi = localStorage.getItem('sitani-token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(isi)).id;
  } catch {
    return null;
  }
};
// Mode contoh: data terpisah, tanpa akun, jadi tidak ikut dicadangkan.
export const DEMO = localStorage.getItem('sitani-demo') === '1';
export const idAwal = DEMO ? null : bacaId();
if (idAwal && !localStorage.getItem('sitani-pemilik-lama')) localStorage.setItem('sitani-pemilik-lama', idAwal);
export const NAMA_DB = DEMO ? 'sitani-demo' : idAwal && localStorage.getItem('sitani-pemilik-lama') !== idAwal ? `sitani-${idAwal}` : 'sitani';
export const db = new Dexie(NAMA_DB);

// Hanya ID dan kolom pencarian yang ditulis; isian lain tetap tersimpan.
db.version(1).stores({
  lahan: 'id, nama',
  tanaman: 'id, nama',
  templateKegiatan: 'id, tanamanId',
  musimTanam: 'id, lahanId, status',
  jadwalKegiatan: 'id, musimId, tanggal',
  transaksi: 'id, musimId, tanggal',
  panen: 'id, musimId',
  buruh: 'id, nama',
  bagiHasil: 'id, panenId, buruhId',
});

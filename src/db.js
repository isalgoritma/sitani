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
export const idAwal = bacaId();
if (idAwal && !localStorage.getItem('sitani-pemilik-lama')) localStorage.setItem('sitani-pemilik-lama', idAwal);
export const NAMA_DB = idAwal && localStorage.getItem('sitani-pemilik-lama') !== idAwal ? `sitani-${idAwal}` : 'sitani';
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

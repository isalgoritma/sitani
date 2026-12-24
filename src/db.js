import Dexie from 'dexie';

export const db = new Dexie('sitani');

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

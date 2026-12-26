import { db, NAMA_DB, idAwal, bacaId } from './db';
import { isiTemplate } from './seed';
import { api } from './api';

const KUNCI = `sitani-cadangan-${NAMA_DB}`;
export const infoCadangan = () => JSON.parse(localStorage.getItem(KUNCI) || 'null');

const ambilLokal = async () => Object.fromEntries(await Promise.all(db.tables.map(async (t) => [t.name, await t.toArray()])));
const sidik = (teks) => { let h = 5381; for (let i = 0; i < teks.length; i++) h = (h * 33 + teks.charCodeAt(i)) >>> 0; return h; };
const catat = (isi, waktu) => {
  localStorage.setItem(KUNCI, JSON.stringify({ sidik: sidik(JSON.stringify(isi)), waktu }));
  window.dispatchEvent?.(new Event('sitani-cadangan'));
};
const pulihkan = (isi) => db.transaction('rw', db.tables, async () => {
  for (const t of db.tables) {
    if (!Array.isArray(isi[t.name])) continue;
    await t.clear();
    await t.bulkAdd(isi[t.name]);
  }
});

// true = pengguna belum memilih; jangan unggah apa pun sampai aplikasi dibuka lagi
let ditunda = false;
const PESAN_TUNDA = 'Cadangan ditunda. Tutup lalu buka lagi aplikasi untuk memilih.';

async function jalankan() {
  if (!idAwal || bacaId() !== idAwal || !navigator.onLine) return;
  if (ditunda) throw new Error(PESAN_TUNDA);
  await isiTemplate();
  const info = infoCadangan();
  const isi = await ambilLokal();
  if (!info) {
    // Pertama kali di HP ini: cek apakah server sudah punya cadangan
    const server = await api('cadangan/ambil', {});
    if (server.isi) {
      const adaData = isi.lahan.length || isi.transaksi.length || isi.buruh.length;
      if (!adaData || window.confirm('Ada cadangan data di server.\n\nOK = pakai cadangan server (data di HP ini diganti).\nBatal = jangan ganti data HP ini.')) {
        await pulihkan(server.isi);
        return catat(await ambilLokal(), server.diubahPada);
      }
      // Menimpa cadangan harus disetujui lagi, supaya salah tekan Batal tidak menghilangkan data
      if (!window.confirm('Timpa cadangan di server dengan data HP ini?\nCadangan lama akan hilang.\n\nOK = timpa.\nBatal = putuskan nanti.')) {
        ditunda = true;
        throw new Error(PESAN_TUNDA);
      }
    }
  }
  if (info?.sidik === sidik(JSON.stringify(isi)) || bacaId() !== idAwal) return;
  const hasil = await api('cadangan', { isi });
  catat(isi, hasil.diubahPada);
}

let berjalan = null;
export function sinkron() {
  berjalan ??= jalankan().finally(() => { berjalan = null; });
  return berjalan;
}

export function mulaiCadangan() {
  const coba = () => sinkron().catch(() => {});
  coba();
  window.addEventListener('online', coba);
  document.addEventListener('visibilitychange', coba);
  setInterval(coba, 30000);
}

import { db, DEMO } from './db';
import { isiTemplate } from './seed';
import { tambahHari } from './hitung';
import { hariIniISO } from './util';

// Mode contoh memakai database sendiri ('sitani-demo') dan tidak pernah dicadangkan.
const BARU = 'sitani-contoh-baru';

export function mulaiContoh() {
  localStorage.setItem('sitani-demo', '1');
  localStorage.setItem(BARU, '1');
  window.location.replace('/beranda');
}

export function keluarContoh() {
  localStorage.removeItem('sitani-demo');
  window.location.replace('/');
}

// Tanggal dihitung dari hari ini supaya contohnya selalu terlihat baru.
export async function isiContoh() {
  if (!DEMO || !localStorage.getItem(BARU)) return;
  const lalu = (n) => tambahHari(hariIniISO(), -n);
  const jadwal = (musimId, tanam, daftar) =>
    daftar.map(([hst, selesai], i) => ({
      id: `${musimId}-j${i + 1}`, musimId, nama: `Pemupukan ke-${i + 1}`, hst, tanggal: tambahHari(tanam, hst), selesai,
    }));
  const keluar = (id, musimId, kategori, nominal, hariLalu) => ({ id, musimId, jenis: 'keluar', kategori, nominal, tanggal: lalu(hariLalu) });
  const nama = ['Budi', 'Siti', 'Agus', 'Wati'];

  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
    await isiTemplate();
    await db.lahan.bulkAdd([
      { id: 'l1', nama: 'Sawah Timur', luasHa: 0.5, desa: 'Sukamaju' },
      { id: 'l2', nama: 'Tegal Barat', luasHa: 0.25, desa: 'Sukamaju' },
    ]);
    await db.musimTanam.bulkAdd([
      { id: 'm1', lahanId: 'l1', tanamanId: 'padi', varietas: 'Inpari 32', tglSemai: lalu(52), tglTanam: lalu(30), hstPanen: 100, status: 'aktif' },
      { id: 'm2', lahanId: 'l2', tanamanId: 'jagung', varietas: '', tglSemai: '', tglTanam: lalu(130), hstPanen: 100, status: 'selesai' },
    ]);
    await db.jadwalKegiatan.bulkAdd([
      ...jadwal('m1', lalu(30), [[7, true], [25, true], [45, false]]),
      ...jadwal('m2', lalu(130), [[10, true], [30, true]]),
    ]);
    await db.transaksi.bulkAdd([
      keluar('t1', 'm1', 'Bibit', 300000, 30),
      keluar('t2', 'm1', 'Pupuk', 450000, 23),
      keluar('t3', 'm1', 'Air', 200000, 10),
      keluar('t4', 'm1', 'Pupuk', 400000, 5),
      keluar('t5', 'm2', 'Bibit', 350000, 130),
      keluar('t6', 'm2', 'Pupuk', 900000, 118),
      keluar('t7', 'm2', 'Obat', 150000, 80),
    ]);
    await db.panen.add({
      id: 'p1', musimId: 'm2', tanggal: lalu(30), hasilKg: 1200, hargaPerKg: 4500, skema: 'Bawon', penyebut: 8,
      jumlahBuruh: 4, upahTotal: 0, hari: 1, upahHarian: 0, upahPerKg: 0,
    });
    await db.buruh.bulkAdd(nama.map((n, i) => ({ id: `b${i + 1}`, nama: n })));
    await db.bagiHasil.bulkAdd(nama.map((_, i) => ({ id: `bh${i + 1}`, panenId: 'p1', buruhId: `b${i + 1}`, urutan: i, ambilKg: i === 0 ? 20 : null })));
  });
  localStorage.removeItem(BARU);
}

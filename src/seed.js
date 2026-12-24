import { db } from './db';

// Angka awal saja, nanti harus bisa diedit pengguna.
const TEMPLATE = [
  { id: 'padi', nama: 'Padi', hstPanen: 100, pupuk: [7, 25, 45] },
  { id: 'jagung', nama: 'Jagung', hstPanen: 100, pupuk: [10, 30] },
  { id: 'kedelai', nama: 'Kedelai', hstPanen: 85, pupuk: [10, 25] },
];

export async function isiTemplate() {
  await db.transaction('rw', db.tanaman, db.templateKegiatan, async () => {
    for (const { pupuk, ...tanaman } of TEMPLATE) {
      if (await db.tanaman.get(tanaman.id)) continue;
      await db.tanaman.add(tanaman);
      await db.templateKegiatan.bulkAdd(
        pupuk.map((hst, i) => ({
          id: `${tanaman.id}-pupuk-${i + 1}`,
          tanamanId: tanaman.id,
          nama: `Pemupukan ke-${i + 1}`,
          hst,
        })),
      );
    }
  });
}

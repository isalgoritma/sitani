import Panah from './Panah';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Kembali, { useMundur } from './Kembali';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { tambahHari } from './hitung';
import { urutkanTanaman } from './util';

const Kepala = ({ ke, judul }) => (
  <div className="kepala">
    <Kembali ke={ke} />
    <h1 className="judul">{judul}</h1>
  </div>
);

export function TemplateJadwal() {
  const tanaman = useLiveQuery(async () => urutkanTanaman(await db.tanaman.toArray()), []);
  if (!tanaman) return null;
  const daftar = [...tanaman, { id: 'baru', nama: 'Kustom', ket: 'Buat jadwal sendiri' }];

  return (
    <section>
      <Kepala ke="/lainnya" judul="Template jadwal" />
      <div className="pratinjau"><h3>PANDUAN KEGIATAN</h3><strong>Jadwal sesuai tanaman</strong></div>
      {daftar.map((t, i) => (
        <Link key={t.id} to={`/lainnya/template/${t.id}`} className="kartu baris-menu">
          <span className="chip">{String(i + 1).padStart(2, '0')}</span>
          <span className="kartu-nama"><strong>{t.nama}</strong><span className="muted">{t.ket || 'Pemupukan dan panen'}</span></span>
          <span className="rincian-teks">{t.id === 'baru' ? 'Buat' : 'Edit'}<Panah /></span>
        </Link>
      ))}
    </section>
  );
}

export function EditJadwal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const mundur = useMundur();
  const baru = id === 'baru';
  const [form, setForm] = useState(null);
  const [pesan, setPesan] = useState('');

  useEffect(() => {
    (async () => {
      if (baru) return setForm({ nama: '', hstPanen: '', kegiatan: [] });
      const t = await db.tanaman.get(id);
      if (!t) return navigate('/lainnya/template', { replace: true });
      const kegiatan = await db.templateKegiatan.where('tanamanId').equals(id).toArray();
      setForm({ nama: t.nama, hstPanen: t.hstPanen, kegiatan: kegiatan.sort((a, b) => a.hst - b.hst) });
    })();
  }, [id]);
  if (!form) return null;

  const ubah = (i, kolom, nilai) =>
    setForm({ ...form, kegiatan: form.kegiatan.map((k, n) => (n === i ? { ...k, [kolom]: nilai } : k)) });
  const sah = (x) => Number.isInteger(Number(x)) && Number(x) >= 1;

  async function simpan() {
    const nama = form.nama.trim();
    if (!nama) return setPesan('Isi nama tanaman.');
    if (!sah(form.hstPanen) || form.kegiatan.some((k) => !k.nama.trim() || !sah(k.hst)))
      return setPesan('Lengkapi nama kegiatan. HST harus angka bulat minimal 1.');
    const tanamanId = baru ? crypto.randomUUID() : id;
    await db.transaction('rw', db.tanaman, db.templateKegiatan, db.musimTanam, db.jadwalKegiatan, async () => {
      const lama = await db.templateKegiatan.where('tanamanId').equals(tanamanId).toArray();
      await db.tanaman.put({ ...(await db.tanaman.get(tanamanId)), id: tanamanId, nama, hstPanen: Number(form.hstPanen) });
      await db.templateKegiatan.where('tanamanId').equals(tanamanId).delete();
      await db.templateKegiatan.bulkAdd(form.kegiatan.map((k) => ({ id: k.id, tanamanId, nama: k.nama.trim(), hst: Number(k.hst) })));

      // Musim yang masih berjalan ikut berubah; centang "Selesai" dipertahankan.
      const aktif = await db.musimTanam.filter((m) => m.status === 'aktif' && m.tanamanId === tanamanId).toArray();
      for (const m of aktif) {
        const sisa = await db.jadwalKegiatan.where('musimId').equals(m.id).toArray();
        const jadwal = form.kegiatan.map((k) => {
          const namaLama = lama.find((x) => x.id === k.id)?.nama;
          const i = sisa.findIndex((j) => j.nama === namaLama || j.nama === k.nama.trim());
          const j = i >= 0 ? sisa.splice(i, 1)[0] : null;
          return { id: j?.id || crypto.randomUUID(), musimId: m.id, nama: k.nama.trim(), hst: Number(k.hst), tanggal: tambahHari(m.tglTanam, Number(k.hst)), selesai: j?.selesai || false };
        });
        await db.jadwalKegiatan.where('musimId').equals(m.id).delete();
        await db.jadwalKegiatan.bulkAdd(jadwal);
        await db.musimTanam.update(m.id, { hstPanen: Number(form.hstPanen) });
      }
    });
    mundur('/lainnya/template');
  }

  return (
    <section>
      <Kepala ke="/lainnya/template" judul={baru ? 'Jadwal kustom' : 'Edit jadwal HST'} />
      <div className="pratinjau">
        <strong>Atur waktu kegiatan</strong>
        <div className="muted">HST 0 adalah hari tanam. Berlaku juga untuk musim yang sedang berjalan.</div>
      </div>
      <label>
        Nama tanaman
        <input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} />
      </label>
      <div className="kartu">
        {form.kegiatan.length > 0 && (
          <div className="baris-isian judul-kolom" aria-hidden="true">
            <span>Kegiatan</span>
            <span>HST</span>
          </div>
        )}
        {form.kegiatan.map((k, i) => (
          <div className="baris-isian" key={k.id}>
            <input aria-label="Nama kegiatan" value={k.nama} onChange={(e) => ubah(i, 'nama', e.target.value)} />
            <input aria-label="HST" type="number" min="1" value={k.hst} onChange={(e) => ubah(i, 'hst', e.target.value)} />
            <button type="button" aria-label="Hapus kegiatan" onClick={() => setForm({ ...form, kegiatan: form.kegiatan.filter((_, n) => n !== i) })}>×</button>
          </div>
        ))}
        <button type="button" className="tombol sekunder" onClick={() => setForm({ ...form, kegiatan: [...form.kegiatan, { id: crypto.randomUUID(), nama: '', hst: '' }] })}>
          + Tambah kegiatan
        </button>
        <label>
          Panen (HST)
          <input type="number" min="1" value={form.hstPanen} onChange={(e) => setForm({ ...form, hstPanen: e.target.value })} />
        </label>
      </div>
      {pesan && <span className="error">{pesan}</span>}
      <button type="button" className="tombol jarak-atas" onClick={simpan}>Simpan jadwal</button>
    </section>
  );
}

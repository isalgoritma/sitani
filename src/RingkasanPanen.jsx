import { Link, useNavigate, useParams } from 'react-router-dom';
import Kembali, { useMundur } from './Kembali';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { ringkasPanen } from './hitung';
import { fmtRupiah, fmtKg, fmtTanggal, totalJenis, KATEGORI } from './util';

export default function RingkasanPanen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const mundur = useMundur();

  const data = useLiveQuery(async () => {
    const panen = await db.panen.where('musimId').equals(id).first();
    if (!panen) return null;
    const musim = await db.musimTanam.get(id);
    const bagian = await db.bagiHasil.where('panenId').equals(panen.id).sortBy('urutan');
    return {
      panen,
      lahan: await db.lahan.get(musim.lahanId),
      transaksi: await db.transaksi.where('musimId').equals(id).toArray(),
      bagian,
      buruh: await db.buruh.bulkGet(bagian.map((b) => b.buruhId)),
    };
  }, [id]);

  if (data === undefined) return null;
  if (data === null) return (
    <section>
      <div className="kepala"><Kembali ke={`/musim/${id}`} /><h1 className="judul">Ringkasan panen</h1></div>
      <p>Belum ada catatan panen.</p>
    </section>
  );

  const { panen: p, lahan, transaksi, buruh, bagian } = data;
  const r = ringkasPanen(p, transaksi);
  const n = buruh.length;

  async function batalkan() {
    const aktif = await db.musimTanam
      .where('lahanId').equals(lahan.id)
      .and((m) => m.status === 'aktif')
      .count();
    if (aktif) return window.alert('Lahan ini sudah punya musim baru, jadi panen ini tidak bisa dihapus.');
    if (!window.confirm('Hapus catatan panen? Musim akan aktif lagi.')) return;
    await db.transaction('rw', db.panen, db.bagiHasil, db.musimTanam, async () => {
      await db.bagiHasil.where('panenId').equals(p.id).delete();
      await db.panen.delete(p.id);
      await db.musimTanam.update(id, { status: 'aktif' });
    });
    mundur(`/musim/${id}`);
  }

  const baris = (label, nilai) => (
    <div className="baris-data"><span>{label}</span><strong>{nilai}</strong></div>
  );

  return (
    <section>
      <div className="kepala">
        <Kembali ke="/lahan" />
        <h1 className="judul">Ringkasan panen</h1>
      </div>

      <div className="hero">
        <div>Laba bersih</div>
        <div className="hero-angka">{fmtRupiah(r.labaBersih)}</div>
        <div className="hero-sub">{lahan.nama} · Panen {fmtTanggal(p.tanggal)}</div>
      </div>

      <div className="kartu">
        <div className="baris-data"><span>Nilai panen</span><strong className="hijau">{fmtRupiah(r.nilaiPanen)}</strong></div>
        <div className="baris-data rincian"><span>{p.hasilKg.toLocaleString('id-ID')} kg × {fmtRupiah(p.hargaPerKg)}</span></div>
        {r.lain > 0 && baris('Pemasukan lain', fmtRupiah(r.lain))}
        {baris(`Upah buruh · ${p.skema}`, `−${fmtRupiah(r.upah)}`)}
        {baris('Biaya selama musim', `−${fmtRupiah(r.biaya)}`)}
        {KATEGORI.keluar.map((k) => {
          const total = totalJenis(transaksi.filter((t) => t.kategori === k), 'keluar');
          return total > 0 ? (
            <div className="baris-data rincian" key={k}>
              <span>{k}</span>
              <span>{fmtRupiah(total)}</span>
            </div>
          ) : null;
        })}
      </div>

      <div className="kartu">
        <h2 className="kartu-judul">Pembagian {n} buruh</h2>
        {p.skema === 'Bawon' && <p className="muted">1/{p.penyebut} hasil = {(p.hasilKg / p.penyebut).toLocaleString('id-ID')} kg</p>}
        {buruh.map((b, i) => {
          if (p.skema !== 'Bawon') return <div key={i}>{baris(b?.nama, fmtRupiah(Math.round(r.upah / n)))}</div>;
          const jatah = p.hasilKg / p.penyebut / n;
          const kg = Math.min(bagian[i].ambilKg ?? jatah, jatah);
          const uang = Math.round((jatah - kg) * p.hargaPerKg);
          return (
            <div key={i}>
              {baris(b?.nama, [kg > 0 && fmtKg(kg), uang > 0 && fmtRupiah(uang)].filter(Boolean).join(' + '))}
            </div>
          );
        })}
        {p.skema === 'Bawon' && baris(
          'Total uang yang dibayarkan',
          fmtRupiah(bagian.reduce((a, x) => a + Math.round((p.hasilKg / p.penyebut / n - Math.min(x.ambilKg ?? Infinity, p.hasilKg / p.penyebut / n)) * p.hargaPerKg), 0)),
        )}
      </div>

      <button type="button" className="tombol" onClick={() => window.print()}>Ekspor PDF</button>
      <Link to={`/musim/${id}/panen`} className="tombol sekunder">Ubah panen / nama buruh</Link>
      <Link to={`/musim/${id}`} className="tombol sekunder">Lihat detail musim</Link>
      <button className="tautan bahaya hapus-musim" onClick={batalkan}>Hapus catatan panen</button>
    </section>
  );
}

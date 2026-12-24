import Panah from './Panah';
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { ringkasPanen } from './hitung';
import { ambilMusim, fmtRupiah, fmtTanggal, hariIniISO, totalJenis } from './util';

export default function Keuangan() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'aktif';
  const setTab = (t) => setParams({ tab: t }, { replace: true });
  const data = useLiveQuery(async () => ({
    musim: await ambilMusim(),
    transaksi: await db.transaksi.toArray(),
    panen: await db.panen.toArray(),
  }), []);
  if (!data) return null;

  const daftar = data.musim.filter((m) => m.status === (tab === 'aktif' ? 'aktif' : 'selesai'));
  const terbaru = data.transaksi
    .filter((t) => daftar.some((m) => m.id === t.musimId))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 5);

  const riwayat = daftar.flatMap((m) => {
    const tr = data.transaksi.filter((t) => t.musimId === m.id);
    const p = data.panen.find((x) => x.musimId === m.id);
    const r = p && ringkasPanen(p, tr);
    const panen = r ? [
      { id: p.id + 'h', tanggal: p.tanggal, kategori: 'Hasil panen', jenis: 'masuk', nominal: r.nilaiPanen },
      { id: p.id + 'u', tanggal: p.tanggal, kategori: 'Upah panen', jenis: 'keluar', nominal: r.upah },
    ] : [];
    return [...tr, ...panen].map((t) => ({ ...t, lahan: m.namaLahan }));
  }).sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  return (
    <section className="riwayat">
      <h1 className="judul">Keuangan</h1>
      <div className="tab-baris">
        {[['aktif', 'Musim aktif'], ['lalu', 'Musim lalu']].map(([k, label]) => (
          <button key={k} className={'tab' + (tab === k ? ' aktif' : '')} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {daftar.length === 0 && <p className="muted">Belum ada data.</p>}

      {daftar.map((m) => {
        const tr = data.transaksi.filter((t) => t.musimId === m.id);
        const panen = data.panen.find((p) => p.musimId === m.id);
        const r = panen && ringkasPanen(panen, tr);
        const masuk = r ? r.nilaiPanen + r.lain : totalJenis(tr, 'masuk');
        const keluar = r ? r.upah + r.biaya : totalJenis(tr, 'keluar');
        const maks = Math.max(masuk, keluar, 1);
        const tujuan = r ? `/musim/${m.id}/ringkasan` : `/musim/${m.id}?tab=biaya`;
        return (
          <div key={m.id}>
            <Link to={tujuan} className="hero hero-tautan">
              <div className="hero-sub">{r ? 'Laba bersih' : 'Biaya berjalan'}</div>
              <div className="hero-angka">{fmtRupiah(r ? r.labaBersih : keluar)}</div>
              <div className="hero-sub">{m.namaLahan} · {m.namaTanaman}</div>
            </Link>
            <div className="kartu">
              <h2 className="subjudul">Masuk vs keluar</h2>
              {[['Pemasukan', masuk, ''], ['Pengeluaran', keluar, ' gelap']].map(([label, nilai, warna]) => (
                <div key={label}>
                  <div className="baris-data"><span>{label}</span><strong>{fmtRupiah(nilai)}</strong></div>
                  <div className="jalur"><div className={'batang' + warna} style={{ width: `${(nilai / maks) * 100}%` }} /></div>
                </div>
              ))}
            </div>
            {r && (
              <>
                <h2 className="subjudul">Transaksi panen</h2>
                <div className="baris-data"><span>Hasil panen · {fmtTanggal(panen.tanggal, false)}</span><strong>{fmtRupiah(r.nilaiPanen)}</strong></div>
                <div className="baris-data"><span>Upah panen &amp; biaya</span><strong>{fmtRupiah(keluar)}</strong></div>
                <Link to={tujuan} className="tombol jarak-atas">Lihat ringkasan panen</Link>
              </>
            )}
          </div>
        );
      })}

      {terbaru.length > 0 && <h2 className="subjudul jarak-atas">Catatan terbaru</h2>}
      {terbaru.map((t) => (
        <Link key={t.id} to={`/transaksi/${t.id}/ubah`} className="baris-transaksi">
          <span>{t.kategori} · {fmtTanggal(t.tanggal, false)}</span>
          <strong>{t.jenis === 'masuk' ? '+' : ''}{fmtRupiah(t.nominal)}<Panah /></strong>
        </Link>
      ))}
      {riwayat.length > 0 && (
        <>
          <button type="button" className="tombol sekunder jarak-atas" onClick={() => window.print()}>Unduh riwayat (PDF)</button>
          <div className="cetak">
            <h1>Riwayat transaksi SiTani</h1>
            <p>Musim {tab === 'aktif' ? 'aktif' : 'lalu'} · dicetak {fmtTanggal(hariIniISO())}</p>
            <table>
              <thead><tr><th>Tanggal</th><th>Lahan</th><th>Kategori</th><th>Masuk</th><th>Keluar</th></tr></thead>
              <tbody>
                {riwayat.map((t) => (
                  <tr key={t.id}>
                    <td>{fmtTanggal(t.tanggal)}</td><td>{t.lahan}</td><td>{t.kategori}</td>
                    <td>{t.jenis === 'masuk' ? fmtRupiah(t.nominal) : '-'}</td>
                    <td>{t.jenis === 'keluar' ? fmtRupiah(t.nominal) : '-'}</td>
                  </tr>
                ))}
                <tr>
                  <th colSpan="3">Total</th>
                  <th>{fmtRupiah(totalJenis(riwayat, 'masuk'))}</th>
                  <th>{fmtRupiah(totalJenis(riwayat, 'keluar'))}</th>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

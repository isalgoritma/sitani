import Panah from './Panah';
import { Link } from 'react-router-dom';
import Kembali from './Kembali';
import { useLiveQuery } from 'dexie-react-hooks';
import { ambilProfil, aturSesi } from './profil';
import { db, DEMO } from './db';
import { ringkasPanen } from './hitung';
import { ambilMusim, fmtKg, fmtRupiah, fmtTanggal } from './util';

const Kepala = ({ judul }) => (
  <div className="kepala">
    <Kembali ke="/lainnya" />
    <h1 className="judul">{judul}</h1>
  </div>
);

const Baris = ({ ke, ikon, judul, ket }) => {
  const isi = (
    <>
      <span className="ikon-kotak">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ikon} /></svg>
      </span>
      <span className="kartu-nama"><strong>{judul}</strong><span className="muted">{ket}</span></span>
    </>
  );
  return ke
    ? <Link to={ke} className="kartu baris-menu">{isi}<Panah /></Link>
    : <div className="kartu baris-menu nonaktif">{isi}</div>;
};

export default function Lainnya() {
  return (
    <section>
      <h1 className="judul">Lainnya</h1>
      <Link to={DEMO ? '/beranda' : '/akun/profil'} className="hero hero-tautan">
        <div className="hero-label">Profil</div>
        <h2>{ambilProfil().nama}</h2>
        <div className="hero-sub">Pemilik lahan · {ambilProfil().noHp}</div>
      </Link>
      <p className="muted">Pengelolaan</p>
      <Baris ke="/lainnya/buruh" judul="Buruh" ket="Daftar dan pembagian hasil" ikon="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21a7 7 0 0 1 14 0M16 3a4 4 0 0 1 0 8M22 21a7 7 0 0 0-5-6.7" />
      <Baris ke="/lainnya/template" judul="Template" ket="Jadwal tanaman berdasarkan HST" ikon="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" />
      <Baris ke="/lainnya/sensor" judul="Sensor" ket="Kelembapan dan status lahan" ikon="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />
      <Baris ke="/lainnya/sinkronisasi" judul="Sinkronisasi" ket="Status data di perangkat" ikon="M4 10a8 8 0 0 1 14-4l2 2M20 4v4h-4M20 14a8 8 0 0 1-14 4l-2-2M4 20v-4h4" />
      {!DEMO && <button type="button" className="tautan bahaya" onClick={() => document.getElementById('keluar').showModal()}>Keluar</button>}
      <dialog id="keluar" className="kartu">
        <h2 className="kartu-judul">Keluar dari akun?</h2>
        <p>Anda bisa masuk kembali dengan nomor HP dan kata sandi.</p>
        <form method="dialog"><button className="tombol sekunder">Batal</button></form>
        <Link to="/masuk" replace onClick={() => aturSesi(false)} className="tombol">Keluar</Link>
      </dialog>
    </section>
  );
}

export function Buruh() {
  const data = useLiveQuery(async () => ({
    buruh: await db.buruh.toArray(),
    bagian: await db.bagiHasil.toArray(),
    panen: (await db.panen.toArray()).sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    musim: await ambilMusim(),
  }), []);
  if (!data) return null;

  const [p, ...lama] = data.panen;
  const lahan = (x) => data.musim.find((m) => m.id === x.musimId)?.namaLahan;
  const daftar = p ? data.bagian.filter((x) => x.panenId === p.id).sort((a, b) => a.urutan - b.urutan) : [];
  const n = daftar.length;
  const upah = p ? ringkasPanen(p, []).upah : 0;
  const bawon = p?.skema === 'Bawon';
  const jatah = bawon && n ? p.hasilKg / p.penyebut / n : 0;

  return (
    <section>
      <Kepala judul="Buruh" />
      {!p && <p className="muted">Muncul setelah kamu mencatat panen.</p>}
      {p && (
        <>
          <div className="hero">
            <div className="hero-label">{p.skema} · panen {fmtTanggal(p.tanggal)}</div>
            <div className="hero-angka">{bawon ? fmtKg(p.hasilKg / p.penyebut) : fmtRupiah(upah)}</div>
            <div className="hero-sub">{bawon && `${fmtRupiah(upah)} · `}{n} buruh · {lahan(p)}</div>
          </div>
          <div className="antara">
            <h2 className="subjudul">Bagian tiap buruh</h2>
            {bawon && <span className="chip">1/{p.penyebut} hasil</span>}
          </div>
          {daftar.map((x, i) => {
            const kg = bawon ? Math.min(x.ambilKg ?? jatah, jatah) : 0;
            const uang = Math.round(bawon ? (jatah - kg) * p.hargaPerKg : upah / n);
            return (
              <div className="kartu baris-menu" key={x.id}>
                <span className="chip">{String(i + 1).padStart(2, '0')}</span>
                <span className="kartu-nama">{data.buruh.find((b) => b.id === x.buruhId)?.nama}</span>
                <span className="kanan">
                  <strong>{kg > 0 ? fmtKg(kg) : fmtRupiah(uang)}</strong>
                  {kg > 0 && <span className="muted">{uang > 0 ? `+ ${fmtRupiah(uang)}` : fmtRupiah(Math.round(kg * p.hargaPerKg))}</span>}
                </span>
              </div>
            );
          })}
          <Link to={`/musim/${p.musimId}/ringkasan`} className="tombol sekunder">Lihat ringkasan panen</Link>
        </>
      )}
      {lama.length > 0 && <h2 className="subjudul jarak-atas">Panen sebelumnya</h2>}
      {lama.map((x) => (
        <Link key={x.id} to={`/musim/${x.musimId}/ringkasan`} className="baris-transaksi">
          <span>{lahan(x)} · {fmtTanggal(x.tanggal)}</span><span>Lihat<Panah /></span>
        </Link>
      ))}
    </section>
  );
}


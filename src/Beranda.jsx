import Panah from './Panah';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ambilProfil, useOnline } from './profil';
import { db } from './db';
import { hitungHST } from './hitung';
import { ambilMusim, fmtRupiah, fmtTanggal, hariIniISO, namaTahap, totalJenis } from './util';

export default function Beranda() {
  const online = useOnline();
  const data = useLiveQuery(async () => ({
    musim: (await ambilMusim()).filter((m) => m.status === 'aktif'),
    lahan: await db.lahan.toArray(),
    jadwal: await db.jadwalKegiatan.toArray(),
    transaksi: await db.transaksi.toArray(),
  }), []);
  if (!data) return null;

  const [utama, ...lain] = data.musim;
  const luas = (m) => {
    const ha = data.lahan.find((l) => l.id === m.lahanId)?.luasHa;
    return ha ? ` · ${Number(ha).toLocaleString('id-ID')} ha` : '';
  };
  const umur = (m) => {
    const hst = hitungHST(m.tglTanam);
    return hst < 0 ? `Tanam ${-hst} hari lagi` : `${hst} HST`;
  };
  const dekat = utama && data.jadwal
    .filter((j) => j.musimId === utama.id && !j.selesai)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal))[0];
  const biaya = utama && totalJenis(data.transaksi.filter((t) => t.musimId === utama.id), 'keluar');

  return (
    <section>
      <div className="merek">
        <img src="/logo.png" alt="" />
        <strong>SiTani</strong>
        <Link to="/lainnya/sinkronisasi" className="chip netral">{online ? 'Di perangkat' : 'Offline'}</Link>
      </div>
      <div className="salam">
        <h1>Halo, {ambilProfil().nama}</h1>
        <span className="muted">{fmtTanggal(hariIniISO())}</span>
      </div>

      <div className="kartu antara"><strong>31°C · Cerah berawan</strong><span className="muted">Contoh cuaca</span></div>

      <Link to="/lainnya/sensor" className="kartu kartu-tautan antara">
        <div><strong>Sensor tanah<Panah /></strong><br /><span className="muted">Data contoh, alat belum tersambung</span></div>
        <span className="chip kering">38% Kering</span>
      </Link>

      {!utama && (
        <div className="kartu">
          <h2 className="kartu-judul">Belum ada musim berjalan</h2>
          <Link to="/musim/mulai" className="tombol">Mulai musim</Link>
        </div>
      )}

      {utama && (
        <>
          <Link to={`/musim/${utama.id}`} className="kartu kartu-tautan">
            <div className="antara"><span className="chip">Musim aktif</span><span className="rincian-teks">Detail<Panah /></span></div>
            <h2 className="kartu-judul nama-lahan">{utama.namaLahan}</h2>
            <span className="muted">{utama.namaTanaman}{luas(utama)}</span>
            <div className="hst">
              <strong>{umur(utama)}</strong>
              {hitungHST(utama.tglTanam) >= 0 && (
                <span className="chip">{namaTahap(utama.tanamanId, hitungHST(utama.tglTanam), utama.hstPanen)}</span>
              )}
            </div>
          </Link>

          <Link to={`/musim/${utama.id}`} className="kartu kartu-tautan antara">
            <div>
              <span className="muted">Kegiatan terdekat</span><br />
              <strong>{dekat ? dekat.nama : 'Semua selesai'}</strong>
            </div>
            {dekat && <span className="chip netral">{fmtTanggal(dekat.tanggal, false)}<Panah /></span>}
          </Link>

          <Link to={`/musim/${utama.id}?tab=biaya`} className="kartu kartu-tautan">
            <span className="muted">Total biaya musim ini</span>
            <div className="antara"><strong className="rupiah">{fmtRupiah(biaya)}</strong><span className="rincian-teks">Rincian<Panah /></span></div>
          </Link>

          {lain.map((m) => (
            <Link key={m.id} to={`/musim/${m.id}`} className="kartu kartu-tautan">
              <strong>{m.namaLahan}<Panah /></strong><br />
              <span className="muted">{m.namaTanaman} · {umur(m)}{luas(m)}</span>
            </Link>
          ))}
        </>
      )}
    </section>
  );
}

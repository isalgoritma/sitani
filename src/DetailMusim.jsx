import Panah from './Panah';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Kembali from './Kembali';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { hitungHST, tambahHari } from './hitung';
import { fmtTanggal, hariIniISO, namaTahap, namaTanamanLengkap } from './util';
import TabBiaya from './TabBiaya';

const IkonCentang = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12l5 5 9-10" />
  </svg>
);

export default function DetailMusim() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'jadwal';
  const setTab = (t) => setParams({ tab: t }, { replace: true });

  const data = useLiveQuery(async () => {
    const musim = await db.musimTanam.get(id);
    if (!musim) return null;
    return {
      musim,
      lahan: await db.lahan.get(musim.lahanId),
      panen: await db.panen.where('musimId').equals(id).first(),
      tanaman: await db.tanaman.get(musim.tanamanId),
      jadwal: await db.jadwalKegiatan.where('musimId').equals(id).toArray(),
      transaksi: await db.transaksi.where('musimId').equals(id).toArray(),
    };
  }, [id]);

  async function ubahSelesai(kegiatan) {
    await db.jadwalKegiatan.update(kegiatan.id, { selesai: !kegiatan.selesai });
  }

  async function hapusMusim() {
    if (!window.confirm('Hapus musim tanam ini beserta jadwal, biaya, dan panennya?')) return;
    await db.transaction('rw', db.musimTanam, db.jadwalKegiatan, db.transaksi, db.panen, db.bagiHasil, async () => {
      const panen = await db.panen.where('musimId').equals(id).toArray();
      await db.bagiHasil.where('panenId').anyOf(panen.map((p) => p.id)).delete();
      await db.panen.where('musimId').equals(id).delete();
      await db.transaksi.where('musimId').equals(id).delete();
      await db.jadwalKegiatan.where('musimId').equals(id).delete();
      await db.musimTanam.delete(id);
    });
    navigate('/lahan', { replace: true });
  }

  if (data === undefined) return null;

  const kepala = (
    <div className="kepala">
      <Kembali ke="/lahan" />
      <h1 className="judul">Detail musim</h1>
    </div>
  );

  if (data === null) {
    return (
      <section>
        {kepala}
        <div className="kartu">
          <p className="muted" style={{ margin: 0 }}>
            Musim tanam tidak ditemukan.
          </p>
        </div>
      </section>
    );
  }

  const { musim, lahan, tanaman, jadwal, transaksi, panen } = data;
  // Musim selesai: umur berhenti di tanggal panen
  const hst = hitungHST(musim.tglTanam, panen ? panen.tanggal : undefined);
  const tahap = namaTahap(musim.tanamanId, hst, musim.hstPanen);
  const hariIni = hariIniISO();

  // Kegiatan yang belum selesai di atas (urut tanggal), yang selesai di bawah
  const belum = jadwal
    .filter((j) => !j.selesai)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const sudah = jadwal
    .filter((j) => j.selesai)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const terdekatId = belum.find((j) => j.tanggal >= hariIni)?.id;

  function label(j) {
    if (j.selesai) return ['Selesai', 'selesai'];
    if (j.tanggal < hariIni) return ['Terlambat', 'terlambat'];
    if (j.id === terdekatId) return ['Terdekat', 'terdekat'];
    return ['', ''];
  }

  return (
    <section>
      {kepala}

      <div className="hero">
        <div className="hero-atas">
          <h2>{lahan ? lahan.nama : 'Lahan'}</h2>
          <strong>{panen ? 'Selesai' : tahap}</strong>
        </div>
        <div className="hero-sub">
          {namaTanamanLengkap(tanaman, musim.varietas)} · Tanam {fmtTanggal(musim.tglTanam)}
        </div>
        <div className="hero-bawah">
          <span className="hero-hst">{hst < 0 ? `${-hst} hari lagi` : `${hst} HST`}</span>
          <span className="hero-panen">
            Perkiraan panen
            <br />
            {musim.hstPanen} HST · {fmtTanggal(tambahHari(musim.tglTanam, musim.hstPanen))}
          </span>
        </div>
      </div>

      <div className="tab-baris">
        <button
          className={'tab' + (tab === 'jadwal' ? ' aktif' : '')}
          onClick={() => setTab('jadwal')}
        >
          Jadwal
        </button>
        <button
          className={'tab' + (tab === 'biaya' ? ' aktif' : '')}
          onClick={() => setTab('biaya')}
        >
          Biaya
        </button>
      </div>

      {tab === 'jadwal' ? (
        <div>
          {[...belum, ...sudah].map((j) => {
            const [teks, kelas] = label(j);
            return (
              <button
                key={j.id}
                className={'kegiatan' + (j.selesai ? ' selesai' : '')}
                onClick={() => ubahSelesai(j)}
              >
                <span className="centang">{j.selesai && <IkonCentang />}</span>
                <span className="kegiatan-teks">
                  <strong>{j.nama}</strong>
                  <span>
                    {j.hst} HST · {fmtTanggal(j.tanggal)}
                  </span>
                </span>
                <span className={'status ' + kelas}>{teks}</span>
              </button>
            );
          })}
          {jadwal.length === 0 && <p className="muted">Belum ada jadwal kegiatan.</p>}
        </div>
      ) : (
        <TabBiaya musimId={id} transaksi={transaksi} />
      )}

      {panen ? (
        <Link to={`/musim/${id}/ringkasan`} className="tombol">
          Lihat ringkasan panen
        </Link>
      ) : (
        <>
          <div className="antara">
            <Link to={`/musim/${id}/panen`} className="tautan">Catat panen<Panah /></Link>
            <Link to={`/musim/${id}/ubah`} className="tautan">Ubah musim<Panah /></Link>
          </div>
        </>
      )}
      <button className="tautan bahaya hapus-musim" onClick={hapusMusim}>
        Hapus musim ini
      </button>
    </section>
  );
}

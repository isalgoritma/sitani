import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Kembali, { useMundur } from './Kembali';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { tambahHari } from './hitung';
import { fmtTanggal, hariIniISO, urutkanTanaman } from './util';

export default function MulaiMusim() {
  const navigate = useNavigate();
  const mundur = useMundur();
  const [params] = useSearchParams();
  const { id: idUbah } = useParams();
  const modeUbah = Boolean(idUbah);
  const kembali = modeUbah ? `/musim/${idUbah}` : '/lahan';

  const data = useLiveQuery(async () => ({
    lahan: await db.lahan.orderBy('nama').toArray(),
    tanaman: urutkanTanaman(await db.tanaman.toArray()),
    template: await db.templateKegiatan.toArray(),
  }), []);

  const [lahanId, setLahanId] = useState(params.get('lahan') || '');
  const [tanamanId, setTanamanId] = useState('');
  const [varietas, setVarietas] = useState('');
  const [tglSemai, setTglSemai] = useState('');
  const [tglTanam, setTglTanam] = useState(hariIniISO());
  const [galat, setGalat] = useState({});
  const [lama, setLama] = useState(null); // data musim sebelum diubah

  useEffect(() => {
    if (!idUbah) return;
    db.musimTanam.get(idUbah).then((m) => {
      if (!m) {
        navigate('/lahan', { replace: true });
        return;
      }
      setLahanId(m.lahanId);
      setTanamanId(m.tanamanId);
      setVarietas(m.varietas);
      setTglSemai(m.tglSemai);
      setTglTanam(m.tglTanam);
      setLama(m);
    });
  }, [idUbah, navigate]);

  if (data === undefined || (modeUbah && !lama)) return null;

  const lahanDipilih = lahanId || data.lahan[0]?.id || '';
  const tanamanDipilih = tanamanId || data.tanaman[0]?.id || '';
  const tanaman = data.tanaman.find((t) => t.id === tanamanDipilih);
  const hstPanen =
    lama && lama.tanamanId === tanamanDipilih ? lama.hstPanen : tanaman?.hstPanen;
  const kegiatan = data.template
    .filter((k) => k.tanamanId === tanamanDipilih)
    .sort((a, b) => a.hst - b.hst);
  const adaSemai = tanamanDipilih === 'padi';

  async function simpan(e) {
    e.preventDefault();
    const baru = {};

    if (!lahanDipilih) baru.lahan = 'Pilih lahan dulu.';
    if (!tglTanam) baru.tglTanam = 'Tanggal tanam wajib diisi.';
    if (adaSemai && tglSemai && tglTanam && tglSemai > tglTanam) {
      baru.tglSemai = 'Tanggal semai tidak boleh setelah tanggal tanam.';
    }
    if (lahanDipilih) {
      const berjalan = await db.musimTanam
        .where('lahanId')
        .equals(lahanDipilih)
        .and((m) => m.status === 'aktif' && m.id !== idUbah)
        .count();
      if (berjalan > 0) baru.lahan = 'Lahan ini masih punya musim tanam yang berjalan.';
    }

    setGalat(baru);
    if (Object.keys(baru).length > 0 || !tanaman) return;

    const gantiTanaman = modeUbah && lama.tanamanId !== tanamanDipilih;
    if (
      gantiTanaman &&
      !window.confirm('Tanaman diganti, jadi jadwal dibuat ulang dan centang hilang. Lanjutkan?')
    ) {
      return;
    }

    const id = idUbah || crypto.randomUUID();
    const isian = {
      lahanId: lahanDipilih,
      tanamanId: tanamanDipilih,
      varietas: varietas.trim(),
      tglSemai: adaSemai ? tglSemai : '',
      tglTanam,
      hstPanen: modeUbah && !gantiTanaman ? lama.hstPanen : tanaman.hstPanen,
    };
    const jadwalBaru = () =>
      kegiatan.map((k) => ({
        id: crypto.randomUUID(),
        musimId: id,
        nama: k.nama,
        hst: k.hst,
        tanggal: tambahHari(tglTanam, k.hst),
        selesai: false,
      }));

    await db.transaction('rw', db.musimTanam, db.jadwalKegiatan, async () => {
      if (!modeUbah) {
        await db.musimTanam.add({ id, ...isian, status: 'aktif' });
        await db.jadwalKegiatan.bulkAdd(jadwalBaru());
        return;
      }

      await db.musimTanam.update(id, isian);
      const jadwalLama = db.jadwalKegiatan.where('musimId').equals(id);
      if (gantiTanaman) {
        await jadwalLama.delete();
        await db.jadwalKegiatan.bulkAdd(jadwalBaru());
      } else {
        // Tanggal kegiatan ikut bergeser, centang tetap
        await jadwalLama.modify((j) => {
          j.tanggal = tambahHari(tglTanam, j.hst);
        });
      }
    });

    if (modeUbah) mundur(`/musim/${id}`);
    else navigate(`/musim/${id}`, { replace: true });
  }

  return (
    <section>
      <div className="kepala">
        <Kembali ke={kembali} />
        <h1 className="judul">{modeUbah ? 'Ubah musim' : 'Mulai musim'}</h1>
      </div>

      {data.lahan.length === 0 ? (
        <div className="kartu">
          <h2 className="kartu-judul">Belum ada lahan</h2>
          <Link to="/lahan/tambah" className="tombol">
            Tambah lahan dulu
          </Link>
        </div>
      ) : (
        <form onSubmit={simpan} noValidate>
          <div className="kartu">
            <label>
              Lahan
              <select value={lahanDipilih} onChange={(e) => setLahanId(e.target.value)}>
                {data.lahan.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nama} · {l.luasHa.toLocaleString('id-ID')} ha
                  </option>
                ))}
              </select>
              {galat.lahan && <span className="error">{galat.lahan}</span>}
            </label>

            <div className="dua-kolom">
              <label>
                Tanaman
                <select value={tanamanDipilih} onChange={(e) => setTanamanId(e.target.value)}>
                  {data.tanaman.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Varietas
                <input
                  value={varietas}
                  onChange={(e) => setVarietas(e.target.value)}
                  placeholder="Inpari 32"
                />
              </label>
            </div>

            <div className={adaSemai ? 'dua-kolom' : ''}>
              {adaSemai && (
                <label>
                  Tanggal semai
                  <input
                    type="date"
                    value={tglSemai}
                    onChange={(e) => setTglSemai(e.target.value)}
                  />
                  {galat.tglSemai && <span className="error">{galat.tglSemai}</span>}
                </label>
              )}
              <label>
                Tanggal tanam
                <input
                  type="date"
                  value={tglTanam}
                  onChange={(e) => setTglTanam(e.target.value)}
                />
                {galat.tglTanam && <span className="error">{galat.tglTanam}</span>}
              </label>
            </div>
          </div>

          {tanaman && tglTanam && (
            <div className="pratinjau">
              <h3>PRATINJAU JADWAL</h3>
              {kegiatan.map((k) => (
                <div className="baris-data" key={k.id}>
                  <span>{k.nama}</span>
                  <strong>
                    {k.hst} HST · {fmtTanggal(tambahHari(tglTanam, k.hst), false)}
                  </strong>
                </div>
              ))}
              <div className="baris-data">
                <span>Perkiraan panen</span>
                <strong>
                  {hstPanen} HST · {fmtTanggal(tambahHari(tglTanam, hstPanen))}
                </strong>
              </div>
            </div>
          )}

          <button type="submit" className="tombol">
            {modeUbah ? 'Simpan perubahan' : 'Mulai musim'}
          </button>
        </form>
      )}
    </section>
  );
}

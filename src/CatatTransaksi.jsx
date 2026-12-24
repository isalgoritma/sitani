import { tampilkanPesan } from './Pesan';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Kembali, { useMundur } from './Kembali';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { hariIniISO, namaTanamanLengkap, KATEGORI } from './util';

export default function CatatTransaksi() {
  const navigate = useNavigate();
  const mundur = useMundur();
  const [foto, setFoto] = useState(null);
  const [params] = useSearchParams();
  const { id } = useParams(); // terisi hanya saat mengubah transaksi
  const modeUbah = Boolean(id);

  const [musimId, setMusimId] = useState(params.get('musim') || '');
  const [jenis, setJenis] = useState('keluar');
  const [nominal, setNominal] = useState(''); // hanya angka, mis. "150000"
  const [kategori, setKategori] = useState('Pupuk');
  const [tanggal, setTanggal] = useState(hariIniISO());
  const [galat, setGalat] = useState({});
  const [siap, setSiap] = useState(!modeUbah);

  // Daftar musim yang sedang berjalan, lengkap dengan nama lahan dan tanaman
  const semua = useLiveQuery(async () => {
    const musim = await db.musimTanam.toArray();
    return Promise.all(
      musim.map(async (m) => {
        const lahan = await db.lahan.get(m.lahanId);
        const tanaman = await db.tanaman.get(m.tanamanId);
        return {
          id: m.id,
          status: m.status,
          nama: `${lahan?.nama || 'Lahan'} · ${namaTanamanLengkap(tanaman, m.varietas)}`,
        };
      }),
    );
  }, []);

  useEffect(() => {
    if (!id) return;
    db.transaksi.get(id).then((t) => {
      if (!t) {
        navigate('/lahan', { replace: true });
        return;
      }
      setMusimId(t.musimId);
      setJenis(t.jenis);
      setNominal(String(t.nominal));
      setKategori(t.kategori);
      setTanggal(t.tanggal);
      setSiap(true);
    });
  }, [id, navigate]);

  if (semua === undefined || !siap) return null;

  // Musim aktif, ditambah musim selesai yang sedang dibuka
  const daftar = [...semua].sort((a, b) => a.status.localeCompare(b.status)); // aktif dulu

  const musimDipilih = musimId || daftar[0]?.id || '';
  const kembali = musimDipilih ? `/musim/${musimDipilih}?tab=biaya` : '/lahan';

  function gantiJenis(baru) {
    setJenis(baru);
    setKategori(KATEGORI[baru][0]);
  }

  async function simpan(e) {
    e.preventDefault();
    const angka = Number(nominal);
    const baru = {};
    if (!(angka > 0)) baru.nominal = 'Masukkan nominal lebih dari Rp0.';
    if (!tanggal) baru.tanggal = 'Tanggal wajib diisi.';
    setGalat(baru);
    if (Object.keys(baru).length > 0) return;

    const isian = { musimId: musimDipilih, jenis, kategori, nominal: angka, tanggal, ...(foto && { foto }) };
    if (modeUbah) {
      await db.transaksi.update(id, isian);
    } else {
      await db.transaksi.add({ id: crypto.randomUUID(), ...isian });
    }
    tampilkanPesan(`Berhasil simpan · Rp${Number(angka).toLocaleString('id-ID')}. Tersimpan di perangkat.`);
    mundur(kembali);
  }

  async function hapus() {
    if (!window.confirm('Hapus transaksi ini?')) return;
    await db.transaksi.delete(id);
    mundur(kembali);
  }

  return (
    <section className="panel">
      <div className="kepala antara">
        <h1 className="judul">{modeUbah ? 'Ubah transaksi' : 'Catat transaksi'}</h1>
        <Kembali ke={kembali} label="Tutup">✕</Kembali>
      </div>

      {daftar.length === 0 ? (
        <div className="kartu">
          <h2 className="kartu-judul">Belum ada musim tanam</h2>
          <p className="muted">Biaya dicatat per musim, jadi mulai musim dulu.</p>
          <Link to="/musim/mulai" className="tombol">
            Mulai musim
          </Link>
        </div>
      ) : (
        <form onSubmit={simpan} noValidate>
          <label>
            Musim tanam
            <select value={musimDipilih} onChange={(e) => setMusimId(e.target.value)}>
              {daftar.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nama}
                  {m.status === 'selesai' ? ' (sudah panen)' : ''}
                </option>
              ))}
            </select>
          </label>

          <div className="pilihan dua">
            <button
              type="button"
              className={jenis === 'keluar' ? 'aktif' : ''}
              onClick={() => gantiJenis('keluar')}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              className={jenis === 'masuk' ? 'aktif' : ''}
              onClick={() => gantiJenis('masuk')}
            >
              Pemasukan
            </button>
          </div>

          <label>
            Nominal (Rp)
            <input
              className="nominal"
              inputMode="numeric"
              placeholder="0"
              value={nominal ? Number(nominal).toLocaleString('id-ID') : ''}
              onChange={(e) => setNominal(e.target.value.replace(/\D/g, '').slice(0, 12))}
            />
            {galat.nominal && <span className="error">{galat.nominal}</span>}
          </label>

          <div className="pilihan tiga">
            {KATEGORI[jenis].map((k) => (
              <button
                type="button"
                key={k}
                className={kategori === k ? 'aktif' : ''}
                onClick={() => setKategori(k)}
              >
                {k}
              </button>
            ))}
          </div>

          <label>
            Tanggal
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
            {galat.tanggal && <span className="error">{galat.tanggal}</span>}
          </label>

          <label>
            Foto nota (opsional)
            <input type="file" accept="image/*" onChange={(e) => setFoto(e.target.files[0] || null)} />
          </label>

          <button type="submit" className="tombol">
            {modeUbah ? 'Simpan perubahan' : 'Simpan'}
          </button>
          {modeUbah && (
            <button type="button" className="tautan bahaya hapus-musim" onClick={hapus}>
              Hapus transaksi ini
            </button>
          )}
        </form>
      )}
    </section>
  );
}

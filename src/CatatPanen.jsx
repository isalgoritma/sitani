import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Kembali, { useMundur } from './Kembali';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { hitungUpah } from './hitung';
import { fmtRupiah, fmtKg, hariIniISO, ambilMusim, fmtTanggal } from './util';

const AWAL = {
  tanggal: hariIniISO(), hasilKg: '', hargaPerKg: '', skema: 'Bawon', penyebut: '8',
  jumlahBuruh: '4', upahTotal: '', hari: '1', upahHarian: '', upahPerKg: '',
};
const ANGKA = ['hasilKg', 'hargaPerKg', 'penyebut', 'jumlahBuruh', 'upahTotal', 'hari', 'upahHarian', 'upahPerKg'];

export default function CatatPanen() {
  const { id } = useParams(); // id musim
  const info = useLiveQuery(async () => (await ambilMusim()).find((m) => m.id === id), [id]);
  const navigate = useNavigate();
  const mundur = useMundur();
  const [f, setF] = useState(null);
  const [nama, setNama] = useState([]);
  const [ambil, setAmbil] = useState([]); // kg yang dibawa pulang tiap buruh
  const [panenId, setPanenId] = useState('');
  const [galat, setGalat] = useState('');

  // Kalau sudah pernah dicatat, isi form dengan data lama (mode ubah)
  useEffect(() => {
    (async () => {
      const lama = await db.panen.where('musimId').equals(id).first();
      if (!lama) return setF(AWAL);
      const bagian = await db.bagiHasil.where('panenId').equals(lama.id).sortBy('urutan');
      const buruh = await db.buruh.bulkGet(bagian.map((b) => b.buruhId));
      setNama(buruh.map((b) => b?.nama || ''));
      setAmbil(bagian.map((b) => (b.ambilKg ?? '').toString().replace('.', ',')));
      setPanenId(lama.id);
      const isi = { ...AWAL, ...lama };
      ANGKA.forEach((k) => (isi[k] = String(isi[k] || '')));
      setF(isi);
    })();
  }, [id]);

  if (!f) return null;

  const data = { ...f };
  ANGKA.forEach((k) => (data[k] = Number(f[k])));
  const jumlah = Math.min(data.jumlahBuruh, 30);
  const upah = data.penyebut > 0 ? hitungUpah(data) || 0 : 0;

  const jatah = f.skema === 'Bawon' && data.penyebut > 0 && jumlah > 0 ? data.hasilKg / data.penyebut / jumlah : 0;
  const keKg = (teks) => (teks ? Number(teks.replace(',', '.')) : null); // kosong = ambil semua

  // Kotak isian angka: hanya menerima digit, ditampilkan dengan titik ribuan
  const angka = (kunci, label) => (
    <label>
      {label}
      <input
        inputMode="numeric"
        value={f[kunci] ? Number(f[kunci]).toLocaleString('id-ID') : ''}
        onChange={(e) => setF({ ...f, [kunci]: e.target.value.replace(/\D/g, '').slice(0, 12) })}
      />
    </label>
  );

  async function simpan(e) {
    e.preventDefault();
    const wajib = {
      Bawon: ['penyebut'], Borongan: ['upahTotal'], Harian: ['hari', 'upahHarian'], 'Per kg': ['upahPerKg'],
    }[f.skema];
    if (!f.tanggal || ['hasilKg', 'hargaPerKg', 'jumlahBuruh', ...wajib].some((k) => !(data[k] > 0))) {
      return setGalat('Lengkapi semua isian. Angka harus lebih dari 0.');
    }
    if (f.tanggal > hariIniISO()) return setGalat('Tanggal panen tidak boleh di masa depan.');
    const musim = await db.musimTanam.get(id);
    if (f.tanggal < musim.tglTanam) return setGalat('Tanggal panen tidak boleh sebelum tanggal tanam.');
    if (data.jumlahBuruh > 30) return setGalat('Jumlah buruh maksimal 30.');
    if (f.skema === 'Bawon' && data.penyebut < 2) return setGalat('Bagian bawon minimal 1/2.');

    if (jatah && Array.from({ length: jumlah }, (_, i) => keKg(ambil[i])).some((kg) => kg !== null && !(kg >= 0 && kg <= jatah + 0.001))) {
      return setGalat(`Hasil yang diambil tiap buruh maksimal ${fmtKg(jatah)}.`);
    }

    const idPanen = panenId || crypto.randomUUID();
    await db.transaction('rw', db.panen, db.buruh, db.bagiHasil, db.musimTanam, async () => {
      await db.panen.put({ ...data, id: idPanen, musimId: id });
      await db.bagiHasil.where('panenId').equals(idPanen).delete();
      for (let i = 0; i < jumlah; i++) {
        const n = nama[i]?.trim() || `Buruh ${i + 1}`;
        let orang = await db.buruh.where('nama').equals(n).first();
        if (!orang) {
          orang = { id: crypto.randomUUID(), nama: n };
          await db.buruh.add(orang);
        }
        await db.bagiHasil.add({ id: crypto.randomUUID(), panenId: idPanen, buruhId: orang.id, urutan: i, ambilKg: f.skema === 'Bawon' ? keKg(ambil[i]) : null });
      }
      await db.musimTanam.update(id, { status: 'selesai' });
    });
    if (panenId) mundur(`/musim/${id}/ringkasan`);
    else navigate(`/musim/${id}/ringkasan`, { replace: true });
  }

  return (
    <section>
      <div className="kepala">
        <Kembali ke={`/musim/${id}`} />
        <h1 className="judul">{panenId ? 'Ubah panen' : 'Catat panen'}</h1>
      </div>
      {info && (
        <>
          <h2 className="kartu-judul nama-lahan">{info.namaLahan}</h2>
          <p className="muted">{info.namaTanaman} · Tanam {fmtTanggal(info.tglTanam)}</p>
        </>
      )}
      <form onSubmit={simpan} noValidate>
        <label>
          Tanggal panen
          <input type="date" max={hariIniISO()} value={f.tanggal} onChange={(e) => setF({ ...f, tanggal: e.target.value })} />
        </label>
        <div className="dua-kolom">
          {angka('hasilKg', 'Hasil panen (kg)')}
          {angka('hargaPerKg', 'Harga per kg (Rp)')}
        </div>

        <div className="baris-data"><span>Nilai panen</span><strong className="hijau">{fmtRupiah(data.hasilKg * data.hargaPerKg)}</strong></div>
        <h2 className="subjudul jarak-atas">Upah buruh</h2>
        <div className="pilihan empat">
          {['Bawon', 'Borongan', 'Harian', 'Per kg'].map((s) => (
            <button type="button" key={s} className={f.skema === s ? 'aktif' : ''} onClick={() => setF({ ...f, skema: s })}>
              {s}
            </button>
          ))}
        </div>
        {f.skema === 'Bawon' && angka('penyebut', 'Bagian bawon: 1 per …')}
        {f.skema === 'Borongan' && angka('upahTotal', 'Upah borongan total (Rp)')}
        {f.skema === 'Harian' && (
          <div className="dua-kolom">
            {angka('hari', 'Jumlah hari')}
            {angka('upahHarian', 'Upah per orang per hari')}
          </div>
        )}
        {f.skema === 'Per kg' && angka('upahPerKg', 'Upah per kg (Rp)')}
        {angka('jumlahBuruh', 'Jumlah buruh')}

        {jatah > 0 && (
          <p className="muted">Jatah tiap buruh {fmtKg(jatah)}. Isi kg yang diambil; sisanya dibayar uang. Kosong = ambil semua, 0 = semua uang.</p>
        )}
        {Array.from({ length: jumlah }, (_, i) => (
          <div className={jatah > 0 ? 'dua-kolom' : ''} key={i}>
          <input
            className="nama-buruh"
            aria-label={`Nama buruh ${i + 1}`}
            placeholder={`Nama buruh ${i + 1} (boleh kosong)`}
            value={nama[i] || ''}
            onChange={(e) => {
              const baru = [...nama];
              baru[i] = e.target.value;
              setNama(baru);
            }}
          />
          {jatah > 0 && (
            <input
              className="nama-buruh"
              inputMode="decimal"
              aria-label={`Kg diambil buruh ${i + 1}`}
              placeholder="Diambil (kg)"
              value={ambil[i] || ''}
              onChange={(e) => {
                const baru = [...ambil];
                baru[i] = e.target.value.replace(/[^\d,]/g, '');
                setAmbil(baru);
              }}
            />
          )}
          </div>
        ))}

        <div className="baris-data"><span>Upah buruh total</span><strong>{fmtRupiah(upah)}</strong></div>
        {galat && <p className="error">{galat}</p>}
        <button type="submit" className="tombol">Simpan & lihat ringkasan</button>
      </form>
    </section>
  );
}

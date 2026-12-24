import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Kembali, { useMundur } from './Kembali';
import { db } from './db';

export default function TambahLahan() {
  const navigate = useNavigate();
  const mundur = useMundur();
  const [form, setForm] = useState({ nama: '', luas: '', desa: '' });
  const [galat, setGalat] = useState({});

  // Kalau alamatnya /lahan/:id/ubah, form diisi dengan data lama
  const { id } = useParams();
  const modeUbah = Boolean(id);
  const [siap, setSiap] = useState(!modeUbah);

  useEffect(() => {
    if (!id) return;
    db.lahan.get(id).then((lahan) => {
      if (!lahan) {
        navigate('/lahan', { replace: true });
        return;
      }
      setForm({
        nama: lahan.nama,
        luas: String(lahan.luasHa).replace('.', ','),
        desa: lahan.desa || '',
      });
      setSiap(true);
    });
  }, [id, navigate]);

  const ubah = (kolom) => (e) => setForm({ ...form, [kolom]: e.target.value });

  async function simpan(e) {
    e.preventDefault();
    const luasHa = Number(form.luas.replace(',', '.'));

    const baru = {};
    if (!form.nama.trim()) baru.nama = 'Nama lahan wajib diisi.';
    if (!(luasHa > 0)) baru.luas = 'Luas lahan harus lebih dari 0.';
    setGalat(baru);
    if (Object.keys(baru).length > 0) return;

    const isian = { nama: form.nama.trim(), luasHa, desa: form.desa.trim() };
    if (modeUbah) {
      await db.lahan.update(id, isian);
    } else {
      await db.lahan.add({ id: crypto.randomUUID(), ...isian });
    }
    mundur('/lahan');
  }

  if (!siap) return null;

  return (
    <section>
      <div className="kepala">
        <Kembali ke="/lahan" />
        <h1 className="judul">{modeUbah ? 'Ubah lahan' : 'Tambah lahan'}</h1>
      </div>

      <form onSubmit={simpan} noValidate>
        <div className="kartu">
          <h2 className="kartu-judul">Kenali lahan Anda</h2>

          <label>
            Nama lahan
            <input value={form.nama} onChange={ubah('nama')} placeholder="Sawah Utara" />
            {galat.nama && <span className="error">{galat.nama}</span>}
          </label>

          <label>
            Luas lahan (ha)
            <input
              value={form.luas}
              onChange={ubah('luas')}
              inputMode="decimal"
              placeholder="0,5"
            />
            {galat.luas && <span className="error">{galat.luas}</span>}
          </label>

          <label>
            Desa
            <input value={form.desa} onChange={ubah('desa')} placeholder="Sukamaju" />
          </label>
        </div>

        <button type="submit" className="tombol">
          {modeUbah ? 'Simpan perubahan' : 'Simpan lahan'}
        </button>
        <button type="button" className="tombol sekunder" onClick={() => mundur('/lahan')}>
          Batal
        </button>
      </form>
    </section>
  );
}

import Panah from './Panah';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Kembali from './Kembali';
import { ambilProfil, simpanProfil, kodeBaru, useOnline, aturSesi } from './profil';

const HP = { k: 'noHp', l: 'Nomor HP', t: 'tel' };
const sandi = (k, l) => ({ k, l, t: 'password' });
const LAYAR = {
  masuk: { judul: 'Masuk ke akun', isi: [HP, sandi('sandi', 'Kata sandi')], tombol: 'Masuk', merek: true },
  daftar: { judul: 'Buat akun', isi: [{ k: 'nama', l: 'Nama lengkap' }, HP, sandi('sandi', 'Kata sandi')], tombol: 'Daftar', merek: true },
  lupa: { judul: 'Lupa kata sandi', ket: 'Masukkan nomor HP dan kode pemulihan yang sudah Anda simpan.', isi: [HP, { k: 'kode', l: 'Kode pemulihan' }], tombol: 'Lanjut' },
  'atur-sandi': { judul: 'Atur kata sandi baru', ket: 'Gunakan kata sandi baru untuk masuk ke SiTani.', isi: [sandi('sandi', 'Kata sandi baru'), sandi('ulang', 'Konfirmasi kata sandi baru')], tombol: 'Simpan' },
  'ubah-profil': { judul: 'Ubah profil', ket: 'Perbarui nama dan nama usaha tani Anda.', isi: [{ k: 'nama', l: 'Nama lengkap' }, { k: 'usaha', l: 'Nama usaha tani' }], tombol: 'Simpan' },
  'ubah-nomor': { judul: 'Ubah nomor HP', ket: 'Pakai ini jika nomor lama sudah mati.', isi: [sandi('lama', 'Kata sandi'), { ...HP, l: 'Nomor HP baru' }], tombol: 'Simpan' },
  'ganti-sandi': { judul: 'Ganti kata sandi', isi: [sandi('lama', 'Kata sandi lama'), sandi('sandi', 'Kata sandi baru'), sandi('ulang', 'Konfirmasi kata sandi baru')], tombol: 'Simpan' },
  'buat-kode': { judul: 'Buat kode pemulihan baru', ket: 'Kode lama berhenti berlaku begitu kode baru dibuat.', isi: [sandi('lama', 'Kata sandi')], tombol: 'Buat kode baru' },
};

// Mode demo: kata sandi tidak disimpan dan belum diperiksa. Itu tugas backend nanti.
export function FormAkun({ jenis }) {
  const c = LAYAR[jenis];
  const navigate = useNavigate();
  const p = ambilProfil();
  const rapi = (x = '') => x.replace(/\s/g, '');
  const [f, setF] = useState(jenis === 'ubah-profil' ? { nama: p.nama, usaha: p.usaha } : {});
  const [galat, setGalat] = useState('');
  const [lihat, setLihat] = useState({});
  const ke = (alamat, state) => navigate(alamat, { replace: true, state });

  function kirim(e) {
    e.preventDefault();
    if (c.isi.some((i) => i.k !== 'usaha' && !f[i.k]?.trim())) return setGalat('Semua kolom wajib diisi.');
    if (f.noHp && !/^08\d{8,11}$/.test(f.noHp.replace(/\s/g, ''))) return setGalat('Nomor HP diawali 08, 10 sampai 13 angka.');
    if (f.sandi && jenis !== 'masuk' && f.sandi.length < 8) return setGalat('Kata sandi minimal 8 karakter.');
    if ('ulang' in f && f.ulang !== f.sandi) return setGalat('Kata sandi tidak sama. Ketik ulang konfirmasi.');
    if (jenis === 'lupa' && (rapi(f.noHp) !== rapi(p.noHp) || f.kode.trim().toUpperCase() !== p.kode)) return setGalat('Nomor HP atau kode pemulihan salah.');

    if (jenis === 'masuk') aturSesi(true);
    if (jenis === 'daftar') aturSesi(false);
    if (jenis === 'masuk') return ke('/beranda');
    if (jenis === 'lupa') return ke('/atur-sandi');
    if (jenis === 'daftar' || jenis === 'buat-kode' || jenis === 'atur-sandi') {
      const kode = kodeBaru();
      simpanProfil(jenis === 'daftar' ? { nama: f.nama, noHp: f.noHp, usaha: '', kode } : { kode });
      return ke('/akun/kode', { lanjut: jenis === 'buat-kode' ? '/akun/profil' : '/masuk' });
    }
    if (jenis === 'ubah-profil') simpanProfil({ nama: f.nama, usaha: f.usaha });
    if (jenis === 'ubah-nomor') simpanProfil({ noHp: f.noHp });
    ke('/akun/profil', { pesan: 'Berhasil disimpan' });
  }

  return (
    <section>
      {c.merek ? (
        <div className="merek-tengah"><img src="/logo.png" alt="" /><strong>SiTani</strong><span className="muted">Dari tanam sampai panen.</span></div>
      ) : (
        <div className="kepala"><Kembali ke="/masuk" /></div>
      )}
      <h1 className="judul">{c.judul}</h1>
      {c.ket && <p className="muted">{c.ket}</p>}
      <form onSubmit={kirim} noValidate>
        {c.isi.map((i) => (
          <label key={i.k}>{i.l}
            <span className="kolom-sandi">
              <input type={lihat[i.k] ? 'text' : i.t || 'text'} value={f[i.k] || ''} onChange={(e) => { setF({ ...f, [i.k]: e.target.value }); setGalat(''); }} />
              {i.t === 'password' && (
                <button type="button" aria-label="Tampilkan kata sandi" aria-pressed={!!lihat[i.k]} onClick={() => setLihat({ ...lihat, [i.k]: !lihat[i.k] })}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
                    {!lihat[i.k] && <path d="M4 4l16 16" />}
                  </svg>
                </button>
              )}
            </span>
          </label>
        ))}
        {galat && <p className="error">{galat}</p>}
        {jenis === 'masuk' && <p className="kanan"><Link to="/lupa" className="tautan">Lupa kata sandi?</Link></p>}
        <button type="submit" className="tombol">{c.tombol}</button>
      </form>
      {jenis === 'masuk' && <p className="tengah-teks">Belum punya akun? <Link to="/daftar" className="tautan">Daftar</Link></p>}
      {jenis === 'daftar' && <p className="tengah-teks">Sudah punya akun? <Link to="/masuk" className="tautan">Masuk</Link></p>}
    </section>
  );
}

export function KodePemulihan() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [sudah, setSudah] = useState(false);
  const [disalin, setDisalin] = useState(false);
  const { kode } = ambilProfil();
  return (
    <section>
      <h1 className="judul">Simpan kode pemulihan</h1>
      <p className="muted">Simpan kode ini. Dipakai jika lupa kata sandi.</p>
      <div className="kartu">
        <span className="muted">Kode pemulihan</span>
        <h2 className="kartu-judul">{kode}</h2>
        <button type="button" className="tombol sekunder" onClick={() => navigator.clipboard?.writeText(kode).then(() => setDisalin(true))}>{disalin ? '✓ Kode disalin' : 'Salin'}</button>
      </div>
      <label className="centang-baris"><input type="checkbox" checked={sudah} onChange={(e) => setSudah(e.target.checked)} /> Saya sudah menyimpan kode ini</label>
      <button type="button" className="tombol" disabled={!sudah} onClick={() => navigate(state?.lanjut || '/beranda', { replace: true })}>Lanjut</button>
    </section>
  );
}

export function Profil() {
  const p = ambilProfil();
  const online = useOnline();
  const { state } = useLocation();
  const baris = (ke, teks, butuhNet) => butuhNet && !online
    ? <div className="kartu antara nonaktif">{teks}<span>Butuh internet</span></div>
    : <Link to={ke} className="kartu kartu-tautan antara">{teks}<Panah /></Link>;
  return (
    <section>
      <div className="kepala"><Kembali ke="/lainnya" /><h1 className="judul">Profil</h1></div>
      {state?.pesan && <div className="kartu hijau">{state.pesan}</div>}
      <div className="hero">
        <div className="hero-label">Nama lengkap</div>
        <h2>{p.nama}</h2>
        <div className="hero-sub">{p.noHp} · {p.usaha || 'Nama usaha tani belum diisi'}</div>
      </div>
      {baris('/akun/ubah-profil', 'Ubah profil')}
      {baris('/akun/ubah-nomor', 'Ubah nomor HP', true)}
      {baris('/akun/ganti-sandi', <span>Ganti kata sandi<br /><span className="muted">Kalau masih ingat yang lama</span></span>, true)}
      {baris('/akun/buat-kode', <span>Buat kode pemulihan baru<br /><span className="muted">Kalau kode lama hilang atau diketahui orang</span></span>)}
    </section>
  );
}

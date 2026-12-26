import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
} from 'react-router-dom';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import { FormAkun, KodePemulihan, Profil } from './Akun';
import { Sensor, Sinkronisasi } from './Sensor';
import Lahan from './Lahan';
import TambahLahan from './TambahLahan';
import MulaiMusim from './MulaiMusim';
import DetailMusim from './DetailMusim';
import Beranda from './Beranda';
import Keuangan from './Keuangan';
import Lainnya, { Buruh } from './Lainnya';
import { TemplateJadwal, EditJadwal } from './TemplateJadwal';
import CatatPanen from './CatatPanen';
import RingkasanPanen from './RingkasanPanen';
import CatatTransaksi from './CatatTransaksi';
import Pesan from './Pesan';
import { sudahMasuk } from './profil';
import { DEMO } from './db';
import { keluarContoh } from './contoh';

/* ---------- Ikon navigasi ---------- */
const garis = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const IkonBeranda = () => (
  <svg {...garis}>
    <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </svg>
);
const IkonPeta = () => (
  <svg {...garis}>
    <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" />
    <path d="M9 4v14M15 6v14" />
  </svg>
);
const IkonTambah = () => (
  <svg {...garis}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const IkonGrafik = () => (
  <svg {...garis}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M8 16v-4M12 16V8M16 16v-6" />
  </svg>
);
const IkonTitik = () => (
  <svg {...garis}>
    <circle cx="5" cy="12" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
  </svg>
);

const MENU = [
  { ke: '/beranda', label: 'Beranda', ikon: <IkonBeranda /> },
  { ke: '/lahan', label: 'Lahan', ikon: <IkonPeta /> },
  { ke: '/catat', label: 'Catat', ikon: <IkonTambah />, tengah: true },
  { ke: '/keuangan', label: 'Keuangan', ikon: <IkonGrafik /> },
  { ke: '/lainnya', label: 'Lainnya', ikon: <IkonTitik /> },
];

function NavigasiBawah() {
  return (
    <nav className="nav">
      {MENU.map((m) => (
        <NavLink
          key={m.ke}
          to={m.ke}
          className={({ isActive }) =>
            'nav-item' + (isActive ? ' aktif' : '') + (m.tengah ? ' tengah' : '')
          }
        >
          <span className="nav-ikon">{m.ikon}</span>
          <span>{m.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

/* ---------- Kerangka halaman ---------- */
function Kerangka() {
  const { pathname } = useLocation();
  // Layar form dan detail tidak memakai navigasi bawah (sesuai desain)
  const tampilNav = pathname !== '/lahan/tambah' &&
    !pathname.endsWith('/ubah') &&
    !pathname.startsWith('/musim') &&
    pathname !== '/catat' &&
    !/^\/(masuk|daftar|lupa|atur-sandi|akun|lainnya\/(sensor|sinkronisasi))/.test(pathname) &&
    !pathname.startsWith('/transaksi');

  const bebas = /^\/(masuk|daftar|lupa|atur-sandi|akun\/kode)/.test(pathname);
  if (!bebas && !sudahMasuk()) return <Navigate to="/masuk" replace />;
  // Mode contoh tidak punya akun, jadi layar akun ditutup
  if (DEMO && (bebas || pathname.startsWith('/akun'))) return <Navigate to="/beranda" replace />;

  return (
    <div className="layar">
      <main className="isi">
        {DEMO && (
          <div className="kartu hijau antara mode-contoh">
            <span>Mode contoh. Data ini bukan data asli.</span>
            <button type="button" className="tautan" onClick={keluarContoh}>Keluar</button>
          </div>
        )}
        <Outlet />
      </main>
      {tampilNav && <NavigasiBawah />}
      <Pesan />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Kerangka />}>
          <Route path="/" element={<Navigate to="/beranda" replace />} />
          {['masuk', 'daftar', 'lupa', 'atur-sandi'].map((j) => (
            <Route key={j} path={`/${j}`} element={<FormAkun key={j} jenis={j} />} />
          ))}
          {['ubah-profil', 'ubah-nomor', 'ganti-sandi', 'buat-kode'].map((j) => (
            <Route key={j} path={`/akun/${j}`} element={<FormAkun key={j} jenis={j} />} />
          ))}
          <Route path="/akun/kode" element={<KodePemulihan />} />
          <Route path="/akun/profil" element={<Profil />} />
          <Route path="/lainnya/sensor" element={<Sensor />} />
          <Route path="/lainnya/sinkronisasi" element={<Sinkronisasi />} />
          <Route path="/lahan" element={<Lahan />} />
          <Route path="/lahan/tambah" element={<TambahLahan />} />
          <Route path="/lahan/:id/ubah" element={<TambahLahan />} />
          <Route path="/musim/mulai" element={<MulaiMusim />} />
          <Route path="/musim/:id/ubah" element={<MulaiMusim />} />
          <Route path="/musim/:id/panen" element={<CatatPanen />} />
          <Route path="/musim/:id/ringkasan" element={<RingkasanPanen />} />
          <Route path="/musim/:id" element={<DetailMusim />} />
          <Route path="/beranda" element={<Beranda />} />
          <Route path="/catat" element={<CatatTransaksi />} />
          <Route path="/transaksi/:id/ubah" element={<CatatTransaksi />} />
          <Route path="/keuangan" element={<Keuangan />} />
          <Route path="/lainnya" element={<Lainnya />} />
          <Route path="/lainnya/buruh" element={<Buruh />} />
          <Route path="/lainnya/template" element={<TemplateJadwal />} />
          <Route path="/lainnya/template/:id" element={<EditJadwal />} />
          <Route path="*" element={<Navigate to="/beranda" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

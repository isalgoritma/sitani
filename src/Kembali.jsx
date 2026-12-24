import { useNavigate } from 'react-router-dom';

// Mundur ke halaman sebelumnya. Kalau tidak ada riwayat (alamat dibuka langsung), pakai `cadangan`.
export function useMundur() {
  const navigate = useNavigate();
  return (cadangan = '/beranda') => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(cadangan, { replace: true });
  };
}

const panah = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);

export default function Kembali({ ke, label = 'Kembali', children = panah }) {
  const mundur = useMundur();
  return (
    <button type="button" className="tombol-kembali" aria-label={label} onClick={() => mundur(ke)}>
      {children}
    </button>
  );
}

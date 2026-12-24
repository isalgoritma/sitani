import { useEffect, useState } from 'react';

// Panggil tampilkanPesan('...') dari halaman mana saja; pesan hilang sendiri setelah 3 detik.
export const tampilkanPesan = (teks) => window.dispatchEvent(new CustomEvent('pesan', { detail: teks }));

export default function Pesan() {
  const [teks, setTeks] = useState('');
  useEffect(() => {
    let jeda;
    const terima = (e) => {
      setTeks(e.detail);
      clearTimeout(jeda);
      jeda = setTimeout(() => setTeks(''), 3000);
    };
    window.addEventListener('pesan', terima);
    return () => {
      window.removeEventListener('pesan', terima);
      clearTimeout(jeda);
    };
  }, []);
  return <div role="status">{teks && <div className="pesan">✓ {teks}</div>}</div>;
}

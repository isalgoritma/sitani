import { useEffect, useState } from 'react';

// Cuaca asli dari Open-Meteo (gratis untuk pemakaian non-komersial, wajib mencantumkan sumber).
const KUNCI = 'sitani-cuaca';

const namaCuaca = (k) => {
  if (k === 0) return 'Cerah';
  if (k <= 2) return 'Cerah berawan';
  if (k === 3) return 'Berawan';
  if (k <= 48) return 'Berkabut';
  if (k <= 57) return 'Gerimis';
  if (k >= 95) return 'Hujan petir';
  return 'Hujan';
};

const simpanan = () => {
  try { return JSON.parse(localStorage.getItem(KUNCI)); } catch { return null; }
};

export default function Cuaca() {
  const [cuaca, setCuaca] = useState(simpanan);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');

  function perbarui() {
    if (!navigator.geolocation) return setPesan('HP ini tidak mendukung deteksi lokasi.');
    setSibuk(true);
    setPesan('');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        // Dibulatkan (ketelitian sekitar 1 km), cukup untuk cuaca
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude.toFixed(2)}&longitude=${coords.longitude.toFixed(2)}&current=temperature_2m,weather_code`);
        if (!res.ok) throw new Error();
        const { current } = await res.json();
        const baru = { suhu: Math.round(current.temperature_2m), kode: current.weather_code, waktu: Date.now() };
        localStorage.setItem(KUNCI, JSON.stringify(baru));
        setCuaca(baru);
      } catch {
        setPesan('Cuaca belum bisa diambil. Periksa internet.');
      }
      setSibuk(false);
    }, (e) => {
      setPesan(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan di pengaturan browser.' : 'Lokasi belum terbaca. Coba lagi.');
      setSibuk(false);
    }, { timeout: 10000, maximumAge: 600000 });
  }

  // Perbarui sendiri hanya kalau izin lokasi sudah pernah diberikan
  useEffect(() => {
    navigator.permissions?.query({ name: 'geolocation' })
      .then((p) => { if (p.state === 'granted') perbarui(); })
      .catch(() => {});
  }, []);

  // Data lebih dari 3 jam tidak ditampilkan supaya tidak menyesatkan
  const segar = cuaca && Date.now() - cuaca.waktu < 3 * 3600000;

  return (
    <div className="kartu antara">
      <div>
        <strong>{segar ? `${cuaca.suhu}°C · ${namaCuaca(cuaca.kode)}` : 'Cuaca di lokasimu'}</strong>
        <br />
        <span className="muted">
          {pesan || (segar
            ? <>Pukul {new Date(cuaca.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></>
            : 'Butuh internet dan izin lokasi')}
        </span>
      </div>
      <button type="button" className="tautan" onClick={perbarui} disabled={sibuk}>
        {sibuk ? 'Mencari…' : segar ? 'Perbarui' : 'Tampilkan'}
      </button>
    </div>
  );
}

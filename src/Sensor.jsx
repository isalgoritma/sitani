import { infoCadangan, sinkron } from './cadangan';
import { useEffect, useReducer, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEMO } from './db';
import Kembali from './Kembali';
import { useOnline } from './profil';
import { fmtRupiah, fmtTanggal } from './util';

// Data contoh sampai perangkat ESP32 tersambung.
export function Sensor() {
  const [putus, setPutus] = useState(false);
  return (
    <section>
      <div className="kepala"><Kembali ke="/lainnya" /><h1 className="judul">Sensor tanah</h1></div>
      <p className="muted">Data contoh. Perangkat belum tersambung.</p>
      <div className="hero">
        <div className="antara"><span>Tegal Timur</span><span>{putus ? 'Terputus' : 'Terhubung'}</span></div>
        <div className="hero-angka">{putus ? '— %' : '38% Kering'}</div>
        <div className="hero-sub">{putus ? 'Pembacaan terakhir: 38%' : 'Kelembapan tanah'}</div>
      </div>
      {!putus ? (
        <div className="kartu">
          <strong>Kelembapan 24 jam</strong>
          <svg viewBox="0 0 300 90" width="100%" role="img" aria-label="Grafik contoh kelembapan">
            <polyline fill="none" stroke="var(--hijau)" strokeWidth="3" points="0,30 40,22 80,34 120,28 160,46 200,42 250,56 300,62" />
          </svg>
          <div className="antara muted"><span>09.00</span><span>17.00</span><span>01.00</span><span>09.00</span></div>
        </div>
      ) : (
        <div className="kartu"><strong className="error">Sensor terputus</strong>Periksa daya dan koneksi sensor di Tegal Timur.</div>
      )}
      <div className="kartu">
        <strong>Batas peringatan</strong>
        {[['Kering', 'di bawah 40%'], ['Cukup', '40–70%'], ['Basah', 'di atas 70%']].map(([a, b]) => (
          <div key={a} className="baris-data"><span>{a}</span><strong>{b}</strong></div>
        ))}
      </div>
      <button type="button" className="tombol sekunder" onClick={() => setPutus(!putus)}>{putus ? 'Coba hubungkan lagi' : 'Lihat contoh terputus'}</button>
    </section>
  );
}

export function Sinkronisasi() {
  const online = useOnline();
  const [, segarkan] = useReducer((n) => n + 1, 0);
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  useEffect(() => {
    window.addEventListener('sitani-cadangan', segarkan);
    return () => window.removeEventListener('sitani-cadangan', segarkan);
  }, []);
  const info = infoCadangan();
  const daftar = useLiveQuery(async () => (await db.transaksi.toArray()).sort((a, b) => b.tanggal.localeCompare(a.tanggal)), []);
  async function cadangkan() {
    setSibuk(true);
    setPesan('');
    try {
      await sinkron();
      setPesan('Data di HP ini sudah sama dengan cadangan terakhirnya.');
    } catch (e) {
      setPesan(e.message);
    }
    setSibuk(false);
  }
  return (
    <section>
      <div className="kepala"><Kembali ke="/lainnya" /><h1 className="judul">Sinkronisasi</h1></div>
      <div className="kartu">
        <h2 className="kartu-judul">{DEMO ? 'Mode contoh' : info ? 'Cadangan otomatis aktif' : 'Belum dicadangkan'}</h2>
        <p className="muted">{DEMO ? 'Data contoh tidak dicadangkan.' : info ? `Terakhir dicadangkan: ${new Date(info.waktu).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Data baru tersimpan di HP ini.'}</p>
        {!online && <p className="muted">Tidak ada internet. Anda tetap bisa mencatat.</p>}
        {pesan && <p>{pesan}</p>}
        <button type="button" className="tombol" disabled={DEMO || !online || sibuk} onClick={cadangkan}>{sibuk ? 'Mencadangkan...' : 'Cadangkan sekarang'}</button>
      </div>
      <h2 className="subjudul">Tersimpan di perangkat</h2>
      {daftar?.length === 0 && <p className="muted">Belum ada transaksi.</p>}
      {daftar?.map((t) => (
        <div key={t.id} className="baris-data"><span>{t.kategori} · {fmtTanggal(t.tanggal)}</span><strong>{fmtRupiah(t.nominal)}</strong></div>
      ))}
      <Link to="/beranda" className="tombol jarak-atas">Kembali ke Beranda</Link>
    </section>
  );
}

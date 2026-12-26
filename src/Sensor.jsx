import { infoCadangan, sinkron } from './cadangan';
import { useEffect, useReducer, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEMO } from './db';
import Kembali from './Kembali';
import { useOnline } from './profil';
import { fmtRupiah, fmtTanggal } from './util';

// Belum ada alat, jadi tidak ada angka yang ditampilkan.
export function Sensor() {
  return (
    <section>
      <div className="kepala"><Kembali ke="/lainnya" /><h1 className="judul">Sensor tanah</h1></div>
      <div className="kartu">
        <h2 className="kartu-judul">Belum terhubung</h2>
        <p className="muted">Data kelembapan tanah akan muncul di sini setelah alat sensor tersambung.</p>
      </div>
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

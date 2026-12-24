import Panah from './Panah';
import { Link } from 'react-router-dom';
import { fmtTanggal, fmtRupiah, totalJenis } from './util';

// Isi tab "Biaya" di layar Detail musim
export default function TabBiaya({ musimId, transaksi }) {
  const urut = [...transaksi].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const keluar = totalJenis(transaksi, 'keluar');
  const masuk = totalJenis(transaksi, 'masuk');

  return (
    <div>
      <div className="kartu">
        <span className="muted">Total biaya</span>
        <div className="angka-besar">{fmtRupiah(keluar)}</div>
        {masuk > 0 && <span className="muted">Pemasukan {fmtRupiah(masuk)}</span>}
      </div>

      {urut.length === 0 && <p className="muted">Belum ada catatan biaya.</p>}

      {urut.map((t) => (
        <Link key={t.id} to={`/transaksi/${t.id}/ubah`} className="baris-transaksi">
          <span>
            {t.kategori} · {fmtTanggal(t.tanggal, false)}
          </span>
          <strong className={t.jenis === 'masuk' ? 'masuk' : ''}>
            {t.jenis === 'masuk' ? '+' : ''}
            {fmtRupiah(t.nominal)}<Panah />
          </strong>
        </Link>
      ))}

      <Link to={`/catat?musim=${musimId}`} className="tombol jarak-atas">
        Catat biaya
      </Link>
    </div>
  );
}

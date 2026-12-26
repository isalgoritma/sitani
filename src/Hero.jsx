import { Link } from 'react-router-dom';
import Panah from './Panah';

// Satu susunan untuk semua kotak hijau: judul di atas, lalu pasangan label dan nilai.
export default function Hero({ ke, judul, sub, tanda, kolom, aksi }) {
  const isi = (
    <>
      <div className="hero-kepala">
        <div>
          <h2>{judul}</h2>
          {sub && <span className="hero-ket">{sub}</span>}
        </div>
        {tanda && <span className="hero-tanda">{tanda}</span>}
      </div>
      <dl className="hero-kolom">
        {kolom.map(([label, nilai]) => (
          <div key={label}><dt>{label}</dt><dd>{nilai}</dd></div>
        ))}
      </dl>
      {aksi && <div className="hero-aksi">{aksi}<Panah /></div>}
    </>
  );
  return ke ? <Link to={ke} className="hero hero-tautan">{isi}</Link> : <div className="hero">{isi}</div>;
}

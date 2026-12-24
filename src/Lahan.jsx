import Panah from './Panah';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { hitungHST } from './hitung';
import { namaTahap, namaTanamanLengkap, fmtRupiah, totalJenis } from './util';

const IkonPeta = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" />
    <path d="M9 4v14M15 6v14" />
  </svg>
);

export default function Lahan() {
  // Semua data dibaca langsung dari database dan otomatis diperbarui
  const data = useLiveQuery(async () => ({
    lahan: await db.lahan.orderBy('nama').toArray(),
    musim: await db.musimTanam.where('status').equals('aktif').toArray(),
    tanaman: await db.tanaman.toArray(),
    transaksi: await db.transaksi.toArray(),
    selesai: await db.musimTanam.where('status').equals('selesai').sortBy('tglTanam'),
  }), []);

  async function hapus(lahan) {
    const jumlahMusim = await db.musimTanam.where('lahanId').equals(lahan.id).count();
    if (jumlahMusim > 0) {
      window.alert('Lahan ini sudah punya musim tanam. Hapus musim tanamnya dulu.');
      return;
    }
    if (window.confirm(`Hapus lahan "${lahan.nama}"?`)) {
      await db.lahan.delete(lahan.id);
    }
  }

  if (data === undefined) return null;

  const { lahan: daftar, musim, tanaman, transaksi, selesai } = data;

  return (
    <section>
      <h1 className="judul">Lahan</h1>

      <div className="baris-judul">
        <span className="label-atas">{daftar.length} LAHAN TERDAFTAR</span>
        <Link to="/lahan/tambah" className="tombol kecil">
          + Tambah
        </Link>
      </div>

      {daftar.length === 0 ? (
        <div className="kartu">
          <h2 className="kartu-judul">Belum ada lahan</h2>
          <Link to="/lahan/tambah" className="tombol">
            Tambah lahan pertama
          </Link>
        </div>
      ) : (
        <>
          {daftar.map((lahan) => {
            const berjalan = musim.find((m) => m.lahanId === lahan.id);
            const terakhir = selesai.filter((m) => m.lahanId === lahan.id).pop();
            const hst = berjalan ? hitungHST(berjalan.tglTanam) : 0;

            return (
              <div className="kartu" key={lahan.id}>
                <div className="kartu-atas">
                  <span className="ikon-kotak">
                    <IkonPeta />
                  </span>
                  <div className="kartu-nama">
                    <strong>{lahan.nama}</strong>
                    <span className="muted">
                      {lahan.desa ? `Desa ${lahan.desa}` : 'Desa belum diisi'}
                    </span>
                  </div>
                  <span className="chip">{lahan.luasHa.toLocaleString('id-ID')} ha</span>
                </div>

                <Link to={`/lahan/${lahan.id}/ubah`} className="tautan">
                  Ubah data lahan
                </Link>
                <Link to="/lainnya/sensor" className="tautan jarak-kiri">
                  Lihat sensor (contoh)
                </Link>
                {terakhir && (
                  <Link to={`/musim/${terakhir.id}/ringkasan`} className="tautan jarak-kiri">
                    Panen terakhir<Panah />
                  </Link>
                )}

                {berjalan ? (
                  <>
                    <div className="kartu-bawah">
                      <strong>
                        {namaTanamanLengkap(
                          tanaman.find((t) => t.id === berjalan.tanamanId),
                          berjalan.varietas,
                        )}
                      </strong>
                      <span className="muted">
                        {hst < 0
                          ? `Tanam ${-hst} hari lagi`
                          : `${hst} HST · ${namaTahap(berjalan.tanamanId, hst, berjalan.hstPanen)}`}
                      </span>
                    </div>
                    <div className="kartu-bawah">
                      <span className="muted">Total biaya</span>
                      <strong>
                        {fmtRupiah(
                          totalJenis(
                            transaksi.filter((t) => t.musimId === berjalan.id),
                            'keluar',
                          ),
                        )}
                      </strong>
                    </div>
                    <Link to={`/musim/${berjalan.id}`} className="tombol sekunder dalam-kartu">
                      Lihat musim
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="kartu-bawah">
                      <span className="muted">Belum ada musim tanam</span>
                      <button className="tautan bahaya" onClick={() => hapus(lahan)}>
                        Hapus
                      </button>
                    </div>
                    <Link
                      to={`/musim/mulai?lahan=${lahan.id}`}
                      className="tombol sekunder dalam-kartu"
                    >
                      Mulai musim
                    </Link>
                  </>
                )}
              </div>
            );
          })}

          <Link to="/musim/mulai" className="tombol">
            + Mulai musim
          </Link>
        </>
      )}
    </section>
  );
}

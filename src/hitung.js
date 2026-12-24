const SATU_HARI = 24 * 60 * 60 * 1000;

const keUTC = (tanggal) => {
  const d = new Date(tanggal);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
};

export function hitungHST(tanggalTanam, hariIni = new Date()) {
  return Math.floor((keUTC(hariIni) - keUTC(tanggalTanam)) / SATU_HARI);
}

// Format tanggal masuk dan keluar: 'YYYY-MM-DD'
export function tambahHari(tanggal, jumlah) {
  const d = new Date(tanggal);
  d.setUTCDate(d.getUTCDate() + jumlah);
  return d.toISOString().slice(0, 10);
}

// biayaLain tidak boleh berisi upah bawon, supaya tidak terhitung dua kali.
export function hitungPanen({ hasilKg, hargaPerKg, bawon, jumlahBuruh, biayaLain }) {
  const nilaiPanen = hasilKg * hargaPerKg;
  const bagianBuruhKg = hasilKg * bawon;
  const upahBuruh = Math.round(bagianBuruhKg * hargaPerKg);
  const adaBuruh = jumlahBuruh > 0;

  return {
    nilaiPanen,
    bagianBuruhKg,
    upahBuruh,
    perBuruhKg: adaBuruh ? bagianBuruhKg / jumlahBuruh : 0,
    perBuruhRp: adaBuruh ? Math.round(upahBuruh / jumlahBuruh) : 0,
    labaBersih: nilaiPanen - upahBuruh - biayaLain,
  };
}

// Upah buruh panen (Rp) menurut skema yang dipilih
export function hitungUpah(p) {
  if (p.skema === 'Bawon') return Math.round((p.hasilKg / p.penyebut) * p.hargaPerKg);
  if (p.skema === 'Borongan') return p.upahTotal;
  if (p.skema === 'Harian') return p.jumlahBuruh * p.hari * p.upahHarian;
  return p.hasilKg * p.upahPerKg; // Per kg
}

// Ringkasan satu panen. "Hasil panen" manual tidak dihitung agar tidak dobel.
export function ringkasPanen(p, transaksi) {
  const jumlah = (daftar) => daftar.reduce((a, t) => a + t.nominal, 0);
  const nilaiPanen = p.hasilKg * p.hargaPerKg;
  const upah = hitungUpah(p);
  const biaya = jumlah(transaksi.filter((t) => t.jenis === 'keluar'));
  const lain = jumlah(transaksi.filter((t) => t.jenis === 'masuk' && t.kategori !== 'Hasil panen'));
  return { nilaiPanen, upah, biaya, lain, labaBersih: nilaiPanen + lain - upah - biaya };
}

import { useSyncExternalStore } from 'react';

const KUNCI = 'sitani-profil';
const AWAL = { nama: 'Pak Darto', noHp: '081234567890', usaha: 'Tani Makmur', kode: '' };

export const ambilProfil = () => ({ ...AWAL, ...JSON.parse(localStorage.getItem(KUNCI) || '{}') });
export const simpanProfil = (ubah) => localStorage.setItem(KUNCI, JSON.stringify({ ...ambilProfil(), ...ubah }));
// Sesi tersimpan di HP, jadi tetap masuk walau offline.
export const sudahMasuk = () => localStorage.getItem('sitani-sesi') === '1';
export const aturSesi = (masuk) => localStorage.setItem('sitani-sesi', masuk ? '1' : '0');

export const kodeBaru = () => {
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const a = [...crypto.getRandomValues(new Uint8Array(8))].map((n) => huruf[n % 32]).join('');
  return `TANI-${a.slice(0, 4)}-${a.slice(4)}`;
};

const langganan = (cb) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
};
export const useOnline = () => useSyncExternalStore(langganan, () => navigator.onLine);

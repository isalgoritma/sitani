import { useSyncExternalStore } from 'react';

import { DEMO } from './db';

const KUNCI = 'sitani-profil';
const AWAL = { nama: 'Pak Darto', noHp: '081234567890', usaha: 'Tani Makmur' };

export const ambilProfil = () => (DEMO ? AWAL : { ...AWAL, ...JSON.parse(localStorage.getItem(KUNCI) || '{}') });
export const simpanProfil = (ubah) => localStorage.setItem(KUNCI, JSON.stringify({ ...ambilProfil(), ...ubah }));
// Sesi tersimpan di HP, jadi tetap masuk walau offline.
export const sudahMasuk = () => DEMO || (localStorage.getItem('sitani-sesi') === '1' && !!localStorage.getItem('sitani-token'));
export const aturSesi = (masuk, token) => {
  localStorage.setItem('sitani-sesi', masuk ? '1' : '0');
  if (token) localStorage.setItem('sitani-token', token);
  if (!masuk) localStorage.removeItem('sitani-token');
};

const langganan = (cb) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
};
export const useOnline = () => useSyncExternalStore(langganan, () => navigator.onLine);

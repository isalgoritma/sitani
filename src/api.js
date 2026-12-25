const DASAR = import.meta.env.VITE_API_URL || 'https://sitani-k671.vercel.app';

export async function api(jalur, data) {
  const token = localStorage.getItem('sitani-token');
  let r;
  try {
    r = await fetch(`${DASAR}/api/${jalur}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(data),
    });
  } catch {
    throw new Error('Tidak bisa menghubungi server. Periksa internet Anda.');
  }
  const hasil = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(hasil.pesan || 'Server bermasalah. Coba lagi.'), { status: r.status });
  return hasil;
}

# SiTani

Aplikasi web (PWA) untuk mencatat usaha tani dari tanam sampai panen. Data tersimpan di perangkat, sehingga pencatatan tetap bisa dilakukan tanpa internet.

**Demo:** https://sitani-blond.vercel.app, lalu pilih **Coba dengan data contoh** (tanpa daftar).

| Beranda | Detail musim | Ringkasan panen | Keuangan |
|---|---|---|---|
| ![Beranda](docs/beranda.png) | ![Detail musim](docs/musim.png) | ![Ringkasan panen](docs/ringkasan.png) | ![Keuangan](docs/keuangan.png) |

Gambar di atas memakai data contoh.

## Fitur

- Data lahan dan musim tanam (padi, jagung, kedelai, atau tanaman buatan sendiri).
- Jadwal kegiatan berdasarkan HST (hari setelah tanam).
- Catatan biaya dan pemasukan per musim.
- Catat panen dengan upah **bawon** (bagi hasil), borongan, harian, atau per kg.
- Ringkasan laba bersih yang bisa diekspor ke PDF.
- Akun dengan kode pemulihan dan cadangan otomatis ke server.

## Arsitektur

```mermaid
flowchart LR
  A[PWA React] --> B[(IndexedDB / Dexie)]
  A -->|akun dan cadangan| C[API Express]
  C --> D[(PostgreSQL / Neon)]
```

**Teknologi:** React, Vite, vite-plugin-pwa, Dexie, React Router, Express, PostgreSQL, bcrypt, JWT. Di-hosting di Vercel.

## Menjalankan di komputer

Butuh Node.js versi LTS dan database PostgreSQL dengan tabel berikut:

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  no_hp text not null unique,
  nama_usaha_tani text,
  hash_sandi text not null,
  hash_kode_pemulihan text not null
);
create table cadangan (
  user_id uuid primary key references users(id),
  isi jsonb not null,
  diubah_pada timestamptz not null default now()
);
```

Server, dengan file `server/.env` berisi `DATABASE_URL` dan `JWT_SECRET` (jangan di-commit):

```
cd server
npm install
npm start
```

Frontend, dengan file `.env.local` berisi `VITE_API_URL=http://localhost:3000`. Tanpa itu, frontend memakai server yang sudah online.

```
npm install
npm run dev
```

## Keterbatasan

- Sensor tanah belum terhubung ke alat, jadi belum menampilkan data. Cuaca diambil dari [Open-Meteo](https://open-meteo.com/) sesuai lokasi HP dan butuh internet.
- Cadangan bukan sinkronisasi dua arah. Jika satu akun dipakai mencatat di dua HP, cadangan yang terakhir menimpa yang lain.
- Nomor HP tidak diverifikasi dengan OTP.
- Ukuran cadangan dibatasi 2 MB per akun.
- Jadwal bawaan hanya angka awal, bukan rekomendasi agronomi.

## Pembuat

Salsabila, Informatika, Universitas Jember.

import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import pg from 'pg'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import { randomInt } from 'node:crypto'

const { DATABASE_URL, JWT_SECRET, ASAL_FRONTEND = 'http://localhost:5173', PORT = 3000 } = process.env
if (!DATABASE_URL || !JWT_SECRET) throw new Error('Isi DATABASE_URL dan JWT_SECRET di file .env')

const db = new pg.Pool({ connectionString: DATABASE_URL })
db.on('error', (e) => console.error('Koneksi database:', e.message))

const app = express()
app.set('trust proxy', 1) // Render memakai proxy
app.use(cors({ origin: ASAL_FRONTEND.split(',') }))
// Cadangan data lebih besar, jadi dibaca sendiri setelah pengguna terbukti sudah masuk
const jsonKecil = express.json({ limit: '10kb' })
app.use((req, res, next) => (req.path.startsWith('/api/cadangan') ? next() : jsonKecil(req, res, next)))

// Batasi percobaan agar kata sandi dan kode tidak bisa ditebak terus-menerus
const batas = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, message: { pesan: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' } })

const teks = (v) => (typeof v === 'string' ? v.trim() : '')
const rapikanHp = (v) => teks(v).replace(/[\s-]/g, '').replace(/^\+?62/, '0')
const rapikanKode = (v) => teks(v).toUpperCase().replace(/[\s-]/g, '')
const hpSah = (v) => /^08\d{8,11}$/.test(v)
const sandiSah = (v) => typeof v === 'string' && v.length >= 8 && Buffer.byteLength(v) <= 72
const huruf = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const acak4 = () => Array.from({ length: 4 }, () => huruf[randomInt(huruf.length)]).join('')
const buatKode = () => `TANI-${acak4()}-${acak4()}`
const gagal = (res, status, pesan) => res.status(status).json({ pesan })
const sesi = (u) => ({
  token: jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '30d' }),
  pengguna: { id: u.id, nama: u.nama, noHp: u.no_hp, namaUsahaTani: u.nama_usaha_tani },
})

app.get('/', async (req, res) => {
  await db.query('select 1')
  res.json({ ok: true, database: 'tersambung' })
})

app.post('/api/daftar', batas, async (req, res) => {
  const nama = teks(req.body?.nama)
  const noHp = rapikanHp(req.body?.noHp)
  const sandi = req.body?.sandi
  if (!nama) return gagal(res, 400, 'Nama wajib diisi.')
  if (!hpSah(noHp)) return gagal(res, 400, 'Nomor HP tidak sah.')
  if (!sandiSah(sandi)) return gagal(res, 400, 'Kata sandi minimal 8 karakter.')
  const kode = buatKode()
  try {
    const { rows } = await db.query(
      'insert into users (nama, no_hp, hash_sandi, hash_kode_pemulihan) values ($1,$2,$3,$4) returning *',
      [nama, noHp, await bcrypt.hash(sandi, 10), await bcrypt.hash(rapikanKode(kode), 10)],
    )
    res.status(201).json({ ...sesi(rows[0]), kodePemulihan: kode })
  } catch (e) {
    if (e.code === '23505') return gagal(res, 409, 'Nomor sudah dipakai. Gunakan nomor lain.')
    throw e
  }
})

const cari = async (noHp) => (await db.query('select * from users where no_hp = $1', [rapikanHp(noHp)])).rows[0]

app.post('/api/masuk', batas, async (req, res) => {
  const u = await cari(req.body?.noHp)
  const cocok = u && (await bcrypt.compare(String(req.body?.sandi ?? ''), u.hash_sandi))
  if (!cocok) return gagal(res, 401, 'Nomor HP atau kata sandi salah.')
  res.json(sesi(u))
})

app.post('/api/lupa-sandi', batas, async (req, res) => {
  const { noHp, kode, sandiBaru } = req.body ?? {}
  if (!sandiSah(sandiBaru)) return gagal(res, 400, 'Kata sandi minimal 8 karakter.')
  const salah = () => gagal(res, 401, 'Nomor HP atau kode pemulihan salah.')
  const u = await cari(noHp)
  if (!u || !(await bcrypt.compare(rapikanKode(kode), u.hash_kode_pemulihan))) return salah()
  const kodeBaru = buatKode()
  // Syarat hash lama membuat satu kode hanya bisa dipakai sekali
  const { rowCount } = await db.query(
    'update users set hash_sandi=$1, hash_kode_pemulihan=$2 where id=$3 and hash_kode_pemulihan=$4',
    [await bcrypt.hash(sandiBaru, 10), await bcrypt.hash(rapikanKode(kodeBaru), 10), u.id, u.hash_kode_pemulihan],
  )
  if (!rowCount) return salah()
  res.json({ kodePemulihan: kodeBaru })
})

// Rute di bawah ini hanya untuk pengguna yang sudah masuk
async function wajibMasuk(req, res, next) {
  let id
  try {
    id = jwt.verify(req.get('authorization')?.slice(7) ?? '', JWT_SECRET).id
  } catch {
    return gagal(res, 401, 'Sesi habis. Silakan masuk lagi.')
  }
  req.u = (await db.query('select * from users where id = $1', [id])).rows[0]
  if (!req.u) return gagal(res, 401, 'Sesi habis. Silakan masuk lagi.')
  next()
}
const cekSandi = async (req, res, sandi) => {
  if (await bcrypt.compare(String(sandi ?? ''), req.u.hash_sandi)) return true
  gagal(res, 403, 'Kata sandi salah. Coba lagi.')
  return false
}

app.post('/api/profil', wajibMasuk, async (req, res) => {
  const nama = teks(req.body?.nama)
  if (!nama) return gagal(res, 400, 'Nama wajib diisi.')
  const { rows } = await db.query('update users set nama=$1, nama_usaha_tani=$2 where id=$3 returning *', [nama, teks(req.body?.usaha), req.u.id])
  res.json({ pengguna: sesi(rows[0]).pengguna })
})

app.post('/api/ubah-nomor', batas, wajibMasuk, async (req, res) => {
  const noHp = rapikanHp(req.body?.noHp)
  if (!hpSah(noHp)) return gagal(res, 400, 'Nomor HP tidak sah.')
  if (!(await cekSandi(req, res, req.body?.sandi))) return
  try {
    const { rows } = await db.query('update users set no_hp=$1 where id=$2 returning *', [noHp, req.u.id])
    res.json({ pengguna: sesi(rows[0]).pengguna })
  } catch (e) {
    if (e.code === '23505') return gagal(res, 409, 'Nomor sudah dipakai. Gunakan nomor lain.')
    throw e
  }
})

app.post('/api/ganti-sandi', batas, wajibMasuk, async (req, res) => {
  if (!sandiSah(req.body?.sandi)) return gagal(res, 400, 'Kata sandi minimal 8 karakter.')
  if (!(await cekSandi(req, res, req.body?.sandiLama))) return
  await db.query('update users set hash_sandi=$1 where id=$2', [await bcrypt.hash(req.body.sandi, 10), req.u.id])
  res.json({ ok: true })
})

app.post('/api/kode-baru', batas, wajibMasuk, async (req, res) => {
  if (!(await cekSandi(req, res, req.body?.sandi))) return
  const kode = buatKode()
  await db.query('update users set hash_kode_pemulihan=$1 where id=$2', [await bcrypt.hash(rapikanKode(kode), 10), req.u.id])
  res.json({ kodePemulihan: kode })
})

app.post('/api/cadangan', wajibMasuk, express.json({ limit: '2mb' }), async (req, res) => {
  const isi = req.body?.isi
  if (!Array.isArray(isi?.lahan)) return gagal(res, 400, 'Data cadangan tidak sah.')
  const { rows } = await db.query(
    'insert into cadangan (user_id, isi) values ($1, $2) on conflict (user_id) do update set isi = excluded.isi, diubah_pada = now() returning diubah_pada',
    [req.u.id, JSON.stringify(isi)],
  )
  res.json({ diubahPada: rows[0].diubah_pada })
})

app.post('/api/cadangan/ambil', wajibMasuk, async (req, res) => {
  const { rows } = await db.query('select isi, diubah_pada from cadangan where user_id = $1', [req.u.id])
  res.json({ isi: rows[0]?.isi ?? null, diubahPada: rows[0]?.diubah_pada ?? null })
})

app.use((err, req, res, next) => {
  console.error(err.message)
  gagal(res, err.status || 500, err.status ? 'Data yang dikirim tidak sah.' : 'Server bermasalah. Coba lagi.')
})

app.listen(PORT, () => console.log(`Backend jalan di http://localhost:${PORT}`))

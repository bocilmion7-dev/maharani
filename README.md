# Maharani Karaoke — Karaoke Management System

Next.js App Router + TypeScript + Tailwind CSS + shadcn-style UI, Auth.js, PostgreSQL (Neon/hosted), Drizzle ORM, Midtrans Core API (QRIS dinamis), Telegram Bot notifikasi, Vercel Blob untuk gambar. Kompatibel Vercel dan VPS/Docker.

## Fitur

- **Landing page**: katalog room, filter cabang/kapasitas, ketersediaan real-time, kutipan harga server-side, promo, DP/pembayaran penuh, QRIS, countdown pembayaran, cek status booking, FAQ, konten CMS.
- **CMS**: brand/logo, hero banner, headline/CTA, tentang, jam operasional, ketentuan, kontak, FAQ, promosi, footer, persentase DP, upload/ganti/hapus gambar, preview, indikator belum tersimpan.
- **Panel admin**: dashboard, kalender/timeline, manajemen reservasi + aksi (check-in/out, perpanjang, tagih, batal), room & status, kasir walk-in, POS F&B, menu/stok, pelanggan + riwayat berpaginasi, promo, cabang + jam operasional, keuangan (pembayaran/refund/insiden/pengeluaran), laporan multi-jenis + CSV, karyawan + hak akses, CMS, pengaturan, audit.
- **Aturan bisnis**: reservasi 30 menit, durasi 1–12 jam, jam operasional lewat tengah malam, tarif weekday/weekend prorata WIB, DP configurable (default 50%), tahan room 15 menit, anti double-booking (EXCLUDE gist), room nonaktif/maintenance terblokir, walk-in, check-in/out, perpanjangan atomik, refund penuh, pembayaran terlambat jadi insiden (bukan confirm otomatis).

## Setup lokal

```bash
cp .env.example .env.local   # isi DATABASE_URL, ADMIN_PASSWORD, AUTH_SECRET (32+ char), CRON_SECRET, MIDTRANS_*, TELEGRAM_*, BLOB_READ_WRITE_TOKEN
npm install
npm run db:migrate           # menjalankan db/schema.sql (idempoten)
npm run dev
```

Login `http://localhost:3000/admin` sebagai `root` dengan `ADMIN_PASSWORD`. Buat cabang lalu room. Tidak ada data dummy.

Unit test murni: `npm test` (kompilasi lib ke direktori sementara lalu assertion). Typecheck: `npm run typecheck` (setelah `npm install`).

## Environment variables

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | ya | PostgreSQL pooled (Neon) |
| `DATABASE_URL_UNPOOLED` | opsional | Untuk migration langsung |
| `ADMIN_PASSWORD` | ya | Password akun `root` |
| `AUTH_SECRET` | ya | 32+ karakter, untuk Auth.js |
| `AUTH_TRUST_HOST` | VPS | `true` hanya di belakang proxy tepercaya |
| `AUTH_URL` | opsional | Origin kanonik Auth.js |
| `APP_ORIGIN` | VPS | Origin kanonik untuk validasi Origin POST |
| `MIDTRANS_SERVER_KEY` | ya (bayar) | Core API key |
| `MIDTRANS_IS_PRODUCTION` | - | `true` untuk production |
| `CRON_SECRET` | ya | Bearer token untuk `/api/cron` |
| `TELEGRAM_BOT_TOKEN` | opsional | Notifikasi admin/pelanggan |
| `TELEGRAM_BOT_USERNAME` | opsional | Untuk tautan linking pelanggan |
| `TELEGRAM_ADMIN_CHAT_ID` | opsional | Chat admin |
| `TELEGRAM_WEBHOOK_SECRET` | opsional | `secret_token` webhook Telegram |
| `BLOB_READ_WRITE_TOKEN` | ya (gambar) | Vercel Blob |

Jangan simpan kredensial asli di repository.

## Deployment

### Vercel

1. Import repo, isi environment variables (production).
2. Jalankan migration terpisah: `node --env-file=.env.local scripts/migrate.mjs` atau dari mesin lain dengan `DATABASE_URL`.
3. Set Midtrans webhook ke `https://<domain>/api/payment/webhook`.
4. Set Telegram webhook ke `https://<domain>/api/telegram` dengan `secret_token` = `TELEGRAM_WEBHOOK_SECRET`.
5. Cron Vercel (sudah di `vercel.json`) memanggil `/api/cron` tiap 5 menit dengan header `Authorization: Bearer $CRON_SECRET`. Pastikan plan mendukung frekuensi tersebut.

### VPS + Docker

```bash
cp .env.example .env          # isi nilai
docker compose up --build -d  # container menjalankan migrate lalu npm start
```

Reverse proxy HTTPS ke port 3000 (nginx/caddy). Set `APP_ORIGIN=https://domain.com`, `AUTH_TRUST_HOST=true` bila Host di-proxy. Cron host: `*/5 * * * * curl -H "Authorization: Bearer $CRON_SECRET" https://domain/api/cron`.

## Struktur

- `app/` — App Router: landing, admin, API routes.
- `app/api/admin` — satu endpoint admin (GET data / POST aksi) dengan validasi role+branch terpusat.
- `lib/` — auth, pricing, hours, payment (Midtrans), refund, images (Blob+sharp), rate-limit, quote, customer, admin-policy.
- `db/schema.sql` — migration idempoten. `db/schema.ts` — Drizzle schema (drizzle-kit).
- `components/ui/` — komponen gaya shadcn/ui (Button, Input, Select, Dialog, Toast, dsb.).

## Keamanan (ringkas)

- Auth.js credentials + scrypt, sesi JWT terikat record `admin_sessions` (cabut saat logout/ganti password/nonaktif), cookie HttpOnly SameSite Strict.
- Rate limit login (per username + per IP) dan limit API publik/admin via tabel `rate_limits`.
- Validasi Origin pada semua mutasi, webhook Midtrans (signature SHA-512), webhook Telegram (secret header).
- Zod di seluruh input, parameterized query (tanpa string SQL), branch isolation per role, nama/telepon disamarkan untuk roomstaff/fnb.
- Upload gambar: tipe+ukuran+dekodifikasi sharp, konversi WebP, hapus oris setelah replace.

## Status

Kode lengkap untuk seluruh modul di atas. Build, typecheck, uji integrasi database/gateway/browser, dan verifikasi sandbox Midtrans **belum dijalankan di sesi ini** — jalankan `npm install && npm run typecheck && npm test && npm run build` serta uji sandbox sebelum produksi. Uji konkurensi booking, webhook replay, pembayaran terlambat, refund, dan role access wajib sebelum menangani uang nyata.

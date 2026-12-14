# NOIR Karaoke — expanded development version

Node 22, Next.js, PostgreSQL (Neon or self-hosted), Midtrans QRIS, Telegram, Vercel Blob.

## Setup
Copy `.env.example` to `.env` (for migration) and `.env.local` (Next.js). Set DATABASE_URL, a strong ADMIN_PASSWORD, AUTH_SECRET (32+ characters), CRON_SECRET and provider credentials. Run `npm install`, `node --env-file=.env scripts/migrate.mjs`, `npm run dev`. Login `/admin` as `root` with ADMIN_PASSWORD. Create branches and rooms. No sample bookings are seeded.

Vercel: import project, configure environment variables, migrate database separately, set Midtrans webhook to `/api/payment/webhook`. VPS: `docker compose up --build -d` after migration; reverse proxy HTTPS to port 3000. Configure cron to call `/api/cron` with `Authorization: Bearer $CRON_SECRET`. The supplied Vercel schedule is daily only; production requires more frequent reconciliation and a suitable plan. Never expose secrets to clients.

## Limitations / release blockers
This is not a production release. No live integration or build verification yet. Booking locks remain until gateway confirms terminal failure; ambiguous charge failures require operator reconciliation. Refunds, customer Telegram linking, full branch isolation, timeline visualization, date-filtered reports, complete CMS, image deletion/compression, robust login rate limiting and full CRUD are unfinished. UI uses plain CSS and auth uses signed tokens, not Auth.js. Test concurrent booking, late payment, webhook replay, gateway timeout, role access and midnight bookings before production. Do not use for live money until verified.

## Iterasi 3
Kalender visual WIB, endpoint ketersediaan berdasarkan rentang waktu, konten judul/subjudul/kontak/FAQ dari database, tautan Telegram sekali pakai untuk pelanggan dan notifikasi pembayaran. Set webhook Telegram ke `/api/telegram` dengan `secret_token` yang sama dengan TELEGRAM_WEBHOOK_SECRET; isi TELEGRAM_BOT_USERNAME tanpa @. Jalankan migrasi ulang. Belum diuji dengan database/gateway nyata. Refund, RBAC cabang, pengamanan login dan rekonsiliasi kasus pembayaran terlambat masih perlu diselesaikan sebelum produksi.

## Iterasi 4
Pembatasan akses cabang pada API admin, pencatatan pembayaran terlambat, indeks pembayaran pending tunggal, dan URL migration terpisah. Perubahan cabang room melalui edit dinonaktifkan untuk menjaga isolasi. Staff baru default cabang 1 kecuali branch diberikan melalui API. Refund otomatis, UI pengaturan cabang staff, dan build/integration test belum selesai. Jalankan migration sebelum menggunakan versi ini.

## Iterasi 5
Pengaturan cabang dan status karyawan, validasi cabang item POS, banner Blob dan headline/CTA, laporan arus kas per tanggal WIB dan ekspor CSV. Laporan bukan laporan laba rugi; refund belum diimplementasikan. Pemeriksaan sintaks saja, belum build atau uji integrasi. Gambar belum dikompresi dan banner lama belum dibersihkan otomatis.

### Iteration 6
- Server-side image decoding, pixel limit, resizing and WebP conversion using sharp.
- Best-effort deletion of replaced, unreferenced images after database update.
- Gateway and Telegram request timeouts; reconciliation queue rotates pending payments.
- External integration and full build remain unverified. Refund and other outstanding modules are not complete.

### Iterasi 7
Rekonsiliasi mengunci booking sebelum pembayaran, memeriksa identitas QRIS, dan membatasi batch cron. Reservasi pending yang melewati batas dilepas saat pemesanan baru atau cron. Pembayaran terlambat tetap direkonsiliasi dan ditampilkan di menu Keuangan sebagai insiden; refund belum otomatis. Perlu uji konkurensi dan sandbox sebelum produksi.

### Iterasi 8
CMS menambah logo, tentang, jam operasional, dan ketentuan; jam operasional masih berupa informasi, bukan aturan validasi booking. Landing page menambah filter cabang dan kapasitas, serta mencegah submit ganda pada UI. Pencarian ketersediaan mengabaikan pending yang sudah kedaluwarsa. Login dibatasi 10 percobaan per username per 15 menit dengan PostgreSQL; pembatasan IP dan mitigasi penyalahgunaan username masih diperlukan. Jalankan migration ulang. Belum ada pengujian integrasi atau build penuh. Refund, Auth.js, Tailwind/shadcn dan audit produksi masih belum selesai.

## Version 9
Branch operating hours (WIB), equal times mean 24 hours. Run db:migrate before use. Booking, availability, walk-in and extensions enforce hours. Unit test: compile lib/hours.ts with tsc to a temporary CommonJS directory and pass the resulting absolute hours.js path to node tests/hours.test.cjs. Existing hours text remains informational.

### Iterasi 10: refund
Refund penuh melalui menu Keuangan untuk manager/superadmin. Booking confirmed dibatalkan sebelum permintaan refund, status refund dipisahkan dari status pembayaran, dan scheduler memeriksa refund submitted. Refund pending yang gagal harus dicoba kembali oleh admin menggunakan key yang sama. Laporan memasukkan refund terkonfirmasi sebagai arus keluar. Belum diuji terhadap Midtrans Sandbox; dukungan refund merchant/acquirer perlu diverifikasi. Jangan gunakan produksi sebelum pengujian integrasi. Refund parsial tidak didukung.

## Iterasi 11
- `npm test` menjalankan kompilasi unit logika jam operasional ke direktori sementara dan membersihkannya setelah selesai.
- `npm run typecheck` tersedia dengan konfigurasi TypeScript eksplisit.
- Webhook refund memanggil rekonsiliasi refund; scheduler juga memeriksa refund pending yang mungkin telah diterima gateway sebelum respons terputus. Refund pending yang belum dikirim tetap memerlukan tindakan admin.
- File environment lokal dikecualikan dari Git dan konteks Docker.
- Pengujian lokal: 10 assertion jam operasional lulus. Instalasi dependensi timeout; build dan integrasi belum terverifikasi.

## Iteration 12
- CMS promo title, description and image; multiline content editor.
- Public booking rejects missing payment credentials before creating a reservation.
- Unit tests and syntax checks run; full build and integration remain unverified.

### Iterasi 13
Tailwind CSS 3 dan konfigurasi PostCSS ditambahkan; CSS lama dipertahankan. Menu admin difilter menurut role, logout membersihkan tampilan QR, username root dicadangkan, dan parsing token diperketat. Auth.js dan shadcn/ui belum diterapkan. Filter menu bukan pengganti otorisasi server. Build perlu instalasi dependensi dan verifikasi tersendiri.

## Iteration 14
Independent booking status lookup by booking code and phone, polling every ten seconds, paid amount and pending QR display. If gateway charge fails after reservation creation, return the booking ID and warning instead of losing the reference. Reconciliation attempts to recover a QR from gateway status if available. Gateway status may not return QR actions; recovery is not guaranteed. Existing hours tests pass; full build and integration remain unverified because npm dependencies are unavailable. Auth.js and shadcn/ui migration remain incomplete.

### Iteration 15
- Shared WIB weekday/weekend pricing for online, walk-in and extensions, including midnight boundaries. Rounds once per charge.
- Booking validates submitted party capacity; customer duration choices now cover 60–720 minutes in 30-minute increments.
- Check-in requires available room and current time within reservation; balance generation requires configured gateway.
- Admin API no longer returns raw database errors. Pricing tests run with existing hours tests.
- Existing reservations retain their stored prices. Full build, database integration, Auth.js and shadcn migration remain unverified/incomplete.

## Iteration 16
- Admin sessions now use HttpOnly SameSite Strict cookies and database-backed revocation; run migration before login. Production cookies require HTTPS. Existing bearer tokens no longer work.
- Admin booking list no longer exposes Telegram linking secrets or customer phone numbers. Restricted roles no longer see several unavailable write forms.
- Tailwind component styles and mobile layout improved.
- Tests: 18 existing assertions passed; 23 TS/TSX files transpiled without syntax errors. npm installation timed out; no full build or integration verification. Auth.js and shadcn/ui migration remain outstanding.

### Iteration 17
Admin, login and logout POST endpoints reject missing or foreign Origin headers. Set APP_ORIGIN to the canonical HTTPS origin when a VPS reverse proxy changes the request origin. Admin sessions now include random nonces to prevent identical simultaneous login tokens. Admin reload restores a valid cookie session; protected data responses use no-store. Eight origin validation assertions added. This is not a complete security audit or Auth.js migration.

## Iteration 18
Public booking enforces half-hour start slots; public room responses expose only catalog fields. Scheduler revisits expired payments for seven days and tracks last check separately. Run migration before deployment. Integration remains untested.

### Iteration 19
Payment expiry is idempotent: repeated gateway expiry responses no longer reset the seven-day late-payment monitoring window. Refund polling rotates by last check time, and stale login attempt records are cleaned by cron. Run database migration before deploying. Payment transition tests are local only; gateway integration and production build remain unverified.

## Iteration 20
Public navigation, room selection, availability loading/error handling, outlet addresses and footer. CMS bulk transactional text save, text preview, existing image preview and removal. Admin responsive sidebar, reservation search/status filter, action confirmation and busy state. No new migration required beyond iteration 19. Existing 41 unit assertions pass; browser, database and production build not verified.

## Iteration 21
CMS now validates required brand/headline/CTA and field lengths server-side, trims content, previews all text sections and promo image, and disables submission buttons during requests. Public booking controls have additional accessible names. Admin handles non-JSON error responses. 46 unit assertions passed; full build, browser and external integration tests remain unverified. Auth.js and shadcn/ui migration are not complete.

### Iteration 22
Booking errors are separate from availability errors; failed booking responses no longer display a payment result. Status lookup uses the existing status form instead of a browser prompt. CMS shows unsaved text changes and allows reverting to saved content. Browser and database integration remain unverified.

## Iterasi 23
- Tambah formulir walk-in dan ringkasan pelanggan berdasarkan nama.
- Batasi aksi admin ke daftar eksplisit dan cegah dua sesi occupied pada satu room. Jalankan migrasi; selesaikan duplikasi occupied lama sebelum migrasi bila ada.
- Build dan integrasi belum diverifikasi karena registry npm tidak dapat diakses. Auth.js dan shadcn/ui belum selesai.

### Iterasi 24
- Edit menu, harga dan stok dengan pembatasan cabang; edit identitas cabang; aktif/nonaktif promo.
- Kebijakan aksi admin terpusat dan diuji; nama pelanggan disamarkan untuk roomstaff/F&B.
- Validasi tanggal laporan kalender yang ketat. 62 assertion unit dan 30 file pemeriksaan sintaks lulus.
- Tidak ada migration baru. Build, browser, database dan migrasi UI/Auth.js belum terverifikasi atau selesai.

### Iteration 25
Customer summary groups valid normalized phone numbers (Indonesian local prefix defaults to 62), scoped by role and branch, over the latest 5000 bookings. Invalid phone numbers remain separate. Logout now verifies the session before revocation. Unit tests: 69 assertions. Full typecheck/build require unavailable npm dependencies; Auth.js, shadcn/ui, full Tailwind migration and browser/integration verification remain open.

### Iterasi 26
- Validasi Origin ketat dan perlindungan POST booking publik (klien harus mengirim Origin aplikasi).
- Skip link, metadata dasar, dan dukungan reduced motion.
- Empat assertion keamanan tambahan.
- Belum migrasi Auth.js/shadcn dan belum verifikasi browser/build.

### Iteration 27
Migrated foundational styling to Tailwind base/component layers and fixed duplicate landing-page main ID, preserving the booking anchor and skip link. Existing custom layout CSS remains. Unit tests: 73 assertions; syntax check: 31 files. Full Next build, Auth.js, shadcn/ui and browser verification remain outstanding.

## Paket lanjutan kategori B
- Login UI menggunakan Auth.js Credentials, dengan pembatasan percobaan dan pemeriksaan ulang role/branch di database. Sesi lama masih dapat dipakai sampai kedaluwarsa; endpoint login lama dinonaktifkan. Auth.js JWT belum memiliki pencabutan individual server-side; perlu verifikasi sebelum produksi.
- Button dan Input menggunakan pola komponen shadcn (Radix Slot, CVA, clsx, tailwind-merge). CSS khusus dan komponen lainnya masih dipertahankan.
- Build, typecheck, dan browser end-to-end belum terverifikasi karena dependensi tidak tersedia. Jangan anggap paket ini release produksi.

### Internal hardening update
Auth.js JWT sessions now require a live server-side session record and logout revokes that record. Legacy custom cookies are no longer accepted; administrators must sign in again. Native Select and Textarea shared components are used across the UI (not Radix Select). Existing database schema supports the session records. Unit tests: 73 assertions; syntax transpilation: 38 files. Full build, type checking, browser and integration tests remain unverified; full UI migration and security audit are not certified complete.

### Internal UI verification update
- Reports and timeline use shared form controls; reports table scrolls on narrow screens and errors are announced.
- Admin requests use cookie authentication without obsolete bearer headers; admin GET bypasses cache.
- Explicit grid display and responsive table constraints added.
- Local unit tests: 73 assertions passed; TypeScript transpilation: 38 files, zero diagnostics. Full build and typecheck remain blocked by missing Next.js/React dependencies. Browser and integration tests not verified. Native Select and remaining custom CSS are retained.

### Internal source revision (build deferred)
- Fixed undefined staff reference in promo view and duplicate customer/reservation view.
- Added shared Card and Table components, shadcn configuration and TypeScript aliases.
- Migrated remaining major layout selectors to Tailwind utilities; custom CSS remains for special effects and accessibility.
- Staff changes require confirmation and revoke sessions. Run database migration before use.
- Build, type checking and runtime tests intentionally deferred at owner's request. Full UI and security acceptance remains unverified.

### Source handoff (build deferred by request)
- Added shared status badge and alert; separated auto-fit grid from Tailwind's grid utility.
- Booking forms now filter operational actions by booking status; public and walk-in reservations validate and normalize phone numbers. Existing bookings can still be retrieved with their original exact phone string.
- Room locks precede booking locks for operational mutations. Admin numeric inputs are bounded to PostgreSQL integer range.
- No build, typecheck or runtime tests were run for this handoff. Native Select remains intentional for browser form semantics; custom CSS remains for timeline geometry and visual effects. Full security and functional verification remain necessary before production.

### Source handoff follow-up
- Staff usernames use a shared 80-character ASCII identifier rule for new accounts and login. Existing accounts outside this rule must be renamed by an administrator in the database before login.
- Walk-in rejects physically occupied rooms; extensions expire stale holds and enforce a total 12-hour limit.
- Public availability responses explicitly disable caching. Root access requires ADMIN_PASSWORD to remain configured.
- Build, dependency installation and runtime tests intentionally deferred to the owner.

### UI and authentication source handoff
- Shared confirmation dialog uses Radix Dialog; admin navigation and action visibility use shared components and role policy. Native Select remains intentional for browser form submission and mobile controls.
- Landing filters, timeline and CMS controls use Tailwind utilities. Dynamic banner and timeline positions still use inline styles; custom CSS is retained for gradients and accessibility.
- Auth.js host trust is configurable via AUTH_TRUST_HOST; configure the canonical AUTH_URL and trusted reverse proxy for deployment.
- No dependency installation, build, typecheck or runtime test was performed in this handoff. Visual verification and comprehensive security review remain outstanding.

### UI and authentication source update
Radix Select replaces the visible native dropdown; a visually hidden native control preserves FormData and required validation. Auth.js checks active staff during session validation. AUTH_TRUST_HOST defaults to false in the example; configure a canonical AUTH_URL or trusted proxy as appropriate. No build, dependency installation, or runtime tests were performed by request.

### Source review update
Late settlements after reservation expiry are recorded as incidents, not confirmed reservations. QR charge responses are validated; balance charge uncertainty preserves the pending payment. Inactive rooms cannot be checked in. Webhook input and payment transitions are restricted. No build or runtime tests performed per handoff instructions. Gateway behavior and remaining full-system audit require verification.

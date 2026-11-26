# Panduan Instalasi, Deploy & Pengamanan — GoldVest

Panduan langkah demi langkah ini disusun agar Anda bisa memasang **GoldVest** dari nol hingga tayang di domain sendiri dengan skor **Security Headers Grade A**, **Lighthouse 90+**, **SEO Google & Bing**, serta **Backend Google Apps Script (GAS) Pure REST API** yang responsif dan aman.

---

## Ringkasan Paket File yang Anda Terima

Sistem GoldVest dipisahkan penuh antara **Backend (GAS)** dan **Frontend Statis (GitHub Pages)** agar tidak memakai iframe, tidak ada delay reload, dan mudah dipasang di domain sendiri:

```text
8. GoldVest/
├── backend/                      <-- HANYA untuk Google Apps Script (JANGAN di-push ke GitHub!)
│   ├── Kode.gs                   <-- Seluruh REST API, keamanan HMAC, PDF+QR, Notif, Migrasi
│   └── appsscript.json           <-- Manifest V8 & izin OAuth minimal
├── goldvest-frontend/            <-- FOLDER INI yang di-push ke GitHub Pages!
│   ├── index.html                <-- Wajib langsung di root repo
│   ├── 404.html                  <-- Pengalihan halaman tak ditemukan (tanpa inline JS)
│   ├── _headers                  <-- Konfigurasi Security Headers Grade A
│   ├── robots.txt                <-- Panduan crawler Google & Bing
│   ├── sitemap.xml               <-- Peta situs SEO
│   ├── manifest.webmanifest      <-- Manifest PWA
│   ├── CNAME.example             <-- Contoh file custom domain GitHub Pages
│   ├── indexnow-key.txt.example  <-- Contoh kunci Bing IndexNow
│   ├── PANDUAN-INSTALASI.md      <-- Salinan panduan ini di dalam repo frontend
│   ├── assets/                   <-- favicon.svg & og-goldvest.svg
│   ├── css/style.css             <-- Pure CSS (0 CDN runtime)
│   └── js/                       <-- config.js, icons.js, api.js, poster.js, public-pages.js, admin-pages.js, app.js
├── goldvest-frontend.zip         <-- Paket siap ekstrak (isi root ZIP = isi goldvest-frontend/)
└── PANDUAN-INSTALASI-GOLDVEST.md <-- Panduan utama ini
```

> [!IMPORTANT]
> **Aturan Penting Pemisahan Folder:**
> File `backend/Kode.gs` dan `backend/appsscript.json` **TIDAK BOLEH** ikut dimasukkan ke repository GitHub publik. Saat menjalankan `git init` nanti, pastikan terminal Anda berada **di dalam folder `goldvest-frontend`** (tempat file `index.html` berada langsung).

---

## Bagian 1 — Instalasi Backend Google Apps Script (GAS)

### 1.1 Buat Project Apps Script Baru
1. Buka [https://script.google.com](https://script.google.com) dan login dengan akun Google pemilik bisnis GoldVest.
2. Klik **New project** (Project baru), beri nama misalnya `GoldVest Backend API`.
3. Di menu kiri, klik **Project Settings** (ikon gerigi) → centang **Show "appsscript.json" manifest file in editor**.

### 1.2 Salin Kode Backend
1. Kembali ke menu **Editor** (ikon `</>`).
2. Klik file `appsscript.json`, hapus isinya, lalu salin seluruh isi dari `backend/appsscript.json`.
3. Klik file `Code.gs` (boleh biarkan namanya `Code.gs` atau rename ke `Kode.gs`), hapus isinya, lalu salin seluruh isi dari `backend/Kode.gs`.
4. Tekan **Ctrl + S** (Save).

### 1.3 Jalankan Setup Otomatis (`setupAppEnvironment`) — 1 Kali Saja
1. Di toolbar atas Editor GAS, pilih fungsi **`setupAppEnvironment`** pada dropdown fungsi.
2. Klik **Run** (Jalankan).
3. Saat diminta izin (*Authorization required*):
   - Klik **Review permissions** → pilih akun Google Anda.
   - Jika muncul peringatan *"Google hasn't verified this app"*, klik **Advanced** → **Go to GoldVest Backend API (unsafe)** → **Allow**.
4. Tunggu hingga selesai (± 10–25 detik). Periksa tab **Execution log** di bagian bawah:
   - Anda akan melihat ID Spreadsheet Master (`GoldVest_Master_DB`), ID Folder Drive (`GoldVest_Assets`), dan **SANDI AWAL ADMIN (16 karakter acak)**.
   - **CATAT SANDI AWAL ADMIN TERSEBUT SEKARANG!** Sandi ini hanya dicetak satu kali di Execution Log dan disimpan dalam bentuk hash terenkripsi di *Script Properties* (tidak pernah ditulis di Sheets maupun kode).

Yang otomatis dibuat oleh `setupAppEnvironment()`:
- 1 Google Spreadsheet Master berisi **12 sheet terstruktur** (`AppConfig`, `Harga_Harian`, `Riwayat_Harga`, `Peluang_Buyback`, `Katalog_Stok`, `Order_Pembeli`, `Direktori_Jaringan`, `Transaksi_BPJS`, `Testimoni_Galeri`, `Pengaturan_Sistem`, `AntrianNotif`, `Audit_Log`) lengkap dengan data awal harga 8 merek emas.
- 1 Folder Google Drive `GoldVest_Assets` beserta subfolder `Foto_Buyback`, `Foto_Katalog`, `Foto_COD`, dan `Dokumen_PDF`.
- Kunci sesi HMAC (`SESSION_SECRET`) & hash sandi admin di **Script Properties**.
- 3 Trigger otomatis:
  - `syncHargaOtomatisTrigger` — tarik referensi harga otomatis setiap hari pukul 09:00 WIB.
  - `prosesAntrianNotif` — pengirim antrean notifikasi WA/Telegram/Email berkala.
  - `keepWarmTick` — menjaga server GAS tetap hangat agar respons cepat.

> [!TIP]
> **Pengelolaan Kuota Trigger & Pemeliharaan:**
> Jika Anda ingin menghemat kuota *triggers total runtime* GAS (misal akun Gmail personal dengan trafik malam rendah), Anda dapat menjalankan fungsi berikut kapan saja dari Editor GAS:
> - `matikanKeepWarm()` — menonaktifkan trigger penghangat berkala.
> - `nyalakanKeepWarm()` — menyalakan kembali trigger penghangat.
> - `cekPerforma()` — melihat ringkasan status cache, jumlah baris sheet, dan versi cache di Execution Log.
> - `rotasiSecretSesi()` — mengganti kunci sesi HMAC (memaksa semua admin login ulang).
> - `resetAksesAdmin()` — membuat ulang sandi acak darurat jika lupa sandi (lihat Execution Log).

### 1.4 Deploy sebagai Web App (REST API)
1. Klik tombol biru **Deploy** (kanan atas) → **New deployment**.
2. Klik ikon gerigi di samping *Select type* → pilih **Web app**.
3. Isi pengaturan berikut dengan tepat:
   - **Description**: `GoldVest API v1.0`
   - **Execute as**: `Me` (email Anda)
   - **Who has access**: `Anyone` *(wajib agar frontend publik dapat memanggil REST API)*
4. Klik **Deploy**.
5. Salin **Web app URL** yang berakhiran `/exec`, contoh:
   `https://script.google.com/macros/s/AKfycbxxxxxxxxxxxxxxxxx/exec`

> [!NOTE]
> Jika di kemudian hari Anda mengubah `Kode.gs`, wajib klik **Deploy → Manage deployments → ikon pensil (Edit) → Version: New version → Deploy** agar perubahan aktif pada URL `/exec` yang sama.

---

## Bagian 2 — Konfigurasi Notifikasi (WA Fonnte, Push Telegram HP & Email)

Sesuai standar keamanan `gas-rahasia-script-properties`, **semua token API disimpan hanya di Script Properties** dan tidak pernah ditulis di kode atau Google Sheets.

### 2.1 Hubungkan URL API di Frontend (untuk Login Admin)
1. Buka file `goldvest-frontend/js/config.js` dengan Notepad / VS Code.
2. Ganti nilai `GAS_URL` dengan URL `/exec` yang Anda salin pada Bagian 1.4:
   ```js
   window.GOLDVEST_CONFIG = {
     GAS_URL: 'https://script.google.com/macros/s/TEMPEL_ID_DEPLOYMENT_ANDA/exec',
     BRAND_NAME: 'GoldVest',
     DOMAIN: 'https://goldvest.id', // ganti sesuai domain/URL Anda
     DEFAULT_WA_ADMIN: '08119876543', // ganti nomor WA bisnis Anda
     AREA_LAYANAN: 'Jakarta & Bekasi',
     VERSION: '1.0.0'
   };
   ```
3. Simpan file. *(Jika `GAS_URL` masih berisi teks `GANTI`, frontend otomatis berjalan dalam Mode Demo lokal untuk pratinjau.)*

### 2.2 Login Pertama & Ganti Sandi Admin
1. Setelah frontend di-deploy (Bagian 3) — atau dibuka via server lokal — buka halaman **`#admin/login`** (klik tautan *Portal Admin* di footer).
2. Masukkan **email akun Google** Anda (pemilik script) dan **sandi awal 16 karakter** dari Execution Log.
3. Setelah masuk, segera buka menu **Pengaturan & Sistem → Ganti Sandi Admin** dan ganti ke sandi pribadi yang kuat (minimal 10 karakter).

### 2.3 Isi Token Notifikasi di Brankas Rahasia (Script Properties)
Masuk ke **Admin → Pengaturan & Sistem → Brankas Rahasia**:
1. **WhatsApp Fonnte (`FONNTE_TOKEN`)**:
   - Daftar di [https://fonnte.com](https://fonnte.com), hubungkan nomor WA pengirim, lalu salin API Token perangkat.
   - Tempel pada kolom `FONNTE_TOKEN` → klik **Simpan Rahasia**.
2. **Push Notifikasi HP via Telegram Bot (`TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`)**:
   - Buka Telegram, cari **`@BotFather`**, kirim `/newbot`, ikuti petunjuk hingga mendapat **Bot Token** (`123456:ABC...`).
   - Klik tautan bot baru Anda dan tekan **Start**.
   - Cari **`@userinfobot`** di Telegram, tekan **Start**, salin angka **Id** Anda sebagai `TELEGRAM_CHAT_ID`.
   - Tempel keduanya di **Brankas Rahasia** → klik **Simpan Rahasia**.
3. **Email Notifikasi**:
   - Pada bagian **Pengaturan Umum**, isi `EMAIL_ADMIN`, ubah saklar `NOTIF_WA_AKTIF`, `NOTIF_TELEGRAM_AKTIF`, dan `NOTIF_EMAIL_AKTIF` ke **`YA`** sesuai kanal yang dipakai → klik **Simpan Pengaturan**.
4. Klik tombol **Tes Kirim Notifikasi** untuk memastikan pesan masuk ke WA, HP Telegram, dan Email Anda.

---

## Bagian 3 — Deploy Frontend ke GitHub Pages (Lewat Terminal)

Panduan ini mengikuti metode terminal yang paling bersih dan anti-gagal (jangan gunakan tombol web *"Upload files"* GitHub karena rentan memutus struktur folder `css/`, `js/`, `assets/`).

### 3.1 Persiapan Awal (Cukup 1 Kali Seumur Hidup)
1. **Install Git** (jika belum ada): unduh dari [https://git-scm.com/downloads](https://git-scm.com/downloads), install dengan klik *Next* sampai selesai.
2. **Buat akun GitHub** di [https://github.com](https://github.com) lalu verifikasi email.
3. **Buat Repository Baru** di GitHub:
   - Klik tanda `+` (kanan atas) → **New repository**.
   - **Repository name**: misal `goldvest-web` (atau `username.github.io`).
   - Pilih **Public** *(wajib untuk GitHub Pages paket gratis)*.
   - **JANGAN** centang *"Add a README file"* (biarkan kosong agar push pertama tidak bentrok).
   - Klik **Create repository**, lalu salin URL HTTPS repo (misal `https://github.com/USERNAME/goldvest-web.git`).
4. **Buat Personal Access Token (PAT)** sebagai sandi `git push`:
   - Buka GitHub → klik foto profil kanan atas → **Settings** → gulir ke bawah ke **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**.
   - Beri nama `Deploy GoldVest`, pilih masa aktif (misal 90 hari / No expiration), centang **`repo`**.
   - Klik **Generate token** dan **simpan token (`ghp_...`)** di tempat aman.

### 3.2 Update Domain di File SEO (Sebelum Push)
Sebelum push, sesuaikan domain/URL situs Anda di 3 file berikut di dalam `goldvest-frontend/`:
- `index.html`: ganti `https://goldvest.id` (canonical, `og:url`, `og:image`, JSON-LD `url`) dengan URL produksi Anda.
- `robots.txt`: ganti `Sitemap: https://goldvest.id/sitemap.xml`.
- `sitemap.xml`: ganti `<loc>https://goldvest.id/</loc>`.
- *(Opsional jika pakai custom domain)*: duplikat `CNAME.example` menjadi file bernama `CNAME` (tanpa ekstensi) dan isi nama domain Anda, contoh: `goldvest.id`.

### 3.3 Push Pertama ke GitHub dari Folder `goldvest-frontend`
Buka **PowerShell** atau **Terminal**, lalu jalankan perintah berikut satu per satu:

```powershell
# 1. Masuk ke dalam folder goldvest-frontend (atau root folder hasil ekstrak goldvest-frontend.zip)
cd "c:\Users\yanua\OneDrive\Documents\Google Apps Script\WebApps\8. GoldVest\goldvest-frontend"

# 2. WAJIB CEK: Pastikan file index.html terlihat langsung di sini!
dir
```

> [!WARNING]
> Jika hasil `dir` tidak menampilkan `index.html` langsung di daftar (misal justru terlihat folder `goldvest-frontend` lagi), masuk satu tingkat lebih dalam dulu dengan `cd goldvest-frontend` sebelum menjalankan `git init`! Jika salah folder, GitHub Pages akan menampilkan **404**.

Lanjutkan jika `index.html` sudah terlihat:

```powershell
# 3. Atur identitas Git (cukup sekali di komputer ini)
git config --global user.name "Nama Anda"
git config --global user.email "email-github-anda@example.com"

# 4. Inisialisasi repository dan commit pertama
git init
git branch -M main
git add .
git commit -m "Deploy perdana aplikasi GoldVest"

# 5. Hubungkan ke repository GitHub Anda (ganti USERNAME & NAMA-REPO)
git remote add origin https://github.com/USERNAME/goldvest-web.git

# 6. Upload ke GitHub
git push -u origin main
```

Saat diminta login/password di terminal atau jendela pop-up Git Credential Manager:
- **Username**: username GitHub Anda.
- **Password**: tempel **Personal Access Token (`ghp_...`)** — bukan sandi akun GitHub!

### 3.4 Aktifkan GitHub Pages
1. Buka repository Anda di GitHub → tab **Settings** → menu kiri **Pages**.
2. Pada bagian **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: pilih **`main`** dan folder **`/ (root)`** → klik **Save**.
3. Tunggu 1–3 menit, refresh halaman Settings → Pages. Alamat situs live Anda akan muncul di bagian atas (contoh: `https://username.github.io/goldvest-web/`).
4. Setelah aktif, pastikan kotak **Enforce HTTPS** dicentang.

### 3.5 Cara Update / Redeploy di Kemudian Hari
Setiap kali Anda mengubah file di `goldvest-frontend/` (misalnya update `js/config.js` atau kode verifikasi Google/Bing), jalankan 3 baris ini dari dalam folder `goldvest-frontend`:

```powershell
git add .
git commit -m "Update konfigurasi GoldVest"
git push
```

---

## Bagian 4 — Custom Domain & Security Headers Grade A

> [!IMPORTANT]
> **Fakta Teknis Penting tentang Security Headers di GitHub Pages:**
> Layanan bawaan **GitHub Pages** tidak mengizinkan repository mengatur HTTP Response Header kustom (seperti `Content-Security-Policy`, `X-Frame-Options`, dan `Permissions-Policy`).
> Oleh karena itu, agar domain Anda meraih nilai **Grade A / A+** di [https://securityheaders.com](https://securityheaders.com), pilih salah satu dari 2 cara gratis berikut:

### Opsi A — GitHub Pages + Custom Domain + Cloudflare Proxy (Gratis, Grade A/A+)
1. Daftar gratis di [https://dash.cloudflare.com](https://dash.cloudflare.com), tambahkan domain Anda (misal `goldvest.id`), lalu arahkan Nameserver domain di registrar (Niagahoster/Rumahweb/Cloudflare/dll.) ke Nameserver Cloudflare.
2. Di **Cloudflare → DNS → Records**, tambahkan 4 **A record** GitHub Pages (dengan status **Proxied / Awan Oranye ON**):
   - `@` → `185.199.108.153`
   - `@` → `185.199.109.153`
   - `@` → `185.199.110.153`
   - `@` → `185.199.111.153`
   - `www` (CNAME) → `USERNAME.github.io` (Proxied ON)
3. Di **GitHub Repo → Settings → Pages → Custom domain**, masukkan `goldvest.id` → Save → tunggu SSL aktif → centang **Enforce HTTPS**.
4. Di **Cloudflare → SSL/TLS → Overview**, pilih mode **Full (strict)**.
5. Di **Cloudflare → SSL/TLS → Edge Certificates**, aktifkan **Always Use HTTPS** dan **HSTS** (`max-age=63072000`, `Include subdomains`, `Preload`).
6. Di **Cloudflare → Rules → Transform Rules → Modify Response Header → Create rule**:
   - Nama rule: `GoldVest Security Headers Grade A`
   - Filter: **All incoming requests**
   - Tambahkan operasi **Set static** untuk setiap header berikut (persis seperti di file `goldvest-frontend/_headers`):

| Header Name | Value |
|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://drive.google.com https://lh3.googleusercontent.com; connect-src 'self' https://script.google.com https://script.googleusercontent.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://wa.me; object-src 'none'; upgrade-insecure-requests` |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `accelerometer=(), autoplay=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` |

7. Klik **Deploy**, tunggu 1 menit, lalu uji domain Anda di [https://securityheaders.com](https://securityheaders.com) — hasilnya akan meraih **Grade A / A+**.

### Opsi B — Alternatif 1 Langkah Otomatis: Cloudflare Pages atau Netlify (Gratis)
Jika Anda tidak ingin mengetik header satu per satu di Transform Rules:
1. Push folder `goldvest-frontend` ke GitHub seperti biasa (Bagian 3).
2. Hubungkan repository GitHub tersebut ke **Cloudflare Pages** (*Workers & Pages → Create → Pages → Connect to Git*, build command kosong, output directory `/`).
3. File **`_headers`** yang sudah kami sediakan di root `goldvest-frontend/` akan **langsung otomatis aktif** menghasilkan **Security Headers Grade A** tanpa konfigurasi tambahan!

---

## Bagian 5 — Setup SEO Google, Bing Indexing & Uji Lighthouse 90+

### 5.1 Google Search Console
1. Buka [https://search.google.com/search-console](https://search.google.com/search-console) → **Add property** (URL prefix / Domain).
2. Pilih metode verifikasi **HTML tag**, salin nilai `content="..."`.
3. Buka `goldvest-frontend/index.html`, ganti `GANTI_KODE_GOOGLE_SEARCH_CONSOLE` dengan kode tersebut → `git add . && git commit -m "Verifikasi GSC" && git push`.
4. Klik **Verify** di Google Search Console.
5. Buka menu **Sitemaps** → masukkan `sitemap.xml` → klik **Submit**.

### 5.2 Bing Webmaster Tools & IndexNow
1. Buka [https://www.bing.com/webmasters](https://www.bing.com/webmasters) → **Add site** (atau langsung *Import from Google Search Console* dalam 1 klik!).
2. Jika verifikasi manual via meta tag, ganti `GANTI_KODE_BING_WEBMASTER` di `index.html`, lalu push ke GitHub.
3. Submit `sitemap.xml` di menu **Sitemaps**.
4. *(Opsional IndexNow)*: Buat kunci 32 karakter hex dari Bing IndexNow, ubah nama `indexnow-key.txt.example` menjadi `<KUNCI_ANDA>.txt` berisi kunci tersebut, lalu push ke GitHub agar update harga/halaman langsung terindeks instan di Bing & Yandex.

### 5.3 Uji Skor Lighthouse (Target 90+ Mobile & Desktop)
Buka [https://pagespeed.web.dev](https://pagespeed.web.dev), masukkan domain produksi Anda, lalu klik **Analyze**:
- **Performance (90+)**: Tercapai karena 0 Tailwind CDN, 0 runtime icon JS, Pure CSS ringan, font `preconnect` + `display=swap`, dan `defer` script.
- **Accessibility & Best Practices (95–100)**: Landmark semantik, `skip-link`, kontras Deep Navy & Cream, tanpa inline script/handler.
- **SEO (95–100)**: `robots.txt`, `sitemap.xml`, canonical, Open Graph, dan JSON-LD `FinancialService` + `FAQPage`.

---

## Bagian 6 — Migrasi Database Spreadsheet Aman (`gas-migrasi-database`)

Jika Anda sudah memiliki database Google Sheets versi lama dan ingin memindahkan datanya ke **GoldVest_Master_DB** tanpa kehilangan data atau duplikasi:

1. **Samakan Akun Google**: Pastikan akun Google pemilik GAS baru memiliki akses baca (*Viewer/Editor*) ke Spreadsheet lama, dan gunakan akun Google yang sama jika ingin foto Google Drive lama tetap bisa dibuka.
2. Login ke **Panel Admin GoldVest → Pengaturan & Sistem → Migrasi Database**.
3. Tempel **URL atau ID Spreadsheet lama** ke kolom sumber.
4. **WAJIB Jalankan Dry-Run (Simulasi) Terlebih Dahulu**:
   - Centang **Mode Simulasi (Dry-Run)** → klik **Jalankan Migrasi**.
   - Periksa laporan per sheet: berapa baris baru yang akan ditambahkan, berapa baris yang diperbarui (update), dan apakah ada baris dilewati. Data produksi **belum berubah** di tahap ini.
5. **Jalankan Import Nyata**:
   - Hilangkan centang **Dry-Run** → klik **Jalankan Migrasi**.
   - Proses ini **idempoten** (berbasis kunci unik & pencocokan nama header) sehingga aman dijalankan ulang tanpa membuat data ganda, sekaligus otomatis menormalisasi nomor WhatsApp (`08...`) berformat teks `@` agar angka `0` di depan tidak terpotong oleh Google Sheets.
6. **Delta Sync Sebelum Cutover**:
   - Sesaat sebelum mengalihkan penuh ke versi baru, jalankan Import sekali lagi agar transaksi terakhir yang masuk di versi lama ikut tersinkronisasi.
   - *Catatan jujur*: Sesi login admin lama tidak ikut dipindahkan; setelah cutover, admin cukup login ulang dengan sesi baru.

---

## Ringkasan Troubleshooting Cepat

| Masalah | Penyebab Umum | Solusi |
|---|---|---|
| GitHub Pages muncul **404 Not Found** | `git init` dijalankan di folder induk sehingga `index.html` berada di dalam subfolder | Pastikan `index.html` ada langsung di root repo (lihat `dir` di Bagian 3.3). |
| `git push` error `Authentication failed` | Memakai sandi akun GitHub biasa | Gunakan **Personal Access Token (Classic)** dengan scope `repo`. |
| Aplikasi masih menampilkan label **Mode Demo** | `GAS_URL` di `js/config.js` masih berisi `GANTI_DENGAN_ID_DEPLOYMENT_GOLDVEST` | Tempel URL `/exec` hasil Deploy Web App GAS lalu `git push`. |
| Error CORS / `Failed to fetch` ke GAS | Deployment GAS tidak diset *Who has access: Anyone* atau URL salah (`/dev` bukan `/exec`) | Cek ulang pengaturan Web App di GAS (`Execute as: Me`, `Who has access: Anyone`) dan pastikan ujung URL adalah `/exec`. |
| Skor `securityheaders.com` masih D/F | Domain masih langsung ke GitHub Pages tanpa Cloudflare Transform Rules / `_headers` | Terapkan Opsi A (Cloudflare Transform Rules) atau Opsi B (Cloudflare Pages) pada Bagian 4. |

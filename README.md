# GoldVest Frontend (Static SPA)

Frontend statis **GoldVest** — platform buyback & jual beli logam mulia batangan Syariah (*yadan bi yadin*) wilayah Jakarta & Bekasi (8 merek: Antam, Galeri 24, UBS, Lotus Archi, King Halim, Emasku, Waris Sampoerna, BSI).

## Struktur Folder (Siap Deploy ke GitHub Pages)

```text
goldvest-frontend/          <-- Jalankan git init DI DALAM folder ini
├── index.html              <-- Wajib berada langsung di root repository
├── 404.html                <-- Fallback SPA GitHub Pages (tanpa inline JS)
├── _headers                <-- Security Headers Grade A (Cloudflare Pages / Netlify / referensi Cloudflare Rules)
├── robots.txt              <-- SEO Google & Bing
├── sitemap.xml             <-- Peta situs SEO
├── manifest.webmanifest    <-- Web App Manifest (PWA)
├── CNAME.example           <-- Ubah jadi CNAME jika memakai custom domain
├── indexnow-key.txt.example<-- Contoh file verifikasi Bing IndexNow
├── PANDUAN-INSTALASI.md    <-- Panduan lengkap GAS + GitHub Pages + Security Headers + SEO + Migrasi
├── assets/
│   ├── favicon.svg
│   └── og-goldvest.svg
├── css/
│   └── style.css           <-- Pure CSS (0 CDN runtime, Lighthouse 90+)
└── js/
    ├── config.js           <-- Isi GAS_URL Web App di sini (tanpa rahasia)
    ├── icons.js            <-- Ikon SVG inline
    ├── api.js              <-- Klien REST API, SWR 0ms, batching, kompresi foto, demo mode
    ├── poster.js           <-- Generator Poster Harga Harian WA Story 9:16 & Feed 4:5
    ├── public-pages.js     <-- 6 halaman publik
    ├── admin-pages.js      <-- 8 modul panel admin
    └── app.js              <-- Router SPA, shell publik/admin, prefetch idle
```

## Mulai Cepat

1. Pastikan backend Google Apps Script (`backend/Kode.gs` & `backend/appsscript.json`) sudah di-deploy dan Anda sudah memiliki URL `/exec`.
2. Edit [`js/config.js`](./js/config.js) dan tempel URL `/exec` pada `GAS_URL`.
3. Buka [`PANDUAN-INSTALASI.md`](./PANDUAN-INSTALASI.md) untuk langkah lengkap deploy ke GitHub Pages, pengaturan Custom Domain + Security Headers Grade A, serta pendaftaran Google Search Console & Bing Webmaster Tools.

/**
 * ============================================================================
 * GOLDVEST — SPA HASH ROUTER, SHELLS, INSTANT SWR & ADAPTIVE POLLING
 * ============================================================================
 */
(function (w) {
  'use strict';

  const appRoot = document.getElementById('app');
  const toastRoot = document.getElementById('toast-root');
  const modalRoot = document.getElementById('modal-root');

  const PUBLIC_META = {
    '': { title: 'GoldVest — Kalkulator Buyback & Jual Emas Batangan Syariah' },
    'harga': { title: 'Buyback Hari Ini — GoldVest' },
    'katalog': { title: 'Katalog Emas Fisik Ready COD — GoldVest' },
    'syariah': { title: 'Jaminan Syariah & Protokol COD Aman — GoldVest' },
    'lacak': { title: 'Lacak Status Kunci Harga & Verifikasi QR — GoldVest' }
  };

  const ADMIN_MENU = [
    { path: 'admin', label: 'Dashboard', ico: 'layout-dashboard', action: 'adminDashboard', key: 'dashboard' },
    { path: 'admin/harga', label: 'Harga & Poster', ico: 'tags', action: 'adminPrices', key: 'prices' },
    { path: 'admin/pipeline', label: 'Pipeline', ico: 'kanban', action: 'adminLeads', key: 'leads', badgeKey: 'leadBaruCount' },
    { path: 'admin/cod', label: 'COD & Akad PDF', ico: 'clipboard-check', action: 'adminLeads', key: 'leads' },
    { path: 'admin/katalog', label: 'Katalog & Order', ico: 'package', action: 'adminCatalog', key: 'catalog', badgeKey: 'orderBaruCount' },
    { path: 'admin/mitra', label: 'Direktori Bandar', ico: 'store', action: 'adminPartners', key: 'partners' },
    { path: 'admin/buku', label: 'Laporan Transaksi', ico: 'book-open', action: 'adminLedger', key: 'ledger' },
    { path: 'admin/pengaturan', label: 'Pengaturan', ico: 'settings', action: 'adminSettings', key: 'settings' }
  ];

  // ---------- Toast & Modal ----------
  function toast(msg, type) {
    const el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');
    el.textContent = msg;
    toastRoot.appendChild(el);
    setTimeout(function () { el.remove(); }, 3800);
  }

  let _activeCamStream = null;
  function stopCameraStream() {
    if (_activeCamStream) {
      try { _activeCamStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      _activeCamStream = null;
    }
  }

  function closeCameraOverlay() {
    stopCameraStream();
    const ov = document.getElementById('gv-camera-overlay');
    if (ov) ov.remove();
  }

  function openModal(title, bodyHtml) {
    closeCameraOverlay();
    modalRoot.innerHTML = ''
      + '<div class="modal-dialog">'
      + '  <div class="modal-header">'
      + '    <h2 id="modal-title" class="h2-title modal-title">' + w.GVApi.escHtml(title) + '</h2>'
      + '    <button type="button" class="btn btn-ghost btn-sm modal-close-btn" data-close-modal="1" aria-label="Tutup">' + w.icon('x', 16) + '</button>'
      + '  </div>'
      + '  <div class="modal-body">' + bodyHtml + '</div>'
      + '</div>';
    modalRoot.classList.remove('hidden');
  }

  function closeModal() {
    closeCameraOverlay();
    modalRoot.classList.add('hidden');
    modalRoot.innerHTML = '';
  }

  // ---------- Universal Camera Capture (Native HP Rear Cam + Desktop Live Webcam) ----------
  function triggerFileInput(useCamera, onDataUrl) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    if (useCamera) inp.setAttribute('capture', 'environment');
    inp.className = 'sr-only';
    document.body.appendChild(inp);
    inp.addEventListener('change', async function () {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (!f) return;
      try {
        toast('Mengompres foto agar cepat dikirim...', 'info');
        const b64 = await w.GVApi.compressImage(f);
        if (onDataUrl) onDataUrl(b64);
      } catch (err) {
        toast(err.message || 'Gagal memproses foto.', 'error');
      }
    });
    inp.click();
  }

  function openCameraCapture(title, onDataUrl) {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    // Di HP, capture="environment" langsung membuka kamera belakang native yang paling tajam & cepat
    if (isMobile) {
      triggerFileInput(true, onDataUrl);
      return;
    }
    // Di Laptop/Desktop, buka live webcam di overlay terpisah agar tidak menimpa modal form yang sedang terbuka
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      triggerFileInput(false, onDataUrl);
      return;
    }
    closeCameraOverlay();
    const ov = document.createElement('div');
    ov.id = 'gv-camera-overlay';
    ov.className = 'modal-backdrop cam-backdrop';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = ''
      + '<div class="modal-dialog">'
      + '  <div class="modal-header">'
      + '    <h2 class="h2-title modal-title">' + w.GVApi.escHtml(title || 'Ambil Foto dengan Kamera') + '</h2>'
      + '    <button type="button" class="btn btn-ghost btn-sm modal-close-btn" data-close-cam="1" aria-label="Tutup">' + w.icon('x', 16) + '</button>'
      + '  </div>'
      + '  <div class="modal-body stack-md">'
      + '    <video id="gv-cam-video" class="cam-video" autoplay playsinline muted></video>'
      + '    <p id="gv-cam-status" class="text-xs muted text-center" style="margin:0">Menyalakan kamera...</p>'
      + '    <div class="row-gap">'
      + '      <button type="button" class="btn btn-outline" id="gv-cam-fallback">Pilih dari File</button>'
      + '      <button type="button" class="btn btn-gold" id="gv-cam-snap" style="flex:1" disabled>' + w.icon('camera', 16) + '<span>Ambil Foto</span></button>'
      + '    </div>'
      + '  </div>'
      + '</div>';
    document.body.appendChild(ov);

    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-close-cam]')) closeCameraOverlay();
    });

    const videoEl = ov.querySelector('#gv-cam-video');
    const snapBtn = ov.querySelector('#gv-cam-snap');
    const stEl = ov.querySelector('#gv-cam-status');
    const fbBtn = ov.querySelector('#gv-cam-fallback');

    if (fbBtn) {
      fbBtn.addEventListener('click', function () {
        closeCameraOverlay();
        triggerFileInput(false, onDataUrl);
      });
    }

    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false })
      .then(function (stream) {
        _activeCamStream = stream;
        if (!document.getElementById('gv-camera-overlay') || !videoEl) { stopCameraStream(); return; }
        videoEl.srcObject = stream;
        if (stEl) stEl.textContent = 'Arahkan kamera ke produk emas / sertifikat lalu klik Ambil Foto.';
        if (snapBtn) snapBtn.disabled = false;
      })
      .catch(function () {
        closeCameraOverlay();
        toast('Kamera tidak tersedia/ditolak — silakan pilih foto dari perangkat.', 'warning');
        triggerFileInput(false, onDataUrl);
      });

    if (snapBtn) {
      snapBtn.addEventListener('click', function () {
        if (!videoEl || !videoEl.videoWidth) return;
        const maxW = 1080;
        const ratio = Math.min(1, maxW / videoEl.videoWidth);
        const cv = document.createElement('canvas');
        cv.width = Math.round(videoEl.videoWidth * ratio);
        cv.height = Math.round(videoEl.videoHeight * ratio);
        cv.getContext('2d').drawImage(videoEl, 0, 0, cv.width, cv.height);
        const b64 = cv.toDataURL('image/jpeg', 0.82);
        closeCameraOverlay();
        toast('Foto berhasil diambil!', 'success');
        if (onDataUrl) onDataUrl(b64);
      });
    }
  }

  w.GVCamera = { open: openCameraCapture, pickGallery: function (cb) { triggerFileInput(false, cb); } };

  modalRoot.addEventListener('click', function (e) {
    if (e.target === modalRoot || e.target.closest('[data-close-modal]')) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.getElementById('gv-camera-overlay')) closeCameraOverlay();
      else if (!modalRoot.classList.contains('hidden')) closeModal();
    }
  });

  // ---------- Parse Hash Route + Query ----------
  function parseHash() {
    const raw = (location.hash || '#/').replace(/^#\/?/, '');
    const parts = raw.split('?');
    const path = parts[0].replace(/\/+$/, '');
    const params = {};
    if (parts[1]) {
      new URLSearchParams(parts[1]).forEach(function (v, k) { params[k] = v; });
    }
    return { path: path, params: params };
  }

  // ---------- Render Public Shell ----------
  function renderPublicShell(activePath, pubData) {
    const esc = w.GVApi.escHtml;
    const cfg = w.GOLDVEST_CONFIG || {};
    const wa62 = String((pubData.settings && pubData.settings.WA_ADMIN) || cfg.DEFAULT_WA_ADMIN || '08561254689').replace(/^0/, '62');
    const areaText = (pubData.settings && pubData.settings.AREA_LAYANAN) || cfg.AREA_LAYANAN || 'Jakarta & Sekitarnya';
    const demoBar = w.GVApi.isDemoMode()
      ? '<div class="demo-bar">Mode Pratinjau Lokal aktif — isi <code>GAS_URL</code> di <code>js/config.js</code> untuk menghubungkan Google Sheets, Drive PDF+QR &amp; Notifikasi. <a href="#/admin/login" style="text-decoration:underline;margin-left:8px">Coba Admin Cockpit →</a></div>'
      : '';

    const navItems = [
      { hash: '#/', path: '', label: 'Kalkulator & Jual', short: 'Jual', ico: 'calculator' },
      { hash: '#/harga', path: 'harga', label: 'Buyback Hari Ini', short: 'Buyback', ico: 'bar-chart' },
      { hash: '#/katalog', path: 'katalog', label: 'Katalog Ready', short: 'Katalog', ico: 'shopping-bag' },
      { hash: '#/syariah', path: 'syariah', label: 'Syariah & COD', short: 'Syariah', ico: 'shield' },
      { hash: '#/lacak', path: 'lacak', label: 'Lacak & Cek QR', short: 'Lacak', ico: 'qr-code' }
    ];

    appRoot.className = 'app-shell is-public';
    appRoot.innerHTML = demoBar
      + '<header class="pub-navbar">'
      + '  <div class="container pub-navbar-inner">'
      + '    <a href="#/" class="brand-link">'
      + '      <img src="assets/logo-goldvest-icon.jpg?v=1.1" alt="Logo GoldVest" width="42" height="42" style="border-radius:10px;display:block;flex-shrink:0;object-fit:cover">'
      + '      <span><span class="brand-name">GOLDVEST</span><span class="brand-sub">Emas Fisik · Harga Pasti · Syariah</span></span>'
      + '    </a>'
      + '    <nav class="pub-nav-links" aria-label="Navigasi Utama">'
      + navItems.map(function (n) {
          return '<a href="' + n.hash + '" class="pub-nav-link' + (activePath === n.path ? ' active' : '') + '">' + n.label + '</a>';
        }).join('')
      + '    </nav>'
      + '    <a href="https://wa.me/' + esc(wa62) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">' + w.icon('message-circle', 16) + '<span>Chat WA</span></a>'
      + '  </div>'
      + '</header>'
      + '<main id="main-content"></main>'
      + '<footer class="pub-footer">'
      + '  <div class="container grid-3">'
      + '    <div><div class="row-gap"><img src="assets/logo-goldvest-icon.jpg?v=1.1" alt="Logo GoldVest" width="34" height="34" style="border-radius:8px;object-fit:cover"><strong>GOLDVEST</strong></div><p style="color:var(--accent);font-weight:700;font-size:0.85rem;margin-top:8px">Emas Fisik. Harga Pasti. Transaksi Syariah.</p><p style="color:rgba(255,255,255,0.75);margin-top:6px">Platform jual-beli dan buyback logam mulia batangan fisik syariah (yadan bi yadin) wilayah ' + esc(areaText) + '.</p></div>'
      + '    <div><strong style="color:var(--accent)">Layanan</strong><a href="#/">Kalkulator Buyback 10 Detik</a><a href="#/harga">Buyback Hari Ini</a><a href="#/katalog">Katalog Emas Siap COD</a><a href="#/lacak">Lacak Status &amp; Cek QR</a></div>'
      + '    <div><strong style="color:var(--accent)">Operasional COD</strong><p style="color:rgba(255,255,255,0.78);margin:8px 0 4px">' + esc(areaText) + '</p><p class="text-xs" style="color:rgba(255,255,255,0.6)">08:30 – 20:00 WIB · 100% Emas Fisik · goldvest.web.id</p><a href="#/admin/login" class="text-xs" style="color:rgba(255,255,255,0.45);margin-top:10px">Ruang Admin</a></div>'
      + '  </div>'
      + '</footer>'
      + '<nav class="mobile-bnav" aria-label="Navigasi Bawah Mobile">'
      + navItems.map(function (n) {
          return '<a href="' + n.hash + '" class="mobile-bnav-item' + (activePath === n.path ? ' active' : '') + '">' + w.icon(n.ico, 20) + '<span>' + n.short + '</span></a>';
        }).join('')
      + '</nav>';

    return document.getElementById('main-content');
  }

  // ---------- Render Admin Shell ----------
  function renderAdminShell(activePath) {
    const dash = (w.GVApi.Store.get('adm:dashboard', null) || {}).data || { kpi: {} };
    const kpi = dash.kpi || {};
    const curMenu = ADMIN_MENU.find(function (m) { return m.path === activePath; }) || ADMIN_MENU[0];

    appRoot.className = 'app-shell';
    appRoot.innerHTML = ''
      + '<div class="admin-shell">'
      + '  <aside id="adm-sidebar" class="admin-sidebar">'
      + '    <div>'
      + '      <div class="admin-sb-head">'
      + '        <img src="assets/logo-goldvest-icon.jpg?v=1.1" alt="Logo GoldVest" width="34" height="34" style="border-radius:9px;display:block;flex-shrink:0;object-fit:cover">'
      + '        <strong style="letter-spacing:0.5px;font-size:14px">GOLDVEST ADMIN</strong>'
      + '      </div>'
      + '      <nav class="admin-nav" aria-label="Menu Admin">'
      + ADMIN_MENU.map(function (m) {
          const badgeVal = m.badgeKey ? (kpi[m.badgeKey] || 0) : 0;
          return '<a href="#/' + m.path + '" class="admin-nav-item' + (m.path === activePath ? ' active' : '') + '">'
            + '<span class="admin-nav-left">' + w.icon(m.ico, 17) + '<span>' + m.label + '</span></span>'
            + (badgeVal > 0 ? '<span class="badge badge-gold tabular">' + badgeVal + '</span>' : '')
            + '</a>';
        }).join('')
      + '      </nav>'
      + '    </div>'
      + '    <div class="admin-sb-foot stack-sm">'
      + '      <a href="#/" class="btn btn-ghost btn-sm btn-full" style="color:rgba(255,255,255,0.8);border-color:rgba(255,255,255,0.2)">Lihat Situs Publik</a>'
      + '      <button id="btn-adm-logout" type="button" class="btn btn-danger btn-sm btn-full">' + w.icon('log-out', 15) + '<span>Keluar Admin</span></button>'
      + '    </div>'
      + '  </aside>'
      + '  <div class="admin-main">'
      + '    <header class="admin-topbar">'
      + '      <div class="row-gap">'
      + '        <button id="btn-sb-toggle" type="button" class="btn btn-ghost btn-sm mobile-menu-btn" aria-label="Menu">' + w.icon('menu', 18) + '</button>'
      + '        <h1 class="h2-title">' + curMenu.label + '</h1>'
      + '      </div>'
      + '      <div class="row-gap">'
      + '        <button id="btn-adm-refresh" type="button" class="btn btn-ghost btn-sm">' + w.icon('refresh', 15) + '<span>Segarkan</span></button>'
      + '      </div>'
      + '    </header>'
      + '    <main id="main-content" class="admin-body"></main>'
      + '  </div>'
      + '</div>';

    document.getElementById('btn-sb-toggle').addEventListener('click', function () {
      document.getElementById('adm-sidebar').classList.toggle('open');
    });
    document.getElementById('btn-adm-refresh').addEventListener('click', function () {
      refreshCurrent(true);
      toast('Menyegarkan data langsung dari server...', 'info');
    });
    document.getElementById('btn-adm-logout').addEventListener('click', async function () {
      await w.GVApi.api('auth.logout', {});
      w.GVApi.Auth.clear();
      toast('Anda telah keluar dari Portal Admin.', 'info');
      location.hash = '#/admin/login';
    });

    return document.getElementById('main-content');
  }

  // ---------- Idle Admin Prefetch (gas-scale-turbo Batch 1x) ----------
  let _prefetched = false;
  function prefetchAdminMenus() {
    if (_prefetched || !w.GVApi.Auth.isLoggedIn()) return;
    _prefetched = true;
    const run = function () {
      w.GVApi.api('batch', {
        calls: [
          { action: 'adminPrices' }, { action: 'adminLeads' },
          { action: 'adminCatalog' }, { action: 'adminOrders' },
          { action: 'adminPartners' }, { action: 'adminLedger' },
          { action: 'adminTestimonials' }, { action: 'adminSettings' }
        ]
      }).then(function (res) {
        if (!res || !res.success || !res.data) return;
        const map = {
          adminPrices: 'prices', adminLeads: 'leads', adminCatalog: 'catalog',
          adminOrders: 'orders', adminPartners: 'partners', adminLedger: 'ledger',
          adminTestimonials: 'testimonials', adminSettings: 'settings'
        };
        Object.keys(map).forEach(function (a) {
          if (res.data[a] && res.data[a].success) {
            w.GVApi.Store.set('adm:' + map[a], { t: Date.now(), h: String(Date.now()), data: res.data[a].data });
          }
        });
      });
    };
    (w.requestIdleCallback || function (fn) { setTimeout(fn, 1200); })(run);
  }

  // ---------- Main Route Dispatcher ----------
  async function route(forceFresh) {
    const r = parseHash();
    const path = r.path;

    // 1. Admin Login
    if (path === 'admin/login') {
      document.title = 'Login Admin — GoldVest';
      appRoot.className = 'app-shell';
      w.GVAdmin.renderLogin(appRoot);
      return;
    }

    // 2. Admin Routes (Protected)
    if (path === 'admin' || path.indexOf('admin/') === 0) {
      if (!w.GVApi.Auth.isLoggedIn()) {
        location.hash = '#/admin/login';
        return;
      }
      const menu = ADMIN_MENU.find(function (m) { return m.path === path; }) || ADMIN_MENU[0];
      document.title = menu.label + ' — GoldVest Admin';
      const main = renderAdminShell(menu.path);
      const swrOpt = { fresh: 30000, force: !!forceFresh, batch: true };
      const payload = forceFresh ? { _fresh: true } : {};

      if (menu.path === 'admin') {
        w.GVApi.swr('adm:dashboard', 'adminDashboard', payload, function (d) { w.GVAdmin.renderDashboard(main, d); }, swrOpt);
      } else if (menu.path === 'admin/harga') {
        w.GVApi.swr('adm:prices', 'adminPrices', payload, function (d) { w.GVAdmin.renderPricesAdmin(main, d); }, swrOpt);
      } else if (menu.path === 'admin/pipeline') {
        w.GVApi.swr('adm:leads', 'adminLeads', payload, function (d) { w.GVAdmin.renderPipeline(main, d); }, swrOpt);
      } else if (menu.path === 'admin/cod') {
        w.GVAdmin.renderCodDeal(main);
        if (forceFresh) w.GVApi.api('adminLeads', { _fresh: true }).then(function (res) {
          if (res.success) { w.GVApi.Store.set('adm:leads', { t: Date.now(), h: '', data: res.data }); w.GVAdmin.renderCodDeal(main); }
        });
      } else if (menu.path === 'admin/katalog') {
        w.GVApi.swr('adm:catalog', 'adminCatalog', payload, function (d) { w.GVAdmin.renderCatalogAdmin(main, d); }, swrOpt);
        w.GVApi.swr('adm:orders', 'adminOrders', payload, function () {}, swrOpt);
      } else if (menu.path === 'admin/mitra') {
        w.GVApi.swr('adm:partners', 'adminPartners', payload, function (d) { w.GVAdmin.renderPartners(main, d); }, swrOpt);
      } else if (menu.path === 'admin/buku') {
        w.GVAdmin.renderLedgerAdmin(main);
        w.GVApi.swr('adm:ledger', 'adminLedger', payload, function () { w.GVAdmin.renderLedgerAdmin(main); }, swrOpt);
      } else if (menu.path === 'admin/pengaturan') {
        w.GVAdmin.renderSettingsAdmin(main);
        w.GVApi.swr('adm:settings', 'adminSettings', payload, function () { w.GVAdmin.renderSettingsAdmin(main); }, swrOpt);
        w.GVApi.swr('adm:testimonials', 'adminTestimonials', payload, function () { w.GVAdmin.renderSettingsAdmin(main); }, swrOpt);
      }
      prefetchAdminMenus();
      return;
    }

    // 3. Public Routes (0ms Instant Render + SWR Revalidate)
    const meta = PUBLIC_META[path] || PUBLIC_META[''];
    document.title = meta.title;
    const pubData = w.GVPublic.getPublicData();
    const main = renderPublicShell(PUBLIC_META[path] ? path : '', pubData);

    const drawPublic = function (d) {
      if (path === 'harga') w.GVPublic.renderPrices(main, d);
      else if (path === 'katalog') w.GVPublic.renderCatalog(main, d);
      else if (path === 'syariah') w.GVPublic.renderSharia(main, d);
      else if (path === 'lacak') w.GVPublic.renderTrack(main, d, r.params);
      else w.GVPublic.renderHome(main, d);
    };

    // Render 0ms dari cache / seed dulu, lalu segarkan diam-diam dari GAS
    drawPublic(pubData);
    w.GVApi.swr('pub_bundle', 'publicBundle', {}, function (freshData, fromCache) {
      if (!fromCache) drawPublic(freshData);
    }, { fresh: 90000, force: !!forceFresh });
  }

  function refreshCurrent(force) { route(!!force); }

  // Adaptive Polling (gas-scale-turbo: hanya saat tab aktif di admin)
  const Activity = {
    at: Date.now(),
    init: function () {
      const bump = function () { Activity.at = Date.now(); };
      ['pointerdown', 'keydown', 'touchstart', 'focus'].forEach(function (ev) {
        w.addEventListener(ev, bump, { passive: true });
      });
    },
    idle: function () { return Date.now() - this.at > 120000; }
  };

  w.GVApp = { toast: toast, openModal: openModal, closeModal: closeModal, refreshCurrent: refreshCurrent };

  w.addEventListener('hashchange', function () { route(false); window.scrollTo(0, 0); });
  document.addEventListener('DOMContentLoaded', function () {
    Activity.init();
    w.GVApi.warmUpServer('pub');
    route(false);
  });
})(window);

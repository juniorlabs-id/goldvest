/**
 * ============================================================================
 * GOLDVEST — ADMIN COCKPIT (W-07 s.d. W-14)
 * Login HMAC · Dashboard 4C · Harga & Poster WA · Pipeline Kunci Harga ·
 * Checklist COD + Kalkulator Deal + PDF/QR · Katalog/Order · Direktori Bandar ·
 * Buku Besar BPJS & Pajak · Rahasia Script Properties · Migrasi Database
 * ============================================================================
 */
(function (w) {
  'use strict';

  const COD_BEFORE = [
    ['s1', 'Harga resmi & bandar hari ini sudah dicek'],
    ['s2', 'Harga dengan pemilik sudah dikunci tertulis'],
    ['s3', 'Bandar / pembeli tujuan sudah konfirmasi harga & kesediaan'],
    ['s4', 'Skema & fee (ujrah) disepakati tertulis di chat'],
    ['s5', 'Lokasi COD netral, ramai, dan ber-CCTV (Bank / Mall)'],
    ['s6', 'Keluarga / rekan pendamping sudah dikabari lokasi & jam']
  ];
  const COD_DURING = [
    ['c1', 'Cek kemasan, sertifikat, aplikasi CertiEye & nomor seri'],
    ['c2', 'Timbang berat presisi & ukur dimensi standar'],
    ['c3', 'Uji magnet / cek XRF di toko rekanan bila diperlukan'],
    ['c4', 'Pembayaran via setor tunai ATM / cek mutasi sendiri (bukan screenshot)'],
    ['c5', 'Serah terima tunai bersamaan di tempat (Yadan bi Yadin)'],
    ['c6', 'Minta izin testimoni (privasi terjaga) & follow sosmed GoldVest']
  ];

  const AdminState = {
    selectedLeadCode: '',
    priceBrand: 'Antam',
    posterFormat: 'story',
    pipelineView: 'kanban',
    catalogTab: 'stok',
    ledgerTab: 'bpjs',
    dealMode: 'beli_putus',
    codLeadCode: ''
  };

  function getCached(key, fallback) {
    const c = w.GVApi.Store.get('adm:' + key, null);
    return (c && c.data !== undefined) ? c.data : fallback;
  }

  // ==========================================================================
  // W-07: ADMIN LOGIN
  // ==========================================================================
  function renderLogin(container) {
    const esc = w.GVApi.escHtml;
    const isDemo = w.GVApi.isDemoMode();
    container.innerHTML = ''
      + '<div class="auth-shell">'
      + '  <article class="card auth-card stack-md">'
      + '    <div class="text-center stack-sm">'
      + '      <div class="row-gap" style="justify-content:center">'
      + '        <img src="assets/logo-goldvest-icon.jpg?v=1.1" alt="Logo GoldVest" width="42" height="42" style="border-radius:11px;display:block;flex-shrink:0;object-fit:cover">'
      + '        <strong style="font-size:20px;color:var(--primary)">GOLDVEST</strong>'
      + '      </div>'
      + '      <div><span class="badge badge-gold-soft">Admin Cockpit</span></div>'
      + '      <h1 class="h2-title">Masuk Ruang Penampung</h1>'
      + (isDemo ? '<p class="text-xs muted" style="margin:0">Mode Pratinjau Lokal aktif — klik langsung <strong>Masuk Dashboard</strong> dengan kredensial demo.</p>' : '')
      + '    </div>'
      + '    <form id="admin-login-form" class="stack-md">'
      + '      <div class="field">'
      + '        <label class="label" for="adm-user">Username / Email Admin</label>'
      + '        <input id="adm-user" type="text" class="input" required autocomplete="username" value="' + (isDemo ? 'owner@goldvest.id' : '') + '" placeholder="owner@goldvest.id" />'
      + '      </div>'
      + '      <div class="field">'
      + '        <label class="label" for="adm-pass">Sandi / PIN Admin</label>'
      + '        <input id="adm-pass" type="password" class="input" required autocomplete="current-password" value="' + (isDemo ? 'demo123456' : '') + '" placeholder="Masukkan sandi admin" />'
      + '      </div>'
      + '      <div id="adm-login-err" class="field-err hidden"></div>'
      + '      <button id="adm-login-btn" type="submit" class="btn btn-navy btn-lg btn-full">Masuk Dashboard</button>'
      + '    </form>'
      + '    <div class="text-center" style="padding-top:14px;border-top:1px solid var(--outline)">'
      + '      <a href="#/" class="text-sm muted">' + w.icon('arrow-left', 14) + ' Kembali ke Halaman Publik GoldVest</a>'
      + '    </div>'
      + '  </article>'
      + '</div>';

    w.GVApi.warmUpServer('admin');

    container.querySelector('#admin-login-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = container.querySelector('#adm-login-btn');
      const err = container.querySelector('#adm-login-err');
      err.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Memverifikasi...';

      const res = await w.GVApi.api('auth.login', {
        username: container.querySelector('#adm-user').value.trim(),
        password: container.querySelector('#adm-pass').value
      });

      if (res && res.success) {
        w.GVApi.Auth.setSession(res.data.token, res.data.me);
        if (res.data.boot) {
          const b = res.data.boot;
          const now = Date.now();
          Object.keys(b).forEach(function (k) {
            w.GVApi.Store.set('adm:' + k, { t: now, h: String(now), data: b[k] });
          });
        }
        w.GVApp.toast(res.message || 'Login berhasil!', 'success');
        location.hash = '#/admin';
      } else {
        btn.disabled = false;
        btn.textContent = 'Masuk Dashboard';
        err.textContent = (res && res.message) || 'Login gagal.';
        err.classList.remove('hidden');
      }
    });
  }

  // ==========================================================================
  // W-08: ADMIN DASHBOARD & LAPORAN 4C
  // ==========================================================================
  function renderDashboard(container, data) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const d = data || getCached('dashboard', { kpi: {}, byBrand: {}, byMonth: [], recentLeads: [] });
    const kpi = d.kpi || {};
    const pctGoal = Math.min(100, Math.round(((kpi.estCadanganGram || 0) / (kpi.targetCadanganGram || 1000)) * 1000) / 10);

    const months = d.byMonth && d.byMonth.length ? d.byMonth : [{ bulan: '2026-11', gram: kpi.totalGram || 0, profit: kpi.totalProfit || 0 }];
    const maxProfit = Math.max(1, Math.max.apply(null, months.map(function (m) { return m.profit || 1; })));

    const brandEntries = Object.keys(d.byBrand || {}).map(function (k) { return [k, d.byBrand[k]]; })
      .sort(function (a, b) { return b[1] - a[1]; });
    const maxBrand = brandEntries.length ? Math.max(1, brandEntries[0][1]) : 1;

    container.innerHTML = ''
      + '<div class="stack-lg">'
      // 4 KPI Cards
      + '  <div class="grid-4">'
      + '    <article class="card-admin kpi-card"><span class="label">Transaksi Minggu Ini</span><div class="kpi-val tabular">' + (kpi.dealMingguIni || 0) + ' Deal</div><span class="badge badge-success">Total ' + (kpi.totalDeals || 0) + ' transaksi</span></article>'
      + '    <article class="card-admin kpi-card"><span class="label">Total Gramasi Diputar</span><div class="kpi-val tabular">' + (kpi.totalGram || 0) + ' g</div><span class="text-xs muted tabular">Putaran: ' + fmt(kpi.totalPutaran || 0) + '</span></article>'
      + '    <article class="card-admin kpi-card gold-top"><span class="label">Telur Emas (Profit Bersih)</span><div class="kpi-val tabular">' + fmt(kpi.totalProfit || 0) + '</div><span class="badge badge-gold-soft">Akumulasi bersih</span></article>'
      + '    <article class="card-admin kpi-card"><span class="label">Misi Tabung Emas (' + (kpi.targetMingguanGram || 5) + 'g/mgg)</span><div style="font-weight:800;color:var(--primary);margin:6px 0" class="tabular">' + (kpi.estCadanganGram || 0) + ' g / ' + (kpi.targetCadanganGram || 1000) + ' g</div><div class="prog-track"><div class="prog-fill" style="width:' + Math.max(3, pctGoal) + '%"></div></div><span class="text-xs muted tabular">' + pctGoal + '% menuju cadangan 1 kg</span></article>'
      + '  </div>'
      // Row 2: Charts
      + '  <div class="grid-split-62">'
      + '    <article class="card-admin stack-sm">'
      + '      <div class="row-between"><h2 class="h3-title">Tren Profit Bulanan (Telur Emas)</h2><span class="text-xs muted">6 bulan terakhir</span></div>'
      + '      <div class="bar-chart">'
      + months.map(function (m, idx) {
          const hPct = Math.max(12, Math.round(((m.profit || 0) / maxProfit) * 100));
          return '<div class="bar-col"><span class="text-xs muted tabular">' + Math.round((m.profit || 0) / 1000000 * 10) / 10 + 'jt</span><div class="bar-stick' + (idx === months.length - 1 ? ' accent' : '') + '" style="height:' + hPct + '%"></div><span class="text-xs muted">' + esc(m.bulan.slice(5)) + '</span></div>';
        }).join('')
      + '      </div>'
      + '    </article>'
      + '    <article class="card-admin stack-md">'
      + '      <h2 class="h3-title">Alokasi Telur Emas 4C</h2>'
      + '      <div class="row-gap" style="justify-content:space-around">'
      + '        <svg width="132" height="132" viewBox="0 0 120 120" style="transform:rotate(-90deg)" aria-label="Diagram Alokasi 4C">'
      + '          <circle cx="60" cy="60" r="46" fill="none" stroke="#F1F5F9" stroke-width="16"></circle>'
      + '          <circle cx="60" cy="60" r="46" fill="none" stroke="#131B36" stroke-width="16" stroke-dasharray="173.4 289"></circle>'
      + '          <circle cx="60" cy="60" r="46" fill="none" stroke="#CFA84A" stroke-width="16" stroke-dasharray="72.25 289" stroke-dashoffset="-173.4"></circle>'
      + '          <circle cx="60" cy="60" r="46" fill="none" stroke="#166534" stroke-width="16" stroke-dasharray="43.35 289" stroke-dashoffset="-245.65"></circle>'
      + '        </svg>'
      + '        <div class="stack-sm" style="flex:1">'
      + '          <div class="row-between"><span class="text-sm"><strong>60%</strong> Cadangan BPJS</span><strong class="tabular">' + fmt(kpi.alokasiBpjs || 0) + '</strong></div>'
      + '          <div class="row-between"><span class="text-sm"><strong>25%</strong> Tabung Emas</span><strong class="tabular">' + fmt(kpi.alokasiTabung || 0) + '</strong></div>'
      + '          <div class="row-between"><span class="text-sm"><strong>15%</strong> Dinikmati</span><strong class="tabular" style="color:var(--success-fg)">' + fmt(kpi.alokasiNikmat || 0) + '</strong></div>'
      + '        </div>'
      + '      </div>'
      + '    </article>'
      + '  </div>'
      // Row 3: Brand Volume & Recent Leads
      + '  <div class="grid-split-52">'
      + '    <article class="card-admin stack-sm">'
      + '      <h2 class="h3-title">Volume Per Merek Logam Mulia</h2>'
      + (brandEntries.length
          ? brandEntries.map(function (pair) {
              const wPct = Math.max(8, Math.round((pair[1] / maxBrand) * 100));
              return '<div class="row-gap"><span style="width:110px" class="text-sm"><strong>' + esc(pair[0]) + '</strong></span><div class="prog-track" style="flex:1"><div class="prog-fill" style="width:' + wPct + '%"></div></div><span class="text-sm tabular" style="width:52px;text-align:right"><strong>' + pair[1] + ' g</strong></span></div>';
            }).join('')
          : '<p class="muted text-sm">Belum ada transaksi selesai tercatat.</p>')
      + '    </article>'
      + '    <article class="card-admin stack-sm">'
      + '      <div class="row-between"><h2 class="h3-title">Peluang Buyback Terbaru</h2><a href="#/admin/pipeline" class="text-sm" style="font-weight:700;color:var(--primary)">Buka Pipeline →</a></div>'
      + '      <div class="table-wrap" style="box-shadow:none">'
      + '        <table><thead><tr><th>Kode</th><th>Item &amp; Area</th><th>Status</th><th class="text-right">Aksi</th></tr></thead><tbody>'
      + (d.recentLeads || []).slice(0, 5).map(function (l) {
          return '<tr><td class="mono text-xs"><strong>' + esc(l.kode_lead) + '</strong></td><td>' + esc(l.merek) + ' ' + esc(l.gramasi) + 'g · ' + esc(l.kota_area) + '</td><td>' + statusPill(l.status) + '</td><td class="text-right"><button type="button" class="btn btn-ghost btn-sm" data-open-lead="' + esc(l.kode_lead) + '">Detail</button></td></tr>';
        }).join('')
      + '        </tbody></table>'
      + '      </div>'
      + '    </article>'
      + '  </div>'
      + '</div>';

    container.querySelectorAll('[data-open-lead]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        AdminState.selectedLeadCode = btn.getAttribute('data-open-lead');
        location.hash = '#/admin/pipeline';
      });
    });
  }

  function statusPill(st) {
    const s = String(st || 'Baru');
    const cls = s === 'Selesai' || s === 'Ready' ? 'badge-success'
      : (s === 'Terkunci' || s === 'Nego' || s === 'Booked' ? 'badge-warning'
        : (s === 'Proses_COD' || s === 'Konfirmasi' ? 'badge-info'
          : (s === 'Batal' ? 'badge-error' : 'badge-neutral')));
    return '<span class="badge ' + cls + '">' + w.GVApi.escHtml(s.replace('_', ' ')) + '</span>';
  }

  // ==========================================================================
  // W-09: MANAJEMEN HARGA HARIAN & POSTER STATUS WA (JPG/PNG)
  // ==========================================================================
  function normWa0(v) {
    let s = String(v || '').replace(/[^\d]/g, '');
    if (!s) return '';
    if (s.indexOf('62') === 0) s = '0' + s.slice(2);
    else if (s.charAt(0) !== '0') s = '0' + s;
    return s;
  }

  function renderPricesAdmin(container, data) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const d = data || getCached('prices', { rows: w.GVApi.buildSeedPrices(), lastSync: '', syncStatus: 'manual', defaultBonus: 10000 });
    const rows = (d.rows || []).filter(function (r) { return r.merek === AdminState.priceBrand; })
      .sort(function (a, b) { return Number(a.gramasi) - Number(b.gramasi); });
    const settingsObj = (getCached('settings', { settings: {} }).settings) || {};
    const cfg = w.GOLDVEST_CONFIG || {};
    const waDisplay = normWa0(settingsObj.WA_ADMIN || cfg.DEFAULT_WA_ADMIN || '08561254689');

    container.innerHTML = ''
      + '<div class="stack-md">'
      + '  <div class="row-between">'
      + '    <div class="row-gap">'
      + '      <span class="badge ' + (d.syncStatus === 'fallback' ? 'badge-warning' : 'badge-success') + '">Sync: ' + esc(d.lastSync || 'Manual') + '</span>'
      + '    </div>'
      + '    <div class="row-gap">'
      + '      <button id="btn-sync-auto" type="button" class="btn btn-outline btn-sm">' + w.icon('refresh', 15) + '<span>Tarik Harga Otomatis</span></button>'
      + '      <button id="btn-save-prices" type="button" class="btn btn-navy btn-sm">Simpan Perubahan</button>'
      + '    </div>'
      + '  </div>'
      + (d.syncStatus === 'fallback' ? '<div class="gold-callout" style="background:var(--warning-bg);border-left-color:var(--warning-fg);color:var(--warning-fg)"><strong>Mode Fallback Manual:</strong> Sumber harga otomatis sedang tidak merespons. Harga valid terakhir dipertahankan dan bisa Anda ubah langsung di tabel bawah.</div>' : '')
      + '  <div class="grid-prices-poster">'
      + '    <section class="card-admin stack-md" style="min-width:0">'
      + '      <div class="pills-wrap" id="adm-brand-tabs">'
      + w.GVApi.BRANDS.map(function (b) {
          return '<button type="button" class="pill pill-white' + (b === AdminState.priceBrand ? ' active' : '') + '" data-b="' + esc(b) + '">' + esc(b) + '</button>';
        }).join('')
      + '      </div>'
      + '      <div class="sand-box row-between" style="padding:12px 14px">'
      + '        <span class="text-sm"><strong>Bonus Buyback Massal (+Rp/gram)</strong> untuk ' + esc(AdminState.priceBrand) + '</span>'
      + '        <div class="row-gap"><input id="bulk-bonus-in" type="number" value="' + esc(d.defaultBonus || 10000) + '" class="input input-sm tabular" style="width:110px" /><button id="btn-apply-bonus" type="button" class="btn btn-navy btn-sm">Terapkan</button></div>'
      + '      </div>'
      + '      <div class="table-wrap" style="box-shadow:none">'
      + '        <table><thead><tr><th>Gram</th><th class="text-right">Pasaran</th><th class="text-right">Buyback Butik</th><th class="text-right col-highlight">Buyback NET GV</th><th class="text-right">Jual GV</th><th class="text-right">Spread</th></tr></thead>'
      + '        <tbody id="price-edit-tbody" class="tabular">'
      + rows.map(function (r) {
          const pas = r.harga_pasaran_resmi || r.pasaranResmi || 0;
          const bbr = r.harga_buyback_resmi || r.buybackResmi || 0;
          const bbg = r.harga_buyback_gv || r.buybackGv || 0;
          const jgv = r.harga_jual_gv || r.jualGv || pas;
          const sp = Math.max(0, jgv - bbg);
          const pct = jgv > 0 ? Math.round((sp / jgv) * 1000) / 10 : 0;
          return '<tr data-id="' + esc(r.id_harga) + '" data-merek="' + esc(r.merek) + '" data-gram="' + esc(r.gramasi) + '">'
            + '<td style="white-space:nowrap"><strong>' + esc(r.gramasi) + ' g</strong></td>'
            + '<td><input type="number" class="input input-sm text-right tabular price-tbl-input p-pas" value="' + pas + '" /></td>'
            + '<td><input type="number" class="input input-sm text-right tabular price-tbl-input p-bbr" value="' + bbr + '" /></td>'
            + '<td class="col-highlight"><input type="number" class="input input-sm text-right tabular price-tbl-input p-bbg" value="' + bbg + '" style="font-weight:700" /></td>'
            + '<td><input type="number" class="input input-sm text-right tabular price-tbl-input p-jgv" value="' + jgv + '" /></td>'
            + '<td class="text-right text-xs" style="color:var(--success-fg);font-weight:700;white-space:nowrap">' + fmt(sp) + ' (' + pct + '%)</td>'
            + '</tr>';
        }).join('')
      + '        </tbody></table>'
      + '      </div>'
      + '    </section>'
      // RIGHT: POSTER GENERATOR (LEBAR 360px, TOMBOL RAPI, BISA DIPERBESAR)
      + '    <section class="card-admin stack-md">'
      + '      <div class="row-between">'
      + '        <h2 class="h3-title">Poster Tabel Harga WA</h2>'
      + '        <button id="btn-zoom-poster" type="button" class="btn btn-ghost btn-sm" title="Perbesar Pratinjau">' + w.icon('maximize', 14) + '<span>Perbesar</span></button>'
      + '      </div>'
      + '      <div class="seg-tabs">'
      + '        <button type="button" class="seg-tab' + (AdminState.posterFormat === 'story' ? ' active' : '') + '" data-pfmt="story">Story WA 9:16</button>'
      + '        <button type="button" class="seg-tab' + (AdminState.posterFormat === 'feed' ? ' active' : '') + '" data-pfmt="feed">Feed IG 4:5</button>'
      + '      </div>'
      + '      <div class="poster-canvas-box"><canvas id="gv-poster-canvas" title="Klik untuk memperbesar poster"></canvas></div>'
      + '      <div class="grid-2-always">'
      + '        <button id="btn-dl-jpg" type="button" class="btn btn-gold btn-sm btn-full">' + w.icon('download', 15) + '<span>Unduh JPG</span></button>'
      + '        <button id="btn-dl-png" type="button" class="btn btn-outline btn-sm btn-full">' + w.icon('download', 15) + '<span>Unduh PNG</span></button>'
      + '      </div>'
      + '    </section>'
      + '  </div>'
      + '</div>';

    const canvas = container.querySelector('#gv-poster-canvas');
    function drawPosterNow() {
      w.GVPoster.renderPoster(canvas, {
        format: AdminState.posterFormat,
        brandName: settingsObj.BRAND_NAMA || 'GoldVest',
        merek: AdminState.priceBrand,
        lastSync: d.lastSync || 'Hari Ini',
        waAdmin: waDisplay,
        area: settingsObj.AREA_LAYANAN || 'Jakarta & Sekitarnya',
        domain: (settingsObj.APP_URL || cfg.DOMAIN || 'goldvest.web.id').replace(/^https?:\/\//, ''),
        rows: rows
      });
    }
    drawPosterNow();

    function openZoomPoster() {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      w.GVApp.openModal('Pratinjau Poster — ' + AdminState.priceBrand, ''
        + '<div class="stack-md">'
        + '  <div style="text-align:center;background:var(--primary-dark);padding:12px;border-radius:12px">'
        + '    <img src="' + dataUrl + '" alt="Pratinjau Poster Penuh" style="max-height:70vh;margin:0 auto;border-radius:8px" />'
        + '  </div>'
        + '  <div class="grid-2-always">'
        + '    <button id="zm-dl-jpg" type="button" class="btn btn-gold btn-full">' + w.icon('download', 15) + '<span>Unduh JPG</span></button>'
        + '    <button id="zm-dl-png" type="button" class="btn btn-outline btn-full">' + w.icon('download', 15) + '<span>Unduh PNG</span></button>'
        + '  </div>'
        + '</div>');
      document.getElementById('zm-dl-jpg').addEventListener('click', function () { w.GVPoster.downloadPoster(canvas, 'jpg', 'GoldVest-Harga-' + AdminState.priceBrand); });
      document.getElementById('zm-dl-png').addEventListener('click', function () { w.GVPoster.downloadPoster(canvas, 'png', 'GoldVest-Harga-' + AdminState.priceBrand); });
    }
    container.querySelector('#btn-zoom-poster').addEventListener('click', openZoomPoster);
    canvas.addEventListener('click', openZoomPoster);

    container.querySelector('#adm-brand-tabs').addEventListener('click', function (e) {
      const b = e.target.closest('[data-b]');
      if (!b) return;
      AdminState.priceBrand = b.getAttribute('data-b');
      renderPricesAdmin(container, d);
    });
    container.querySelectorAll('[data-pfmt]').forEach(function (b) {
      b.addEventListener('click', function () {
        AdminState.posterFormat = b.getAttribute('data-pfmt');
        renderPricesAdmin(container, d);
      });
    });
    container.querySelector('#btn-dl-jpg').addEventListener('click', function () {
      w.GVPoster.downloadPoster(canvas, 'jpg', 'GoldVest-Harga-' + AdminState.priceBrand);
    });
    container.querySelector('#btn-dl-png').addEventListener('click', function () {
      w.GVPoster.downloadPoster(canvas, 'png', 'GoldVest-Harga-' + AdminState.priceBrand);
    });
    container.querySelector('#btn-apply-bonus').addEventListener('click', function () {
      const bonusPerG = Number(container.querySelector('#bulk-bonus-in').value) || 0;
      container.querySelectorAll('#price-edit-tbody tr').forEach(function (tr) {
        const g = Number(tr.getAttribute('data-gram')) || 1;
        const bbr = Number(tr.querySelector('.p-bbr').value) || 0;
        tr.querySelector('.p-bbg').value = Math.round(bbr + bonusPerG * g);
      });
      w.GVApp.toast('Bonus massal diterapkan — klik Simpan Perubahan untuk menyimpan.', 'info');
    });
    container.querySelector('#btn-sync-auto').addEventListener('click', async function () {
      const btn = container.querySelector('#btn-sync-auto');
      btn.disabled = true; btn.textContent = 'Menarik harga...';
      const res = await w.GVApi.api('syncPricesAuto', {});
      w.GVApp.toast(res.message || 'Sinkronisasi selesai.', res.success ? 'success' : 'error');
      w.GVApp.refreshCurrent(true);
    });
    container.querySelector('#btn-save-prices').addEventListener('click', async function () {
      const updates = [];
      container.querySelectorAll('#price-edit-tbody tr').forEach(function (tr) {
        updates.push({
          id_harga: tr.getAttribute('data-id'),
          merek: tr.getAttribute('data-merek'),
          gramasi: Number(tr.getAttribute('data-gram')),
          harga_pasaran_resmi: Number(tr.querySelector('.p-pas').value) || 0,
          harga_buyback_resmi: Number(tr.querySelector('.p-bbr').value) || 0,
          harga_buyback_gv: Number(tr.querySelector('.p-bbg').value) || 0,
          harga_jual_gv: Number(tr.querySelector('.p-jgv').value) || 0
        });
      });
      const res = await w.GVApi.api('savePrices', { rows: updates });
      w.GVApp.toast(res.message || 'Harga disimpan.', res.success ? 'success' : 'error');
      if (res.success) w.GVApp.refreshCurrent(true);
    });
  }

  // ==========================================================================
  // W-10: PIPELINE PELUANG & KUNCI HARGA (1 LAYAR PENUH + MODAL DETAIL)
  // ==========================================================================
  function openLeadDetailModal(activeLead, partners) {
    if (!activeLead) return;
    const esc = w.GVApi.escHtml;
    const waDisplay = normWa0(activeLead.no_wa);
    const wa62 = waDisplay.replace(/^0/, '62');

    w.GVApp.openModal('Detail & Kunci Harga — ' + activeLead.kode_lead, ''
      + '<div class="stack-md">'
      + '  <div class="row-between" style="padding-bottom:8px;border-bottom:1px solid var(--outline)">'
      + '    <div><strong>' + esc(activeLead.nama_penjual) + '</strong> · <span class="mono text-xs">' + esc(waDisplay) + '</span>'
      + '    <div class="text-xs muted">' + esc(activeLead.merek) + ' ' + esc(activeLead.gramasi) + ' g × ' + esc(activeLead.jumlah_keping || 1) + ' · ' + esc(activeLead.kota_area) + '</div>'
      + '    <div class="text-xs muted">Kelengkapan: ' + esc(activeLead.kelengkapan || '-') + '</div></div>'
      + statusPill(activeLead.status)
      + '  </div>'
      + ((activeLead.foto_emas_url || activeLead.foto_sertifikat_url)
          ? '<div class="grid-2-always">'
            + (activeLead.foto_emas_url ? '<a href="' + esc(activeLead.foto_emas_url) + '" target="_blank" rel="noopener"><img src="' + esc(activeLead.foto_emas_url) + '" alt="Foto Emas" style="height:86px;width:100%;object-fit:cover;border-radius:8px;border:1px solid var(--outline)" /></a>' : '')
            + (activeLead.foto_sertifikat_url ? '<a href="' + esc(activeLead.foto_sertifikat_url) + '" target="_blank" rel="noopener"><img src="' + esc(activeLead.foto_sertifikat_url) + '" alt="Sertifikat" style="height:86px;width:100%;object-fit:cover;border-radius:8px;border:1px solid var(--outline)" /></a>' : '')
            + '</div>'
          : '')
      + '  <form id="lock-price-form" class="sand-box stack-sm">'
      + '    <div class="grid-2-always">'
      + '      <div class="field"><label class="label">Status Pipeline</label><select id="lp-status" class="select select-sm">'
      + ['Baru', 'Nego', 'Terkunci', 'Proses_COD', 'Selesai', 'Batal'].map(function (st) {
          return '<option value="' + st + '"' + (activeLead.status === st ? ' selected' : '') + '>' + st.replace('_', ' ') + '</option>';
        }).join('')
      + '      </select></div>'
      + '      <div class="field"><label class="label">Harga Terkunci (Rp)</label><input id="lp-harga" type="number" class="input input-sm tabular" value="' + (activeLead.harga_terkunci || activeLead.estimasi_awal || 0) + '" /></div>'
      + '    </div>'
      + '    <div class="grid-2-always">'
      + '      <div class="field"><label class="label">Batas Jam Berlaku</label><input id="lp-batas" type="text" class="input input-sm" value="' + esc(activeLead.batas_waktu_kunci || 'Hari ini · 17:00 WIB') + '" /></div>'
      + '      <div class="field"><label class="label">Skema Deal</label><select id="lp-skema" class="select select-sm"><option value="beli_putus"' + (activeLead.skema_deal !== 'wakalah_makelar' ? ' selected' : '') + '>Beli-Putus (Modal Sendiri)</option><option value="wakalah_makelar"' + (activeLead.skema_deal === 'wakalah_makelar' ? ' selected' : '') + '>Makelar / Akad Wakalah</option></select></div>'
      + '    </div>'
      + '    <div class="field"><label class="label">Bandar / Toko Tujuan (CRM)</label><select id="lp-bandar" class="select select-sm"><option value="">-- Simpan Stok Sendiri / Pilih Bandar --</option>'
      + partners.map(function (p) { return '<option value="' + esc(p.id_mitra) + '"' + (activeLead.id_bandar_tujuan === p.id_mitra ? ' selected' : '') + '>' + esc(p.nama_mitra) + ' (' + esc(p.kota_area) + ' · Sikap ' + esc(p.sikap) + ')</option>'; }).join('')
      + '    </select></div>'
      + '    <button type="submit" class="btn btn-navy btn-full btn-sm">Simpan &amp; Update Status</button>'
      + '  </form>'
      + '  <div class="stack-sm">'
      + '    <button id="btn-copy-bandar" type="button" class="btn btn-outline-gold btn-full btn-sm">' + w.icon('copy', 14) + '<span>Salin Info Lempar ke Bandar (Tanpa Kontak)</span></button>'
      + '    <div class="grid-2-always">'
      + '      <a href="https://wa.me/' + esc(wa62) + '?text=' + encodeURIComponent('Assalamu\'alaikum ' + activeLead.nama_penjual + ', saya Admin GoldVest menindaklanjuti pengajuan buyback ' + activeLead.kode_lead + ' (' + activeLead.merek + ' ' + activeLead.gramasi + 'g).') + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline-green btn-sm btn-full">' + w.icon('message-circle', 14) + '<span>Chat WA Penjual</span></a>'
      + '      <button id="btn-goto-cod" type="button" class="btn btn-gold btn-sm btn-full">Checklist COD &amp; PDF →</button>'
      + '    </div>'
      + '  </div>'
      + '</div>');

    document.getElementById('lock-price-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const res = await w.GVApi.api('updateLead', {
        kode_lead: activeLead.kode_lead,
        status: document.getElementById('lp-status').value,
        harga_terkunci: Number(document.getElementById('lp-harga').value) || 0,
        batas_waktu_kunci: document.getElementById('lp-batas').value.trim(),
        skema_deal: document.getElementById('lp-skema').value,
        id_bandar_tujuan: document.getElementById('lp-bandar').value
      });
      w.GVApp.toast(res.message || 'Status diperbarui.', res.success ? 'success' : 'error');
      if (res.success) { w.GVApp.closeModal(); w.GVApp.refreshCurrent(true); }
    });

    document.getElementById('btn-copy-bandar').addEventListener('click', function () {
      const text = 'INFO BARANG READY LEMPAR (GOLDVEST)\n'
        + '• Merek: ' + activeLead.merek + ' ' + activeLead.gramasi + ' g × ' + (activeLead.jumlah_keping || 1) + ' keping\n'
        + '• Kelengkapan: ' + (activeLead.kelengkapan || 'Lengkap') + '\n'
        + '• Area COD: ' + activeLead.kota_area + '\n'
        + '• Status: Harga terkunci, siap COD hari ini. Mohon info harga ambil tertinggi.';
      navigator.clipboard.writeText(text).then(function () {
        w.GVApp.toast('Info lempar ke bandar disalin (tanpa nomor/nama pemilik)!', 'success');
      });
    });

    document.getElementById('btn-goto-cod').addEventListener('click', function () {
      AdminState.codLeadCode = activeLead.kode_lead;
      w.GVApp.closeModal();
      location.hash = '#/admin/cod';
    });
  }

  function renderPipeline(container, data) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const leads = Array.isArray(data) ? data : getCached('leads', []);
    const partners = getCached('partners', []);

    const cols = [
      { key: 'Baru', label: 'Baru', cls: '' },
      { key: 'Nego', label: 'Nego', cls: 'st-nego' },
      { key: 'Terkunci', label: 'Terkunci', cls: 'st-terkunci' },
      { key: 'Proses_COD', label: 'Proses COD', cls: 'st-cod' },
      { key: 'Selesai', label: 'Selesai', cls: 'st-selesai' }
    ];

    container.innerHTML = ''
      + '<div class="stack-md">'
      + '  <div class="row-between">'
      + '    <div class="row-gap">'
      + '      <button type="button" class="btn btn-sm ' + (AdminState.pipelineView === 'kanban' ? 'btn-navy' : 'btn-ghost') + '" data-pview="kanban">Kanban</button>'
      + '      <button type="button" class="btn btn-sm ' + (AdminState.pipelineView === 'table' ? 'btn-navy' : 'btn-ghost') + '" data-pview="table">Tabel</button>'
      + '      <span class="text-xs muted">Klik kartu mana saja untuk mengunci harga &amp; aksi</span>'
      + '    </div>'
      + '    <button id="btn-add-lead" type="button" class="btn btn-gold btn-sm">' + w.icon('plus', 15) + '<span>Tambah Peluang Manual</span></button>'
      + '  </div>'
      + (AdminState.pipelineView === 'kanban'
          ? '<div class="kanban-wrap">' + cols.map(function (c) {
              const items = leads.filter(function (l) { return l.status === c.key; });
              return '<div class="kanban-col ' + c.cls + '">'
                + '<div class="row-between"><strong class="text-sm">' + c.label + '</strong><span class="badge badge-neutral tabular">' + items.length + '</span></div>'
                + (items.length ? items.map(function (l) {
                    return '<article class="kanban-card" data-sel-lead="' + esc(l.kode_lead) + '">'
                      + '<div class="row-between"><span class="mono text-xs" style="font-weight:700;color:var(--primary)">' + esc(l.kode_lead.slice(-7)) + '</span>' + (l.batas_waktu_kunci ? '<span class="badge badge-navy text-xs">' + esc(l.batas_waktu_kunci.slice(-9)) + '</span>' : '') + '</div>'
                      + '<div style="font-weight:700;margin-top:4px;font-size:13px">' + esc(l.merek) + ' · ' + esc(l.gramasi) + ' g</div>'
                      + '<div class="text-xs muted">' + esc(l.nama_penjual) + ' · ' + esc(l.kota_area) + '</div>'
                      + '<div class="tabular text-sm" style="font-weight:800;margin-top:6px;color:var(--primary)">' + fmt(l.harga_terkunci || l.estimasi_awal) + '</div>'
                      + '</article>';
                  }).join('') : '<p class="text-xs muted text-center" style="margin:24px 0">Kosong</p>')
                + '</div>';
            }).join('') + '</div>'
          : '<div class="table-wrap"><table><thead><tr><th>Kode</th><th>Penjual</th><th>Emas</th><th>Nominal</th><th>Status</th></tr></thead><tbody>'
            + leads.map(function (l) {
                return '<tr data-sel-lead="' + esc(l.kode_lead) + '" style="cursor:pointer"><td class="mono text-xs"><strong>' + esc(l.kode_lead) + '</strong></td><td>' + esc(l.nama_penjual) + '<div class="text-xs muted">' + esc(l.kota_area) + '</div></td><td>' + esc(l.merek) + ' ' + esc(l.gramasi) + 'g</td><td class="tabular"><strong>' + fmt(l.harga_terkunci || l.estimasi_awal) + '</strong></td><td>' + statusPill(l.status) + '</td></tr>';
              }).join('')
            + '</tbody></table></div>')
      + '</div>';

    container.querySelectorAll('[data-pview]').forEach(function (b) {
      b.addEventListener('click', function () {
        AdminState.pipelineView = b.getAttribute('data-pview');
        renderPipeline(container, leads);
      });
    });
    container.querySelectorAll('[data-sel-lead]').forEach(function (el) {
      el.addEventListener('click', function () {
        const kode = el.getAttribute('data-sel-lead');
        AdminState.selectedLeadCode = kode;
        const found = leads.find(function (l) { return l.kode_lead === kode; });
        openLeadDetailModal(found, partners);
      });
    });
    container.querySelector('#btn-add-lead').addEventListener('click', openAddLeadModal);
  }

  function openAddLeadModal() {
    const esc = w.GVApi.escHtml;
    w.GVApp.openModal('Tambah Peluang Buyback Manual', ''
      + '<form id="manual-lead-form" class="stack-sm">'
      + '  <div class="grid-2" style="gap:10px">'
      + '    <div class="field"><label class="label">Nama Penjual *</label><input id="ml-nama" class="input input-sm" required /></div>'
      + '    <div class="field"><label class="label">No WA *</label><input id="ml-wa" class="input input-sm tabular" required placeholder="08..." /></div>'
      + '  </div>'
      + '  <div class="grid-3" style="gap:10px">'
      + '    <div class="field"><label class="label">Merek</label><select id="ml-merek" class="select select-sm">' + w.GVApi.BRANDS.map(function (b) { return '<option>' + esc(b) + '</option>'; }).join('') + '</select></div>'
      + '    <div class="field"><label class="label">Gramasi (g)</label><input id="ml-gram" type="number" step="0.5" value="25" class="input input-sm tabular" required /></div>'
      + '    <div class="field"><label class="label">Keping</label><input id="ml-kpg" type="number" value="1" class="input input-sm tabular" required /></div>'
      + '  </div>'
      + '  <div class="field"><label class="label">Area COD</label><input id="ml-area" class="input input-sm" value="Kota Bekasi" required /></div>'
      + '  <div class="field"><label class="label">Estimasi / Harga Diminta (Rp)</label><input id="ml-est" type="number" value="58750000" class="input input-sm tabular" /></div>'
      + '  <button type="submit" class="btn btn-gold btn-full">Simpan Peluang</button>'
      + '</form>');
    document.getElementById('manual-lead-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const res = await w.GVApi.api('createLeadAdmin', {
        nama: document.getElementById('ml-nama').value.trim(),
        no_wa: document.getElementById('ml-wa').value.trim(),
        merek: document.getElementById('ml-merek').value,
        gramasi: Number(document.getElementById('ml-gram').value),
        jumlah_keping: Number(document.getElementById('ml-kpg').value),
        kota_area: document.getElementById('ml-area').value.trim(),
        estimasi_awal: Number(document.getElementById('ml-est').value) || 0,
        status: 'Nego'
      });
      w.GVApp.toast(res.message, res.success ? 'success' : 'error');
      if (res.success) { w.GVApp.closeModal(); w.GVApp.refreshCurrent(true); }
    });
  }

  // ==========================================================================
  // W-11: CHECKLIST PROTOKOL COD, KALKULATOR DEAL 3 MODE & GENERATOR PDF/QR
  // ==========================================================================
  function renderCodDeal(container) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const leads = getCached('leads', []);
    const partners = getCached('partners', []);
    const activeLead = leads.find(function (l) { return l.kode_lead === AdminState.codLeadCode; }) || leads[0] || null;
    if (activeLead) AdminState.codLeadCode = activeLead.kode_lead;

    let chk = {};
    try { chk = activeLead && activeLead.checklist_cod_json ? JSON.parse(activeLead.checklist_cod_json) : {}; } catch (e) {}
    const totalChecked = Object.keys(chk).filter(function (k) { return !!chk[k]; }).length;
    const baseVal = activeLead ? (Number(activeLead.harga_terkunci) || Number(activeLead.estimasi_awal) || 58750000) : 58750000;

    let buktiB64 = '';
    let fotoCodB64 = '';

    container.innerHTML = ''
      + '<div class="stack-md">'
      + '  <div class="row-between">'
      + '    <div class="row-gap">'
      + '      <label class="label" for="cod-lead-sel">Pilih Transaksi:</label>'
      + '      <select id="cod-lead-sel" class="select select-sm" style="width:280px">'
      + (leads.length ? leads.map(function (l) { return '<option value="' + esc(l.kode_lead) + '"' + (activeLead && l.kode_lead === activeLead.kode_lead ? ' selected' : '') + '>' + esc(l.kode_lead) + ' — ' + esc(l.merek) + ' ' + esc(l.gramasi) + 'g (' + esc(l.nama_penjual) + ')</option>'; }).join('') : '<option value="">Transaksi Baru Langsung</option>')
      + '      </select>'
      + '    </div>'
      + '    <span id="cod-prog-badge" class="badge badge-info tabular">' + totalChecked + ' / 12 Checklist COD Selesai</span>'
      + '  </div>'
      + '  <div class="grid-split-52">'
      // LEFT: CHECKLIST 12 POIN + UPLOAD BUKTI
      + '    <section class="stack-md">'
      + '      <article class="card-admin stack-sm">'
      + '        <h2 class="h3-title">Protokol COD Aman — Sebelum Bertemu (6 Poin)</h2>'
      + COD_BEFORE.map(function (p) {
          const on = !!chk[p[0]];
          return '<label class="chk-row' + (on ? ' checked' : '') + '"><input type="checkbox" class="cod-chk" data-ck="' + p[0] + '"' + (on ? ' checked' : '') + ' /><span>' + p[1] + '</span></label>';
        }).join('')
      + '      </article>'
      + '      <article class="card-admin stack-sm">'
      + '        <h2 class="h3-title">Saat &amp; Sesudah Bertemu (6 Poin · Yadan bi Yadin)</h2>'
      + COD_DURING.map(function (p) {
          const on = !!chk[p[0]];
          return '<label class="chk-row' + (on ? ' checked' : '') + '"><input type="checkbox" class="cod-chk" data-ck="' + p[0] + '"' + (on ? ' checked' : '') + ' /><span>' + p[1] + '</span></label>';
        }).join('')
      + '        <div class="grid-2" style="gap:10px;margin-top:8px">'
      + '          <label class="dropzone" for="cod-up-bukti">' + w.icon('file-check', 20) + '<strong class="text-xs">Foto / Upload Bukti Transfer</strong><input id="cod-up-bukti" type="file" accept="image/*" capture="environment" class="sr-only" /></label>'
      + '          <label class="dropzone" for="cod-up-foto">' + w.icon('camera', 20) + '<strong class="text-xs">Buka Kamera Dokumentasi COD</strong><input id="cod-up-foto" type="file" accept="image/*" capture="environment" class="sr-only" /></label>'
      + '        </div>'
      + '      </article>'
      + '    </section>'
      // RIGHT: DEAL CALCULATOR + PDF GENERATOR
      + '    <section class="stack-md">'
      + '      <article class="card-admin stack-md">'
      + '        <h2 class="h3-title">Kalkulator Deal</h2>'
      + '        <div class="seg-tabs" id="deal-mode-tabs">'
      + '          <button type="button" class="seg-tab' + (AdminState.dealMode === 'beli_putus' ? ' active' : '') + '" data-dmode="beli_putus">Beli-Putus</button>'
      + '          <button type="button" class="seg-tab' + (AdminState.dealMode === 'wakalah' ? ' active' : '') + '" data-dmode="wakalah">Wakalah Fee</button>'
      + '          <button type="button" class="seg-tab' + (AdminState.dealMode === 'split50' ? ' active' : '') + '" data-dmode="split50">Bagi Hasil 50:50</button>'
      + '        </div>'
      + '        <div id="dc-stok-opt" class="stack-sm' + (AdminState.dealMode === 'beli_putus' ? '' : ' hidden') + '">'
      + '          <label class="chk-row" style="padding:8px 12px;background:var(--accent-soft);border-color:rgba(207,168,74,0.45)">'
      + '            <input id="dc-belum-jual" type="checkbox" />'
      + '            <span class="text-sm"><strong>Barang baru dibeli &amp; belum dijual</strong> (simpan sebagai Stok Aktif)</span>'
      + '          </label>'
      + '          <label id="dc-auto-kat-wrap" class="chk-row hidden" style="padding:7px 12px">'
      + '            <input id="dc-auto-kat" type="checkbox" checked />'
      + '            <span class="text-xs">Otomatis masukkan ke Katalog Stok Ready (Publik)</span>'
      + '          </label>'
      + '        </div>'
      + '        <div class="grid-2" style="gap:10px">'
      + '          <div class="field"><label class="label">Harga Beli / Nilai Deal (Rp)</label><input id="dc-beli" type="number" class="input input-sm tabular" value="' + baseVal + '" /></div>'
      + '          <div class="field" id="dc-jual-wrap"><label class="label" id="dc-jual-lbl">Harga Lepas / Jual (Rp)</label><input id="dc-jual" type="number" class="input input-sm tabular" value="' + Math.round(baseVal * 1.035) + '" /></div>'
      + '          <div class="field hidden" id="dc-f1-wrap"><label class="label">Fee Pemilik (1%–2.5%)</label><input id="dc-f1" type="number" step="0.1" class="input input-sm tabular" value="1.5" /></div>'
      + '          <div class="field hidden" id="dc-f2-wrap"><label class="label">Fee Pembeli (1%–2.5%)</label><input id="dc-f2" type="number" step="0.1" class="input input-sm tabular" value="1.5" /></div>'
      + '          <div class="field"><label class="label">Biaya Operasional (Rp)</label><input id="dc-ops" type="number" class="input input-sm tabular" value="0" /></div>'
      + '        </div>'
      + '        <div class="sand-box stack-sm">'
      + '          <div class="row-between"><span id="dc-profit-lbl" class="text-sm muted">Estimasi Telur Emas (Profit Bersih)</span><strong id="dc-profit" class="h2-title tabular" style="color:var(--success-fg)">Rp0</strong></div>'
      + '          <div id="dc-split-chips" class="row-gap"></div>'
      + '        </div>'
      + '      </article>'
      + '      <article class="card-admin stack-md">'
      + '        <h2 class="h3-title">Generator Dokumen PDF &amp; QR Verifikasi</h2>'
      + '        <form id="complete-deal-form" class="stack-sm">'
      + '          <div class="field"><label class="label">Jenis Dokumen PDF</label><select id="pdf-jenis" class="select select-sm"><option value="Tanda Terima Serah Terima Emas">Tanda Terima Serah Terima Emas Fisik</option><option value="Surat Akad Wakalah">Surat Akad Wakalah bil Ujrah</option></select></div>'
      + '          <div class="grid-2" style="gap:10px">'
      + '            <div class="field"><label class="label">Nomor Seri Emas *</label><input id="pdf-seri" class="input input-sm mono" required placeholder="SN-ANT-894201" /></div>'
      + '            <div class="field"><label class="label">Metode Bayar</label><select id="pdf-bayar" class="select select-sm"><option value="Setor_Tunai_ATM">Setor Tunai ATM</option><option value="Transfer_Mutasi_Valid">Transfer Mutasi Valid</option></select></div>'
      + '          </div>'
      + '          <div class="grid-2" style="gap:10px">'
      + '            <div class="field"><label class="label">Pihak Penjual</label><input id="pdf-penjual" class="input input-sm" value="' + esc(activeLead ? activeLead.nama_penjual : '') + '" required /></div>'
      + '            <div class="field"><label class="label">Pihak Pembeli / Bandar</label><input id="pdf-pembeli" class="input input-sm" value="' + esc((partners[0] && partners[0].nama_mitra) || 'GoldVest') + '" required /></div>'
      + '          </div>'
      + '          <button id="btn-finish-pdf" type="submit" class="btn btn-gold btn-lg btn-full">' + w.icon('file-check', 18) + '<span>Selesaikan Transaksi &amp; Generate PDF</span></button>'
      + '        </form>'
      + '        <div id="pdf-result-box"></div>'
      + '      </article>'
      + '    </section>'
      + '  </div>'
      + '</div>';

    let lastCalc = { profit: 0, fee1: 0, fee2: 0, bagi: 0, belumJual: false };

    function recalcDeal() {
      const m = AdminState.dealMode;
      const stokCb = container.querySelector('#dc-belum-jual');
      const isBelumJual = m === 'beli_putus' && stokCb && stokCb.checked;
      container.querySelector('#dc-stok-opt').classList.toggle('hidden', m !== 'beli_putus');
      container.querySelector('#dc-auto-kat-wrap').classList.toggle('hidden', !isBelumJual);
      container.querySelector('#dc-jual-wrap').classList.toggle('hidden', m === 'wakalah');
      container.querySelector('#dc-f1-wrap').classList.toggle('hidden', m !== 'wakalah');
      container.querySelector('#dc-f2-wrap').classList.toggle('hidden', m !== 'wakalah');
      container.querySelector('#dc-jual-lbl').textContent = isBelumJual ? 'Target Harga Jual Katalog (Rp)' : 'Harga Lepas / Jual (Rp)';

      const beli = Number(container.querySelector('#dc-beli').value) || 0;
      const jual = Number(container.querySelector('#dc-jual').value) || 0;
      const ops = Number(container.querySelector('#dc-ops').value) || 0;
      let profit = 0, fee1 = 0, fee2 = 0, bagi = 0;

      if (isBelumJual) {
        lastCalc = { profit: 0, fee1: 0, fee2: 0, bagi: 0, belumJual: true };
        container.querySelector('#dc-profit-lbl').textContent = 'Total Modal Keluar (Stok Aktif)';
        container.querySelector('#dc-profit').textContent = fmt(beli + ops);
        container.querySelector('#dc-profit').style.color = 'var(--primary)';
        container.querySelector('#dc-split-chips').innerHTML = ''
          + '<span class="badge badge-warning">Status: Stok Aktif (Belum Terjual)</span>'
          + '<span class="text-xs muted">Profit &amp; alokasi 60/25/15 otomatis dihitung saat Anda klik <strong>Edit</strong> di Buku BPJS setelah barang laku.</span>';
        return;
      }

      if (m === 'wakalah') {
        fee1 = Math.round(beli * ((Number(container.querySelector('#dc-f1').value) || 0) / 100));
        fee2 = Math.round(beli * ((Number(container.querySelector('#dc-f2').value) || 0) / 100));
        profit = Math.max(0, fee1 + fee2 - ops);
      } else if (m === 'split50') {
        const gross = Math.max(0, jual - beli - ops);
        bagi = Math.round(gross * 0.5);
        profit = gross - bagi;
      } else {
        profit = Math.max(0, jual - beli - ops);
      }
      lastCalc = { profit: profit, fee1: fee1, fee2: fee2, bagi: bagi, belumJual: false };
      container.querySelector('#dc-profit-lbl').textContent = 'Estimasi Telur Emas (Profit Bersih)';
      container.querySelector('#dc-profit').textContent = fmt(profit);
      container.querySelector('#dc-profit').style.color = 'var(--success-fg)';
      container.querySelector('#dc-split-chips').innerHTML = ''
        + '<span class="badge badge-navy tabular">60% BPJS: ' + fmt(profit * 0.6) + '</span>'
        + '<span class="badge badge-gold tabular">25% Tabung: ' + fmt(profit * 0.25) + '</span>'
        + '<span class="badge badge-success tabular">15% Nikmat: ' + fmt(profit * 0.15) + '</span>';
    }
    recalcDeal();

    container.querySelector('#dc-belum-jual').addEventListener('change', recalcDeal);
    container.querySelector('#cod-lead-sel').addEventListener('change', function (e) {
      AdminState.codLeadCode = e.target.value;
      renderCodDeal(container);
    });
    container.querySelector('#deal-mode-tabs').addEventListener('click', function (e) {
      const b = e.target.closest('[data-dmode]');
      if (!b) return;
      AdminState.dealMode = b.getAttribute('data-dmode');
      container.querySelectorAll('#deal-mode-tabs .seg-tab').forEach(function (t) {
        t.classList.toggle('active', t.getAttribute('data-dmode') === AdminState.dealMode);
      });
      recalcDeal();
    });
    ['#dc-beli', '#dc-jual', '#dc-f1', '#dc-f2', '#dc-ops'].forEach(function (sel) {
      container.querySelector(sel).addEventListener('input', recalcDeal);
    });

    // Optimistic COD checklist save
    container.querySelectorAll('.cod-chk').forEach(function (cb) {
      cb.addEventListener('change', async function () {
        const k = cb.getAttribute('data-ck');
        chk[k] = cb.checked;
        cb.closest('.chk-row').classList.toggle('checked', cb.checked);
        const cnt = Object.keys(chk).filter(function (x) { return !!chk[x]; }).length;
        container.querySelector('#cod-prog-badge').textContent = cnt + ' / 12 Checklist COD Selesai';
        if (activeLead) {
          activeLead.checklist_cod_json = JSON.stringify(chk);
          w.GVApi.api('updateLead', { kode_lead: activeLead.kode_lead, checklist_cod_json: chk });
        }
      });
    });

    container.querySelector('#cod-up-bukti').addEventListener('change', async function (e) {
      const f = e.target.files[0]; if (!f) return;
      buktiB64 = await w.GVApi.compressImage(f);
      w.GVApp.toast('Bukti transfer siap dilampirkan.', 'success');
    });
    container.querySelector('#cod-up-foto').addEventListener('change', async function (e) {
      const f = e.target.files[0]; if (!f) return;
      fotoCodB64 = await w.GVApi.compressImage(f);
      w.GVApp.toast('Foto COD siap dilampirkan.', 'success');
    });

    container.querySelector('#complete-deal-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = container.querySelector('#btn-finish-pdf');
      btn.disabled = true; btn.textContent = 'Mencatat ke Buku BPJS & membuat PDF...';
      const skemaMap = { beli_putus: lastCalc.belumJual ? 'Beli_Putus_Stok' : 'Beli_Putus', wakalah: 'Wakalah_Fee_2_Sisi', split50: 'Bagi_Hasil_Makelar' };

      const res = await w.GVApi.api('completeDealAndPdf', {
        kode_lead_atau_order: activeLead ? activeLead.kode_lead : '',
        skema: skemaMap[AdminState.dealMode],
        merek: activeLead ? activeLead.merek : 'Antam',
        gramasi_total: activeLead ? (Number(activeLead.gramasi) * Number(activeLead.jumlah_keping || 1)) : 25,
        no_seri_emas: container.querySelector('#pdf-seri').value.trim(),
        pihak_penjual: container.querySelector('#pdf-penjual').value.trim(),
        pihak_pembeli_atau_bandar: lastCalc.belumJual ? 'Stok Pribadi GoldVest' : container.querySelector('#pdf-pembeli').value.trim(),
        harga_beli_atau_nilai_transaksi: Number(container.querySelector('#dc-beli').value) || 0,
        harga_jual: lastCalc.belumJual ? 0 : (Number(container.querySelector('#dc-jual').value) || 0),
        harga_jual_target: Number(container.querySelector('#dc-jual').value) || 0,
        masuk_katalog: lastCalc.belumJual && container.querySelector('#dc-auto-kat').checked,
        fee_penjual: lastCalc.fee1, fee_pembeli: lastCalc.fee2, bagi_hasil_rekan: lastCalc.bagi,
        biaya_operasional: Number(container.querySelector('#dc-ops').value) || 0,
        profit_bersih_telur_emas: lastCalc.profit,
        metode_bayar: container.querySelector('#pdf-bayar').value,
        doc_jenis: container.querySelector('#pdf-jenis').value,
        checklist_cod_json: chk,
        bukti_transfer_b64: buktiB64, foto_cod_b64: fotoCodB64
      });

      btn.disabled = false;
      btn.innerHTML = w.icon('file-check', 18) + '<span>Selesaikan Transaksi &amp; Generate PDF</span>';

      if (res && res.success) {
        w.GVApp.toast(res.message, 'success');
        const r = res.data;
        container.querySelector('#pdf-result-box').innerHTML = ''
          + '<div class="gold-callout stack-sm">'
          + '  <strong>Transaksi Tercatat: ' + esc(r.kode_transaksi) + '</strong>'
          + '  <div class="text-sm">Kode Verifikasi QR: <span class="mono"><strong>' + esc(r.doc_hash_verifikasi) + '</strong></span></div>'
          + '  <div class="row-gap">'
          + (r.doc_pdf_url ? '<a href="' + esc(r.doc_pdf_url) + '" target="_blank" rel="noopener" class="btn btn-navy btn-sm">Buka / Unduh PDF</a>' : '')
          + '    <a href="#/lacak?qr=' + encodeURIComponent(r.doc_hash_verifikasi) + '" class="btn btn-outline btn-sm">Lihat Halaman Verifikasi QR</a>'
          + '  </div>'
          + '</div>';
      } else {
        w.GVApp.toast((res && res.message) || 'Gagal menyelesaikan transaksi.', 'error');
      }
    });
  }

  // ==========================================================================
  // W-12: KATALOG STOK & ORDER PEMBELI
  // ==========================================================================
  function renderCatalogAdmin(container, data) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const stok = Array.isArray(data) ? data : getCached('catalog', []);
    const orders = getCached('orders', []);

    container.innerHTML = ''
      + '<div class="stack-md">'
      + '  <div class="row-between">'
      + '    <div class="line-tabs">'
      + '      <button type="button" class="line-tab' + (AdminState.catalogTab === 'stok' ? ' active' : '') + '" data-ctab="stok">Katalog Stok (' + stok.length + ')</button>'
      + '      <button type="button" class="line-tab' + (AdminState.catalogTab === 'order' ? ' active' : '') + '" data-ctab="order">Order Pembeli Masuk <span class="badge badge-gold">' + orders.length + '</span></button>'
      + '    </div>'
      + '    <button id="btn-add-stok" type="button" class="btn btn-gold btn-sm">' + w.icon('plus', 15) + '<span>Tambah Stok Baru</span></button>'
      + '  </div>'
      + (AdminState.catalogTab === 'stok'
          ? '<div class="table-wrap"><table><thead><tr><th>Item &amp; Tahun</th><th>Sumber</th><th class="text-right">Modal</th><th class="text-right">Harga Publik</th><th>Status</th><th class="text-center">Publik</th><th class="text-right">Aksi</th></tr></thead><tbody class="tabular">'
            + stok.map(function (c) {
                const pub = String(c.tampil_publik).toUpperCase() === 'TRUE';
                return '<tr>'
                  + '<td><strong>' + esc(c.merek) + ' ' + esc(c.gramasi) + ' g</strong><div class="text-xs muted">' + esc(c.tahun_seri || '-') + ' · ' + esc(c.lokasi_area || '') + '</div></td>'
                  + '<td><span class="badge ' + (c.sumber_stok === 'Pribadi' ? 'badge-navy' : 'badge-gold-soft') + '">' + esc(c.sumber_stok) + '</span></td>'
                  + '<td class="text-right muted">' + fmt(c.harga_modal_atau_bandar) + '</td>'
                  + '<td class="text-right"><strong>' + fmt(c.harga_jual_publik) + '</strong></td>'
                  + '<td>' + statusPill(c.status) + '</td>'
                  + '<td class="text-center"><button type="button" class="switch' + (pub ? ' on' : '') + '" data-toggle-pub="' + esc(c.id_stok) + '" aria-label="Toggle tampil publik"><span class="switch-knob"></span></button></td>'
                  + '<td class="text-right"><button type="button" class="btn btn-danger btn-sm" data-del-stok="' + esc(c.id_stok) + '">' + w.icon('trash', 14) + '</button></td>'
                  + '</tr>';
              }).join('')
            + '</tbody></table></div>'
          : '<div class="table-wrap"><table><thead><tr><th>Kode</th><th>Pembeli</th><th>Item</th><th class="text-right">Harga</th><th>Jadwal COD</th><th>Status</th></tr></thead><tbody>'
            + orders.map(function (o) {
                return '<tr><td class="mono text-xs"><strong>' + esc(o.kode_order) + '</strong></td><td>' + esc(o.nama_pembeli) + '<div class="text-xs muted">' + esc(o.no_wa) + '</div></td><td>' + esc(o.merek) + ' ' + esc(o.gramasi) + ' g</td><td class="text-right tabular"><strong>' + fmt(o.harga_deal) + '</strong></td><td class="text-xs">' + esc(o.lokasi_cod) + ' · ' + esc(o.jadwal_cod || '-') + '</td><td><select class="select select-sm ord-st-sel" data-ord-kode="' + esc(o.kode_order) + '">'
                  + ['Baru', 'Konfirmasi', 'Proses_COD', 'Selesai', 'Batal'].map(function (s) { return '<option value="' + s + '"' + (o.status === s ? ' selected' : '') + '>' + s.replace('_', ' ') + '</option>'; }).join('')
                  + '</select></td></tr>';
              }).join('')
            + '</tbody></table></div>')
      + '</div>';

    container.querySelectorAll('[data-ctab]').forEach(function (b) {
      b.addEventListener('click', function () {
        AdminState.catalogTab = b.getAttribute('data-ctab');
        renderCatalogAdmin(container, stok);
      });
    });
    container.querySelector('#btn-add-stok').addEventListener('click', openAddStockModal);

    // Optimistic toggle tampil publik
    container.querySelectorAll('[data-toggle-pub]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const id = btn.getAttribute('data-toggle-pub');
        const item = stok.find(function (x) { return x.id_stok === id; });
        if (!item) return;
        const nextVal = String(item.tampil_publik).toUpperCase() !== 'TRUE';
        item.tampil_publik = nextVal ? 'TRUE' : 'FALSE';
        btn.classList.toggle('on', nextVal);
        const res = await w.GVApi.api('saveCatalogItem', item);
        if (!res.success) {
          item.tampil_publik = nextVal ? 'FALSE' : 'TRUE';
          btn.classList.toggle('on', !nextVal);
          w.GVApp.toast('Gagal mengubah visibilitas.', 'error');
        }
      });
    });

    container.querySelectorAll('[data-del-stok]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!confirm('Hapus stok ini dari katalog?')) return;
        const res = await w.GVApi.api('deleteCatalogItem', { id_stok: btn.getAttribute('data-del-stok') });
        w.GVApp.toast(res.message, res.success ? 'success' : 'error');
        if (res.success) w.GVApp.refreshCurrent(true);
      });
    });

    container.querySelectorAll('.ord-st-sel').forEach(function (sel) {
      sel.addEventListener('change', async function () {
        const res = await w.GVApi.api('updateOrderStatus', { kode_order: sel.getAttribute('data-ord-kode'), status: sel.value });
        w.GVApp.toast(res.message, res.success ? 'success' : 'error');
      });
    });
  }

  function openAddStockModal() {
    const esc = w.GVApi.escHtml;
    let fotoB64 = '';
    w.GVApp.openModal('Tambah Stok Katalog Baru', ''
      + '<form id="add-stok-form" class="stack-sm">'
      + '  <div class="grid-2" style="gap:10px">'
      + '    <div class="field"><label class="label">Merek</label><select id="st-merek" class="select select-sm">' + w.GVApi.BRANDS.map(function (b) { return '<option>' + esc(b) + '</option>'; }).join('') + '</select></div>'
      + '    <div class="field"><label class="label">Gramasi (g)</label><input id="st-gram" type="number" step="0.5" value="10" class="input input-sm tabular" required /></div>'
      + '  </div>'
      + '  <div class="grid-2" style="gap:10px">'
      + '    <div class="field"><label class="label">Sumber Stok</label><select id="st-sumber" class="select select-sm"><option value="Pribadi">Pribadi</option><option value="Jaringan_Toko">Jaringan Toko / Bandar</option></select></div>'
      + '    <div class="field"><label class="label">Area COD</label><input id="st-area" class="input input-sm" value="Kota Bekasi" required /></div>'
      + '  </div>'
      + '  <div class="grid-2" style="gap:10px">'
      + '    <div class="field"><label class="label">Harga Modal / Bandar (Rp)</label><input id="st-modal" type="number" value="23500000" class="input input-sm tabular" required /></div>'
      + '    <div class="field"><label class="label">Harga Jual Publik (Rp)</label><input id="st-jual" type="number" value="24200000" class="input input-sm tabular" required /></div>'
      + '  </div>'
      + '  <div class="field"><label class="label">Tahun / Kemasan</label><input id="st-tahun" class="input input-sm" value="2025 CertiEye" /></div>'
      + '  <div class="photo-slot">'
      + '    <strong class="text-xs">Foto Produk (Opsional)</strong>'
      + '    <img id="st-foto-prev" alt="Pratinjau produk" class="dropzone-preview hidden" />'
      + '    <div class="photo-actions">'
      + '      <label class="btn btn-navy btn-sm" for="st-foto-cam">' + w.icon('camera', 14) + '<span>Kamera</span><input id="st-foto-cam" type="file" accept="image/*" capture="environment" class="sr-only" /></label>'
      + '      <label class="btn btn-outline btn-sm" for="st-foto">' + w.icon('upload', 14) + '<span>Galeri</span><input id="st-foto" type="file" accept="image/*" class="sr-only" /></label>'
      + '    </div>'
      + '  </div>'
      + '  <button type="submit" class="btn btn-gold btn-full">Simpan Stok</button>'
      + '</form>');

    async function handleStokFoto(e) {
      if (!e.target.files[0]) return;
      fotoB64 = await w.GVApi.compressImage(e.target.files[0]);
      const prev = document.getElementById('st-foto-prev');
      if (prev) { prev.src = fotoB64; prev.classList.remove('hidden'); }
    }
    document.getElementById('st-foto').addEventListener('change', handleStokFoto);
    document.getElementById('st-foto-cam').addEventListener('change', handleStokFoto);
    document.getElementById('add-stok-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const res = await w.GVApi.api('saveCatalogItem', {
        merek: document.getElementById('st-merek').value,
        gramasi: Number(document.getElementById('st-gram').value),
        sumber_stok: document.getElementById('st-sumber').value,
        lokasi_area: document.getElementById('st-area').value.trim(),
        harga_modal_atau_bandar: Number(document.getElementById('st-modal').value),
        harga_jual_publik: Number(document.getElementById('st-jual').value),
        tahun_seri: document.getElementById('st-tahun').value.trim(),
        foto_b64: fotoB64, status: 'Ready', tampil_publik: true
      });
      w.GVApp.toast(res.message, res.success ? 'success' : 'error');
      if (res.success) { w.GVApp.closeModal(); w.GVApp.refreshCurrent(true); }
    });
  }

  // ==========================================================================
  // W-13: DIREKTORI TOKO EMAS, BANDAR & MAKELAR (CRM)
  // ==========================================================================
  function renderPartners(container, data) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const list = Array.isArray(data) ? data : getCached('partners', []);
    const best = list.slice().sort(function (a, b) {
      return (Number(b.harga_beli_referensi_5g) || 0) - (Number(a.harga_beli_referensi_5g) || 0);
    })[0];

    container.innerHTML = ''
      + '<div class="stack-md">'
      + '  <div class="row-between">'
      + '    <span class="muted text-sm">Digitalisasi Lembar Survei Toko Emas &amp; Jaringan Bandar Jakarta–Bekasi.</span>'
      + '    <button id="btn-add-partner" type="button" class="btn btn-gold btn-sm">' + w.icon('plus', 15) + '<span>Tambah Mitra / Hasil Survei</span></button>'
      + '  </div>'
      + (best ? '<div class="gold-callout row-gap"><span style="color:var(--accent)">' + w.icon('star', 18) + '</span><span>Rekomendasi Pelemparan Tertinggi (5g): <strong>' + esc(best.nama_mitra) + ' (' + esc(best.kota_area) + ')</strong> — Beli <strong class="tabular">' + fmt(best.harga_beli_referensi_5g) + '</strong> · Sikap ' + esc(best.sikap) + '</span></div>' : '')
      + '  <div class="table-wrap"><table><thead><tr><th>Mitra &amp; Lokasi</th><th>Kontak</th><th class="text-right">Beli 5g</th><th class="text-right">Jual 5g</th><th>Komisi</th><th>Sikap</th><th class="text-right">Aksi</th></tr></thead><tbody class="tabular">'
      + list.map(function (p) {
          const skCls = p.sikap === 'R' ? 'badge-success' : (p.sikap === 'T' ? 'badge-error' : 'badge-neutral');
          const wa62 = String(p.no_wa || '').replace(/^0/, '62');
          return '<tr>'
            + '<td><strong>' + esc(p.nama_mitra) + '</strong><div class="text-xs muted">' + esc(p.kategori.replace('_', ' ')) + ' · ' + esc(p.kota_area) + (p.pin_gmaps_url ? ' · <a href="' + esc(p.pin_gmaps_url) + '" target="_blank" rel="noopener" style="text-decoration:underline;color:var(--primary)">Pin Maps</a>' : '') + '</div></td>'
            + '<td>' + esc(p.nama_kontak) + '<div class="text-xs muted">' + esc(p.no_wa) + '</div></td>'
            + '<td class="text-right"><strong>' + fmt(p.harga_beli_referensi_5g) + '</strong></td>'
            + '<td class="text-right muted">' + fmt(p.harga_jual_referensi_5g) + '</td>'
            + '<td class="text-xs">' + esc(p.sistem_komisi || '-') + '</td>'
            + '<td><span class="badge ' + skCls + '">Sikap ' + esc(p.sikap) + '</span></td>'
            + '<td class="text-right"><div class="row-gap" style="justify-content:flex-end">'
            + '  <a href="https://wa.me/' + wa62 + '?text=' + encodeURIComponent('Halo ' + p.nama_kontak + ', saya dari GoldVest. Saya ada suplai emas batangan fisik di bawah harga pasaran, mohon info harga ambil hari ini.') + '" target="_blank" rel="noopener" class="btn btn-outline-green btn-sm">' + w.icon('message-circle', 14) + '</a>'
            + '  <button type="button" class="btn btn-danger btn-sm" data-del-mitra="' + esc(p.id_mitra) + '">' + w.icon('trash', 14) + '</button>'
            + '</div></td>'
            + '</tr>';
        }).join('')
      + '  </tbody></table></div>'
      + '</div>';

    container.querySelector('#btn-add-partner').addEventListener('click', openAddPartnerModal);
    container.querySelectorAll('[data-del-mitra]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!confirm('Hapus mitra ini?')) return;
        const res = await w.GVApi.api('deletePartner', { id_mitra: btn.getAttribute('data-del-mitra') });
        w.GVApp.toast(res.message, res.success ? 'success' : 'error');
        if (res.success) w.GVApp.refreshCurrent(true);
      });
    });
  }

  function openAddPartnerModal() {
    w.GVApp.openModal('Tambah Mitra Toko Emas / Bandar', ''
      + '<form id="add-partner-form" class="stack-sm">'
      + '  <div class="grid-2" style="gap:10px">'
      + '    <div class="field"><label class="label">Nama Mitra *</label><input id="pt-nama" class="input input-sm" required placeholder="Toko Emas Rekanan" /></div>'
      + '    <div class="field"><label class="label">Kategori</label><select id="pt-kat" class="select select-sm"><option value="Toko_Emas">Toko Emas</option><option value="Bandar">Bandar</option><option value="Rekan_Makelar">Rekan Makelar</option></select></div>'
      + '  </div>'
      + '  <div class="grid-2" style="gap:10px">'
      + '    <div class="field"><label class="label">Nama Kontak</label><input id="pt-kontak" class="input input-sm" placeholder="Koh / Pak / Ibu..." /></div>'
      + '    <div class="field"><label class="label">No WhatsApp</label><input id="pt-wa" class="input input-sm tabular" placeholder="08..." /></div>'
      + '  </div>'
      + '  <div class="grid-2" style="gap:10px">'
      + '    <div class="field"><label class="label">Area</label><input id="pt-area" class="input input-sm" value="Kota Bekasi" /></div>'
      + '    <div class="field"><label class="label">Sikap (R/N/T)</label><select id="pt-sikap" class="select select-sm"><option value="R">R — Ramah / Terbuka</option><option value="N">N — Netral</option><option value="T">T — Tertutup</option></select></div>'
      + '  </div>'
      + '  <div class="grid-2" style="gap:10px">'
      + '    <div class="field"><label class="label">Harga Beli 5g (Rp)</label><input id="pt-b5" type="number" value="12000000" class="input input-sm tabular" /></div>'
      + '    <div class="field"><label class="label">Harga Jual 5g (Rp)</label><input id="pt-j5" type="number" value="12350000" class="input input-sm tabular" /></div>'
      + '  </div>'
      + '  <div class="field"><label class="label">Link Pin Google Maps</label><input id="pt-maps" class="input input-sm" placeholder="https://maps.google.com/..." /></div>'
      + '  <div class="field"><label class="label">Sistem Komisi &amp; Catatan</label><input id="pt-komisi" class="input input-sm" placeholder="Selisih / Fee 1.5% / Bagi Hasil 50:50" /></div>'
      + '  <button type="submit" class="btn btn-gold btn-full">Simpan Mitra</button>'
      + '</form>');
    document.getElementById('add-partner-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const res = await w.GVApi.api('savePartner', {
        nama_mitra: document.getElementById('pt-nama').value.trim(),
        kategori: document.getElementById('pt-kat').value,
        nama_kontak: document.getElementById('pt-kontak').value.trim(),
        no_wa: document.getElementById('pt-wa').value.trim(),
        kota_area: document.getElementById('pt-area').value.trim(),
        sikap: document.getElementById('pt-sikap').value,
        harga_beli_referensi_5g: Number(document.getElementById('pt-b5').value) || 0,
        harga_jual_referensi_5g: Number(document.getElementById('pt-j5').value) || 0,
        pin_gmaps_url: document.getElementById('pt-maps').value.trim(),
        sistem_komisi: document.getElementById('pt-komisi').value.trim()
      });
      w.GVApp.toast(res.message, res.success ? 'success' : 'error');
      if (res.success) { w.GVApp.closeModal(); w.GVApp.refreshCurrent(true); }
    });
  }

  // ==========================================================================
  // W-14A: BUKU BESAR BPJS & PAJAK (DENGAN EDIT & DELETE HISTORI)
  // ==========================================================================
  function openEditLedgerModal(rec) {
    const esc = w.GVApi.escHtml;
    w.GVApp.openModal('Edit Transaksi — ' + rec.kode_transaksi, ''
      + '<form id="edit-ledger-form" class="stack-sm">'
      + '  <div class="grid-2-always">'
      + '    <div class="field"><label class="label">Skema Transaksi</label><select id="el-skema" class="select select-sm">'
      + [['Beli_Putus', 'Beli-Putus (Terjual)'], ['Beli_Putus_Stok', 'Beli-Putus (Stok Aktif)'], ['Wakalah_Fee_2_Sisi', 'Wakalah Fee'], ['Bagi_Hasil_Makelar', 'Bagi Hasil 50:50']].map(function (o) {
          return '<option value="' + o[0] + '"' + (rec.skema === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('')
      + '    </select></div>'
      + '    <div class="field"><label class="label">No. Seri Emas</label><input id="el-seri" class="input input-sm mono" value="' + esc(rec.no_seri_emas || '') + '" /></div>'
      + '  </div>'
      + '  <div class="grid-2-always">'
      + '    <div class="field"><label class="label">Merek</label><input id="el-merek" class="input input-sm" value="' + esc(rec.merek || '') + '" /></div>'
      + '    <div class="field"><label class="label">Gramasi Total (g)</label><input id="el-gram" type="number" step="0.05" class="input input-sm tabular" value="' + (Number(rec.gramasi_total) || 0) + '" /></div>'
      + '  </div>'
      + '  <div class="grid-2-always">'
      + '    <div class="field"><label class="label">Pihak Penjual</label><input id="el-penjual" class="input input-sm" value="' + esc(rec.pihak_penjual || '') + '" /></div>'
      + '    <div class="field"><label class="label">Pihak Pembeli / Bandar</label><input id="el-pembeli" class="input input-sm" value="' + esc(rec.pihak_pembeli_atau_bandar || '') + '" /></div>'
      + '  </div>'
      + '  <div class="grid-2-always">'
      + '    <div class="field"><label class="label">Harga Beli / Modal (Rp)</label><input id="el-beli" type="number" class="input input-sm tabular" value="' + (Number(rec.harga_beli_atau_nilai_transaksi) || 0) + '" /></div>'
      + '    <div class="field"><label class="label">Harga Jual (Rp)</label><input id="el-jual" type="number" class="input input-sm tabular" value="' + (Number(rec.harga_jual) || 0) + '" /></div>'
      + '  </div>'
      + '  <div class="field"><label class="label">Biaya Operasional (Rp)</label><input id="el-ops" type="number" class="input input-sm tabular" value="' + (Number(rec.biaya_operasional) || 0) + '" /></div>'
      + '  <p class="text-xs muted" style="margin:0">Tips: Jika barang sebelumnya <em>Stok Aktif</em> lalu kini laku terjual, cukup isi <strong>Harga Jual</strong> — profit bersih (Telur Emas) &amp; alokasi 60/25/15 otomatis dihitung ulang.</p>'
      + '  <button type="submit" class="btn btn-gold btn-full">Simpan Perubahan</button>'
      + '</form>');

    document.getElementById('edit-ledger-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const res = await w.GVApi.api('updateLedgerItem', {
        kode_transaksi: rec.kode_transaksi,
        skema: document.getElementById('el-skema').value,
        no_seri_emas: document.getElementById('el-seri').value.trim(),
        merek: document.getElementById('el-merek').value.trim(),
        gramasi_total: Number(document.getElementById('el-gram').value) || 0,
        pihak_penjual: document.getElementById('el-penjual').value.trim(),
        pihak_pembeli_atau_bandar: document.getElementById('el-pembeli').value.trim(),
        harga_beli_atau_nilai_transaksi: Number(document.getElementById('el-beli').value) || 0,
        harga_jual: Number(document.getElementById('el-jual').value) || 0,
        biaya_operasional: Number(document.getElementById('el-ops').value) || 0
      });
      w.GVApp.toast(res.message || 'Transaksi diperbarui.', res.success ? 'success' : 'error');
      if (res.success) { w.GVApp.closeModal(); w.GVApp.refreshCurrent(true); }
    });
  }

  function renderLedgerAdmin(container) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const ledger = getCached('ledger', []);

    let sumPutar = 0, sumGram = 0, sumProf = 0, sumBpjs = 0, sumTab = 0, sumNik = 0;
    ledger.forEach(function (r) {
      sumPutar += Number(r.harga_jual) || Number(r.harga_beli_atau_nilai_transaksi) || 0;
      sumGram += Number(r.gramasi_total) || 0;
      sumProf += Number(r.profit_bersih_telur_emas) || 0;
      sumBpjs += Number(r.alokasi_cadangan_bpjs) || 0;
      sumTab += Number(r.alokasi_tabung_emas) || 0;
      sumNik += Number(r.alokasi_dinikmati) || 0;
    });

    container.innerHTML = '<div class="stack-md">'
      + '<div class="row-between"><span class="muted text-sm">Catatan transaksi lengkap untuk kontrol 4C &amp; arsip pelaporan pajak.</span><button id="btn-export-csv" type="button" class="btn btn-navy btn-sm">' + w.icon('download', 15) + '<span>Ekspor CSV / Excel Pajak</span></button></div>'
      + '<div class="grid-6 tabular">'
      + '  <div class="card-admin" style="padding:14px"><span class="text-xs muted">Total Putaran</span><div><strong>' + fmt(sumPutar) + '</strong></div></div>'
      + '  <div class="card-admin" style="padding:14px"><span class="text-xs muted">Total Gramasi</span><div><strong>' + sumGram + ' g</strong></div></div>'
      + '  <div class="card-admin" style="padding:14px;background:var(--accent-soft);border-color:var(--accent)"><span class="text-xs">Telur Emas</span><div><strong>' + fmt(sumProf) + '</strong></div></div>'
      + '  <div class="card-admin" style="padding:14px"><span class="text-xs muted">Cadangan 60%</span><div><strong>' + fmt(sumBpjs) + '</strong></div></div>'
      + '  <div class="card-admin" style="padding:14px"><span class="text-xs muted">Tabung 25%</span><div><strong>' + fmt(sumTab) + '</strong></div></div>'
      + '  <div class="card-admin" style="padding:14px"><span class="text-xs muted">Dinikmati 15%</span><div style="color:var(--success-fg)"><strong>' + fmt(sumNik) + '</strong></div></div>'
      + '</div>'
      + '<div class="table-wrap"><table><thead><tr><th>Kode &amp; Tanggal</th><th>Skema &amp; Item</th><th>No. Seri</th><th class="text-right">Beli / Jual</th><th class="text-right">Telur Emas</th><th class="text-right">Dokumen &amp; Aksi</th></tr></thead><tbody class="tabular">'
      + (ledger.length ? ledger.map(function (r) {
          const isStok = r.skema === 'Beli_Putus_Stok';
          return '<tr>'
            + '<td><strong class="mono text-xs">' + esc(r.kode_transaksi) + '</strong><div class="text-xs muted">' + esc(String(r.tanggal_selesai || '').slice(0, 10)) + '</div></td>'
            + '<td>' + (isStok ? '<span class="badge badge-warning">Stok Aktif</span> ' : esc(String(r.skema || '').replace(/_/g, ' ')) + ' · ') + '<strong>' + esc(r.merek) + ' ' + esc(r.gramasi_total) + ' g</strong></td>'
            + '<td class="mono text-xs">' + esc(r.no_seri_emas || '-') + '</td>'
            + '<td class="text-right text-xs"><div>Beli: ' + fmt(r.harga_beli_atau_nilai_transaksi) + '</div><div class="muted">' + (isStok ? 'Belum terjual' : ('Jual: ' + fmt(r.harga_jual))) + '</div></td>'
            + '<td class="text-right" style="color:' + (isStok ? 'var(--muted)' : 'var(--success-fg)') + '"><strong>' + (isStok ? 'Stok' : fmt(r.profit_bersih_telur_emas)) + '</strong></td>'
            + '<td class="text-right"><div class="row-gap" style="justify-content:flex-end">'
            + (r.doc_pdf_url ? '<a href="' + esc(r.doc_pdf_url) + '" target="_blank" rel="noopener" class="badge badge-navy">PDF</a>' : '')
            + '<a href="#/lacak?qr=' + encodeURIComponent(r.doc_hash_verifikasi || '') + '" class="badge badge-success">QR →</a>'
            + '<button type="button" class="btn btn-ghost btn-sm" data-edit-trx="' + esc(r.kode_transaksi) + '" title="Edit Transaksi">' + w.icon('edit', 14) + '</button>'
            + '<button type="button" class="btn btn-danger btn-sm" data-del-trx="' + esc(r.kode_transaksi) + '" title="Hapus Transaksi">' + w.icon('trash', 14) + '</button>'
            + '</div></td></tr>';
        }).join('') : '<tr><td colspan="6" class="text-center muted" style="padding:24px">Belum ada transaksi tercatat di Buku BPJS.</td></tr>')
      + '</tbody></table></div></div>';

    container.querySelector('#btn-export-csv').addEventListener('click', function () {
      w.GVApi.exportCsv(
        'GoldVest-Laporan-BPJS-Pajak-' + new Date().toISOString().slice(0, 10) + '.csv',
        ['Kode Transaksi', 'Tanggal', 'Skema', 'Merek', 'Gramasi', 'No Seri', 'Penjual', 'Pembeli/Bandar', 'Harga Beli', 'Harga Jual', 'Profit Bersih (Telur Emas)', 'Cadangan BPJS', 'Tabung Emas', 'Dinikmati', 'Metode Bayar', 'Kode QR'],
        ledger.map(function (r) {
          return [r.kode_transaksi, r.tanggal_selesai, r.skema, r.merek, r.gramasi_total, r.no_seri_emas, r.pihak_penjual, r.pihak_pembeli_atau_bandar, r.harga_beli_atau_nilai_transaksi, r.harga_jual, r.profit_bersih_telur_emas, r.alokasi_cadangan_bpjs, r.alokasi_tabung_emas, r.alokasi_dinikmati, r.metode_bayar, r.doc_hash_verifikasi];
        })
      );
      w.GVApp.toast('File CSV arsip pajak berhasil diunduh.', 'success');
    });

    container.querySelectorAll('[data-edit-trx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const rec = ledger.find(function (x) { return x.kode_transaksi === btn.getAttribute('data-edit-trx'); });
        if (rec) openEditLedgerModal(rec);
      });
    });

    container.querySelectorAll('[data-del-trx]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const kode = btn.getAttribute('data-del-trx');
        if (!confirm('Hapus permanen transaksi ' + kode + ' dari Buku BPJS?')) return;
        const res = await w.GVApi.api('deleteLedgerItem', { kode_transaksi: kode });
        w.GVApp.toast(res.message || 'Transaksi dihapus.', res.success ? 'success' : 'error');
        if (res.success) w.GVApp.refreshCurrent(true);
      });
    });
  }

  // ==========================================================================
  // W-14B: MENU PENGATURAN TERPISAH (PENGATURAN & KEAMANAN + KELOLA TESTIMONI)
  // ==========================================================================
  function renderSettingsAdmin(container) {
    const esc = w.GVApi.escHtml;
    const testis = getCached('testimonials', []);
    const setWrap = getCached('settings', { settings: {}, adminUser: '' });
    const s = setWrap.settings || {};
    const cfg = w.GOLDVEST_CONFIG || {};
    if (!AdminState.settingsTab) AdminState.settingsTab = 'settings';
    const waVal = normWa0(s.WA_ADMIN || cfg.DEFAULT_WA_ADMIN || '08561254689');

    container.innerHTML = ''
      + '<div class="stack-md">'
      + '  <div class="line-tabs">'
      + '    <button type="button" class="line-tab' + (AdminState.settingsTab === 'settings' ? ' active' : '') + '" data-stab="settings">Pengaturan, Notifikasi &amp; Keamanan</button>'
      + '    <button type="button" class="line-tab' + (AdminState.settingsTab === 'testi' ? ' active' : '') + '" data-stab="testi">Kelola Testimoni</button>'
      + '  </div>'
      + '  <div id="settings-tab-content"></div>'
      + '</div>';

    const slot = container.querySelector('#settings-tab-content');

    if (AdminState.settingsTab === 'testi') {
      slot.innerHTML = '<div class="stack-md">'
        + '<div class="row-between"><span class="muted text-sm">Kurasi testimoni klien terverifikasi (nama inisial demi privasi).</span><button id="btn-add-testi" type="button" class="btn btn-gold btn-sm">+ Tambah Testimoni</button></div>'
        + '<div class="table-wrap"><table><thead><tr><th>Klien &amp; Area</th><th>Transaksi</th><th>Kutipan</th><th class="text-center">Publik</th></tr></thead><tbody>'
        + testis.map(function (t) {
            const on = String(t.tampil_publik).toUpperCase() === 'TRUE';
            return '<tr><td><strong>' + esc(t.nama_inisial) + '</strong><div class="text-xs muted">' + esc(t.area) + '</div></td><td>' + esc(t.jenis_transaksi) + ' ' + esc(t.gramasi_ringkas) + '</td><td class="text-sm muted">' + esc(t.kutipan) + '</td><td class="text-center"><button type="button" class="switch' + (on ? ' on' : '') + '" data-ttog="' + esc(t.id_testi) + '"><span class="switch-knob"></span></button></td></tr>';
          }).join('')
        + '</tbody></table></div></div>';

      slot.querySelector('#btn-add-testi').addEventListener('click', function () {
        w.GVApp.openModal('Tambah Testimoni Klien', ''
          + '<form id="add-testi-form" class="stack-sm">'
          + '  <div class="grid-2" style="gap:10px"><div class="field"><label class="label">Nama Inisial</label><input id="ts-nama" class="input input-sm" required placeholder="Bpk. A · Jakarta" /></div><div class="field"><label class="label">Area</label><input id="ts-area" class="input input-sm" value="Jakarta Selatan" /></div></div>'
          + '  <div class="grid-2" style="gap:10px"><div class="field"><label class="label">Jenis</label><select id="ts-jenis" class="select select-sm"><option>Buyback</option><option>Pembelian</option><option>Akad Wakalah</option></select></div><div class="field"><label class="label">Gramasi Ringkas</label><input id="ts-gram" class="input input-sm" value="25 g" /></div></div>'
          + '  <div class="field"><label class="label">Kutipan Testimoni *</label><textarea id="ts-kutip" class="textarea" required></textarea></div>'
          + '  <button type="submit" class="btn btn-gold btn-full">Simpan Testimoni</button>'
          + '</form>');
        document.getElementById('add-testi-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          const res = await w.GVApi.api('saveTestimonial', {
            nama_inisial: document.getElementById('ts-nama').value.trim(),
            area: document.getElementById('ts-area').value.trim(),
            jenis_transaksi: document.getElementById('ts-jenis').value,
            gramasi_ringkas: document.getElementById('ts-gram').value.trim(),
            kutipan: document.getElementById('ts-kutip').value.trim(),
            rating: 5, tampil_publik: true
          });
          w.GVApp.toast(res.message, res.success ? 'success' : 'error');
          if (res.success) { w.GVApp.closeModal(); w.GVApp.refreshCurrent(true); }
        });
      });

      slot.querySelectorAll('[data-ttog]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const item = testis.find(function (x) { return x.id_testi === btn.getAttribute('data-ttog'); });
          if (!item) return;
          const nv = String(item.tampil_publik).toUpperCase() !== 'TRUE';
          item.tampil_publik = nv ? 'TRUE' : 'FALSE';
          btn.classList.toggle('on', nv);
          await w.GVApi.api('saveTestimonial', item);
        });
      });
    } else {
      slot.innerHTML = '<div class="grid-2">'
        // Profil Bisnis, Rasio 4C & Notifikasi Email
        + '<form id="set-general-form" class="card-admin stack-sm">'
        + '  <h2 class="h3-title">Profil Bisnis, Rasio 4C &amp; Notifikasi</h2>'
        + '  <div class="grid-2" style="gap:10px">'
        + '    <div class="field"><label class="label">Nomor WA Admin (awalan 0)</label><input id="sg-wa" type="tel" class="input input-sm tabular" value="' + esc(waVal) + '" placeholder="08561254689" /></div>'
        + '    <div class="field"><label class="label">Email Notifikasi Admin</label><input id="sg-email" type="email" class="input input-sm" value="' + esc(s.EMAIL_ADMIN || '') + '" /></div>'
        + '  </div>'
        + '  <div class="grid-2" style="gap:10px">'
        + '    <div class="field"><label class="label">Domain Publik (QR Verifikasi)</label><input id="sg-url" class="input input-sm" value="' + esc(s.APP_URL || cfg.DOMAIN || 'https://goldvest.web.id') + '" /></div>'
        + '    <div class="field"><label class="label">Area Layanan COD</label><input id="sg-area" class="input input-sm" value="' + esc(s.AREA_LAYANAN || 'Jakarta & Sekitarnya') + '" /></div>'
        + '  </div>'
        + '  <div class="grid-3" style="gap:10px">'
        + '    <div class="field"><label class="label">BPJS (%)</label><input id="sg-p1" type="number" class="input input-sm tabular" value="' + esc(s.ALOKASI_BPJS_PCT || '60') + '" /></div>'
        + '    <div class="field"><label class="label">Tabung (%)</label><input id="sg-p2" type="number" class="input input-sm tabular" value="' + esc(s.ALOKASI_TABUNG_PCT || '25') + '" /></div>'
        + '    <div class="field"><label class="label">Nikmat (%)</label><input id="sg-p3" type="number" class="input input-sm tabular" value="' + esc(s.ALOKASI_NIKMAT_PCT || '15') + '" /></div>'
        + '  </div>'
        + '  <div class="field"><label class="label">Notifikasi Email Otomatis</label><select id="sg-nem" class="select select-sm"><option value="YA"' + (s.NOTIF_EMAIL_AKTIF !== 'TIDAK' ? ' selected' : '') + '>AKTIF</option><option value="TIDAK"' + (s.NOTIF_EMAIL_AKTIF === 'TIDAK' ? ' selected' : '') + '>NONAKTIF</option></select></div>'
        + '  <div class="row-gap"><button type="submit" class="btn btn-navy btn-sm">Simpan Pengaturan</button><button id="btn-test-notif" type="button" class="btn btn-outline btn-sm">Tes Kirim Email</button></div>'
        + '</form>'
        // Rotasi Sandi Admin
        + '<form id="change-pass-form" class="card-admin stack-sm">'
        + '  <h2 class="h3-title">Keamanan &amp; Rotasi Sandi Admin</h2>'
        + '  <p class="text-xs muted" style="margin:0">Gunakan minimal 10 karakter kombinasi huruf dan angka. Mengubah sandi otomatis mencabut sesi login lama di perangkat lain.</p>'
        + '  <div class="field"><label class="label">Sandi Saat Ini</label><input id="cp-old" type="password" autocomplete="current-password" class="input input-sm" required /></div>'
        + '  <div class="field"><label class="label">Sandi Baru (min. 10 karakter)</label><input id="cp-new" type="password" autocomplete="new-password" class="input input-sm" required /></div>'
        + '  <button type="submit" class="btn btn-outline btn-sm">Perbarui Sandi &amp; Cabut Sesi Lama</button>'
        + '</form>'
        + '</div>';

      slot.querySelector('#set-general-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        const waFixed = normWa0(slot.querySelector('#sg-wa').value.trim());
        slot.querySelector('#sg-wa').value = waFixed;
        const res = await w.GVApi.api('saveSettings', {
          WA_ADMIN: waFixed,
          EMAIL_ADMIN: slot.querySelector('#sg-email').value.trim(),
          APP_URL: slot.querySelector('#sg-url').value.trim(),
          AREA_LAYANAN: slot.querySelector('#sg-area').value.trim(),
          ALOKASI_BPJS_PCT: slot.querySelector('#sg-p1').value,
          ALOKASI_TABUNG_PCT: slot.querySelector('#sg-p2').value,
          ALOKASI_NIKMAT_PCT: slot.querySelector('#sg-p3').value,
          NOTIF_WA_AKTIF: 'TIDAK',
          NOTIF_TELEGRAM_AKTIF: 'TIDAK',
          NOTIF_EMAIL_AKTIF: slot.querySelector('#sg-nem').value
        });
        w.GVApp.toast(res.success ? 'Pengaturan tersimpan (WA: ' + waFixed + ').' : res.message, res.success ? 'success' : 'error');
        if (res.success) w.GVApp.refreshCurrent(true);
      });

      slot.querySelector('#btn-test-notif').addEventListener('click', async function () {
        const res = await w.GVApi.api('testNotif', {});
        w.GVApp.toast(res.message || 'Uji notifikasi diproses.', res.success ? 'success' : 'error');
      });

      slot.querySelector('#change-pass-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        const res = await w.GVApi.api('auth.changePass', {
          oldPassword: slot.querySelector('#cp-old').value,
          newPassword: slot.querySelector('#cp-new').value
        });
        w.GVApp.toast(res.message, res.success ? 'success' : 'error');
        if (res.success && res.data && res.data.token) {
          w.GVApi.Auth.setSession(res.data.token, w.GVApi.Auth.getUser());
          slot.querySelector('#change-pass-form').reset();
        }
      });
    }

    container.querySelectorAll('[data-stab]').forEach(function (b) {
      b.addEventListener('click', function () {
        AdminState.settingsTab = b.getAttribute('data-stab');
        renderSettingsAdmin(container);
      });
    });
  }

  w.GVAdmin = {
    renderLogin: renderLogin,
    renderDashboard: renderDashboard,
    renderPricesAdmin: renderPricesAdmin,
    renderPipeline: renderPipeline,
    renderCodDeal: renderCodDeal,
    renderCatalogAdmin: renderCatalogAdmin,
    renderPartners: renderPartners,
    renderLedgerAdmin: renderLedgerAdmin,
    renderSettingsAdmin: renderSettingsAdmin
  };
})(window);

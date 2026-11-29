/**
 * ============================================================================
 * GOLDVEST — HALAMAN PUBLIK (W-01 s.d. W-06, TANPA LOGIN, 0ms INSTANT)
 * ============================================================================
 */
(function (w) {
  'use strict';

  const AREAS = [
    'Jakarta Selatan (Tebet, Kemang, Pondok Indah)',
    'Jakarta Pusat (Thamrin, Menteng, Cikini, Senayan)',
    'Jakarta Timur (Rawamangun, Duren Sawit, Cibubur)',
    'Jakarta Barat & Jakarta Utara',
    'Kota Bekasi (Summarecon, Galaxy, Bekasi Barat/Selatan)',
    'Kabupaten Bekasi (Tambun, Cikarang, Harapan Indah)'
  ];

  // State kalkulator yang persisten saat pindah halaman
  const OTHER_BRAND_KEY = '__LAINNYA__';
  const CalcState = {
    merek: 'Antam',
    merekLainnya: '',
    gramasi: 10,
    keping: 1,
    kota: 'Jakarta Selatan',
    kecamatan: 'Tebet',
    kelurahan: 'Tebet Barat',
    kelurahanLain: '',
    kelengkapan: { 'Sertifikat': true, 'Kemasan Utuh': true, 'Nota Pembelian': false },
    fotoEmasB64: '',
    fotoSertifB64: ''
  };

  function renderCascadeAreaHtml(prefix, st) {
    const esc = w.GVApi.escHtml;
    const W = w.GVWilayah;
    const kotaList = W ? W.getKotaList() : ['Jakarta Selatan'];
    if (!st.kota || kotaList.indexOf(st.kota) === -1) st.kota = kotaList[0] || '';
    const kecList = W ? W.getKecamatanList(st.kota) : [];
    if (!st.kecamatan || kecList.indexOf(st.kecamatan) === -1) st.kecamatan = kecList[0] || '';
    const kelList = W ? W.getKelurahanList(st.kota, st.kecamatan) : [];
    const isKelOther = st.kelurahan === '__LAIN__';
    if (!isKelOther && (!st.kelurahan || kelList.indexOf(st.kelurahan) === -1)) st.kelurahan = kelList[0] || '';

    return ''
      + '<div class="field">'
      + '  <span class="label">Area COD (Kota · Kecamatan · Kelurahan) *</span>'
      + '  <div class="area-cascade">'
      + '    <select id="' + prefix + '-kota" class="select select-sm" aria-label="Pilih Kota atau Kabupaten">'
      + kotaList.map(function (k) { return '<option value="' + esc(k) + '"' + (k === st.kota ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('')
      + '    </select>'
      + '    <select id="' + prefix + '-kec" class="select select-sm" aria-label="Pilih Kecamatan">'
      + kecList.map(function (kc) { return '<option value="' + esc(kc) + '"' + (kc === st.kecamatan ? ' selected' : '') + '>' + esc(kc) + '</option>'; }).join('')
      + '    </select>'
      + '    <select id="' + prefix + '-kel" class="select select-sm" aria-label="Pilih Kelurahan">'
      + kelList.map(function (kl) { return '<option value="' + esc(kl) + '"' + (kl === st.kelurahan ? ' selected' : '') + '>' + esc(kl) + '</option>'; }).join('')
      + '      <option value="__LAIN__"' + (isKelOther ? ' selected' : '') + '>Lainnya (ketik manual)</option>'
      + '    </select>'
      + '  </div>'
      + '  <input id="' + prefix + '-kel-lain" type="text" class="input input-sm' + (isKelOther ? '' : ' hidden') + '" style="margin-top:6px" placeholder="Ketik nama kelurahan / desa..." value="' + esc(st.kelurahanLain || '') + '" />'
      + '</div>';
  }

  function bindCascadeArea(root, prefix, st) {
    const W = w.GVWilayah;
    const elKota = root.querySelector('#' + prefix + '-kota');
    const elKec = root.querySelector('#' + prefix + '-kec');
    const elKel = root.querySelector('#' + prefix + '-kel');
    const elKelLain = root.querySelector('#' + prefix + '-kel-lain');
    if (!elKota || !elKec || !elKel || !W) return;

    function fillSelect(sel, list, addOther) {
      sel.innerHTML = list.map(function (x) {
        return '<option value="' + w.GVApi.escHtml(x) + '">' + w.GVApi.escHtml(x) + '</option>';
      }).join('') + (addOther ? '<option value="__LAIN__">Lainnya (ketik manual)</option>' : '');
    }

    elKota.addEventListener('change', function () {
      st.kota = elKota.value;
      const kecs = W.getKecamatanList(st.kota);
      st.kecamatan = kecs[0] || '';
      fillSelect(elKec, kecs, false);
      const kels = W.getKelurahanList(st.kota, st.kecamatan);
      st.kelurahan = kels[0] || '';
      fillSelect(elKel, kels, true);
      if (elKelLain) elKelLain.classList.add('hidden');
    });

    elKec.addEventListener('change', function () {
      st.kecamatan = elKec.value;
      const kels = W.getKelurahanList(st.kota, st.kecamatan);
      st.kelurahan = kels[0] || '';
      fillSelect(elKel, kels, true);
      if (elKelLain) elKelLain.classList.add('hidden');
    });

    elKel.addEventListener('change', function () {
      st.kelurahan = elKel.value;
      if (elKelLain) elKelLain.classList.toggle('hidden', st.kelurahan !== '__LAIN__');
    });

    if (elKelLain) {
      elKelLain.addEventListener('input', function () { st.kelurahanLain = elKelLain.value; });
    }
  }

  function resolveCascadeArea(st) {
    const kel = st.kelurahan === '__LAIN__' ? (st.kelurahanLain || '').trim() : st.kelurahan;
    return w.GVWilayah ? w.GVWilayah.formatArea(st.kota, st.kecamatan, kel) : [kel, st.kecamatan, st.kota].filter(Boolean).join(', ');
  }

  function cleanSyncLabel(raw) {
    return String(raw || 'Hari ini').replace(/\s*\([^)]*\)\s*/g, '').trim() || 'Hari ini';
  }

  function getPublicData() {
    const cached = w.GVApi.Store.get('pub_bundle', null);
    if (cached && cached.data) return cached.data;
    const cfg = w.GOLDVEST_CONFIG || {};
    return {
      settings: {
        BRAND_NAMA: cfg.BRAND_NAME || 'GoldVest',
        WA_ADMIN: cfg.DEFAULT_WA_ADMIN || '08561254689',
        AREA_LAYANAN: cfg.AREA_LAYANAN || 'Jakarta & Sekitarnya',
        PRICE_LAST_SYNC: 'Hari ini',
        DISCLAIMER_HARGA: 'Perkiraan harian, harga final disepakati sebelum bertemu.'
      },
      brands: w.GVApi.BRANDS,
      weights: w.GVApi.WEIGHTS,
      prices: w.GVApi.buildSeedPrices(),
      catalog: [],
      testimonials: []
    };
  }

  function findPriceRow(prices, merek, gramasi) {
    const exact = prices.find(function (p) {
      return p.merek === merek && Number(p.gramasi) === Number(gramasi);
    });
    if (exact) return exact;
    const per1g = prices.find(function (p) { return p.merek === merek && Number(p.gramasi) === 1; }) || prices[0];
    if (!per1g) return { buybackResmi: 2340000 * gramasi, buybackGv: 2350000 * gramasi, bonusGv: 10000 * gramasi, pasaranResmi: 2495000 * gramasi };
    return {
      buybackResmi: Math.round((per1g.buybackResmi || per1g.harga_buyback_resmi || 2340000) * gramasi),
      buybackGv: Math.round((per1g.buybackGv || per1g.harga_buyback_gv || 2350000) * gramasi),
      bonusGv: Math.round((per1g.bonusGv || per1g.bonus_buyback_gv || 10000) * gramasi),
      pasaranResmi: Math.round((per1g.pasaranResmi || per1g.harga_pasaran_resmi || 2495000) * gramasi)
    };
  }

  // ==========================================================================
  // W-01 & W-02: HOME — KALKULATOR 10 DETIK + FORM KUNCI HARGA (MINIMALIS)
  // ==========================================================================
  function getOfficialWeightsForBrand(prices, merek) {
    const avail = (prices || []).filter(function (p) { return p.merek === merek; })
      .map(function (p) { return Number(p.gramasi); })
      .filter(function (g) { return g > 0; });
    const uniq = Array.from(new Set(avail)).sort(function (a, b) { return a - b; });
    return uniq.length ? uniq : [0.5, 1, 2, 5, 10, 25, 50, 100];
  }

  function renderHome(container, data) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const d = data || getPublicData();
    const cfg = w.GOLDVEST_CONFIG || {};
    const areaLabel = (d.settings && d.settings.AREA_LAYANAN) || cfg.AREA_LAYANAN || 'Jakarta & Sekitarnya';
    const syncClean = cleanSyncLabel(d.settings && d.settings.PRICE_LAST_SYNC);
    const activeBrands = (d.brands && d.brands.length) ? d.brands : w.GVApi.BRANDS;
    const isOther = CalcState.merek === OTHER_BRAND_KEY;
    const brandWeights = isOther ? [1, 5, 10, 25, 50, 100] : getOfficialWeightsForBrand(d.prices, CalcState.merek);
    if (!isOther && brandWeights.indexOf(Number(CalcState.gramasi)) === -1) {
      CalcState.gramasi = brandWeights.indexOf(10) > -1 ? 10 : (brandWeights.indexOf(1) > -1 ? 1 : brandWeights[0]);
    }
    const row = isOther ? null : findPriceRow(d.prices, CalcState.merek, CalcState.gramasi);
    const totalGv = row ? ((row.buybackGv || row.harga_buyback_gv || 0) * CalcState.keping) : 0;
    const totalResmi = row ? ((row.buybackResmi || row.harga_buyback_resmi || 0) * CalcState.keping) : 0;
    const diff = Math.max(0, totalGv - totalResmi);
    const pphButik = totalResmi > 10000000 ? Math.round(totalResmi * 0.015) : 0;
    const totalHematNet = diff + pphButik;
    const bonusBadgeText = pphButik > 0
      ? ('Sudah NET · Hemat ±' + fmt(totalHematNet) + ' vs butik')
      : ('Sudah NET · +' + fmt(diff) + ' di atas resmi');
    const netNoteText = pphButik > 0
      ? ('Terima bersih tanpa potong PPh 22 butik (1,5%–3%) · Update ' + syncClean)
      : ('Terima bersih tanpa potongan · Update ' + syncClean);

    container.innerHTML = ''
      + '<section class="hero">'
      + '  <div class="container">'
      + '    <p class="hero-eyebrow">GOLDVEST · ' + esc(areaLabel).toUpperCase() + '</p>'
      + '    <h1>Tahu nilai emasmu dalam 10 detik</h1>'
      + '    <p>Estimasi buyback hari ini, lalu kami hubungi lewat WhatsApp untuk kunci harga &amp; COD aman.</p>'
      + '  </div>'
      + '</section>'
      + '<div class="container page-main stack-md">'
      + '  <div class="grid-2">'
      // CARD 1: KALKULATOR (GRAMASI PERSIS SESUAI MENU BUYBACK HARI INI)
      + '    <article class="card stack-md">'
      + '      <div class="field">'
      + '        <label class="label" for="calc-brand">Jenis Emas</label>'
      + '        <select id="calc-brand" class="select">'
      + activeBrands.map(function (b) {
          return '<option value="' + esc(b) + '"' + (b === CalcState.merek ? ' selected' : '') + '>' + esc(b) + '</option>';
        }).join('')
      + '          <option value="' + OTHER_BRAND_KEY + '"' + (isOther ? ' selected' : '') + '>Lainnya (BSI, King Halim, dll. — Tanya Harga)</option>'
      + '        </select>'
      + '      </div>'
      + '      <div id="calc-other-wrap" class="field' + (isOther ? '' : ' hidden') + '">'
      + '        <label class="label" for="calc-other-name">Sebutkan Merek Emas Anda</label>'
      + '        <input id="calc-other-name" type="text" class="input" value="' + esc(CalcState.merekLainnya) + '" placeholder="Contoh: BSI, King Halim, MiniGold, dll." />'
      + '      </div>'
      + '      <div class="field">'
      + '        <span class="label">Pilih Gramasi' + (isOther ? '' : ' Resmi ' + esc(CalcState.merek)) + '</span>'
      + '        <div class="weight-grid" id="calc-pills">'
      + brandWeights.map(function (g) {
          return '<button type="button" class="pill tabular' + (Number(CalcState.gramasi) === g ? ' active' : '') + '" data-weight="' + g + '">' + g + ' g</button>';
        }).join('')
      + '        </div>'
      + '      </div>'
      + '      <div class="sand-box" id="calc-result-box">'
      + (isOther
          ? '<div class="stack-sm">'
            + '  <span class="badge badge-gold-soft" style="width:fit-content">Tanya Harga Merek Lainnya</span>'
            + '  <p style="margin:0;font-weight:700;color:var(--primary);font-size:15px">Harga dihitung langsung oleh tim GoldVest</p>'
            + '  <p class="text-xs muted" style="margin:0">Isi merek, gramasi, dan kirim lewat form di sebelah/bawah — kami infokan penawaran buyback terbaik via WhatsApp.</p>'
            + '</div>'
          : '<div class="row-between">'
            + '  <span class="label">Estimasi Buyback NET (Terima Bersih)</span>'
            + '  <span id="calc-summary-tag" class="text-xs muted tabular">' + esc(CalcState.merek) + ' · ' + esc(CalcState.gramasi) + ' g × ' + esc(CalcState.keping) + '</span>'
            + '</div>'
            + '<p id="calc-est-value" class="est-number tabular">≈ ' + fmt(totalGv) + '</p>'
            + '<div class="stack-sm" style="gap:5px">'
            + '  <div><span id="calc-bonus-pill" class="badge badge-success tabular">' + esc(bonusBadgeText) + '</span></div>'
            + '  <span id="calc-official-ref" class="text-xs muted tabular">' + esc(netNoteText) + '</span>'
            + '</div>')
      + '      </div>'
      + (isOther
          ? '<div class="grid-2-always">'
            + '  <div class="field">'
            + '    <label class="label" for="calc-weight">Gramasi (g)</label>'
            + '    <input id="calc-weight" type="number" step="0.05" min="0.05" value="' + esc(CalcState.gramasi) + '" class="input input-sm tabular" />'
            + '  </div>'
            + '  <div class="field">'
            + '    <label class="label" for="calc-pieces">Jumlah Keping</label>'
            + '    <input id="calc-pieces" type="number" min="1" max="500" value="' + esc(CalcState.keping) + '" class="input input-sm tabular" />'
            + '  </div>'
            + '</div>'
          : '<div class="field">'
            + '  <label class="label" for="calc-pieces">Jumlah Keping</label>'
            + '  <input id="calc-pieces" type="number" min="1" max="500" value="' + esc(CalcState.keping) + '" class="input input-sm tabular" />'
            + '</div>')
      + '    </article>'
      // CARD 2: FORM JUAL & KUNCI HARGA (RINGKAS + AREA COD BERTINGKAT)
      + '    <article class="card stack-md">'
      + '      <h2 class="h2-title">' + (isOther ? 'Tanya Harga via WhatsApp' : 'Ajukan Kunci Harga') + '</h2>'
      + '      <form id="lead-form" class="stack-md" novalidate>'
      + '        <div class="field">'
      + '          <label class="label" for="lead-nama">Nama *</label>'
      + '          <input id="lead-nama" type="text" required placeholder="Contoh: Bpk. Hendra" class="input" />'
      + '        </div>'
      + '        <div class="field">'
      + '          <label class="label" for="lead-wa">Nomor WhatsApp *</label>'
      + '          <input id="lead-wa" type="tel" required placeholder="0812-xxxx-xxxx" class="input tabular" />'
      + '        </div>'
      + renderCascadeAreaHtml('lead', CalcState)
      + '        <div class="field">'
      + '          <span class="label">Kelengkapan</span>'
      + '          <div class="pills-wrap" id="comp-pills">'
      + ['Sertifikat', 'Kemasan Utuh', 'Nota Pembelian'].map(function (c) {
          const active = !!CalcState.kelengkapan[c];
          return '<button type="button" class="pill' + (active ? ' active' : ' pill-white') + '" data-comp="' + esc(c) + '">'
            + (active ? w.icon('check', 13) : '') + '<span>' + esc(c) + '</span></button>';
        }).join('')
      + '          </div>'
      + '        </div>'
      + '        <details class="opt-upload"' + ((CalcState.fotoEmasB64 || CalcState.fotoSertifB64) ? ' open' : '') + '>'
      + '          <summary><span>' + w.icon('camera', 15) + ' Lampirkan foto produk &amp; sertifikat/nota (opsional)</span><span class="text-xs muted">Buka</span></summary>'
      + '          <div class="stack-sm">'
      + '            <div class="photo-slot" id="slot-foto-emas">'
      + '              <div class="row-between"><strong class="text-xs">Foto Produk (Emas)</strong>' + (CalcState.fotoEmasB64 ? '<button type="button" class="btn btn-ghost btn-sm" data-clear-photo="fotoEmasB64">Hapus</button>' : '<span class="text-xs muted">Opsional</span>') + '</div>'
      + (CalcState.fotoEmasB64 ? '<img src="' + CalcState.fotoEmasB64 + '" alt="Pratinjau foto produk emas" class="dropzone-preview" />' : '')
      + '              <div class="photo-actions">'
      + '                <button type="button" class="btn btn-navy btn-sm" data-cam-key="fotoEmasB64" data-cam-title="Foto Produk Emas">' + w.icon('camera', 14) + '<span>Buka Kamera</span></button>'
      + '                <button type="button" class="btn btn-outline btn-sm" data-gal-key="fotoEmasB64">' + w.icon('upload', 14) + '<span>Galeri</span></button>'
      + '              </div>'
      + '            </div>'
      + '            <div class="photo-slot" id="slot-foto-sertif">'
      + '              <div class="row-between"><strong class="text-xs">Foto Sertifikat / Nota</strong>' + (CalcState.fotoSertifB64 ? '<button type="button" class="btn btn-ghost btn-sm" data-clear-photo="fotoSertifB64">Hapus</button>' : '<span class="text-xs muted">Opsional</span>') + '</div>'
      + (CalcState.fotoSertifB64 ? '<img src="' + CalcState.fotoSertifB64 + '" alt="Pratinjau foto sertifikat atau nota" class="dropzone-preview" />' : '')
      + '              <div class="photo-actions">'
      + '                <button type="button" class="btn btn-navy btn-sm" data-cam-key="fotoSertifB64" data-cam-title="Foto Sertifikat / Nota">' + w.icon('camera', 14) + '<span>Buka Kamera</span></button>'
      + '                <button type="button" class="btn btn-outline btn-sm" data-gal-key="fotoSertifB64">' + w.icon('upload', 14) + '<span>Galeri</span></button>'
      + '              </div>'
      + '            </div>'
      + '          </div>'
      + '        </details>'
      + '        <div id="lead-form-err" class="field-err hidden"></div>'
      + '        <button id="lead-submit-btn" type="submit" class="btn btn-gold btn-lg btn-full">' + w.icon('message-circle', 19) + '<span>' + (isOther ? 'Tanya Harga &amp; Chat WhatsApp' : 'Kirim &amp; Chat WhatsApp') + '</span></button>'
      + '      </form>'
      + '    </article>'
      + '  </div>'
      + '  <p class="trust-inline">Harga NET terima bersih (tanpa potong pajak butik) · COD aman · Yadan bi Yadin</p>'
      + '</div>';

    // Bind Cascading Area COD (Kota -> Kecamatan -> Kelurahan)
    bindCascadeArea(container, 'lead', CalcState);

    // Bind Calculator Events (0ms instant recalc)
    function updateCalcUI() {
      if (CalcState.merek === OTHER_BRAND_KEY) return;
      const r = findPriceRow(d.prices, CalcState.merek, CalcState.gramasi);
      const tGv = (r.buybackGv || r.harga_buyback_gv || 0) * CalcState.keping;
      const tRes = (r.buybackResmi || r.harga_buyback_resmi || 0) * CalcState.keping;
      const df = Math.max(0, tGv - tRes);
      const pph = tRes > 10000000 ? Math.round(tRes * 0.015) : 0;
      const elVal = container.querySelector('#calc-est-value');
      const elTag = container.querySelector('#calc-summary-tag');
      const elBon = container.querySelector('#calc-bonus-pill');
      const elRef = container.querySelector('#calc-official-ref');
      if (elVal) elVal.textContent = '≈ ' + fmt(tGv);
      if (elTag) elTag.textContent = CalcState.merek + ' · ' + CalcState.gramasi + ' g × ' + CalcState.keping;
      if (elBon) elBon.textContent = pph > 0 ? ('Sudah NET · Hemat ±' + fmt(df + pph) + ' vs butik') : ('Sudah NET · +' + fmt(df) + ' di atas resmi');
      if (elRef) elRef.textContent = pph > 0 ? ('Terima bersih tanpa potong PPh 22 butik (1,5%–3%) · Update ' + syncClean) : ('Terima bersih tanpa potongan · Update ' + syncClean);
    }

    container.querySelector('#calc-brand').addEventListener('change', function (e) {
      CalcState.merek = e.target.value;
      renderHome(container, d);
    });
    const otherInp = container.querySelector('#calc-other-name');
    if (otherInp) {
      otherInp.addEventListener('input', function (e) { CalcState.merekLainnya = e.target.value; });
    }
    container.querySelector('#calc-pills').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-weight]');
      if (!btn) return;
      CalcState.gramasi = Number(btn.getAttribute('data-weight'));
      const elW = container.querySelector('#calc-weight');
      if (elW) elW.value = CalcState.gramasi;
      container.querySelectorAll('#calc-pills .pill').forEach(function (p) {
        p.classList.toggle('active', Number(p.getAttribute('data-weight')) === CalcState.gramasi);
      });
      updateCalcUI();
    });
    const elWeight = container.querySelector('#calc-weight');
    if (elWeight) {
      elWeight.addEventListener('input', function (e) {
        CalcState.gramasi = Math.max(0.05, Number(e.target.value) || 0.05);
        container.querySelectorAll('#calc-pills .pill').forEach(function (p) {
          p.classList.toggle('active', Number(p.getAttribute('data-weight')) === CalcState.gramasi);
        });
        updateCalcUI();
      });
    }
    container.querySelector('#calc-pieces').addEventListener('input', function (e) {
      CalcState.keping = Math.max(1, parseInt(e.target.value, 10) || 1);
      updateCalcUI();
    });

    // Completeness chips
    container.querySelector('#comp-pills').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-comp]');
      if (!btn) return;
      const k = btn.getAttribute('data-comp');
      CalcState.kelengkapan[k] = !CalcState.kelengkapan[k];
      btn.classList.toggle('active', CalcState.kelengkapan[k]);
      btn.classList.toggle('pill-white', !CalcState.kelengkapan[k]);
      btn.innerHTML = (CalcState.kelengkapan[k] ? w.icon('check', 14) : '') + '<span>' + esc(k) + '</span>';
    });

    // Camera & Gallery Photo Uploads (Foto Produk & Sertifikat/Nota)
    function updatePhotoPreview(stateKey) {
      const slotId = stateKey === 'fotoEmasB64' ? '#slot-foto-emas' : '#slot-foto-sertif';
      const label = stateKey === 'fotoEmasB64' ? 'Foto Produk (Emas)' : 'Foto Sertifikat / Nota';
      const camTitle = stateKey === 'fotoEmasB64' ? 'Foto Produk Emas' : 'Foto Sertifikat / Nota';
      const slot = container.querySelector(slotId);
      if (!slot) return;
      const b64 = CalcState[stateKey];
      slot.innerHTML = ''
        + '<div class="row-between"><strong class="text-xs">' + label + '</strong>' + (b64 ? '<button type="button" class="btn btn-ghost btn-sm" data-clear-photo="' + stateKey + '">Hapus</button>' : '<span class="text-xs muted">Opsional</span>') + '</div>'
        + (b64 ? '<img src="' + b64 + '" alt="Pratinjau ' + label + '" class="dropzone-preview" />' : '')
        + '<div class="photo-actions">'
        + '  <button type="button" class="btn btn-navy btn-sm" data-cam-key="' + stateKey + '" data-cam-title="' + camTitle + '">' + w.icon('camera', 14) + '<span>Buka Kamera</span></button>'
        + '  <button type="button" class="btn btn-outline btn-sm" data-gal-key="' + stateKey + '">' + w.icon('upload', 14) + '<span>Galeri</span></button>'
        + '</div>';
    }

    container.querySelector('#lead-form').addEventListener('click', function (e) {
      const camBtn = e.target.closest('[data-cam-key]');
      if (camBtn && w.GVCamera) {
        const key = camBtn.getAttribute('data-cam-key');
        const title = camBtn.getAttribute('data-cam-title');
        w.GVCamera.open(title, function (b64) {
          CalcState[key] = b64;
          updatePhotoPreview(key);
        });
        return;
      }
      const galBtn = e.target.closest('[data-gal-key]');
      if (galBtn && w.GVCamera) {
        const key = galBtn.getAttribute('data-gal-key');
        w.GVCamera.pickGallery(function (b64) {
          CalcState[key] = b64;
          updatePhotoPreview(key);
        });
        return;
      }
      const clrBtn = e.target.closest('[data-clear-photo]');
      if (clrBtn) {
        const key = clrBtn.getAttribute('data-clear-photo');
        CalcState[key] = '';
        updatePhotoPreview(key);
      }
    });

    // Submit Lead Form
    container.querySelector('#lead-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const errBox = container.querySelector('#lead-form-err');
      const btn = container.querySelector('#lead-submit-btn');
      const nama = container.querySelector('#lead-nama').value.trim();
      const wa = container.querySelector('#lead-wa').value.trim();
      const area = resolveCascadeArea(CalcState);
      const isOtherLead = CalcState.merek === OTHER_BRAND_KEY;
      const customBrand = (CalcState.merekLainnya || '').trim();
      const finalMerek = isOtherLead ? ('Lainnya: ' + (customBrand || 'Belum disebutkan')) : CalcState.merek;
      const r = isOtherLead ? null : findPriceRow(d.prices, CalcState.merek, CalcState.gramasi);
      const est = r ? ((r.buybackGv || r.harga_buyback_gv || 0) * CalcState.keping) : 0;
      const patokan = r ? ((r.buybackResmi || r.harga_buyback_resmi || 0) * CalcState.keping) : 0;

      if (isOtherLead && !customBrand) {
        errBox.textContent = 'Mohon sebutkan merek emas Anda (contoh: BSI, King Halim, MiniGold).';
        errBox.classList.remove('hidden');
        return;
      }
      if (!nama || wa.replace(/\D/g, '').length < 9) {
        errBox.textContent = 'Mohon isi Nama lengkap dan Nomor WhatsApp yang valid (contoh: 0812xxxxxxxx).';
        errBox.classList.remove('hidden');
        return;
      }
      errBox.classList.add('hidden');
      btn.disabled = true;
      btn.innerHTML = '<span>Menyimpan &amp; menyiapkan WhatsApp...</span>';

      const kel = Object.keys(CalcState.kelengkapan).filter(function (k) { return CalcState.kelengkapan[k]; });
      const res = await w.GVApi.api('createLead', {
        nama: nama, no_wa: wa, kota_area: area,
        merek: finalMerek, gramasi: CalcState.gramasi, jumlah_keping: CalcState.keping,
        kelengkapan: kel, estimasi_awal: est, harga_buyback_patokan: patokan,
        foto_emas_b64: CalcState.fotoEmasB64, foto_sertifikat_b64: CalcState.fotoSertifB64
      });

      btn.disabled = false;
      btn.innerHTML = w.icon('message-circle', 19) + '<span>Kirim &amp; chat WhatsApp</span>';

      if (res && res.success) {
        CalcState.fotoEmasB64 = '';
        CalcState.fotoSertifB64 = '';
        w.GVApp.toast('Pengajuan tercatat! Kode: ' + res.data.kode, 'success');
        w.GVApp.openModal('Pengajuan Berhasil Dicatat', ''
          + '<div class="stack-md">'
          + '  <div class="sand-box text-center">'
          + '    <span class="label">Kode Pelacakan Anda</span>'
          + '    <p class="mono" style="font-size:20px;font-weight:800;color:var(--primary);margin:6px 0">' + esc(res.data.kode) + '</p>'
          + '    <span class="text-xs muted">Simpan kode ini untuk memantau status kunci harga di menu Lacak.</span>'
          + '  </div>'
          + '  <a href="' + esc(res.data.waUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-lg btn-full">' + w.icon('message-circle', 18) + '<span>Lanjut Chat WhatsApp Admin Sekarang</span></a>'
          + '  <a href="#/lacak?kode=' + encodeURIComponent(res.data.kode) + '" class="btn btn-outline btn-full" data-close-modal="1">Lacak Status Pengajuan</a>'
          + '</div>');
        container.querySelector('#lead-form').reset();
      } else {
        w.GVApp.toast((res && res.message) || 'Gagal mengirim pengajuan.', 'error');
      }
    });
  }

  // ==========================================================================
  // W-03: TABEL HARGA HARIAN RESMI (6 MEREK + LAINNYA)
  // ==========================================================================
  let _selectedBrandTab = 'Antam';

  function renderPrices(container, data) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const d = data || getPublicData();
    const cfg = w.GOLDVEST_CONFIG || {};
    const wa62 = String((d.settings && d.settings.WA_ADMIN) || cfg.DEFAULT_WA_ADMIN || '08561254689').replace(/^0/, '62');
    const syncClean = cleanSyncLabel(d.settings && d.settings.PRICE_LAST_SYNC);
    const activeBrands = (d.brands && d.brands.length) ? d.brands : w.GVApi.BRANDS;
    if (_selectedBrandTab !== OTHER_BRAND_KEY && activeBrands.indexOf(_selectedBrandTab) === -1) {
      _selectedBrandTab = activeBrands[0] || 'Antam';
    }
    const isOtherTab = _selectedBrandTab === OTHER_BRAND_KEY;
    const rows = isOtherTab ? [] : (d.prices || []).filter(function (p) { return p.merek === _selectedBrandTab; })
      .sort(function (a, b) { return Number(a.gramasi) - Number(b.gramasi); });

    const otherCardHtml = ''
      + '<div class="card stack-md text-center" style="padding:28px 20px">'
      + '  <div style="color:var(--accent)">' + w.icon('message-circle', 34) + '</div>'
      + '  <div class="stack-sm">'
      + '    <h2 class="h2-title">Merek Lainnya (BSI, King Halim, dll.)</h2>'
      + '    <p class="muted text-sm" style="margin:0;max-width:480px;margin-inline:auto">Punya emas batangan <strong>BSI, King Halim, MiniGold</strong>, atau merek resmi lainnya? Tanyakan langsung harga buyback terbaik hari ini ke tim GoldVest.</p>'
      + '  </div>'
      + '  <div class="row-gap" style="justify-content:center">'
      + '    <a href="https://wa.me/' + esc(wa62) + '?text=' + encodeURIComponent('Assalamu\'alaikum Admin GoldVest, saya ingin tanya harga buyback emas merek lainnya (BSI / King Halim / lainnya).') + '" target="_blank" rel="noopener noreferrer" class="btn btn-gold">' + w.icon('message-circle', 16) + '<span>Tanya Harga via WhatsApp</span></a>'
      + '    <button type="button" class="btn btn-outline" id="btn-other-to-calc">Isi Form di Kalkulator</button>'
      + '  </div>'
      + '</div>';

    container.innerHTML = ''
      + '<div class="container page-main stack-md">'
      + '  <div class="row-between">'
      + '    <div>'
      + '      <h1 class="h1-page">Buyback Hari Ini</h1>'
      + '      <p class="muted text-sm" style="margin:4px 0 0">Gramasi mengikuti toko resmi masing-masing merek. Tap baris untuk hitung &amp; jual.</p>'
      + '    </div>'
      + '    <span class="badge badge-success tabular"><span class="dot-live"></span> ' + esc(syncClean) + '</span>'
      + '  </div>'
      + '  <div class="brand-tabs-scroll" id="price-brand-tabs" role="tablist" aria-label="Pilih Merek Emas">'
      + activeBrands.map(function (b) {
          return '<button type="button" role="tab" aria-selected="' + (b === _selectedBrandTab) + '" class="pill pill-white' + (b === _selectedBrandTab ? ' active' : '') + '" data-brand="' + esc(b) + '">' + esc(b) + '</button>';
        }).join('')
      + '    <button type="button" role="tab" aria-selected="' + isOtherTab + '" class="pill pill-white' + (isOtherTab ? ' active' : '') + '" data-brand="' + OTHER_BRAND_KEY + '">Lainnya</button>'
      + '  </div>'
      + (isOtherTab
          ? otherCardHtml
          : ''
            + '  <div class="gold-callout">'
            + '    <strong class="text-sm" style="color:var(--primary)">Nilai Plus GoldVest: Harga Buyback Sudah NET (Terima Bersih)</strong>'
            + '    <p class="muted text-xs" style="margin:3px 0 0">Tanpa potongan pajak atau biaya admin. Di butik resmi, buyback di atas Rp10 juta masih dipotong PPh 22 (1,5% NPWP / 3% non-NPWP) + materai.</p>'
            + '  </div>'
            // MOBILE-FIRST PRICE LIST (100% PAS LAYAR HP, ZERO TERPOTONG)
            + '  <div class="price-mobile-only">'
            + '    <div class="price-mobile-list tabular">'
            + '      <div class="price-m-head"><span>' + esc(_selectedBrandTab) + ' · Gramasi</span><span>Buyback NET GoldVest</span></div>'
            + rows.map(function (r) {
                const bbr = r.buybackResmi || r.harga_buyback_resmi || 0;
                const bbg = r.buybackGv || r.harga_buyback_gv || 0;
                const bon = Math.max(0, bbg - bbr);
                const isTaxable = bbr > 10000000;
                return '<button type="button" class="price-m-row" data-pick-brand="' + esc(r.merek) + '" data-pick-gram="' + esc(r.gramasi) + '">'
                  + '<div>'
                  + '  <div class="price-m-gram">' + esc(r.gramasi) + ' g</div>'
                  + '  <div class="price-m-sub">Butik ' + fmt(bbr) + (isTaxable ? ' (blm potong pajak)' : '') + '</div>'
                  + '</div>'
                  + '<div class="price-m-right">'
                  + '  <div class="price-m-gv">' + fmt(bbg) + '</div>'
                  + '  <span class="price-m-bonus">NET' + (bon > 0 ? ' · +' + fmt(bon) : ' · Terima Bersih') + '</span>'
                  + '</div>'
                  + '</button>';
              }).join('')
            + '    </div>'
            + '  </div>'
            // DESKTOP FULL TABLE (TANPA HARGA PASARAN RESMI — FOKUS BUYBACK NET)
            + '  <div class="table-wrap price-desktop-only">'
            + '    <table>'
            + '      <thead><tr>'
            + '        <th>Gramasi</th><th class="text-right">Buyback Butik (Blm Pajak)</th>'
            + '        <th class="text-right col-highlight">Buyback NET GoldVest</th><th class="text-right">Keuntungan Anda</th><th class="text-right">Aksi</th>'
            + '      </tr></thead>'
            + '      <tbody class="tabular">'
            + rows.map(function (r) {
                const bbr = r.buybackResmi || r.harga_buyback_resmi || 0;
                const bbg = r.buybackGv || r.harga_buyback_gv || 0;
                const bon = Math.max(0, bbg - bbr);
                const pph = bbr > 10000000 ? Math.round(bbr * 0.015) : 0;
                return '<tr>'
                  + '<td><strong>' + esc(r.gramasi) + ' g</strong></td>'
                  + '<td class="text-right muted">' + fmt(bbr) + '</td>'
                  + '<td class="text-right col-highlight">' + fmt(bbg) + '</td>'
                  + '<td class="text-right"><span class="badge badge-success">' + (pph > 0 ? ('NET · Hemat ±' + fmt(bon + pph)) : ('NET · +' + fmt(bon))) + '</span></td>'
                  + '<td class="text-right"><button type="button" class="btn btn-outline btn-sm" data-pick-brand="' + esc(r.merek) + '" data-pick-gram="' + esc(r.gramasi) + '">Hitung &amp; Jual</button></td>'
                  + '</tr>';
              }).join('')
            + '      </tbody>'
            + '    </table>'
            + '  </div>'
            + '  <div class="gold-callout row-between">'
            + '    <div><h2 class="h3-title">Siap kunci harga hari ini?</h2><p class="muted text-sm" style="margin:4px 0 0">Tap salah satu gramasi di atas atau buka kalkulator untuk lanjut via WhatsApp.</p></div>'
            + '    <a href="#/" class="btn btn-gold">Buka Kalkulator</a>'
            + '  </div>')
      + '</div>';

    const btnOtherCalc = container.querySelector('#btn-other-to-calc');
    if (btnOtherCalc) {
      btnOtherCalc.addEventListener('click', function () {
        CalcState.merek = OTHER_BRAND_KEY;
        location.hash = '#/';
      });
    }

    container.querySelector('#price-brand-tabs').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-brand]');
      if (!btn) return;
      _selectedBrandTab = btn.getAttribute('data-brand');
      renderPrices(container, d);
    });
    container.querySelectorAll('[data-pick-gram]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        CalcState.merek = btn.getAttribute('data-pick-brand');
        CalcState.gramasi = Number(btn.getAttribute('data-pick-gram')) || 10;
        CalcState.keping = 1;
        location.hash = '#/';
      });
    });
  }

  // ==========================================================================
  // W-04: KATALOG EMAS READY STOCK + MODAL ORDER COD
  // ==========================================================================
  const CatFilter = { q: '', merek: '', gram: '', area: '' };

  function renderCatalog(container, data) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const d = data || getPublicData();
    const list = (d.catalog || []).filter(function (c) {
      if (CatFilter.merek && c.merek !== CatFilter.merek) return false;
      if (CatFilter.gram && String(c.gramasi) !== CatFilter.gram) return false;
      if (CatFilter.area && String(c.area || c.lokasi_area || '').toLowerCase().indexOf(CatFilter.area.toLowerCase()) === -1) return false;
      if (CatFilter.q) {
        const hay = (c.merek + ' ' + c.gramasi + ' ' + (c.tahun || '') + ' ' + (c.area || '')).toLowerCase();
        if (hay.indexOf(CatFilter.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    const wa62 = String(d.settings.WA_ADMIN || '08119876543').replace(/^0/, '62');

    container.innerHTML = ''
      + '<div class="container page-main stack-lg">'
      + '  <div>'
      + '    <h1 class="h1-page">Katalog Emas Siap COD</h1>'
      + '    <p class="muted text-sm" style="margin:4px 0 0">Stok batangan resmi siap cek fisik bersama &amp; serah terima langsung Jakarta &amp; Sekitarnya.</p>'
      + '  </div>'
      + '  <div class="card stack-sm" style="padding:14px">'
      + '    <input id="cat-q" type="search" class="input input-sm" placeholder="Cari merek / tahun / area..." value="' + esc(CatFilter.q) + '" />'
      + '    <div class="grid-3" style="gap:8px">'
      + '      <select id="cat-merek" class="select select-sm"><option value="">Semua Merek</option>'
      + d.brands.map(function (b) { return '<option value="' + esc(b) + '"' + (CatFilter.merek === b ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('')
      + '      </select>'
      + '      <select id="cat-gram" class="select select-sm"><option value="">Semua Gramasi</option>'
      + [1, 5, 10, 25, 50, 100].map(function (g) { return '<option value="' + g + '"' + (CatFilter.gram === String(g) ? ' selected' : '') + '>' + g + ' g</option>'; }).join('')
      + '      </select>'
      + '      <select id="cat-area" class="select select-sm"><option value="">Semua Area</option>'
      + ['Jakarta', 'Bekasi', 'Depok', 'Tangerang', 'Bogor'].map(function (a) { return '<option value="' + a + '"' + (CatFilter.area === a ? ' selected' : '') + '>' + a + '</option>'; }).join('')
      + '      </select>'
      + '    </div>'
      + '  </div>'
      + (list.length
          ? '<div class="grid-3">' + list.map(function (c) {
              const cid = c.id || c.id_stok;
              const price = c.harga || c.harga_jual_publik || 0;
              return '<article class="card card-hover stack-sm" style="padding:18px;justify-content:space-between">'
                + '  <div class="stack-sm">'
                + '    <div class="prod-thumb">'
                + (c.foto ? '<img src="' + esc(c.foto) + '" alt="' + esc(c.merek + ' ' + c.gramasi + 'g') + '" loading="lazy" />' : '<div class="text-center"><strong style="font-size:20px;letter-spacing:1px">' + esc(c.merek).toUpperCase() + '</strong><div class="text-xs" style="color:rgba(255,255,255,0.75)">FINE GOLD 999.9</div></div>')
                + '      <span class="badge badge-success prod-badge-tl">Ready</span>'
                + '      <span class="badge badge-navy prod-badge-tr tabular">' + esc(c.gramasi) + ' g</span>'
                + '    </div>'
                + '    <div>'
                + '      <h2 class="h3-title">' + esc(c.merek) + ' ' + esc(c.gramasi) + ' Gram</h2>'
                + '      <p class="text-xs muted" style="margin:4px 0 0">Tahun ' + esc(c.tahun || c.tahun_seri || '-') + ' · ' + esc(c.kelengkapan || 'Sertifikat Utuh') + ' · ' + esc(c.area || c.lokasi_area || 'Jakarta & Sekitarnya') + '</p>'
                + '    </div>'
                + '  </div>'
                + '  <div class="stack-sm" style="padding-top:12px;border-top:1px solid var(--outline)">'
                + '    <div class="h2-title tabular">' + fmt(price) + '</div>'
                + '    <button type="button" class="btn btn-gold btn-full" data-order-id="' + esc(cid) + '">Pesan &amp; Janjian COD</button>'
                + '  </div>'
                + '</article>';
            }).join('') + '</div>'
          : '<div class="card text-center stack-sm" style="padding:40px">'
            + '  <div style="color:var(--accent)">' + w.icon('package', 36) + '</div>'
            + '  <h2 class="h3-title">Belum ada stok untuk filter ini</h2>'
            + '  <p class="muted">Kami dapat mencarikan stok fisik dari jaringan toko emas dan bandar rekanan Jakarta &amp; Sekitarnya.</p>'
            + '  <div><a href="https://wa.me/' + wa62 + '?text=' + encodeURIComponent('Assalamu\'alaikum GoldVest, saya ingin request stok emas fisik.') + '" target="_blank" rel="noopener noreferrer" class="btn btn-gold">' + w.icon('message-circle', 16) + '<span>Request via WhatsApp</span></a></div>'
            + '</div>')
      + '</div>';

    ['#cat-q', '#cat-merek', '#cat-gram', '#cat-area'].forEach(function (sel) {
      const el = container.querySelector(sel);
      if (!el) return;
      el.addEventListener(sel === '#cat-q' ? 'input' : 'change', function () {
        CatFilter.q = container.querySelector('#cat-q').value;
        CatFilter.merek = container.querySelector('#cat-merek').value;
        CatFilter.gram = container.querySelector('#cat-gram').value;
        CatFilter.area = container.querySelector('#cat-area').value;
        renderCatalog(container, d);
      });
    });

    container.querySelectorAll('[data-order-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const cid = btn.getAttribute('data-order-id');
        const item = (d.catalog || []).find(function (x) { return (x.id || x.id_stok) === cid; });
        if (!item) return;
        openOrderModal(item);
      });
    });
  }

  function openOrderModal(item) {
    const esc = w.GVApi.escHtml;
    const fmt = w.GVApi.formatRp;
    const price = item.harga || item.harga_jual_publik || 0;
    const ordAreaState = {
      kota: CalcState.kota || 'Jakarta Selatan',
      kecamatan: CalcState.kecamatan || 'Tebet',
      kelurahan: CalcState.kelurahan || 'Tebet Barat',
      kelurahanLain: ''
    };

    w.GVApp.openModal('Pesan & Janjian COD', ''
      + '<div class="stack-md">'
      + '  <div class="sand-box row-between">'
      + '    <div><strong>' + esc(item.merek) + ' ' + esc(item.gramasi) + ' g</strong><div class="text-xs muted">' + esc(item.tahun || item.tahun_seri || '') + ' · ' + esc(item.area || item.lokasi_area || '') + '</div></div>'
      + '    <strong class="tabular" style="color:var(--primary)">' + fmt(price) + '</strong>'
      + '  </div>'
      + '  <form id="order-modal-form" class="stack-sm">'
      + '    <div class="field"><label class="label" for="ord-nama">Nama Pembeli *</label><input id="ord-nama" class="input" required placeholder="Contoh: Ibu Nadia" /></div>'
      + '    <div class="field"><label class="label" for="ord-wa">Nomor WhatsApp *</label><input id="ord-wa" type="tel" class="input tabular" required placeholder="0812-xxxx-xxxx" /></div>'
      + renderCascadeAreaHtml('ord', ordAreaState)
      + '    <div class="field"><label class="label" for="ord-jadwal">Usulan Jadwal &amp; Lokasi Ramai</label><input id="ord-jadwal" class="input" placeholder="Besok 13:00 WIB · Bank / Mall ber-CCTV" /></div>'
      + '    <div class="row-gap" style="margin-top:8px">'
      + '      <button type="button" class="btn btn-outline" data-close-modal="1">Batal</button>'
      + '      <button id="ord-submit" type="submit" class="btn btn-gold" style="flex:1">Kirim Pesanan &amp; Chat WA</button>'
      + '    </div>'
      + '  </form>'
      + '</div>');

    const form = document.getElementById('order-modal-form');
    if (form) {
      bindCascadeArea(form, 'ord', ordAreaState);
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const btn = document.getElementById('ord-submit');
        btn.disabled = true; btn.textContent = 'Menyimpan pesanan...';
        const areaText = resolveCascadeArea(ordAreaState);
        const res = await w.GVApi.api('createOrder', {
          id_stok: item.id || item.id_stok,
          merek: item.merek, gramasi: item.gramasi, jumlah_keping: 1,
          harga_deal: price,
          nama_pembeli: document.getElementById('ord-nama').value.trim(),
          no_wa: document.getElementById('ord-wa').value.trim(),
          kota_area: areaText,
          lokasi_cod: areaText,
          jadwal_cod: document.getElementById('ord-jadwal').value.trim()
        });
        if (res && res.success) {
          w.GVApp.toast('Pesanan tercatat: ' + res.data.kode, 'success');
          w.GVApp.closeModal();
          window.open(res.data.waUrl, '_blank', 'noopener,noreferrer');
        } else {
          btn.disabled = false; btn.textContent = 'Kirim Pesanan & Chat WA';
          w.GVApp.toast((res && res.message) || 'Gagal mengirim order.', 'error');
        }
      });
    }
  }

  // ==========================================================================
  // W-05: LACAK STATUS KUNCI HARGA & VERIFIKASI QR NOTA/AKAD
  // ==========================================================================
  let _trackTab = 'status';

  function renderTrack(container, data, queryParams) {
    const esc = w.GVApi.escHtml;
    const qp = queryParams || {};
    if (qp.qr) _trackTab = 'qr';
    else if (qp.kode) _trackTab = 'status';

    const initKode = qp.kode || (w.GVApi.isDemoMode() ? 'GV-BB-20261126-001' : '');
    const initQr = qp.qr || (w.GVApi.isDemoMode() ? 'GV-DOC-20261126-884A' : '');

    container.innerHTML = ''
      + '<div class="container-narrow page-main stack-lg">'
      + '  <div class="text-center">'
      + '    <h1 class="h1-page">Lacak Status &amp; Verifikasi Dokumen</h1>'
      + '    <p class="muted" style="margin:6px 0 0">Pantau progres kunci harga Anda atau validasi keaslian PDF Surat Akad Wakalah &amp; Tanda Terima GoldVest.</p>'
      + '  </div>'
      + '  <div class="seg-tabs" id="track-tabs">'
      + '    <button type="button" class="seg-tab' + (_trackTab === 'status' ? ' active' : '') + '" data-tab="status">Lacak Status Pengajuan</button>'
      + '    <button type="button" class="seg-tab' + (_trackTab === 'qr' ? ' active' : '') + '" data-tab="qr">Cek Keaslian Nota / Akad QR</button>'
      + '  </div>'
      + '  <div id="track-tab-body" class="stack-md"></div>'
      + '</div>';

    const body = container.querySelector('#track-tab-body');

    function drawTab() {
      if (_trackTab === 'status') {
        body.innerHTML = ''
          + '<form id="track-form" class="card row-gap" style="padding:16px">'
          + '  <input id="track-input" type="text" class="input mono" style="flex:1" placeholder="Masukkan Kode Transaksi (mis. GV-BB-20261126-001)" value="' + esc(initKode) + '" required />'
          + '  <button type="submit" class="btn btn-gold">Lacak</button>'
          + '</form>'
          + '<div id="track-result"></div>';
        body.querySelector('#track-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          await runTrack(body.querySelector('#track-input').value);
        });
        if (initKode) runTrack(initKode);
      } else {
        body.innerHTML = ''
          + '<form id="qr-form" class="card row-gap" style="padding:16px">'
          + '  <input id="qr-input" type="text" class="input mono" style="flex:1" placeholder="Masukkan Kode Dokumen QR (mis. GV-DOC-20261126-884A)" value="' + esc(initQr) + '" required />'
          + '  <button type="submit" class="btn btn-gold">' + w.icon('qr-code', 16) + '<span>Verifikasi</span></button>'
          + '</form>'
          + '<div id="qr-result"></div>';
        body.querySelector('#qr-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          await runVerify(body.querySelector('#qr-input').value);
        });
        if (initQr) runVerify(initQr);
      }
    }

    async function runTrack(kode) {
      const box = body.querySelector('#track-result');
      box.innerHTML = '<div class="card"><div class="skel" style="height:120px"></div></div>';
      const res = await w.GVApi.api('trackStatus', { kode: kode });
      if (!res.success) {
        box.innerHTML = '<div class="card" style="border-color:var(--error-fg);background:var(--error-bg);color:var(--error-fg)"><strong>' + esc(res.message) + '</strong></div>';
        return;
      }
      const x = res.data;
      const steps = ['Baru', 'Nego', 'Terkunci', 'Proses_COD', 'Selesai'];
      const labels = ['Baru', 'Nego', 'Terkunci', 'Proses COD', 'Selesai'];
      const curIdx = Math.max(0, steps.indexOf(x.status));
      const wa62 = String((data || getPublicData()).settings.WA_ADMIN || '08119876543').replace(/^0/, '62');

      box.innerHTML = '<article class="card stack-md">'
        + '  <div class="row-between" style="padding-bottom:12px;border-bottom:1px solid var(--outline)">'
        + '    <div class="row-gap"><span class="mono" style="font-weight:800;font-size:16px;color:var(--primary)">' + esc(x.kode) + '</span><span class="badge badge-warning">' + esc(x.status.replace('_', ' ')) + '</span></div>'
        + (x.batasWaktu ? '<span class="badge badge-navy tabular">' + w.icon('clock', 13) + ' Berlaku s.d. ' + esc(x.batasWaktu) + '</span>' : '')
        + '  </div>'
        + '  <div class="stepper">'
        + steps.map(function (st, idx) {
            const cls = idx < curIdx ? 'done' : (idx === curIdx ? 'active' : '');
            return '<div class="step-item ' + cls + '"><div class="step-dot">' + (idx < curIdx ? w.icon('check', 15) : (idx + 1)) + '</div><div class="text-xs" style="font-weight:600">' + labels[idx] + '</div></div>';
          }).join('')
        + '  </div>'
        + '  <div class="sand-box grid-4">'
        + '    <div><span class="text-xs muted">Klien (Privasi)</span><div><strong>' + esc(x.nama) + '</strong></div></div>'
        + '    <div><span class="text-xs muted">Item Emas</span><div><strong>' + esc(x.item) + '</strong></div></div>'
        + '    <div><span class="text-xs muted">Area COD</span><div><strong>' + esc(x.area) + '</strong></div></div>'
        + '    <div><span class="text-xs muted">Nominal / Kunci</span><div class="tabular"><strong>' + w.GVApi.formatRp(x.nominal) + '</strong></div></div>'
        + '  </div>'
        + '  <a href="https://wa.me/' + wa62 + '?text=' + encodeURIComponent('Halo Admin GoldVest, saya ingin menanyakan progres kode ' + x.kode) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-full">' + w.icon('message-circle', 16) + '<span>Hubungi Admin via WhatsApp</span></a>'
        + '</article>';
    }

    async function runVerify(kode) {
      const box = body.querySelector('#qr-result');
      box.innerHTML = '<div class="card"><div class="skel" style="height:120px"></div></div>';
      const res = await w.GVApi.api('verifyDoc', { kode: kode });
      if (!res.success) {
        box.innerHTML = '<div class="card row-gap" style="border-color:var(--error-fg);background:var(--error-bg);color:var(--error-fg)">' + w.icon('alert', 22) + '<div><strong>Dokumen Tidak Terdaftar</strong><div class="text-sm">' + esc(res.message) + '</div></div></div>';
        return;
      }
      const x = res.data;
      box.innerHTML = '<article class="card stack-md" style="border:2px solid var(--success-fg)">'
        + '  <div class="row-gap" style="padding:14px;border-radius:10px;background:var(--success-bg);color:var(--success-fg)">'
        + w.icon('shield-check', 26)
        + '    <div><strong>DOKUMEN SAH TERDAFTAR DI GOLDVEST</strong><div class="text-xs">Kode verifikasi cocok dengan arsip transaksi resmi GoldVest.</div></div>'
        + '  </div>'
        + '  <div class="grid-2" style="gap:14px">'
        + '    <div><span class="text-xs muted">Jenis Dokumen</span><div><strong>' + esc(x.jenisDokumen) + '</strong></div></div>'
        + '    <div><span class="text-xs muted">Nomor Seri Emas</span><div class="mono"><strong>' + esc(x.noSeri) + '</strong></div></div>'
        + '    <div><span class="text-xs muted">Merek &amp; Gramasi</span><div class="tabular"><strong>' + esc(x.merek) + ' · ' + esc(x.gramasi) + ' g</strong></div></div>'
        + '    <div><span class="text-xs muted">Metode Bayar &amp; Skema</span><div><strong>' + esc(x.metodeBayar) + ' (' + esc(x.skema) + ')</strong></div></div>'
        + '  </div>'
        + '</article>';
    }

    container.querySelector('#track-tabs').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      _trackTab = btn.getAttribute('data-tab');
      container.querySelectorAll('#track-tabs .seg-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-tab') === _trackTab);
      });
      drawTab();
    });

    drawTab();
  }

  // ==========================================================================
  // W-06: JAMINAN SYARIAH, PROTOKOL COD AMAN & TESTIMONI
  // ==========================================================================
  function renderSharia(container, data) {
    const esc = w.GVApi.escHtml;
    const d = data || getPublicData();
    const steps = [
      ['01', 'Kunci Harga Sebelum Bertemu', 'Harga buyback atau ujrah dikunci tertulis via WhatsApp dengan batas waktu jelas dan kode transaksi unik sebelum berangkat.'],
      ['02', 'Tempat Netral Ramai Ber-CCTV', 'Pertemuan dilakukan di lobi bank, ATM center mall, atau toko emas rekanan yang terang dan terpantau CCTV — bukan tempat sepi.'],
      ['03', 'Cek Fisik & Keaslian Bersama', 'Pemeriksaan kemasan, nomor seri, aplikasi CertiEye, timbangan presisi, magnet, atau alat XRF rekanan dilakukan transparan bersama.'],
      ['04', 'Setor Tunai ATM / Cek Mutasi', 'Dana divalidasi langsung di mesin setor tunai ATM (bebas uang palsu) atau cek mutasi mobile banking sendiri — bukan screenshot.'],
      ['05', 'Serah Terima Bersamaan', 'Setelah dana masuk sah, emas fisik diserahkan langsung di majelis yang sama sesuai kaidah yadan bi yadin.'],
      ['06', 'Terbit PDF Akad / Nota QR', 'Klien menerima dokumen PDF Surat Akad Wakalah atau Tanda Terima ber-QR verifikasi resmi untuk arsip pribadi & pajak.']
    ];

    container.innerHTML = ''
      + '<div class="container page-main stack-lg">'
      + '  <div>'
      + '    <h1 class="h1-page">Jaminan Syariah &amp; Protokol COD Aman</h1>'
      + '    <p class="muted" style="margin:6px 0 0;max-width:720px">Setiap transaksi di GoldVest mengikuti kaidah muamalah emas fisik tanpa riba dan standar keamanan lapangan Jakarta &amp; Sekitarnya.</p>'
      + '  </div>'
      + '  <section class="grid-4">'
      + '    <article class="card stack-sm" style="padding:18px"><div style="color:var(--accent)">' + w.icon('scale', 24) + '</div><h2 class="h3-title">Yadan bi Yadin</h2><p class="muted text-sm" style="margin:0">Serah terima fisik emas dan pembayaran tunai/mutasi terjadi di waktu dan tempat yang sama tanpa penundaan.</p></article>'
      + '    <article class="card stack-sm" style="padding:18px"><div style="color:var(--accent)">' + w.icon('file-check', 24) + '</div><h2 class="h3-title">Akad Wakalah Jelas</h2><p class="muted text-sm" style="margin:0">Untuk skema perantara, besaran upah (ujrah) disepakati tertulis di awal sebelum barang dilepas ke pembeli/bandar.</p></article>'
      + '    <article class="card stack-sm" style="padding:18px"><div style="color:var(--accent)">' + w.icon('award', 24) + '</div><h2 class="h3-title">100% Emas Fisik</h2><p class="muted text-sm" style="margin:0">Hanya melayani logam mulia batangan fisik resmi terverifikasi (Antam, Galeri 24, UBS, Lotus Archi, HRTA Gold, Waris Sampoerna &amp; merek resmi lainnya). Anti emas digital &amp; cicilan berbunga.</p></article>'
      + '    <article class="card stack-sm" style="padding:18px"><div style="color:var(--accent)">' + w.icon('shield-check', 24) + '</div><h2 class="h3-title">Anti Skema Segitiga</h2><p class="muted text-sm" style="margin:0">Pembeli dan penjual bertemu langsung atau melalui mekanisme wakil resmi dengan mutasi rekening terverifikasi.</p></article>'
      + '  </section>'
      + '  <div class="gold-callout">'
      + '    <h2 class="h3-title">Keunggulan Harga Buyback NET (Terima Bersih)</h2>'
      + '    <p class="muted text-sm" style="margin:6px 0 0">Di butik resmi, penjualan kembali (buyback) di atas Rp10 juta masih dikenakan potongan <strong>PPh 22 sebesar 1,5% (NPWP) atau 3% (non-NPWP)</strong> ditambah biaya materai. Di <strong>GoldVest</strong>, harga buyback yang Anda lihat dan kunci adalah <strong>nominal NET terima bersih</strong> — langsung masuk utuh tanpa potongan tambahan.</p>'
      + '  </div>'
      + '  <section class="stack-md">'
      + '    <h2 class="h2-title">6 Langkah Protokol COD Aman</h2>'
      + '    <div class="grid-3">'
      + steps.map(function (s) {
          return '<article class="card stack-sm" style="padding:18px"><span class="badge badge-navy mono">' + s[0] + '</span><h3 class="h3-title">' + s[1] + '</h3><p class="muted text-sm" style="margin:0">' + s[2] + '</p></article>';
        }).join('')
      + '    </div>'
      + '  </section>'
      + '  <section class="stack-md">'
      + '    <h2 class="h2-title">Testimoni Klien Terverifikasi</h2>'
      + '    <div class="grid-3">'
      + (d.testimonials || []).map(function (t) {
          return '<article class="card stack-sm" style="padding:18px">'
            + '<div class="row-between"><strong>' + esc(t.nama || t.nama_inisial) + '</strong><span class="badge badge-success">' + esc(t.jenis || t.jenis_transaksi) + ' ' + esc(t.gramasi || t.gramasi_ringkas) + '</span></div>'
            + '<p class="muted text-sm" style="margin:0">“' + esc(t.kutipan) + '”</p>'
            + '<div style="color:var(--accent)">' + w.icon('star', 14).repeat(t.rating || 5) + '</div>'
            + '</article>';
        }).join('')
      + '    </div>'
      + '  </section>'
      + '  <section class="stack-sm">'
      + '    <h2 class="h2-title">Pertanyaan Umum (FAQ)</h2>'
      + '    <details class="faq-item" open><summary>Apakah harga buyback di GoldVest masih dipotong pajak PPh 22 seperti di butik resmi?<span>+</span></summary><p>Tidak. Harga buyback GoldVest yang ditampilkan dan disepakati saat kunci harga sudah <strong>NET (terima bersih 100%)</strong> tanpa potongan pajak atau admin. Sebagai perbandingan, di butik resmi transaksi buyback di atas Rp10 juta masih dipotong PPh 22 sebesar 1,5% (pemegang NPWP) atau 3% (non-NPWP) plus materai.</p></details>'
      + '    <details class="faq-item"><summary>Apakah GoldVest menerima emas batangan tanpa nota pembelian?<span>+</span></summary><p>Ya, selama fisik emas dan kemasan/sertifikat asli lolos pengecekan fisik bersama saat COD, serta penjual menandatangani pernyataan keabsahan kepemilikan pada Tanda Terima.</p></details>'
      + '    <details class="faq-item"><summary>Di mana saja area COD resmi GoldVest?<span>+</span></summary><p>Area layanan kami mencakup seluruh wilayah Jakarta &amp; Sekitarnya (Jakarta Pusat, Selatan, Timur, Barat, Utara, Kota/Kab. Bekasi, Depok, Tangerang, Tangerang Selatan, dan Bogor) di lokasi publik ber-CCTV (lobi bank / mall).</p></details>'
      + '    <details class="faq-item"><summary>Bagaimana perbedaan Beli-Putus dan Akad Wakalah?<span>+</span></summary><p>Pada Beli-Putus, GoldVest membeli langsung emas Anda di tempat. Pada Akad Wakalah (umumnya gramasi besar 50g–100g+), GoldVest menjadi wakil tepercaya untuk mencarikan bandar/pembeli dengan harga optimal dan ujrah (fee) yang disepakati di awal.</p></details>'
      + '    <details class="faq-item"><summary>Bagaimana cara mengecek keaslian PDF Nota / Akad QR?<span>+</span></summary><p>Pindai QR Code pada dokumen PDF Anda atau masukkan kode dokumen (GV-DOC-...) di halaman Lacak &amp; Cek QR untuk melihat status validasi resmi GoldVest.</p></details>'
      + '  </section>'
      + '  <div class="card row-between" style="background:var(--primary);color:#fff;border-color:rgba(207,168,74,0.4)">'
      + '    <div><h2 class="h2-title" style="color:#fff">Siap cek nilai emas fisikmu hari ini?</h2><p style="margin:4px 0 0;color:rgba(255,255,255,0.8)">Estimasi instan 10 detik tanpa login, kunci harga sebelum COD.</p></div>'
      + '    <a href="#/" class="btn btn-gold btn-lg">Hitung Nilai Emasmu Sekarang</a>'
      + '  </div>'
      + '</div>';
  }

  w.GVPublic = {
    renderHome: renderHome,
    renderPrices: renderPrices,
    renderCatalog: renderCatalog,
    renderTrack: renderTrack,
    renderSharia: renderSharia,
    getPublicData: getPublicData
  };
})(window);

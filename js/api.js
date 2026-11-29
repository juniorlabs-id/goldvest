/**
 * ============================================================================
 * GOLDVEST — TURBO API CLIENT, SWR CACHE, BATCHER & DEMO FALLBACK
 * Mengimplementasikan: gas-pro-api + gas-instant-ux-pro + gas-scale-turbo
 * ============================================================================
 */
(function (w) {
  'use strict';

  const LS_PREFIX = 'gv:v1:';
  const CFG = w.GOLDVEST_CONFIG || {};
  const READ_ACTIONS = /^(publicBundle|trackStatus|verifyDoc|adminBootstrap|adminDashboard|adminPrices|adminLeads|adminCatalog|adminOrders|adminPartners|adminLedger|adminTestimonials|adminSettings|batch)$/;

  function isDemoMode() {
    const u = String(CFG.GAS_URL || '');
    return !u || /GANTI|XXXX/i.test(u) || !/^https:\/\/script\.google\.com\//.test(u);
  }

  // ---------- Storage & Hash ----------
  const Store = {
    get: function (k, def) {
      try {
        const raw = localStorage.getItem(LS_PREFIX + k);
        return raw ? JSON.parse(raw) : def;
      } catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(LS_PREFIX + k, JSON.stringify(v)); } catch (e) {}
    },
    del: function (k) {
      try { localStorage.removeItem(LS_PREFIX + k); } catch (e) {}
    }
  };

  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h + ':' + s.length;
  }

  // ---------- Profiler (Perf.table() / Perf.summary() di Console) ----------
  const Perf = {
    rows: [],
    add: function (action, total, server, cached) {
      this.rows.push({
        action: action,
        totalMs: total,
        serverMs: server != null ? server : null,
        netMs: server != null ? Math.max(0, total - server) : null,
        cached: !!cached,
        at: new Date().toLocaleTimeString('id-ID')
      });
      if (this.rows.length > 200) this.rows.shift();
    },
    table: function () { console.table(this.rows.slice(-30)); },
    summary: function () {
      const m = {};
      this.rows.forEach(function (r) {
        if (!m[r.action]) m[r.action] = { n: 0, total: 0, srv: 0, hit: 0 };
        m[r.action].n++;
        m[r.action].total += r.totalMs;
        m[r.action].srv += r.serverMs || 0;
        if (r.cached) m[r.action].hit++;
      });
      const out = Object.keys(m).map(function (k) {
        return {
          action: k, calls: m[k].n,
          avgTotalMs: Math.round(m[k].total / m[k].n),
          avgServerMs: Math.round(m[k].srv / m[k].n),
          cacheHits: m[k].hit
        };
      });
      console.table(out);
    }
  };
  w.Perf = Perf;

  // ---------- Sesi Admin (Token HMAC jangka pendek) ----------
  const Auth = {
    getToken: function () { return Store.get('admin_token', ''); },
    getUser: function () { return Store.get('admin_user', null); },
    setSession: function (token, user) {
      Store.set('admin_token', token);
      Store.set('admin_user', user);
    },
    clear: function () {
      Store.del('admin_token');
      Store.del('admin_user');
    },
    isLoggedIn: function () { return !!this.getToken(); }
  };

  // ---------- Warmup 3 Lapis dari Browser ----------
  function warmUpServer(scope) {
    if (isDemoMode()) return;
    const key = 'gv_warm_' + scope;
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last < 240000) return; // maks 1x per 4 menit per lingkup
    sessionStorage.setItem(key, String(Date.now()));
    try {
      fetch(CFG.GAS_URL + '?w=' + encodeURIComponent(scope), { mode: 'no-cors' }).catch(function () {});
    } catch (e) {}
  }

  // ---------- Async Drain Notifikasi ----------
  let _drainTimer = null;
  function scheduleDrain(attempt) {
    if (isDemoMode()) return;
    clearTimeout(_drainTimer);
    _drainTimer = setTimeout(async function () {
      try {
        const r = await apiRaw('drain', {});
        if (r && r.success && r.data && r.data.left > 0 && (attempt || 0) < 3) {
          scheduleDrain((attempt || 0) + 1);
        }
      } catch (e) {}
    }, 450);
  }

  // ---------- Seed Data Default / Mode Pratinjau Lokal ----------
  const BRANDS = ['Antam', 'Galeri 24', 'UBS', 'Lotus Archi', 'HRTA Gold', 'Waris Sampoerna'];
  const WEIGHTS = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 3, 4, 5, 10, 25, 50, 100, 250, 500, 1000];
  const OFFICIAL_WEIGHTS_BY_BRAND = {
    'Antam':           [0.5, 1, 2, 3, 5, 10, 25, 50, 100, 250, 500, 1000],
    'Galeri 24':       [0.5, 1, 2, 5, 10, 25, 50, 100, 250, 500, 1000],
    'UBS':             [0.05, 0.1, 0.25, 0.5, 1, 2, 3, 4, 5, 10, 25, 50, 100],
    'Lotus Archi':     [0.1, 0.2, 0.5, 1, 2, 5, 10, 25, 50, 100],
    'HRTA Gold':       [0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 125, 150, 175, 200, 250, 500, 1000],
    'Waris Sampoerna': [0.5, 1, 2, 5, 10, 25, 50, 100]
  };

  function buildSeedPrices() {
    const base1g = {
      'Antam': 2514000, 'Galeri 24': 2372000, 'UBS': 2298100,
      'Lotus Archi': 2303000, 'HRTA Gold': 2305000, 'Waris Sampoerna': 2432000
    };
    const bb1g = {
      'Antam': 2171000, 'Galeri 24': 2233000, 'UBS': 2155000,
      'Lotus Archi': 2170000, 'HRTA Gold': 2169000, 'Waris Sampoerna': 2301000
    };
    const out = [];
    BRANDS.forEach(function (merek) {
      (OFFICIAL_WEIGHTS_BY_BRAND[merek] || [0.5, 1, 2, 5, 10, 25, 50, 100]).forEach(function (g) {
        const pasaran = Math.round((base1g[merek] * g * (g >= 50 ? 0.978 : g >= 10 ? 0.985 : 1)) / 1000) * 1000;
        const bbResmi = Math.round((bb1g[merek] * g) / 1000) * 1000;
        const bonus = g >= 0.5 ? Math.round(10000 * g) : Math.round((10000 * g) / 500) * 500;
        const bbGv = bbResmi + bonus;
        const jualGv = pasaran >= 100000 ? Math.round((pasaran * 0.995) / 1000) * 1000 : pasaran;
        const spreadRp = Math.max(0, jualGv - bbGv);
        const spreadPct = jualGv > 0 ? Math.round((spreadRp / jualGv) * 10000) / 100 : 0;
        out.push({
          id_harga: merek.toUpperCase().replace(/\s+/g, '') + '_' + g,
          merek: merek, gramasi: g,
          pasaranResmi: pasaran, buybackResmi: bbResmi, bonusGv: bonus, buybackGv: bbGv, jualGv: jualGv,
          harga_pasaran_resmi: pasaran, harga_buyback_resmi: bbResmi, bonus_buyback_gv: bonus,
          harga_buyback_gv: bbGv, harga_jual_gv: jualGv, spread_rp: spreadRp, spread_persen: spreadPct,
          updatedAt: 'Hari ini'
        });
      });
    });
    return out;
  }

  function getDemoDB() {
    let db = Store.get('demo_db', null);
    if (db) return db;
    const prices = buildSeedPrices();
    db = {
      settings: {
        BRAND_NAMA: 'GoldVest',
        WA_ADMIN: CFG.DEFAULT_WA_ADMIN || '08119876543',
        EMAIL_ADMIN: 'owner@goldvest.id',
        AREA_LAYANAN: 'Jakarta & Sekitarnya',
        APP_URL: CFG.DOMAIN || 'https://goldvest.id',
        ALOKASI_BPJS_PCT: '60',
        ALOKASI_TABUNG_PCT: '25',
        ALOKASI_NIKMAT_PCT: '15',
        TARGET_MINGGUAN_GRAM: '5',
        TARGET_CADANGAN_GRAM: '1000',
        DEFAULT_BONUS_BUYBACK_PER_G: '10000',
        NOTIF_WA_AKTIF: 'TIDAK',
        NOTIF_TELEGRAM_AKTIF: 'TIDAK',
        NOTIF_EMAIL_AKTIF: 'YA',
        PRICE_LAST_SYNC: '26 Nov 2026 · 08:45 WIB',
        PRICE_SYNC_STATUS: 'auto',
        DISCLAIMER_HARGA: 'Perkiraan berdasarkan harga harian, harga final disepakati sebelum bertemu.'
      },
      prices: prices,
      catalog: [
        { id_stok: 'STK-001', id: 'STK-001', sumber_stok: 'Pribadi', sumber: 'Pribadi', merek: 'Antam', gramasi: 25, jumlah_keping: 1, keping: 1, tahun_seri: '2025 CertiEye', tahun: '2025 CertiEye', kelengkapan: 'Sertifikat & Kemasan Utuh', harga_modal_atau_bandar: 58750000, harga_jual_publik: 59750000, harga: 59750000, lokasi_area: 'Jakarta Selatan', area: 'Jakarta Selatan', foto_url: '', foto: '', status: 'Ready', tampil_publik: 'TRUE' },
        { id_stok: 'STK-002', id: 'STK-002', sumber_stok: 'Jaringan_Toko', sumber: 'Jaringan_Toko', merek: 'UBS', gramasi: 10, jumlah_keping: 1, keping: 1, tahun_seri: '2025', tahun: '2025', kelengkapan: 'Blister Segel Utuh', harga_modal_atau_bandar: 23150000, harga_jual_publik: 23850000, harga: 23850000, lokasi_area: 'Kota Bekasi', area: 'Kota Bekasi', foto_url: '', foto: '', status: 'Ready', tampil_publik: 'TRUE' },
        { id_stok: 'STK-003', id: 'STK-003', sumber_stok: 'Pribadi', sumber: 'Pribadi', merek: 'Galeri 24', gramasi: 5, jumlah_keping: 1, keping: 1, tahun_seri: '2025', tahun: '2025', kelengkapan: 'Sertifikat & Segel Utuh', harga_modal_atau_bandar: 11580000, harga_jual_publik: 11950000, harga: 11950000, lokasi_area: 'Jakarta Timur', area: 'Jakarta Timur', foto_url: '', foto: '', status: 'Ready', tampil_publik: 'TRUE' }
      ],
      leads: [
        { kode_lead: 'GV-BB-20261126-001', created_at: '2026-11-26T02:10:00Z', nama_penjual: 'Bpk. Hendra', no_wa: '081288901122', kota_area: 'Bekasi Barat', merek: 'Antam', gramasi: 100, jumlah_keping: 1, tahun_kemasan: '2025', kelengkapan: 'Sertifikat, Kemasan', estimasi_awal: 235000000, harga_terkunci: 235000000, batas_waktu_kunci: '26 Nov 2026 · 17:00 WIB', skema_deal: 'wakalah_makelar', id_bandar_tujuan: 'MIT-001', status: 'Terkunci', checklist_cod_json: JSON.stringify({ s1: true, s2: true, s3: true, s4: true, s5: false, s6: false, c1: false, c2: false, c3: false, c4: false, c5: false, c6: false }), catatan: 'COD di Bank BCA Summarecon Bekasi' },
        { kode_lead: 'GV-BB-20261126-002', created_at: '2026-11-26T03:00:00Z', nama_penjual: 'Ibu Maya', no_wa: '081377665544', kota_area: 'Jakarta Selatan', merek: 'UBS', gramasi: 25, jumlah_keping: 1, tahun_kemasan: '2024', kelengkapan: 'Sertifikat, Kemasan, Nota', estimasi_awal: 57625000, harga_terkunci: 57625000, batas_waktu_kunci: '26 Nov 2026 · 16:00 WIB', skema_deal: 'beli_putus', id_bandar_tujuan: 'MIT-002', status: 'Proses_COD', checklist_cod_json: JSON.stringify({ s1: true, s2: true, s3: true, s4: true, s5: true, s6: true, c1: true, c2: false, c3: false, c4: false, c5: false, c6: false }), catatan: '' },
        { kode_lead: 'GV-BB-20261126-003', created_at: '2026-11-26T04:15:00Z', nama_penjual: 'Bpk. Dedi', no_wa: '085611223344', kota_area: 'Jakarta Timur', merek: 'Galeri 24', gramasi: 10, jumlah_keping: 1, tahun_kemasan: '2025', kelengkapan: 'Sertifikat, Kemasan', estimasi_awal: 23150000, harga_terkunci: 0, batas_waktu_kunci: '', skema_deal: 'beli_putus', id_bandar_tujuan: '', status: 'Baru', checklist_cod_json: '{}', catatan: '' }
      ],
      orders: [
        { kode_order: 'GV-OR-20261126-001', created_at: '2026-11-26T04:30:00Z', id_stok: 'STK-001', nama_pembeli: 'Ibu Nadia', no_wa: '081233445566', kota_area: 'Jakarta Selatan', merek: 'Antam', gramasi: 25, jumlah_keping: 1, harga_deal: 59750000, lokasi_cod: 'Bank Mandiri Kemang', jadwal_cod: 'Besok 13:00 WIB', status: 'Baru', catatan: '' }
      ],
      partners: [
        { id_mitra: 'MIT-001', kategori: 'Toko_Emas', nama_mitra: 'Toko Emas Rekanan Bekasi', nama_kontak: 'Koh Rudi', no_wa: '081122334455', kota_area: 'Kota Bekasi', pin_gmaps_url: 'https://maps.google.com/?q=Bekasi', harga_beli_referensi_5g: 12050000, harga_jual_referensi_5g: 12350000, sistem_komisi: 'Selisih / Putus', sikap: 'R', catatan: 'Menerima gramasi 25g-100g' },
        { id_mitra: 'MIT-002', kategori: 'Bandar', nama_mitra: 'Bandar Sentra Cikini', nama_kontak: 'Pak Dedi', no_wa: '081399007766', kota_area: 'Jakarta Pusat', pin_gmaps_url: 'https://maps.google.com/?q=Cikini+Jakarta', harga_beli_referensi_5g: 12000000, harga_jual_referensi_5g: 12300000, sistem_komisi: 'Fee 1.5%', sikap: 'R', catatan: 'Dana cair cepat via setor ATM' },
        { id_mitra: 'MIT-003', kategori: 'Rekan_Makelar', nama_mitra: 'Rekan Goldflipper Jaktim', nama_kontak: 'Mas Wahyu', no_wa: '085621213434', kota_area: 'Jakarta Timur', pin_gmaps_url: '', harga_beli_referensi_5g: 11950000, harga_jual_referensi_5g: 12280000, sistem_komisi: 'Bagi Hasil 50:50', sikap: 'N', catatan: 'Kolaborasi gramasi besar' }
      ],
      ledger: [
        { kode_transaksi: 'GV-TRX-20261126-001', tanggal_selesai: '2026-11-26T05:00:00Z', kode_lead_atau_order: 'GV-BB-20261125-009', skema: 'Wakalah_Fee_2_Sisi', merek: 'Antam', gramasi_total: 100, no_seri_emas: 'SN-ANT-894201', pihak_penjual: 'Bpk. Ridwan', pihak_pembeli_atau_bandar: 'Toko Emas Rekanan Bekasi', harga_beli_atau_nilai_transaksi: 235000000, harga_jual: 235000000, fee_penjual: 2350000, fee_pembeli: 2350000, bagi_hasil_rekan: 0, biaya_operasional: 150000, profit_bersih_telur_emas: 4550000, alokasi_cadangan_bpjs: 2730000, alokasi_tabung_emas: 1137500, alokasi_dinikmati: 682500, metode_bayar: 'Setor_Tunai_ATM', doc_jenis: 'Surat Akad Wakalah', doc_pdf_url: '', doc_hash_verifikasi: 'GV-DOC-20261126-884A' },
        { kode_transaksi: 'GV-TRX-20261125-002', tanggal_selesai: '2026-11-25T07:30:00Z', kode_lead_atau_order: 'GV-BB-20261125-004', skema: 'Beli_Putus', merek: 'Galeri 24', gramasi_total: 50, no_seri_emas: 'G24-2025-55210', pihak_penjual: 'Ibu Sinta', pihak_pembeli_atau_bandar: 'Bandar Sentra Cikini', harga_beli_atau_nilai_transaksi: 115750000, harga_jual: 118000000, fee_penjual: 0, fee_pembeli: 0, bagi_hasil_rekan: 0, biaya_operasional: 100000, profit_bersih_telur_emas: 2150000, alokasi_cadangan_bpjs: 1290000, alokasi_tabung_emas: 537500, alokasi_dinikmati: 322500, metode_bayar: 'Transfer_Mutasi_Valid', doc_jenis: 'Tanda Terima Serah Terima Emas', doc_pdf_url: '', doc_hash_verifikasi: 'GV-DOC-20261125-441B' }
      ],
      testimonials: [
        { id_testi: 'TST-001', id: 'TST-001', tanggal: '22 Nov 2026', nama_inisial: 'Bpk. R · Bekasi', nama: 'Bpk. R · Bekasi', area: 'Kota Bekasi', jenis_transaksi: 'Buyback', jenis: 'Buyback', gramasi_ringkas: '50 g', gramasi: '50 g', kutipan: 'Harga dikunci lewat WA sebelum ketemu di bank daerah Galaxy. Setor tunai langsung di mesin ATM, sangat tenang dan transparan.', rating: 5, tampil_publik: 'TRUE' },
        { id_testi: 'TST-002', id: 'TST-002', tanggal: '19 Nov 2026', nama_inisial: 'Ibu S · Jakarta Selatan', nama: 'Ibu S · Jakarta Selatan', area: 'Jakarta Selatan', jenis_transaksi: 'Buyback', jenis: 'Buyback', gramasi_ringkas: '25 g', gramasi: '25 g', kutipan: 'Dapat harga lebih tinggi dari buyback butik dan langsung terbit PDF Tanda Terima ber-QR resmi. Proses cepat tidak bertele-tele.', rating: 5, tampil_publik: 'TRUE' },
        { id_testi: 'TST-003', id: 'TST-003', tanggal: '15 Nov 2026', nama_inisial: 'Bpk. A · Jakarta Timur', nama: 'Bpk. A · Jakarta Timur', area: 'Jakarta Timur', jenis_transaksi: 'Pembelian', jenis: 'Pembelian', gramasi_ringkas: '10 g', gramasi: '10 g', kutipan: 'Beli Antam CertiEye dari katalog ready, cek aplikasi CertiEye bareng di lokasi COD lalu transfer mutasi langsung. Amanah.', rating: 5, tampil_publik: 'TRUE' }
      ],
      secrets: {
        FONNTE_TOKEN: { ada: false, samar: '' },
        TELEGRAM_BOT_TOKEN: { ada: false, samar: '' },
        TELEGRAM_CHAT_ID: { ada: false, samar: '' }
      }
    };
    Store.set('demo_db', db);
    return db;
  }

  function saveDemoDB(db) { Store.set('demo_db', db); }

  function computeDemoDashboard(db) {
    let totalGram = 0, totalPutaran = 0, totalProfit = 0, alokasiBpjs = 0, alokasiTabung = 0, alokasiNikmat = 0;
    const byBrand = {};
    db.ledger.forEach(function (r) {
      totalGram += Number(r.gramasi_total) || 0;
      totalPutaran += Number(r.harga_jual) || Number(r.harga_beli_atau_nilai_transaksi) || 0;
      totalProfit += Number(r.profit_bersih_telur_emas) || 0;
      alokasiBpjs += Number(r.alokasi_cadangan_bpjs) || 0;
      alokasiTabung += Number(r.alokasi_tabung_emas) || 0;
      alokasiNikmat += Number(r.alokasi_dinikmati) || 0;
      byBrand[r.merek] = (byBrand[r.merek] || 0) + (Number(r.gramasi_total) || 0);
    });
    return {
      kpi: {
        dealMingguIni: db.ledger.length,
        totalDeals: db.ledger.length,
        totalGram: totalGram,
        totalPutaran: totalPutaran,
        totalProfit: totalProfit,
        alokasiBpjs: alokasiBpjs,
        alokasiTabung: alokasiTabung,
        alokasiNikmat: alokasiNikmat,
        estCadanganGram: Math.round((alokasiTabung / 2350000) * 10) / 10,
        targetMingguanGram: Number(db.settings.TARGET_MINGGUAN_GRAM) || 5,
        targetCadanganGram: Number(db.settings.TARGET_CADANGAN_GRAM) || 1000,
        leadBaruCount: db.leads.filter(function (l) { return l.status === 'Baru' || l.status === 'Nego'; }).length,
        orderBaruCount: db.orders.filter(function (o) { return o.status === 'Baru'; }).length
      },
      byBrand: byBrand,
      byMonth: [
        { bulan: '2026-07', gram: 95, profit: 6400000 },
        { bulan: '2026-08', gram: 130, profit: 9100000 },
        { bulan: '2026-09', gram: 110, profit: 7850000 },
        { bulan: '2026-10', gram: 165, profit: 11900000 },
        { bulan: '2026-11', gram: totalGram, profit: totalProfit }
      ],
      recentLeads: db.leads.slice(0, 6)
    };
  }

  function demoDispatch(action, data) {
    const db = getDemoDB();
    const ok = function (d, m) { return { success: true, data: d, message: m || 'OK (Mode Pratinjau Lokal)', ms: 4, demo: true }; };
    const fail = function (m) { return { success: false, data: null, message: m, ms: 3, demo: true }; };
    const wa62 = String(db.settings.WA_ADMIN || '08119876543').replace(/^0/, '62');

    if (action === 'publicBundle') {
      return ok({
        settings: db.settings, brands: BRANDS, weights: WEIGHTS, prices: db.prices,
        catalog: db.catalog.filter(function (c) { return c.status === 'Ready' && String(c.tampil_publik) === 'TRUE'; }),
        testimonials: db.testimonials.filter(function (t) { return String(t.tampil_publik) === 'TRUE'; }),
        generatedAt: db.settings.PRICE_LAST_SYNC
      });
    }
    if (action === 'createLead' || action === 'createLeadAdmin') {
      const kode = 'GV-BB-20261126-' + String(db.leads.length + 1).padStart(3, '0');
      const rec = {
        kode_lead: kode, created_at: new Date().toISOString(),
        nama_penjual: data.nama, no_wa: data.no_wa, kota_area: data.kota_area,
        merek: data.merek, gramasi: Number(data.gramasi) || 1, jumlah_keping: Number(data.jumlah_keping) || 1,
        kelengkapan: Array.isArray(data.kelengkapan) ? data.kelengkapan.join(', ') : (data.kelengkapan || ''),
        estimasi_awal: Number(data.estimasi_awal) || 0, harga_terkunci: Number(data.harga_terkunci) || 0,
        batas_waktu_kunci: data.batas_waktu_kunci || '', skema_deal: data.skema_deal || 'beli_putus',
        id_bandar_tujuan: data.id_bandar_tujuan || '', status: data.status || 'Baru',
        checklist_cod_json: '{}', catatan: data.catatan || ''
      };
      db.leads.unshift(rec); saveDemoDB(db);
      const waText = 'Assalamu\'alaikum Admin GoldVest, pengajuan buyback:\n• Kode: ' + kode + '\n• Nama: ' + rec.nama_penjual + '\n• Emas: ' + rec.merek + ' ' + rec.gramasi + 'g × ' + rec.jumlah_keping + '\n• Area: ' + rec.kota_area + '\n#BuybackGoldVest #' + kode;
      return ok({ kode: kode, waUrl: 'https://wa.me/' + wa62 + '?text=' + encodeURIComponent(waText), record: rec }, 'Tersimpan (Mode Pratinjau Lokal): ' + kode);
    }
    if (action === 'createOrder') {
      const kode = 'GV-OR-20261126-' + String(db.orders.length + 1).padStart(3, '0');
      db.orders.unshift(Object.assign({ kode_order: kode, created_at: new Date().toISOString(), status: 'Baru' }, data));
      saveDemoDB(db);
      const waText = 'Assalamu\'alaikum Admin GoldVest, pesan COD:\n• Kode: ' + kode + '\n• Item: ' + data.merek + ' ' + data.gramasi + 'g\n• Nama: ' + data.nama_pembeli + '\n#BeliGoldVest #' + kode;
      return ok({ kode: kode, waUrl: 'https://wa.me/' + wa62 + '?text=' + encodeURIComponent(waText) }, 'Order tercatat: ' + kode);
    }
    if (action === 'trackStatus') {
      const k = String(data.kode || '').trim().toUpperCase();
      const l = db.leads.find(function (x) { return x.kode_lead.toUpperCase() === k; });
      if (l) return ok({ tipe: 'buyback', kode: l.kode_lead, nama: l.nama_penjual.slice(0, 3) + '***', item: l.merek + ' ' + l.gramasi + ' g × ' + l.jumlah_keping, area: l.kota_area, nominal: l.harga_terkunci || l.estimasi_awal, status: l.status, batasWaktu: l.batas_waktu_kunci, skema: l.skema_deal === 'wakalah_makelar' ? 'Akad Wakalah' : 'Beli-Putus' });
      const o = db.orders.find(function (x) { return x.kode_order.toUpperCase() === k; });
      if (o) return ok({ tipe: 'order', kode: o.kode_order, nama: o.nama_pembeli.slice(0, 3) + '***', item: o.merek + ' ' + o.gramasi + ' g', area: o.kota_area, nominal: o.harga_deal, status: o.status, batasWaktu: o.jadwal_cod, skema: 'Pembelian COD' });
      return fail('Kode transaksi tidak ditemukan. Contoh demo: GV-BB-20261126-001');
    }
    if (action === 'verifyDoc') {
      const k = String(data.kode || '').trim().toUpperCase();
      const t = db.ledger.find(function (x) { return x.doc_hash_verifikasi.toUpperCase() === k || x.kode_transaksi.toUpperCase() === k; });
      if (!t) return fail('Kode verifikasi tidak ditemukan. Contoh demo: GV-DOC-20261126-884A');
      return ok({ valid: true, kodeTransaksi: t.kode_transaksi, kodeVerifikasi: t.doc_hash_verifikasi, jenisDokumen: t.doc_jenis, tanggal: t.tanggal_selesai, merek: t.merek, gramasi: t.gramasi_total, noSeri: t.no_seri_emas, skema: t.skema, metodeBayar: t.metode_bayar });
    }
    if (action === 'auth.login') {
      if (!data.username || !data.password) return fail('Isi username dan sandi.');
      const user = { email: data.username, role: 'owner', nama: 'Owner GoldVest (Demo)' };
      return ok({ token: 'demo-token-' + Date.now(), me: user, boot: demoDispatch('adminBootstrap', {}).data }, 'Masuk dalam Mode Pratinjau Lokal.');
    }
    if (action === 'auth.logout') return ok(null, 'Keluar.');
    if (action === 'adminBootstrap') {
      return ok({
        dashboard: computeDemoDashboard(db),
        prices: { rows: db.prices, lastSync: db.settings.PRICE_LAST_SYNC, syncStatus: db.settings.PRICE_SYNC_STATUS, defaultBonus: Number(db.settings.DEFAULT_BONUS_BUYBACK_PER_G) || 10000 },
        leads: db.leads, catalog: db.catalog, orders: db.orders, partners: db.partners, ledger: db.ledger, testimonials: db.testimonials,
        settings: { settings: db.settings, secrets: db.secrets, adminUser: 'owner@goldvest.id', keepWarm: true }
      });
    }
    if (action === 'adminDashboard') return ok(computeDemoDashboard(db));
    if (action === 'adminPrices') return ok({ rows: db.prices, lastSync: db.settings.PRICE_LAST_SYNC, syncStatus: db.settings.PRICE_SYNC_STATUS, defaultBonus: Number(db.settings.DEFAULT_BONUS_BUYBACK_PER_G) || 10000 });
    if (action === 'adminLeads') return ok(db.leads);
    if (action === 'adminCatalog') return ok(db.catalog);
    if (action === 'adminOrders') return ok(db.orders);
    if (action === 'adminPartners') return ok(db.partners);
    if (action === 'adminLedger') return ok(db.ledger);
    if (action === 'adminTestimonials') return ok(db.testimonials);
    if (action === 'adminSettings') return ok({ settings: db.settings, secrets: db.secrets, adminUser: 'owner@goldvest.id', keepWarm: true });
    if (action === 'batch') {
      const out = {};
      (data.calls || []).forEach(function (c) { out[c.action] = demoDispatch(c.action, c.data || {}); });
      return ok(out);
    }
    if (action === 'syncPricesAuto') {
      db.settings.PRICE_LAST_SYNC = new Date().toLocaleString('id-ID') + ' WIB';
      saveDemoDB(db);
      return ok({ synced: true, status: 'auto', lastSync: db.settings.PRICE_LAST_SYNC, rows: db.prices }, 'Sinkronisasi harga (Mode Demo) berhasil.');
    }
    if (action === 'savePrices') {
      (data.rows || []).forEach(function (u) {
        const idx = db.prices.findIndex(function (p) { return p.id_harga === u.id_harga; });
        if (idx > -1) {
          const merged = Object.assign(db.prices[idx], u, {
            pasaranResmi: Number(u.harga_pasaran_resmi) || db.prices[idx].pasaranResmi,
            buybackResmi: Number(u.harga_buyback_resmi) || db.prices[idx].buybackResmi,
            buybackGv: Number(u.harga_buyback_gv) || db.prices[idx].buybackGv,
            jualGv: Number(u.harga_jual_gv) || db.prices[idx].jualGv
          });
          merged.bonusGv = merged.buybackGv - merged.buybackResmi;
          merged.bonus_buyback_gv = merged.bonusGv;
          merged.spread_rp = Math.max(0, merged.jualGv - merged.buybackGv);
          merged.spread_persen = merged.jualGv ? Math.round((merged.spread_rp / merged.jualGv) * 10000) / 100 : 0;
        }
      });
      saveDemoDB(db);
      return ok({ lastSync: db.settings.PRICE_LAST_SYNC, rows: db.prices }, 'Harga disimpan (Mode Demo).');
    }
    if (action === 'updateLead') {
      const found = db.leads.find(function (l) { return l.kode_lead === data.kode_lead; });
      if (!found) return fail('Lead tidak ditemukan.');
      Object.assign(found, data);
      saveDemoDB(db);
      return ok(found, 'Lead diperbarui.');
    }
    if (action === 'completeDealAndPdf') {
      const kode = 'GV-TRX-20261126-' + String(db.ledger.length + 1).padStart(3, '0');
      const hash = 'GV-DOC-20261126-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const prof = Math.max(0, Number(data.profit_bersih_telur_emas) || 0);
      const rec = Object.assign({}, data, {
        kode_transaksi: kode, tanggal_selesai: new Date().toISOString(),
        alokasi_cadangan_bpjs: Math.round(prof * 0.6), alokasi_tabung_emas: Math.round(prof * 0.25),
        alokasi_dinikmati: Math.round(prof * 0.15), doc_hash_verifikasi: hash, doc_pdf_url: ''
      });
      db.ledger.unshift(rec);
      const l = db.leads.find(function (x) { return x.kode_lead === data.kode_lead_atau_order; });
      if (l) l.status = 'Selesai';
      saveDemoDB(db);
      return ok(rec, 'Transaksi selesai dicatat (Mode Demo). Pasang GAS_URL untuk PDF Drive otomatis!');
    }
    if (action === 'saveCatalogItem') {
      const id = data.id_stok || ('STK-' + String(db.catalog.length + 1).padStart(3, '0'));
      const item = Object.assign({ id_stok: id, id: id, status: 'Ready', tampil_publik: 'TRUE' }, data, {
        harga: Number(data.harga_jual_publik) || 0, area: data.lokasi_area || 'Bekasi', tahun: data.tahun_seri || '2025'
      });
      const idx = db.catalog.findIndex(function (c) { return c.id_stok === id; });
      if (idx > -1) db.catalog[idx] = item; else db.catalog.unshift(item);
      saveDemoDB(db);
      return ok(item, 'Stok katalog disimpan.');
    }
    if (action === 'deleteCatalogItem') {
      db.catalog = db.catalog.filter(function (c) { return c.id_stok !== data.id_stok; });
      saveDemoDB(db);
      return ok(null, 'Stok dihapus.');
    }
    if (action === 'updateOrderStatus') {
      const o = db.orders.find(function (x) { return x.kode_order === data.kode_order; });
      if (o) Object.assign(o, data);
      saveDemoDB(db);
      return ok(o, 'Status order diperbarui.');
    }
    if (action === 'savePartner') {
      const id = data.id_mitra || ('MIT-' + String(db.partners.length + 1).padStart(3, '0'));
      const rec = Object.assign({ id_mitra: id }, data);
      const idx = db.partners.findIndex(function (p) { return p.id_mitra === id; });
      if (idx > -1) db.partners[idx] = rec; else db.partners.push(rec);
      saveDemoDB(db);
      return ok(rec, 'Mitra disimpan.');
    }
    if (action === 'deletePartner') {
      db.partners = db.partners.filter(function (p) { return p.id_mitra !== data.id_mitra; });
      saveDemoDB(db);
      return ok(null, 'Mitra dihapus.');
    }
    if (action === 'saveTestimonial') {
      const id = data.id_testi || ('TST-' + String(db.testimonials.length + 1).padStart(3, '0'));
      const rec = Object.assign({ id_testi: id, id: id, nama: data.nama_inisial, jenis: data.jenis_transaksi, gramasi: data.gramasi_ringkas }, data);
      const idx = db.testimonials.findIndex(function (t) { return t.id_testi === id; });
      if (idx > -1) db.testimonials[idx] = rec; else db.testimonials.unshift(rec);
      saveDemoDB(db);
      return ok(rec, 'Testimoni disimpan.');
    }
    if (action === 'saveSettings') {
      Object.assign(db.settings, data);
      saveDemoDB(db);
      return ok({ settings: db.settings, secrets: db.secrets, adminUser: 'owner@goldvest.id', keepWarm: true }, 'Pengaturan disimpan.');
    }
    if (action === 'rahasia.simpan') {
      if (data.nilai === '__HAPUS__') db.secrets[data.kunci] = { ada: false, samar: '' };
      else db.secrets[data.kunci] = { ada: true, samar: String(data.nilai).slice(0, 4) + '••••••' + String(data.nilai).slice(-3) };
      saveDemoDB(db);
      return ok(Object.assign({ kunci: data.kunci }, db.secrets[data.kunci]), 'Rahasia tersimpan (Mode Demo).');
    }
    if (action === 'testNotif') return ok({ processed: 1, left: 0 }, 'Tes notifikasi simulasi sukses.');
    if (action === 'importData') {
      return ok({
        source: { name: 'Spreadsheet Lama (Simulasi)', id: data.source || 'DEMO' },
        dryRun: data.dryRun !== false,
        report: {
          Direktori_Jaringan: { source: 5, inserted: 3, updated: 0, skipped: 2 },
          Peluang_Buyback: { source: 12, inserted: 10, updated: 2, skipped: 0 },
          Transaksi_BPJS: { source: 24, inserted: 24, updated: 0, skipped: 0 }
        },
        warnings: ['Mode Pratinjau Lokal — hubungkan GAS_URL untuk membaca Spreadsheet lama asli Anda.']
      }, 'Dry-run simulasi selesai.');
    }
    return ok(null);
  }

  // ---------- Core Fetch (CORS-safe text/plain + In-flight Dedupe + Write Epoch) ----------
  const _inflight = {};
  let _writeEpoch = 0;

  async function apiRaw(action, data) {
    const t0 = Date.now();
    if (isDemoMode()) {
      const res = demoDispatch(action, data || {});
      Perf.add(action, Date.now() - t0, res.ms, true);
      return res;
    }
    try {
      const payload = { action: action, data: data || {} };
      const tok = Auth.getToken();
      if (tok) payload.token = tok;

      const resp = await fetch(CFG.GAS_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const json = await resp.json();
      Perf.add(action, Date.now() - t0, json.ms, json.cached);
      if (json.nq > 0) scheduleDrain(0);
      if (!json.success && json.code === 'UNAUTHORIZED') {
        Auth.clear();
        if (location.hash.indexOf('#/admin') === 0 && location.hash !== '#/admin/login') {
          location.hash = '#/admin/login';
        }
      }
      return json;
    } catch (err) {
      Perf.add(action, Date.now() - t0, null, false);
      return { success: false, data: null, message: 'Koneksi ke server gagal: ' + err.message };
    }
  }

  async function api(action, data) {
    const isRead = READ_ACTIONS.test(action);
    if (!isRead) {
      _writeEpoch++;
      return apiRaw(action, data);
    }
    const key = _writeEpoch + '|' + action + '|' + Auth.getToken().slice(0, 12) + '|' + JSON.stringify(data || {});
    if (_inflight[key]) return _inflight[key];
    const p = apiRaw(action, data);
    _inflight[key] = p;
    p.then(function () { delete _inflight[key]; }, function () { delete _inflight[key]; });
    return p;
  }

  // ---------- Batcher (gas-scale-turbo: gabung baca paralel jadi 1 POST batch) ----------
  const Batcher = {
    q: null,
    add: function (action, data) {
      const self = this;
      return new Promise(function (resolve) {
        if (!self.q) {
          self.q = [];
          setTimeout(function () { self.flush(); }, 0);
        }
        self.q.push({ action: action, data: data || {}, resolve: resolve });
      });
    },
    flush: async function () {
      const batch = this.q || [];
      this.q = null;
      if (!batch.length) return;
      if (batch.length === 1) {
        const one = batch[0];
        one.resolve(await api(one.action, one.data));
        return;
      }
      const calls = [];
      const seen = {};
      batch.forEach(function (item) {
        if (!seen[item.action]) {
          seen[item.action] = true;
          calls.push({ action: item.action, data: item.data });
        }
      });
      const res = await api('batch', { calls: calls.slice(0, 10) });
      batch.forEach(function (item) {
        if (res.success && res.data && res.data[item.action]) item.resolve(res.data[item.action]);
        else item.resolve({ success: false, message: res.message || 'Gagal batch' });
      });
    }
  };
  function apiQ(action, data) { return Batcher.add(action, data); }

  // ---------- SWR Helper (0ms cache render + background revalidate) ----------
  async function swr(cacheKey, action, payload, renderFn, opt) {
    opt = opt || {};
    const fresh = opt.fresh != null ? opt.fresh : 60000;
    const cached = Store.get(cacheKey, null);
    if (cached && cached.data) renderFn(cached.data, true);
    if (cached && !opt.force && (Date.now() - cached.t < fresh)) {
      return { success: true, data: cached.data, cached: true };
    }
    const res = await (opt.batch ? apiQ(action, payload) : api(action, payload));
    if (res && res.success) {
      const h = hashStr(JSON.stringify(res.data));
      Store.set(cacheKey, { t: Date.now(), h: h, data: res.data });
      if (!cached || cached.h !== h || opt.force) renderFn(res.data, false);
    } else if (!cached && opt.onError) {
      opt.onError(res);
    }
    return res;
  }

  // ---------- Client-Side Image Compressor (max 1200px, <= 800KB JPEG) ----------
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return resolve('');
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('Gagal membaca file gambar.')); };
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = function () { reject(new Error('Format gambar tidak valid.')); };
        img.onload = function () {
          const maxDim = 1280;
          let wImg = img.width, hImg = img.height;
          if (wImg > maxDim || hImg > maxDim) {
            const ratio = Math.min(maxDim / wImg, maxDim / hImg);
            wImg = Math.round(wImg * ratio);
            hImg = Math.round(hImg * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = wImg; canvas.height = hImg;
          canvas.getContext('2d').drawImage(img, 0, 0, wImg, hImg);
          let q = 0.78;
          let b64 = canvas.toDataURL('image/jpeg', q);
          while (b64.length > 950000 && q > 0.35) {
            q -= 0.12;
            b64 = canvas.toDataURL('image/jpeg', q);
          }
          resolve(b64);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ---------- Helpers Format & CSV Pajak ----------
  function formatRp(n) {
    const v = Math.round(Number(n) || 0);
    return 'Rp' + v.toLocaleString('id-ID');
  }
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function exportCsv(filename, headers, rows) {
    const esc = function (v) {
      const s = String(v == null ? '' : v).replace(/"/g, '""');
      return '"' + s + '"';
    };
    const lines = [headers.map(esc).join(',')].concat(
      rows.map(function (r) { return r.map(esc).join(','); })
    );
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  w.GVApi = {
    isDemoMode: isDemoMode,
    Store: Store,
    Auth: Auth,
    api: api,
    apiQ: apiQ,
    swr: swr,
    warmUpServer: warmUpServer,
    compressImage: compressImage,
    formatRp: formatRp,
    escHtml: escHtml,
    exportCsv: exportCsv,
    BRANDS: BRANDS,
    WEIGHTS: WEIGHTS,
    buildSeedPrices: buildSeedPrices
  };
})(window);

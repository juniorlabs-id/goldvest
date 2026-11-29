/**
 * ============================================================================
 * GOLDVEST — HIGH-DPI WA STATUS & IG FEED POSTER GENERATOR (HTML5 Canvas)
 * Story WA 9:16 (1080x1920) & Feed IG 4:5 (1080x1350) · Deep Navy & Gold
 * ============================================================================
 */
(function (w) {
  'use strict';

  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function formatRp(n) {
    return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  }

  function renderPoster(canvas, opts) {
    if (!canvas) return;
    const isStory = opts.format !== 'feed';
    const W = 1080;
    const H = isStory ? 1920 : 1350;
    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');
    const cfg = w.GOLDVEST_CONFIG || {};
    const brandName = (opts.brandName || cfg.BRAND_NAME || 'GOLDVEST').toUpperCase();
    const selectedBrand = opts.merek || 'Antam';
    const lastSync = opts.lastSync || new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    let waRaw = String(opts.waAdmin || cfg.DEFAULT_WA_ADMIN || '08561254689').replace(/[^\d]/g, '');
    if (waRaw.indexOf('62') === 0) waRaw = '0' + waRaw.slice(2);
    else if (waRaw && waRaw.charAt(0) !== '0') waRaw = '0' + waRaw;
    const waAdmin = waRaw || '08561254689';
    const area = opts.area || cfg.AREA_LAYANAN || 'Jakarta & Sekitarnya';
    const domainClean = String(opts.domain || cfg.DOMAIN || 'goldvest.web.id').replace(/^https?:\/\//i, '').replace(/\/+$/, '');

    // 1. Deep Navy Background + Radial Gold Ambient Glow
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#131B36');
    bgGrad.addColorStop(0.55, '#0F162D');
    bgGrad.addColorStop(1, '#090D1C');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.82, H * 0.12, 40, W * 0.82, H * 0.12, 620);
    glow.addColorStop(0, 'rgba(207, 168, 74, 0.28)');
    glow.addColorStop(1, 'rgba(207, 168, 74, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 2. Outer Gold Border Frame
    ctx.strokeStyle = 'rgba(207, 168, 74, 0.55)';
    ctx.lineWidth = 4;
    roundRect(ctx, 44, 44, W - 88, H - 88, 32);
    ctx.stroke();

    // 3. Header Crest & Brand
    let y = isStory ? 132 : 104;
    ctx.fillStyle = '#CFA84A';
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(brandName, W / 2, y);

    y += isStory ? 68 : 54;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 56px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HARGA BUYBACK HARI INI', W / 2, y);

    y += 46;
    ctx.fillStyle = '#E6E1D3';
    ctx.font = '600 27px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Logam Mulia ' + selectedBrand + '  •  ' + lastSync, W / 2, y);

    // Gold Pill Badge
    y += 34;
    const badgeW = 780, badgeH = 50;
    ctx.fillStyle = 'rgba(207, 168, 74, 0.18)';
    roundRect(ctx, (W - badgeW) / 2, y, badgeW, badgeH, 25);
    ctx.fill();
    ctx.strokeStyle = '#CFA84A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FBF5E6';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HARGA BUYBACK NET · TERIMA BERSIH TANPA POTONG PAJAK', W / 2, y + 33);

    // 4. Elevated Price Table Card (Menampilkan SEMUA gramasi sesuai tabel merek)
    const footY = H - (isStory ? 248 : 194);
    const cardTopMin = y + badgeH + (isStory ? 34 : 24);
    const maxCardH = Math.max(360, footY - cardTopMin - 24);
    const cardX = 76, cardW = W - 152;
    const rows = (opts.rows || []).slice().sort(function (a, b) {
      return Number(a.gramasi) - Number(b.gramasi);
    });
    const totalRows = Math.max(1, rows.length);
    const useTwoCols = !isStory && totalRows > 10;
    const headH = useTwoCols ? 56 : (totalRows > 12 ? 58 : 68);
    const padBot = 14;
    const rowsPerCol = useTwoCols ? Math.ceil(totalRows / 2) : totalRows;
    const maxRowH = isStory ? 114 : 92;
    const rowH = Math.min(maxRowH, Math.floor((maxCardH - headH - padBot) / rowsPerCol));
    const cardH = headH + rowsPerCol * rowH + padBot;
    const cardY = cardTopMin + Math.max(0, Math.floor((maxCardH - cardH) / 2));

    ctx.fillStyle = '#F8F6EE';
    roundRect(ctx, cardX, cardY, cardW, cardH, 26);
    ctx.fill();

    // Table Header Bar
    ctx.fillStyle = '#EFE9D8';
    roundRect(ctx, cardX, cardY, cardW, headH, 26);
    ctx.fill();
    ctx.fillRect(cardX, cardY + headH / 2, cardW, headH / 2);

    ctx.fillStyle = '#526077';
    ctx.font = '700 ' + (useTwoCols ? 18 : 21) + 'px "Plus Jakarta Sans", sans-serif';
    if (useTwoCols) {
      const halfW = cardW / 2;
      ctx.textAlign = 'left';
      ctx.fillText('GRAMASI', cardX + 26, cardY + headH / 2 + 7);
      ctx.fillText('GRAMASI', cardX + halfW + 26, cardY + headH / 2 + 7);
      ctx.textAlign = 'right';
      ctx.fillText('BUYBACK NET', cardX + halfW - 22, cardY + headH / 2 + 7);
      ctx.fillText('BUYBACK NET', cardX + cardW - 26, cardY + headH / 2 + 7);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText('GRAMASI', cardX + 38, cardY + headH / 2 + 8);
      ctx.textAlign = 'right';
      ctx.fillText('BUYBACK NET GOLDVEST', cardX + cardW - 38, cardY + headH / 2 + 8);
    }

    // Table Rows
    if (useTwoCols) {
      const halfW = cardW / 2;
      ctx.strokeStyle = '#DDD5C0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cardX + halfW, cardY + 12);
      ctx.lineTo(cardX + halfW, cardY + cardH - 12);
      ctx.stroke();

      const gramFont = rowH >= 78 ? 25 : 22;
      const priceFont = rowH >= 78 ? 27 : 24;
      rows.forEach(function (r, idx) {
        const col = idx < rowsPerCol ? 0 : 1;
        const rIdx = col === 0 ? idx : (idx - rowsPerCol);
        const colX = cardX + (col === 0 ? 0 : halfW);
        const ry = cardY + headH + rIdx * rowH;
        if (rIdx > 0) {
          ctx.strokeStyle = '#E6E1D3';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(colX + 20, ry);
          ctx.lineTo(colX + halfW - 20, ry);
          ctx.stroke();
        }
        const midY = ry + rowH / 2 + Math.round(priceFont * 0.34);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#131B36';
        ctx.font = '800 ' + gramFont + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(r.gramasi + ' g', colX + 26, midY);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#131B36';
        ctx.font = '800 ' + priceFont + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(formatRp(r.harga_buyback_gv || r.buybackGv), colX + halfW - (col === 0 ? 22 : 26), midY);
      });
    } else {
      const showSub = rowH >= 84;
      const gramFont = rowH >= 96 ? 34 : (rowH >= 74 ? 30 : 26);
      const priceFont = rowH >= 96 ? 38 : (rowH >= 74 ? 33 : 29);
      let ry = cardY + headH;
      rows.forEach(function (r, idx) {
        if (idx > 0) {
          ctx.strokeStyle = '#E6E1D3';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cardX + 30, ry);
          ctx.lineTo(cardX + cardW - 30, ry);
          ctx.stroke();
        }
        const midY = ry + rowH / 2 + Math.round(priceFont * 0.32);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#131B36';
        ctx.font = '800 ' + gramFont + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(selectedBrand + ' ' + r.gramasi + ' g', cardX + 38, midY);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#131B36';
        ctx.font = '800 ' + priceFont + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(formatRp(r.harga_buyback_gv || r.buybackGv), cardX + cardW - 38, showSub ? (midY - 8) : midY);

        if (showSub) {
          const bonus = Number(r.bonus_buyback_gv || r.bonusGv) || 0;
          const bbr = Number(r.harga_buyback_resmi || r.buybackResmi) || 0;
          if (bonus > 0 || bbr > 10000000) {
            ctx.fillStyle = '#166534';
            ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
            ctx.fillText(bbr > 10000000 ? 'Sudah NET · Tanpa potong PPh 22 butik' : ('Sudah NET · +' + formatRp(bonus) + ' di atas butik'), cardX + cardW - 38, midY + 20);
          }
        }
        ry += rowH;
      });
    }

    // 5. Sharia & COD Trust Footer
    ctx.fillStyle = '#CFA84A';
    roundRect(ctx, cardX, footY, cardW, 112, 22);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#131B36';
    ctx.font = '800 33px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WhatsApp COD: ' + waAdmin, W / 2, footY + 49);
    ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Area ' + area + '  ·  100% Emas Fisik  ·  Yadan bi Yadin (Tanpa Riba)', W / 2, footY + 87);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '500 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Emas Fisik. Harga Pasti. Transaksi Syariah.  •  ' + domainClean, W / 2, footY + 150);
  }

  function downloadPoster(canvas, type, filenameBase) {
    if (!canvas) return;
    const mime = type === 'png' ? 'image/png' : 'image/jpeg';
    const ext = type === 'png' ? 'png' : 'jpg';
    const a = document.createElement('a');
    a.href = canvas.toDataURL(mime, 0.92);
    a.download = (filenameBase || 'GoldVest-Harga-Harian') + '.' + ext;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  w.GVPoster = { renderPoster: renderPoster, downloadPoster: downloadPoster };
})(window);

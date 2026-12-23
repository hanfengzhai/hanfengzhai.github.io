(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const K = EduDeck.LabKit;
  if (!K) return;

  /* ------------------------------------------------------------------------
     Shared Geometric & Analytical Elasticity Helpers
     ------------------------------------------------------------------------ */

  function fitText(ctx, text, x, y, maxW) {
    if (typeof K.drawFittedText === 'function') {
      K.drawFittedText(ctx, text, x, y, maxW);
    } else if (maxW && maxW > 0) {
      ctx.fillText(text, x, y, maxW);
    } else {
      ctx.fillText(text, x, y);
    }
  }

  function drawTag(ctx, text, x, y, pal, opts) {
    const o = opts || {};
    ctx.save();
    ctx.font = o.font || K.FONTS.mono;
    const rawTw = ctx.measureText(text).width;
    const padX = 7;
    const maxTextW = o.maxW ? Math.max(24, o.maxW - padX * 2) : null;
    const tw = maxTextW ? Math.min(rawTw, maxTextW) : rawTw;
    const h = 22;
    const align = o.align || 'center';
    let rx = x - tw * 0.5 - padX;
    if (align === 'left') rx = x;
    else if (align === 'right') rx = x - tw - padX * 2;
    if (typeof o.minX === 'number' && rx < o.minX) rx = o.minX;
    if (typeof o.maxX === 'number' && rx + tw + padX * 2 > o.maxX) {
      rx = Math.max(typeof o.minX === 'number' ? o.minX : 0, o.maxX - tw - padX * 2);
    }
    const ry = y - h * 0.5;

    ctx.fillStyle = o.bg || K.withAlpha(pal.canvasBg || pal.bg, 0.90);
    ctx.fillRect(rx, ry, tw + padX * 2, h);
    if (o.border) {
      ctx.strokeStyle = o.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(rx + 0.5, ry + 0.5, tw + padX * 2 - 1, h - 1);
    }
    ctx.fillStyle = o.color || pal.inkStrong;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (maxTextW && rawTw > maxTextW) {
      fitText(ctx, text, rx + padX, y, maxTextW);
    } else {
      ctx.fillText(text, rx + padX, y);
    }
    ctx.restore();
  }

  function drawHatchWall(ctx, x, yTop, yBot, side, pal) {
    ctx.save();
    ctx.strokeStyle = pal.inkStrong;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.stroke();

    ctx.strokeStyle = pal.textMuted;
    ctx.lineWidth = 1.2;
    const step = 9;
    const dir = side < 0 ? -1 : 1;
    for (let y = yTop + 4; y <= yBot - 2; y += step) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * 10, y + 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPinSupport(ctx, cx, cy, pal) {
    ctx.save();
    ctx.fillStyle = K.withAlpha(pal.ink, 0.12);
    ctx.strokeStyle = pal.inkStrong;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 11, cy + 16);
    ctx.lineTo(cx + 11, cy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy + 16);
    ctx.lineTo(cx + 15, cy + 16);
    ctx.stroke();
    ctx.restore();
  }

  function drawRollerSupport(ctx, cx, cy, pal) {
    ctx.save();
    ctx.fillStyle = K.withAlpha(pal.ink, 0.12);
    ctx.strokeStyle = pal.inkStrong;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy + 7, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 16);
    ctx.lineTo(cx + 14, cy + 16);
    ctx.stroke();
    ctx.restore();
  }

  /* Exact analytical Kirsch solution around circular hole of radius a
     under far-field sigma_xx = s0, sigma_yy = beta * s0 */
  function kirschStress(r, theta, a, s0, beta) {
    const safeR = Math.max(r, a);
    const rho = a / safeR;
    const r2 = rho * rho;
    const r4 = r2 * r2;
    const c2 = Math.cos(2 * theta);
    const s2 = Math.sin(2 * theta);
    const srr = 0.5 * s0 * ((1 + beta) * (1 - r2) + (1 - beta) * (1 - 4 * r2 + 3 * r4) * c2);
    const stt = 0.5 * s0 * ((1 + beta) * (1 + r2) - (1 - beta) * (1 + 3 * r4) * c2);
    const srt = -0.5 * s0 * (1 - beta) * (1 + 2 * r2 - 3 * r4) * s2;
    const vm = Math.sqrt(Math.max(0, srr * srr - srr * stt + stt * stt + 3 * srt * srt));
    return { srr: srr, stt: stt, srt: srt, vm: vm };
  }

  /* ------------------------------------------------------------------------
     01 · Hero Background Lab: Breathing Elastic Continuum Grid
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('hero-elast', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mountEl.appendChild(canvas);

    let pal = api.getPalette();
    let tAnim = 0;

    function draw() {
      const fit = K.fitCanvas(canvas, 360, { minH: 320 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      /* Clear with pal.bg so the hero canvas blends seamlessly into the page */
      ctx.save();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const nx = 14;
      const ny = 8;
      const marginX = w * 0.08;
      const marginY = h * 0.12;
      const spanX = w - 2 * marginX;
      const spanY = h - 2 * marginY;

      const epsX = 0.075 * Math.sin(tAnim * 0.55);
      const nu = 0.32;
      const epsY = -nu * epsX;
      const gam = 0.055 * Math.sin(tAnim * 0.37 + 0.9);
      const cx0 = w * 0.5;
      const cy0 = h * 0.5;

      function deform(gx, gy) {
        const dx = gx - cx0;
        const dy = gy - cy0;
        const wave = 1 + 0.18 * Math.cos((dx / Math.max(1, spanX)) * Math.PI);
        const ux = (epsX * dx + 0.5 * gam * dy) * wave;
        const uy = (0.5 * gam * dx + epsY * dy) * wave;
        return { x: gx + ux, y: gy + uy };
      }

      /* Faint undeformed reference lattice nodes */
      ctx.fillStyle = K.withAlpha(pal.ink, 0.10);
      for (let ix = 0; ix <= nx; ix++) {
        for (let iy = 0; iy <= ny; iy++) {
          const gx = marginX + (ix / nx) * spanX;
          const gy = marginY + (iy / ny) * spanY;
          ctx.beginPath();
          ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* Deformed elastic continuum grid lines */
      ctx.strokeStyle = K.withAlpha(pal.teal, pal.theme === 'dark' ? 0.18 : 0.16);
      ctx.lineWidth = 1.1;
      for (let iy = 0; iy <= ny; iy++) {
        ctx.beginPath();
        for (let ix = 0; ix <= nx; ix++) {
          const pt = deform(marginX + (ix / nx) * spanX, marginY + (iy / ny) * spanY);
          if (ix === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
      for (let ix = 0; ix <= nx; ix++) {
        ctx.beginPath();
        for (let iy = 0; iy <= ny; iy++) {
          const pt = deform(marginX + (ix / nx) * spanX, marginY + (iy / ny) * spanY);
          if (iy === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      /* Subtle principal stress crosses along perimeter band */
      const princAngle = 0.5 * Math.atan2(gam, epsX - epsY);
      const majorLen = 14 + 6 * Math.abs(Math.sin(tAnim * 0.55));
      const minorLen = 8 + 3 * Math.abs(Math.cos(tAnim * 0.55));
      for (let ix = 1; ix < nx; ix += 2) {
        for (let iy = 1; iy < ny; iy += 2) {
          const uFrac = ix / nx;
          const vFrac = iy / ny;
          /* Keep center calm behind the hero title */
          if (uFrac > 0.25 && uFrac < 0.75 && vFrac > 0.24 && vFrac < 0.76) continue;
          const pt = deform(marginX + uFrac * spanX, marginY + vFrac * spanY);
          const ang = princAngle + 0.15 * Math.sin(uFrac * Math.PI + tAnim * 0.3);
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);

          ctx.strokeStyle = K.withAlpha(pal.cardinal, pal.theme === 'dark' ? 0.26 : 0.22);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pt.x - ca * majorLen, pt.y - sa * majorLen);
          ctx.lineTo(pt.x + ca * majorLen, pt.y + sa * majorLen);
          ctx.stroke();

          ctx.strokeStyle = K.withAlpha(pal.blue, pal.theme === 'dark' ? 0.26 : 0.22);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(pt.x + sa * minorLen, pt.y - ca * minorLen);
          ctx.lineTo(pt.x - sa * minorLen, pt.y + ca * minorLen);
          ctx.stroke();

          ctx.fillStyle = K.withAlpha(pal.cardinal, 0.30);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    draw();
    api.registerAnimationLoop(function (dt) {
      tAnim += dt;
      draw();
    });

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     02 · Why structures hold load (el-problem)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-problem', function (mountEl, api) {
    let pal = api.getPalette();
    let mode = 'cantilever';
    let loadKN = 55;
    let yieldMPa = 250;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive loaded beam and plate stress hotspot analyzer'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Structural case',
      value: mode,
      options: [
        { value: 'cantilever', label: 'Cantilever' },
        { value: 'center', label: 'Center Beam' },
        { value: 'plate', label: 'Plate w/ Hole' }
      ],
      onChange: function (v) { mode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Load P',
      min: 10,
      max: 120,
      step: 5,
      value: loadKN,
      width: 145,
      format: function (v) { return Math.round(v) + ' kN'; },
      onInput: function (v) { loadKN = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Yield σ_Y',
      min: 150,
      max: 450,
      step: 10,
      value: yieldMPa,
      width: 155,
      format: function (v) { return Math.round(v) + ' MPa'; },
      onInput: function (v) { yieldMPa = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const P = loadKN * 1e3; /* N */
      let maxVM = 0;
      let maxDeflMM = 0;
      let hotX = w * 0.5;
      let hotY = h * 0.5;

      const gaugeH = 38;
      const viewH = h - gaugeH - 12;

      if (mode === 'plate') {
        /* Tension plate with circular hole: width 0.25m, thickness 0.012m => A_gross = 3e-3 m^2 */
        const sigma0 = (P / 3e-3) / 1e6; /* MPa */
        maxVM = 3 * sigma0;
        const E = 200e3; /* MPa */
        maxDeflMM = (sigma0 / E) * 400; /* elongation over 400mm plate */

        const plateW = Math.min(w - 130, 320);
        const plateH = Math.min(viewH - 64, 195);
        const px0 = (w - plateW) * 0.5;
        const py0 = 32 + (viewH - 40 - plateH) * 0.5;
        const cx = px0 + plateW * 0.5;
        const cy = py0 + plateH * 0.5;
        const aPx = Math.min(plateW, plateH) * 0.17;

        /* Render von Mises stress field grid */
        const cols = 44;
        const rows = 28;
        const cw = plateW / cols;
        const ch = plateH / rows;
        for (let ir = 0; ir < rows; ir++) {
          for (let ic = 0; ic < cols; ic++) {
            const x = px0 + (ic + 0.5) * cw;
            const y = py0 + (ir + 0.5) * ch;
            const r = Math.hypot(x - cx, y - cy);
            if (r < aPx * 0.98) continue;
            const th = Math.atan2(y - cy, x - cx);
            const res = kirschStress(r, th, aPx, sigma0, 0);
            const frac = K.clamp(res.vm / Math.max(yieldMPa, 1), 0, 1.15);
            ctx.fillStyle = K.magnitudeColor(K.clamp(frac, 0, 1), pal, 0.88);
            ctx.fillRect(px0 + ic * cw, py0 + ir * ch, cw + 0.8, ch + 0.8);
          }
        }

        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(px0, py0, plateW, plateH);

        /* Circular cutout */
        ctx.fillStyle = pal.canvasBg;
        ctx.beginPath();
        ctx.arc(cx, cy, aPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 2;
        ctx.stroke();

        /* Far-field load arrows */
        const arrLen = 30;
        for (let k = -1; k <= 1; k++) {
          const ay = cy + k * plateH * 0.30;
          K.drawArrow(ctx, px0 - 4, ay, px0 - 4 - arrLen, ay, pal.cardinal, 2.2, 8);
          K.drawArrow(ctx, px0 + plateW + 4, ay, px0 + plateW + 4 + arrLen, ay, pal.cardinal, 2.2, 8);
        }

        hotX = cx;
        hotY = cy - aPx;
        /* Crown hotspot markers */
        [cy - aPx, cy + aPx].forEach(function (hy) {
          ctx.strokeStyle = pal.inkStrong;
          ctx.fillStyle = pal.cardinal;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, hy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        drawTag(ctx, 'Peak 3σ₀ = ' + K.fmt(maxVM, 0) + ' MPa', cx, py0 - 15, pal, { color: pal.cardinal, border: pal.cardinal });
      } else {
        /* Beam geometry: L=2.2m, b=0.09m, h=0.20m, E=200GPa */
        const L = 2.2;
        const b = 0.09;
        const hb = 0.20;
        const I = (b * hb * hb * hb) / 12;
        const E = 200e9;
        const c = hb * 0.5;
        const isCant = mode === 'cantilever';

        maxDeflMM = isCant
          ? ((P * L * L * L) / (3 * E * I)) * 1000
          : ((P * L * L * L) / (48 * E * I)) * 1000;

        const maxM = isCant ? P * L : (P * L) / 4;
        maxVM = ((maxM * c) / I) / 1e6; /* MPa */

        const bx0 = 56;
        const beamW = Math.max(120, w - 112);
        const beamH = 44;
        const cy0 = 58 + (viewH - 110) * 0.42;
        const deflVisual = K.clamp((maxDeflMM / 18) * 34, 4, 52);

        function wNorm(u) {
          if (isCant) return 0.5 * u * u * (3 - u);
          const s = Math.min(u, 1 - u);
          return s * (3 - 4 * s * s);
        }

        function stressMPa(u, v) {
          /* u in [0,1], v in [-1,1] (top=+1) */
          const M = isCant ? -P * L * (1 - u) : P * L * 0.5 * Math.min(u, 1 - u);
          const sxx = ((-M * (v * c)) / I) / 1e6;
          const V = isCant ? P : P * 0.5;
          const txy = ((1.5 * V) / (b * hb) * (1 - v * v)) / 1e6;
          return Math.sqrt(sxx * sxx + 3 * txy * txy);
        }

        /* Undeformed dashed reference outline */
        ctx.save();
        ctx.strokeStyle = K.withAlpha(pal.ink, 0.28);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(bx0, cy0 - beamH * 0.5, beamW, beamH);
        ctx.restore();

        /* Color-mapped deformed beam quads */
        const nx = 34;
        const ny = 8;
        for (let ix = 0; ix < nx; ix++) {
          const u0 = ix / nx;
          const u1 = (ix + 1) / nx;
          const um = 0.5 * (u0 + u1);
          const x0 = bx0 + u0 * beamW;
          const x1 = bx0 + u1 * beamW;
          const yC0 = cy0 + deflVisual * wNorm(u0);
          const yC1 = cy0 + deflVisual * wNorm(u1);
          for (let iy = 0; iy < ny; iy++) {
            const v0 = 1 - (2 * iy) / ny;
            const v1 = 1 - (2 * (iy + 1)) / ny;
            const vmVal = stressMPa(um, 0.5 * (v0 + v1));
            const frac = K.clamp(vmVal / Math.max(yieldMPa, 1), 0, 1);
            ctx.fillStyle = K.magnitudeColor(frac, pal, 0.90);
            ctx.beginPath();
            ctx.moveTo(x0, yC0 - v0 * beamH * 0.5);
            ctx.lineTo(x1, yC1 - v0 * beamH * 0.5);
            ctx.lineTo(x1, yC1 - v1 * beamH * 0.5);
            ctx.lineTo(x0, yC0 - v1 * beamH * 0.5);
            ctx.closePath();
            ctx.fill();
          }
        }

        /* Deformed top & bottom boundary curves */
        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 1.8;
        [-1, 1].forEach(function (sgn) {
          ctx.beginPath();
          for (let ix = 0; ix <= nx; ix++) {
            const u = ix / nx;
            const px = bx0 + u * beamW;
            const py = cy0 + deflVisual * wNorm(u) + sgn * beamH * 0.5;
            if (ix === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        });

        /* Supports & load arrow */
        if (isCant) {
          drawHatchWall(ctx, bx0, cy0 - beamH * 0.95, cy0 + beamH * 0.95, -1, pal);
          const tipY = cy0 + deflVisual - beamH * 0.5;
          K.drawArrow(ctx, bx0 + beamW, tipY - 38, bx0 + beamW, tipY - 3, pal.cardinal, 2.8, 10);
          drawTag(ctx, 'P = ' + Math.round(loadKN) + ' kN', bx0 + beamW - 10, tipY - 52, pal, { align: 'right', color: pal.cardinal });
          hotX = bx0 + 4;
          hotY = cy0 - beamH * 0.5;
        } else {
          drawPinSupport(ctx, bx0, cy0 + beamH * 0.5, pal);
          drawRollerSupport(ctx, bx0 + beamW, cy0 + beamH * 0.5, pal);
          const midX = bx0 + beamW * 0.5;
          const midY = cy0 + deflVisual - beamH * 0.5;
          K.drawArrow(ctx, midX, midY - 40, midX, midY - 3, pal.cardinal, 2.8, 10);
          drawTag(ctx, 'P = ' + Math.round(loadKN) + ' kN', midX, midY - 54, pal, { color: pal.cardinal });
          hotX = midX;
          hotY = cy0 + deflVisual + beamH * 0.5;
        }

        /* Hotspot ring */
        ctx.fillStyle = pal.cardinal;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hotX, hotY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (isCant) {
          drawTag(ctx, 'Hotspot ' + K.fmt(maxVM, 0) + ' MPa', bx0 + 12, Math.max(20, hotY - 26), pal, {
            align: 'left',
            color: pal.cardinal,
            border: pal.cardinal,
            minX: bx0 + 10,
            maxX: w - 10,
            maxW: w - bx0 - 20
          });
        } else {
          drawTag(ctx, 'Hotspot ' + K.fmt(maxVM, 0) + ' MPa', hotX, Math.min(h - 58, hotY + 24), pal, {
            color: pal.cardinal,
            border: pal.cardinal,
            minX: 10,
            maxX: w - 10,
            maxW: w - 20
          });
        }
      }

      /* Bottom Safety Margin Gauge Bar */
      const compact = w < 440;
      const fs = yieldMPa / Math.max(maxVM, 1e-6);
      const util = K.clamp(maxVM / Math.max(yieldMPa, 1), 0, 1.35);
      const barX = compact ? 16 : 24;
      const barW = Math.max(120, w - barX * 2);
      const barY = h - 30;
      const barH = 14;

      ctx.fillStyle = pal.surface2;
      ctx.fillRect(barX, barY, barW, barH);
      const fillColor = fs >= 1.5 ? pal.teal : (fs >= 1.0 ? pal.amber : pal.cardinal);
      ctx.fillStyle = fillColor;
      ctx.fillRect(barX, barY, barW * K.clamp(util / 1.35, 0, 1), barH);

      /* Yield threshold tick at 1.0 / 1.35 */
      const yieldTickX = barX + barW * (1 / 1.35);
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(yieldTickX, barY - 4);
      ctx.lineTo(yieldTickX, barY + barH + 4);
      ctx.stroke();

      const statusLabel = fs >= 1.5
        ? (compact ? 'SAFE' : 'SAFE (Elastic)')
        : (fs >= 1.0 ? 'LOW MARGIN' : 'YIELDING');
      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = fillColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      const statusW = ctx.measureText(statusLabel).width;
      ctx.fillText(statusLabel, barX + barW, barY - 5);

      const leftGaugeLabel = compact ? 'Stress vs. yield' : 'Stress utilization vs. yield limit';
      const availLeftW = Math.max(40, barW - statusW - 14);
      ctx.font = K.FONTS.sans;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      fitText(ctx, leftGaugeLabel, barX, barY - 5, availLeftW);

      ui.setReadout([
        { key: 'Max σ_vM', val: K.fmt(maxVM, 1) + ' MPa' },
        { key: 'Max w', val: K.fmt(maxDeflMM, 2) + ' mm' },
        { key: 'Safety FS', val: K.fmt(fs, 2) + '×' },
        { key: 'State', val: fs >= 1.0 ? 'Elastic' : 'Yielded' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     04 · Displacement field u(X) (el-disp)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-disp', function (mountEl, api) {
    let pal = api.getPalette();
    let mode = 'stretch';
    let amp = 0.65;
    let showArrows = true;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive reference versus deformed displacement field grid'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Displacement field preset',
      value: mode,
      options: [
        { value: 'stretch', label: 'Stretch' },
        { value: 'shear', label: 'Shear' },
        { value: 'bend', label: 'Bending' },
        { value: 'swirl', label: 'Swirl' }
      ],
      onChange: function (v) { mode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Amplitude α',
      min: 0,
      max: 1,
      step: 0.05,
      value: amp,
      width: 150,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { amp = v; draw(); }
    });

    K.addToggle(ui.toolbar, 'Vectors u(X)', showArrows, function (flag) {
      showArrows = flag;
      draw();
    });

    function dispFn(X, Y) {
      /* Normalized reference coords X in [-1,1], Y in [-0.7,0.7] */
      if (mode === 'stretch') {
        return { ux: 0.34 * amp * X, uy: -0.14 * amp * Y };
      }
      if (mode === 'shear') {
        return { ux: 0.42 * amp * Y, uy: 0 };
      }
      if (mode === 'bend') {
        return { ux: -0.32 * amp * X * Y, uy: 0.22 * amp * (X * X - 0.35) };
      }
      /* Swirl (non-uniform twist) */
      const r2 = X * X + Y * Y;
      const th = 0.42 * amp * (1 - 0.25 * r2);
      return {
        ux: X * Math.cos(th) - Y * Math.sin(th) - X,
        uy: X * Math.sin(th) + Y * Math.cos(th) - Y
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const scale = Math.min((w - 96) / 2.9, (h - 76) / 2.1);
      const cx = w * 0.5;
      const cy = h * 0.52;
      const toX = function (vx) { return cx + vx * scale; };
      const toY = function (vy) { return cy - vy * scale; };

      const nx = 6;
      const ny = 4;
      const xRange = 1.0;
      const yRange = 0.7;

      /* Subtle coordinate axes */
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, cy);
      ctx.lineTo(w - 20, cy);
      ctx.moveTo(cx, 20);
      ctx.lineTo(cx, h - 20);
      ctx.stroke();

      /* Undeformed reference grid (dashed muted) */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.48);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      for (let iy = 0; iy <= ny; iy++) {
        const Y = -yRange + (2 * yRange * iy) / ny;
        ctx.beginPath();
        ctx.moveTo(toX(-xRange), toY(Y));
        ctx.lineTo(toX(xRange), toY(Y));
        ctx.stroke();
      }
      for (let ix = 0; ix <= nx; ix++) {
        const X = -xRange + (2 * xRange * ix) / nx;
        ctx.beginPath();
        ctx.moveTo(toX(X), toY(-yRange));
        ctx.lineTo(toX(X), toY(yRange));
        ctx.stroke();
      }
      ctx.restore();

      /* Deformed grid */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2;
      for (let iy = 0; iy <= ny; iy++) {
        const Y = -yRange + (2 * yRange * iy) / ny;
        ctx.beginPath();
        for (let s = 0; s <= 24; s++) {
          const X = -xRange + (2 * xRange * s) / 24;
          const u = dispFn(X, Y);
          const px = toX(X + u.ux);
          const py = toY(Y + u.uy);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      for (let ix = 0; ix <= nx; ix++) {
        const X = -xRange + (2 * xRange * ix) / nx;
        ctx.beginPath();
        for (let s = 0; s <= 20; s++) {
          const Y = -yRange + (2 * yRange * s) / 20;
          const u = dispFn(X, Y);
          const px = toX(X + u.ux);
          const py = toY(Y + u.uy);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      /* Displacement arrows */
      if (showArrows) {
        for (let ix = 0; ix <= nx; ix++) {
          for (let iy = 0; iy <= ny; iy++) {
            const X = -xRange + (2 * xRange * ix) / nx;
            const Y = -yRange + (2 * yRange * iy) / ny;
            const u = dispFn(X, Y);
            const x1 = toX(X);
            const y1 = toY(Y);
            const x2 = toX(X + u.ux);
            const y2 = toY(Y + u.uy);
            if (Math.hypot(x2 - x1, y2 - y1) > 4) {
              K.drawArrow(ctx, x1, y1, x2, y2, K.withAlpha(pal.cardinal, 0.78), 1.5, 7);
            }
          }
        }
      }

      /* Tracked material particle P */
      const pX = 0.67;
      const pY = 0.70;
      const pu = dispFn(pX, pY);
      const px1 = toX(pX);
      const py1 = toY(pY);
      const px2 = toX(pX + pu.ux);
      const py2 = toY(pY + pu.uy);

      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(px1, py1, 5, 0, Math.PI * 2);
      ctx.fill();

      if (Math.hypot(px2 - px1, py2 - py1) > 3) {
        K.drawArrow(ctx, px1, py1, px2, py2, pal.cardinal, 2.8, 9);
      }
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(px2, py2, 6, 0, Math.PI * 2);
      ctx.fill();

      const dispDx = px2 - px1;
      const dispDy = py2 - py1;
      const dispDist = Math.hypot(dispDx, dispDy);
      if (dispDist < 14) {
        drawTag(ctx, 'X (ref)', px1, Math.min(h - 16, py1 + 22), pal, { color: pal.blue, minX: 8, maxX: w - 8 });
        drawTag(ctx, 'x = X + u', px2, Math.max(42, py2 - 22), pal, { color: pal.cardinal, minX: 8, maxX: w - 8 });
      } else if (dispDx >= 0) {
        drawTag(ctx, 'X (ref)', px1 - 10, Math.max(42, py1 - 16), pal, { align: 'right', color: pal.blue, minX: 8, maxX: w - 8 });
        drawTag(ctx, 'x = X + u', px2 + 10, Math.min(h - 16, Math.max(42, py2 + 16)), pal, { align: 'left', color: pal.cardinal, minX: 8, maxX: w - 8 });
      } else {
        drawTag(ctx, 'X (ref)', px1 + 10, Math.min(h - 16, py1 + 18), pal, { align: 'left', color: pal.blue, minX: 8, maxX: w - 8 });
        drawTag(ctx, 'x = X + u', px2 - 10, Math.max(42, py2 - 16), pal, { align: 'right', color: pal.cardinal, minX: 8, maxX: w - 8 });
      }

      /* Compact top-left legend */
      ctx.font = K.FONTS.sans;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const dispLegend = w < 420 ? 'Dashed: Ref X  |  Teal: Def x' : 'Dashed: Reference X   |   Teal: Deformed x';
      fitText(ctx, dispLegend, 16, 12, w - 32);

      ui.setReadout([
        { key: 'Ref X', val: '(' + K.fmt(pX, 2) + ', ' + K.fmt(pY, 2) + ')' },
        { key: 'Def x', val: '(' + K.fmt(pX + pu.ux, 2) + ', ' + K.fmt(pY + pu.uy, 2) + ')' },
        { key: 'u(X)', val: '(' + K.fmt(pu.ux, 2) + ', ' + K.fmt(pu.uy, 2) + ')' },
        { key: '|u|', val: K.fmt(Math.hypot(pu.ux, pu.uy), 3) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     05 · Normal & shear strain (el-strain)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-strain', function (mountEl, api) {
    let pal = api.getPalette();
    let exx = 0.18;
    let eyy = -0.08;
    let gxy = 0.22;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive unit square normal and shear strain visualizer'
    });

    const sEx = K.addSlider(ui.toolbar, {
      label: 'ε_xx',
      min: -0.25,
      max: 0.35,
      step: 0.01,
      value: exx,
      width: 128,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { exx = v; draw(); }
    });
    const sEy = K.addSlider(ui.toolbar, {
      label: 'ε_yy',
      min: -0.25,
      max: 0.35,
      step: 0.01,
      value: eyy,
      width: 128,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { eyy = v; draw(); }
    });
    const sG = K.addSlider(ui.toolbar, {
      label: 'γ_xy',
      min: -0.35,
      max: 0.35,
      step: 0.01,
      value: gxy,
      width: 128,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { gxy = v; draw(); }
    });
    K.addButton(ui.toolbar, 'Reset', function () {
      sEx.setValue(0, true);
      sEy.setValue(0, true);
      sG.setValue(0, true);
      exx = 0; eyy = 0; gxy = 0;
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const L = Math.min(w * 0.31, h * 0.38, 130);
      const ox = w * 0.5 - L * 0.62;
      const oy = h * 0.68;

      function mapPt(X, Y) {
        const dx = (1 + exx) * X + 0.5 * gxy * Y;
        const dy = 0.5 * gxy * X + (1 + eyy) * Y;
        return { x: ox + dx * L, y: oy - dy * L };
      }

      /* Coordinate axes from origin */
      const xAxisEnd = Math.min(w - 26, ox + L * 1.55);
      const yAxisTop = Math.max(18, oy - L * 1.52);
      K.drawArrow(ctx, ox - 16, oy, xAxisEnd, oy, pal.borderStrong, 1.4, 8);
      K.drawArrow(ctx, ox, oy + 16, ox, yAxisTop, pal.borderStrong, 1.4, 8);
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('x', xAxisEnd + 6, oy);
      ctx.fillText('y', ox + 8, yAxisTop + 6);

      /* Undeformed unit square */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.65);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(ox, oy - L, L, L);
      ctx.restore();

      /* Deformed parallelogram */
      const p00 = mapPt(0, 0);
      const p10 = mapPt(1, 0);
      const p11 = mapPt(1, 1);
      const p01 = mapPt(0, 1);

      ctx.fillStyle = pal.tealSoft;
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.lineTo(p01.x, p01.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Deformed diagonal */
      ctx.save();
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.stroke();
      ctx.restore();

      /* Corner angle arc between deformed x-edge and y-edge */
      const ang1 = Math.atan2(-(p10.y - p00.y), p10.x - p00.x);
      const ang2 = Math.atan2(-(p01.y - p00.y), p01.x - p00.x);
      const cornerDeg = ((ang2 - ang1) * 180) / Math.PI;

      const arcR = 36;
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(p00.x, p00.y, arcR, -ang2, -ang1);
      ctx.stroke();

      const midA = 0.5 * (ang1 + ang2);
      drawTag(ctx, K.fmt(cornerDeg, 1) + '°', p00.x + Math.cos(midA) * (arcR + 30), p00.y - Math.sin(midA) * (arcR + 22), pal, { color: pal.amber });

      /* Edge length annotations */
      const lxRatio = Math.hypot(1 + exx, 0.5 * gxy);
      const lyRatio = Math.hypot(0.5 * gxy, 1 + eyy);
      const diagRatio = Math.hypot(1 + exx + 0.5 * gxy, 1 + eyy + 0.5 * gxy) / Math.SQRT2;
      const epsV = exx + eyy;

      drawTag(ctx, 'L_x\' = ' + K.fmt(lxRatio, 2), 0.5 * (p00.x + p10.x), Math.min(h - 16, Math.max(p00.y, p10.y) + 22), pal, { color: pal.teal, minX: 8, maxX: w - 8 });
      drawTag(ctx, 'd\'/d₀ = ' + K.fmt(diagRatio, 2), p11.x + 10, K.clamp(p11.y, 20, h - 42), pal, { align: 'left', color: pal.cardinal, minX: 8, maxX: w - 8 });

      ui.setReadout([
        { key: 'Corner θ', val: K.fmt(cornerDeg, 1) + '°' },
        { key: 'Angle Δθ', val: K.fmt(90 - cornerDeg, 1) + '°' },
        { key: 'Area ε_v', val: K.fmt(epsV * 100, 1) + '%' },
        { key: 'Diag d\'/d₀', val: K.fmt(diagRatio, 3) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     06 · Strain vs. rigid rotation (el-rot)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-rot', function (mountEl, api) {
    let pal = api.getPalette();
    let mode = 'rotation';
    let shearVal = 0.28;
    let stretchVal = 0.0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Visual decomposition of displacement gradient into symmetric strain and rigid rotation'
    });

    const seg = K.addSegControl(ui.toolbar, {
      ariaLabel: 'Kinematics preset',
      value: mode,
      options: [
        { value: 'rotation', label: 'Pure Rotation' },
        { value: 'shear', label: 'Simple Shear' },
        { value: 'combo', label: 'Stretch + Spin' }
      ],
      onChange: function (v) {
        mode = v;
        if (v === 'rotation') {
          sShear.setValue(0.28, true); shearVal = 0.28;
          sStretch.setValue(0, true); stretchVal = 0;
        } else if (v === 'shear') {
          sShear.setValue(0.32, true); shearVal = 0.32;
          sStretch.setValue(0, true); stretchVal = 0;
        } else {
          sShear.setValue(0.24, true); shearVal = 0.24;
          sStretch.setValue(0.18, true); stretchVal = 0.18;
        }
        draw();
      }
    });

    const sShear = K.addSlider(ui.toolbar, {
      label: 'Spin / Shear',
      min: -0.40,
      max: 0.40,
      step: 0.02,
      value: shearVal,
      width: 140,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { shearVal = v; draw(); }
    });

    const sStretch = K.addSlider(ui.toolbar, {
      label: 'Stretch',
      min: -0.20,
      max: 0.25,
      step: 0.01,
      value: stretchVal,
      width: 130,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { stretchVal = v; draw(); }
    });

    function getGrad() {
      if (mode === 'rotation') {
        /* Pure linearized spin + optional stretch */
        return [
          [stretchVal, -shearVal],
          [shearVal, -0.4 * stretchVal]
        ];
      }
      if (mode === 'shear') {
        /* Simple shear u_x = gamma * y */
        return [
          [stretchVal, shearVal],
          [0, -0.4 * stretchVal]
        ];
      }
      return [
        [stretchVal, shearVal * 0.6],
        [shearVal * 1.3, -0.5 * stretchVal]
      ];
    }

    function drawBox(ctx, cx, cy, half, panelW, H, title, sub, strokeCol, fillCol) {
      /* Reference dashed square */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.45);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(cx - half, cy - half, half * 2, half * 2);
      ctx.restore();

      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      corners.forEach(function (c, i) {
        const x = c[0] + H[0][0] * c[0] + H[0][1] * c[1];
        const y = c[1] + H[1][0] * c[0] + H[1][1] * c[1];
        const px = cx + x * half;
        const py = cy - y * half;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const maxLblW = Math.max(48, panelW - 16);
      /* Title above (fixed band clear of max deformed corners) */
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      fitText(ctx, title, cx, 12, maxLblW);

      /* Matrix numbers below (clear of max deformed corners) */
      const matY = cy + Math.ceil(half * 1.54) + 10;
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = strokeCol;
      ctx.textBaseline = 'top';
      fitText(ctx, '[' + K.fmt(H[0][0], 2) + ' ' + K.fmt(H[0][1], 2) + ']', cx, matY, maxLblW);
      fitText(ctx, '[' + K.fmt(H[1][0], 2) + ' ' + K.fmt(H[1][1], 2) + ']', cx, matY + 20, maxLblW);
      if (sub) {
        ctx.font = K.FONTS.sans;
        ctx.fillStyle = pal.textMuted;
        fitText(ctx, sub, cx, matY + 42, maxLblW);
      }
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const H = getGrad();
      const eps = [
        [H[0][0], 0.5 * (H[0][1] + H[1][0])],
        [0.5 * (H[0][1] + H[1][0]), H[1][1]]
      ];
      const omg = [
        [0, 0.5 * (H[0][1] - H[1][0])],
        [0.5 * (H[1][0] - H[0][1]), 0]
      ];

      const panelW = w / 3;
      const half = Math.min(panelW * 0.22, (h - 144) * 0.30, 42);
      const cy = Math.max(42 + half * 1.52, h * 0.42);

      drawBox(ctx, panelW * 0.5, cy, half, panelW, H, 'Total ∇u', 'Stretch + Spin', pal.inkStrong, K.withAlpha(pal.ink, 0.08));
      drawBox(ctx, panelW * 1.5, cy, half, panelW, eps, 'Strain ε', 'Shape change', pal.cardinal, pal.cardinalSoft);
      drawBox(ctx, panelW * 2.5, cy, half, panelW, omg, 'Spin ω', 'Rigid turn', pal.blue, pal.blueSoft);

      /* Equals & Plus symbols between boxes */
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('=', panelW, cy);
      ctx.fillText('+', panelW * 2, cy);

      const epsNorm = Math.sqrt(eps[0][0] * eps[0][0] + eps[1][1] * eps[1][1] + 2 * eps[0][1] * eps[0][1]);
      const spinRad = omg[1][0];
      const spinDeg = (spinRad * 180) / Math.PI;
      const isRigid = epsNorm < 1e-4;

      ui.setReadout([
        { key: '‖ε‖ (Strain)', val: K.fmt(epsNorm, 3) },
        { key: 'Spin θ_z', val: K.fmt(spinDeg, 1) + '°' },
        { key: 'tr(ε)', val: K.fmt(eps[0][0] + eps[1][1], 3) },
        { key: 'Zero Strain?', val: isRigid ? 'YES (Pure Rigid)' : 'NO (Deformed)' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     07 · Strain compatibility (el-compat)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-compat', function (mountEl, api) {
    let pal = api.getPalette();
    let mode = 'compat-beam';
    let strength = 0.75;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Tiled square patch comparing compatible and incompatible strain fields'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Strain field compatibility mode',
      value: mode,
      options: [
        { value: 'compat-beam', label: 'Compatible Bend' },
        { value: 'incompat-gap', label: 'Incompatible Gaps' },
        { value: 'incompat-over', label: 'Incompatible Overlap' }
      ],
      onChange: function (v) { mode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Amplitude',
      min: 0,
      max: 1,
      step: 0.05,
      value: strength,
      width: 145,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { strength = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const cols = 5;
      const rows = 3;
      const tile = Math.min((w - 110) / (cols + 1.4), (h - 90) / (rows + 1.2), 62);
      const cx = w * 0.5;
      const cy = h * 0.52;
      const alpha = 0.34 * strength;

      let lhs = 0;
      let rhs = 0;
      let eta = 0;
      let compatible = true;

      if (mode === 'compat-beam') {
        /* Exact continuous displacement field for pure bending:
           u_x = alpha * x * y, u_y = -0.5 * alpha * (x^2 + nu * y^2)
           => eps_xx = alpha * y, eps_yy = -nu * alpha * y, eps_xy = 0 => eta = 0 */
        compatible = true;
        lhs = 0; rhs = 0; eta = 0;
        const nu = 0.3;

        function mapCompat(X, Y) {
          const ux = alpha * 0.45 * X * Y;
          const uy = -0.5 * alpha * 0.45 * (X * X + nu * Y * Y);
          return { x: cx + (X + ux) * tile, y: cy - (Y + uy) * tile };
        }

        for (let ir = 0; ir < rows; ir++) {
          for (let ic = 0; ic < cols; ic++) {
            const X0 = ic - cols * 0.5;
            const Y0 = ir - rows * 0.5;
            const pts = [
              mapCompat(X0, Y0),
              mapCompat(X0 + 1, Y0),
              mapCompat(X0 + 1, Y0 + 1),
              mapCompat(X0, Y0 + 1)
            ];
            ctx.fillStyle = (ir + ic) % 2 === 0 ? pal.tealSoft : K.withAlpha(pal.teal, 0.22);
            ctx.strokeStyle = pal.teal;
            ctx.lineWidth = 2;
            ctx.beginPath();
            pts.forEach(function (pt, idx) {
              if (idx === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
        const compatMsg = w < 440
          ? 'Seamless continuum (η = 0)'
          : 'Seamless continuum: zero gaps or overlaps';
        drawTag(ctx, compatMsg, cx, 24, pal, { color: pal.teal, border: pal.teal, maxW: w - 16 });
      } else {
        /* Incompatible strain field: eps_xx = sgn * alpha * y^2, eps_yy = 0, eps_xy = 0
           => d^2(eps_xx)/dy^2 = 2 * sgn * alpha != 0!
           Each square is deformed locally around its center; outer rows stretch more/less
           than middle row cannot accommodate without tearing gaps or overlapping! */
        compatible = false;
        const sgn = mode === 'incompat-gap' ? -1 : 1;
        lhs = 2 * sgn * alpha;
        rhs = 0;
        eta = lhs - rhs;

        /* Draw tiles independently with local strain eps_xx(y) = sgn * alpha * y^2 */
        for (let ir = 0; ir < rows; ir++) {
          for (let ic = 0; ic < cols; ic++) {
            const xc = ic - (cols - 1) * 0.5;
            const yc = ir - (rows - 1) * 0.5;
            const localEx = sgn * 0.24 * strength * (yc * yc);
            /* Centers positioned at nominal spacing so local stretch difference creates literal gaps/overlaps */
            const centerX = cx + xc * tile * 1.01;
            const centerY = cy - yc * tile * 1.01;
            const hw = 0.5 * tile * (1 + localEx);
            const hh = 0.5 * tile;

            /* Local slight curvature mismatch for visual clarity */
            const shearKick = sgn * 0.08 * strength * xc * yc;
            const corners = [
              { x: centerX - hw - shearKick * tile, y: centerY + hh },
              { x: centerX + hw - shearKick * tile, y: centerY + hh },
              { x: centerX + hw + shearKick * tile, y: centerY - hh },
              { x: centerX - hw + shearKick * tile, y: centerY - hh }
            ];

            ctx.fillStyle = mode === 'incompat-gap' ? K.withAlpha(pal.amber, 0.22) : K.withAlpha(pal.cardinal, 0.26);
            ctx.strokeStyle = mode === 'incompat-gap' ? pal.amber : pal.cardinal;
            ctx.lineWidth = 2;
            ctx.beginPath();
            corners.forEach(function (pt, idx) {
              if (idx === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }

        const msg = mode === 'incompat-gap'
          ? (w < 440 ? 'Torn voids between tiles (η ≠ 0)' : 'Torn voids appear between tiles (η ≠ 0)')
          : (w < 440 ? 'Tiles interpenetrate (η ≠ 0)' : 'Adjacent tiles interpenetrate (η ≠ 0)');
        drawTag(ctx, msg, cx, 24, pal, { color: pal.cardinal, border: pal.cardinal, maxW: w - 16 });
      }

      ui.setReadout([
        { key: '∂²ε_xx/∂y² + ∂²ε_yy/∂x²', val: K.fmt(lhs, 2) },
        { key: '2 ∂²ε_xy/∂x∂y', val: K.fmt(rhs, 2) },
        { key: 'Residual η', val: K.fmt(eta, 2) },
        { key: 'Fits?', val: compatible ? 'Compatible' : 'Incompatible' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     08 · Cauchy traction vector (el-traction)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-traction', function (mountEl, api) {
    let pal = api.getPalette();
    let thetaDeg = 35;
    let sxx = 100;
    let syy = 20;
    let txy = 40;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive Cauchy cut plane showing traction vector decomposed into normal and shear components'
    });

    K.addSlider(ui.toolbar, {
      label: 'Cut θ',
      min: 0,
      max: 180,
      step: 1,
      value: thetaDeg,
      width: 132,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) { thetaDeg = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'σ_xx',
      min: -80,
      max: 140,
      step: 5,
      value: sxx,
      width: 126,
      format: function (v) { return Math.round(v) + ' MPa'; },
      onInput: function (v) { sxx = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'τ_xy',
      min: -70,
      max: 70,
      step: 5,
      value: txy,
      width: 126,
      format: function (v) { return Math.round(v) + ' MPa'; },
      onInput: function (v) { txy = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const th = (thetaDeg * Math.PI) / 180;
      const nx = Math.cos(th);
      const ny = Math.sin(th);
      const mx = -ny;
      const my = nx;

      /* Exact Cauchy traction t = sigma * n */
      const tx = sxx * nx + txy * ny;
      const ty = txy * nx + syy * ny;
      const sn = tx * nx + ty * ny;
      const tn = tx * mx + ty * my;
      const tMag = Math.hypot(tx, ty);

      const cx = w * 0.39;
      const cy = h * 0.56;
      const rad = Math.min(w * 0.24, h * 0.31, 88);

      /* Draw sliced elastic body (circle cut along tangent m) */
      ctx.save();
      ctx.translate(cx, cy);
      /* Retained solid half (n . r <= 0) */
      ctx.fillStyle = K.withAlpha(pal.blue, 0.14);
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, rad, -th + Math.PI * 0.5, -th + Math.PI * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Removed ghost half (dashed) */
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.40);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, rad, -th - Math.PI * 0.5, -th + Math.PI * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Cut plane line highlighted */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mx * rad * 1.15, -my * rad * 1.15);
      ctx.lineTo(-mx * rad * 1.15, my * rad * 1.15);
      ctx.stroke();
      ctx.restore();

      /* Unit normal n */
      const nLen = 48;
      K.drawArrow(ctx, cx, cy, cx + nx * nLen, cy - ny * nLen, pal.inkStrong, 2.0, 8);
      const nOffPerp = Math.abs(tn) < 0.25 * Math.max(tMag, 1) ? 14 : 0;
      const nTagX = cx + nx * (nLen + 15) - mx * nOffPerp;
      const nTagY = K.clamp(cy - ny * (nLen + 15) + my * nOffPerp, 18, h - 18);
      drawTag(ctx, 'n', nTagX, nTagY, pal, { color: pal.inkStrong, minX: 8, maxX: w - 8 });

      /* Scale traction vectors cleanly so arrows stay clear of top-right legend */
      const vScale = Math.min(w * 0.23, h * 0.30) / 160;
      const tipTx = cx + tx * vScale;
      const tipTy = cy - ty * vScale;
      const tipNx = cx + sn * nx * vScale;
      const tipNy = cy - sn * ny * vScale;
      const tipMx = cx + tn * mx * vScale;
      const tipMy = cy - tn * my * vScale;

      /* Projection helper dashed lines */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.60);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(tipNx, tipNy);
      ctx.lineTo(tipTx, tipTy);
      ctx.moveTo(tipMx, tipMy);
      ctx.lineTo(tipTx, tipTy);
      ctx.stroke();
      ctx.restore();

      /* Normal component sigma_n n (Teal) */
      if (Math.abs(sn) > 1.5) {
        K.drawArrow(ctx, cx, cy, tipNx, tipNy, pal.teal, 2.8, 9);
      }
      /* Shear component tau_n m (Amber) */
      if (Math.abs(tn) > 1.5) {
        K.drawArrow(ctx, cx, cy, tipMx, tipMy, pal.amber, 2.8, 9);
      }
      /* Total traction t (Cardinal) */
      if (tMag > 1.5) {
        K.drawArrow(ctx, cx, cy, tipTx, tipTy, pal.cardinal, 3.2, 11);
        const tagAlign = tx >= 0 ? 'left' : 'right';
        const tagX = tipTx + (tx >= 0 ? 10 : -10);
        let tagY = K.clamp(tipTy + (ty >= 0 ? -12 : 14), 22, h - 18);
        if (tagX > w - 210 && tagY < 86) tagY = Math.max(88, tipTy + 18);
        drawTag(ctx, 't = σn', tagX, tagY, pal, { align: tagAlign, color: pal.cardinal, border: pal.cardinal, minX: 8, maxX: w - 8 });
      }

      /* Compact legend card in top-right */
      const lx = w - 14;
      ctx.font = K.FONTS.sans;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillStyle = pal.cardinal;
      ctx.fillText('Total t = ' + K.fmt(tMag, 1) + ' MPa', lx, 12);
      ctx.fillStyle = pal.teal;
      ctx.fillText('Normal σ_n = ' + K.fmt(sn, 1) + ' MPa', lx, 33);
      ctx.fillStyle = pal.amber;
      ctx.fillText('Shear τ_n = ' + K.fmt(tn, 1) + ' MPa', lx, 54);

      ui.setReadout([
        { key: 'Plane θ', val: Math.round(thetaDeg) + '°' },
        { key: 'Normal σ_n', val: K.fmt(sn, 1) + ' MPa' },
        { key: 'Shear τ_n', val: K.fmt(tn, 1) + ' MPa' },
        { key: '|t|', val: K.fmt(tMag, 1) + ' MPa' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     09 · Stress tensor symmetry (el-stress)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-stress', function (mountEl, api) {
    let pal = api.getPalette();
    let sxy = 55;
    let syx = 55;
    let locked = true;
    let spinPhase = 0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive differential stress square showing moment balance forcing sigma_xy equal to sigma_yx'
    });

    const slXY = K.addSlider(ui.toolbar, {
      label: 'σ_xy',
      min: -80,
      max: 80,
      step: 5,
      value: sxy,
      width: 135,
      format: function (v) { return Math.round(v) + ' MPa'; },
      onInput: function (v) {
        sxy = v;
        if (locked) {
          syx = v;
          slYX.setValue(v, true);
        }
        draw();
      }
    });

    const slYX = K.addSlider(ui.toolbar, {
      label: 'σ_yx',
      min: -80,
      max: 80,
      step: 5,
      value: syx,
      width: 135,
      format: function (v) { return Math.round(v) + ' MPa'; },
      onInput: function (v) {
        syx = v;
        if (locked) {
          sxy = v;
          slXY.setValue(v, true);
        }
        draw();
      }
    });

    K.addToggle(ui.toolbar, 'Lock σ_xy = σ_yx', locked, function (flag) {
      locked = flag;
      if (locked) {
        syx = sxy;
        slYX.setValue(sxy, true);
      } else {
        /* Nudge slightly so user immediately sees torque imbalance */
        syx = Math.max(-80, sxy - 35);
        slYX.setValue(syx, true);
      }
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const cx = w < 430 ? w * 0.42 : w * 0.48;
      const cy = h * 0.50;
      const half = Math.min(w * 0.15, h * 0.21, 58);
      const diff = sxy - syx;
      const balanced = Math.abs(diff) < 1e-6;

      /* Subtle tilt when torque is unbalanced */
      const tilt = balanced ? 0 : 0.12 * Math.sin(spinPhase * 5) * Math.sign(diff);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-tilt);

      /* Differential block */
      ctx.fillStyle = balanced ? pal.tealSoft : pal.cardinalSoft;
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.2;
      ctx.fillRect(-half, -half, half * 2, half * 2);
      ctx.strokeRect(-half, -half, half * 2, half * 2);

      /* Dimension ticks dx, dy */
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('dx × dy', 0, 0);

      /* Vertical face shear arrows: sigma_xy (creates CCW couple when positive) */
      const lenXY = Math.abs(sxy) * 0.85;
      const off = 14;
      if (lenXY > 4) {
        const dir = sxy >= 0 ? 1 : -1;
        /* Right face: points up (+y => -canvas y) for positive sigma_xy */
        K.drawArrow(ctx, half + off, dir * lenXY * 0.5, half + off, -dir * lenXY * 0.5, pal.cardinal, 3, 10);
        /* Left face: points down */
        K.drawArrow(ctx, -half - off, -dir * lenXY * 0.5, -half - off, dir * lenXY * 0.5, pal.cardinal, 3, 10);
      }

      /* Horizontal face shear arrows: sigma_yx (creates CW couple when positive) */
      const lenYX = Math.abs(syx) * 0.85;
      if (lenYX > 4) {
        const dir = syx >= 0 ? 1 : -1;
        /* Top face: points right (+x) for positive sigma_yx */
        K.drawArrow(ctx, -dir * lenYX * 0.5, -half - off, dir * lenYX * 0.5, -half - off, pal.blue, 3, 10);
        /* Bottom face: points left (-x) */
        K.drawArrow(ctx, dir * lenYX * 0.5, half + off, -dir * lenYX * 0.5, half + off, pal.blue, 3, 10);
      }

      /* Unbalanced torque arc */
      if (!balanced) {
        const rArc = half * 0.52;
        const ccw = diff > 0;
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (ccw) {
          ctx.arc(0, 0, rArc, 0.3, -Math.PI * 0.85, true);
        } else {
          ctx.arc(0, 0, rArc, -Math.PI * 0.85, 0.3, false);
        }
        ctx.stroke();
      }
      ctx.restore();

      /* Clear face labels */
      drawTag(ctx, 'σ_xy = ' + Math.round(sxy), cx + half + 24, cy, pal, {
        align: 'left',
        color: pal.cardinal,
        minX: cx + half + 22,
        maxX: w - 8
      });
      drawTag(ctx, 'σ_yx = ' + Math.round(syx), cx, Math.max(20, cy - half - 36), pal, {
        color: pal.blue,
        minX: 8,
        maxX: w - 8
      });

      const statusMsg = balanced
        ? 'Couples cancel: ΣM_z = 0 (σ = σᵀ)'
        : (w < 460
          ? 'Net torque ' + (diff > 0 ? '+' : '') + K.fmt(diff, 0) + ' MPa → infinite spin!'
          : 'Net torque ' + (diff > 0 ? '+' : '') + K.fmt(diff, 0) + ' MPa → infinite spin as dx → 0!');
      drawTag(ctx, statusMsg, w * 0.5, h - 22, pal, {
        color: balanced ? pal.teal : pal.cardinal,
        border: balanced ? pal.teal : pal.cardinal,
        minX: 8,
        maxX: w - 8,
        maxW: w - 16
      });

      ui.setReadout([
        { key: 'σ_xy', val: Math.round(sxy) + ' MPa' },
        { key: 'σ_yx', val: Math.round(syx) + ' MPa' },
        { key: 'Net M_z / dV', val: K.fmt(diff, 1) + ' MPa' },
        { key: 'Status', val: balanced ? 'Symmetric' : 'Unbalanced' }
      ]);
    }

    draw();
    api.registerAnimationLoop(function (dt) {
      if (Math.abs(sxy - syx) > 1e-6) {
        spinPhase += dt;
        draw();
      }
    });

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     10 · Principal stress & Mohr (el-mohr)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-mohr', function (mountEl, api) {
    let pal = api.getPalette();
    let sxx = 90;
    let syy = 20;
    let txy = 40;
    let thetaDeg = 0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Interactive Mohr circle linked to a rotated stress element'
    });

    K.addSlider(ui.toolbar, {
      label: 'σ_xx',
      min: -100,
      max: 140,
      step: 5,
      value: sxx,
      width: 112,
      format: function (v) { return Math.round(v); },
      onInput: function (v) { sxx = v; draw(); }
    });
    K.addSlider(ui.toolbar, {
      label: 'σ_yy',
      min: -100,
      max: 140,
      step: 5,
      value: syy,
      width: 112,
      format: function (v) { return Math.round(v); },
      onInput: function (v) { syy = v; draw(); }
    });
    K.addSlider(ui.toolbar, {
      label: 'τ_xy',
      min: -80,
      max: 80,
      step: 5,
      value: txy,
      width: 112,
      format: function (v) { return Math.round(v); },
      onInput: function (v) { txy = v; draw(); }
    });
    const slTh = K.addSlider(ui.toolbar, {
      label: 'Angle θ',
      min: -90,
      max: 90,
      step: 1,
      value: thetaDeg,
      width: 120,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) { thetaDeg = v; draw(); }
    });
    K.addButton(ui.toolbar, 'Snap Principal', function () {
      const thP = (0.5 * Math.atan2(2 * txy, sxx - syy) * 180) / Math.PI;
      thetaDeg = Math.round(thP);
      slTh.setValue(thetaDeg, true);
      draw();
    }, { primary: true });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 310, { minH: 310 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const sAvg = 0.5 * (sxx + syy);
      const halfDiff = 0.5 * (sxx - syy);
      const R = Math.hypot(halfDiff, txy);
      const s1 = sAvg + R;
      const s2 = sAvg - R;

      const th = (thetaDeg * Math.PI) / 180;
      const c2 = Math.cos(2 * th);
      const s2t = Math.sin(2 * th);
      const sxp = sAvg + halfDiff * c2 + txy * s2t;
      const syp = sAvg - halfDiff * c2 - txy * s2t;
      const txyp = -halfDiff * s2t + txy * c2;

      /* Split stage: Left = Mohr Circle (58%), Right = Rotated Element (42%) */
      const splitX = Math.round(w * 0.58);

      /* Panel divider */
      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(splitX, 14);
      ctx.lineTo(splitX, h - 14);
      ctx.stroke();
      ctx.restore();

      /* --- Left Panel: Mohr's Circle --- */
      const pad = 34;
      const mW = splitX - pad * 1.4;
      const mH = h - pad * 2.1;
      const bound = Math.max(150, Math.abs(s1) + 25, Math.abs(s2) + 25, R + 35);
      const mScale = Math.min(mW / (2 * bound), mH / (2 * bound));
      const mCx = pad * 0.7 + mW * 0.5;
      const mCy = pad + mH * 0.52;
      const toMX = function (sig) { return mCx + sig * mScale; };
      const toMY = function (tau) { return mCy - tau * mScale; };

      const compact = w < 440;
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const mohrTitle = compact ? "Mohr's Circle" : "Mohr's Circle (σ, τ)";
      fitText(ctx, mohrTitle, compact ? 12 : 16, 10, splitX - (compact ? 20 : 24));

      /* Axes */
      K.drawArrow(ctx, 18, mCy, splitX - 16, mCy, pal.axis, 1.4, 8);
      K.drawArrow(ctx, toMX(0), h - 22, toMX(0), 34, pal.axis, 1.4, 8);
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('σ', splitX - 18, mCy - 6);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('τ', toMX(0) + 7, 34);

      /* Circle */
      const cPx = toMX(sAvg);
      const rPx = Math.max(2, R * mScale);
      ctx.fillStyle = pal.tealSoft;
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cPx, mCy, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Reference θ=0 diameter (faint) */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.45);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(toMX(sxx), toMY(txy));
      ctx.lineTo(toMX(syy), toMY(-txy));
      ctx.stroke();
      ctx.restore();

      /* Active rotated diameter (2θ) */
      const pxA = toMX(sxp);
      const pyA = toMY(txyp);
      const pxB = toMX(syp);
      const pyB = toMY(-txyp);
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pxA, pyA);
      ctx.lineTo(pxB, pyB);
      ctx.stroke();

      /* Principal points σ1, σ2 */
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(toMX(s1), mCy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(toMX(s2), mCy, 5.5, 0, Math.PI * 2);
      ctx.fill();

      /* Active state point (σ_x', τ_x'y') */
      ctx.fillStyle = pal.blue;
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pxA, pyA, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const s1Px = toMX(s1);
      const s2Px = toMX(s2);
      if (R < 2) {
        drawTag(ctx, 'σ₁ = σ₂', s1Px, mCy + 20, pal, { color: pal.cardinal, minX: 6, maxX: splitX - 6 });
      } else if (s1Px - s2Px < 42) {
        drawTag(ctx, 'σ₂', s2Px - 4, mCy + 20, pal, { align: 'right', color: pal.teal, minX: 6, maxX: splitX - 6 });
        drawTag(ctx, 'σ₁', s1Px + 4, mCy + 20, pal, { align: 'left', color: pal.cardinal, minX: 6, maxX: splitX - 6 });
      } else {
        drawTag(ctx, 'σ₁', s1Px, mCy + 20, pal, { color: pal.cardinal, minX: 6, maxX: splitX - 6 });
        drawTag(ctx, 'σ₂', s2Px, mCy + 20, pal, { color: pal.teal, minX: 6, maxX: splitX - 6 });
      }
      const xTagY = Math.abs(pyA - mCy) < 26
        ? Math.max(44, pyA - 20)
        : K.clamp(pyA + (txyp >= 0 ? -18 : 18), 44, h - 18);
      drawTag(ctx, "x'(θ)", pxA, xTagY, pal, { color: pal.blue, minX: 6, maxX: splitX - 6 });

      /* --- Right Panel: Rotated Stress Element --- */
      const eCx = splitX + (w - splitX) * 0.5;
      const eCy = h * 0.54;
      const half = Math.min((w - splitX) * 0.19, h * 0.18, 46);

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const elemTitle = compact
        ? ('Element (' + Math.round(thetaDeg) + '°)')
        : ('Element (θ = ' + Math.round(thetaDeg) + '°)');
      const elemTitleX = splitX + (compact ? 10 : 14);
      fitText(ctx, elemTitle, elemTitleX, 10, Math.max(40, w - elemTitleX - 8));

      ctx.save();
      ctx.translate(eCx, eCy);
      ctx.rotate(-th);

      ctx.fillStyle = Math.abs(txyp) < 1.5 ? pal.cardinalSoft : pal.blueSoft;
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.fillRect(-half, -half, half * 2, half * 2);
      ctx.strokeRect(-half, -half, half * 2, half * 2);

      const aScale = 0.26;
      const maxArr = Math.max(16, Math.min(38, (w - splitX) * 0.44 - half - 8));
      /* Normal stress sigma_x' on +/- x' faces */
      const lx = K.clamp(Math.abs(sxp) * aScale, 0, maxArr);
      if (lx > 4) {
        const colX = sxp >= 0 ? pal.cardinal : pal.teal;
        if (sxp >= 0) {
          K.drawArrow(ctx, half + 4, 0, half + 4 + lx, 0, colX, 2.6, 8);
          K.drawArrow(ctx, -half - 4, 0, -half - 4 - lx, 0, colX, 2.6, 8);
        } else {
          K.drawArrow(ctx, half + 4 + lx, 0, half + 4, 0, colX, 2.6, 8);
          K.drawArrow(ctx, -half - 4 - lx, 0, -half - 4, 0, colX, 2.6, 8);
        }
      }
      /* Normal stress sigma_y' on +/- y' faces */
      const ly = K.clamp(Math.abs(syp) * aScale, 0, maxArr);
      if (ly > 4) {
        const colY = syp >= 0 ? pal.cardinal : pal.teal;
        if (syp >= 0) {
          K.drawArrow(ctx, 0, -half - 4, 0, -half - 4 - ly, colY, 2.6, 8);
          K.drawArrow(ctx, 0, half + 4, 0, half + 4 + ly, colY, 2.6, 8);
        } else {
          K.drawArrow(ctx, 0, -half - 4 - ly, 0, -half - 4, colY, 2.6, 8);
          K.drawArrow(ctx, 0, half + 4 + ly, 0, half + 4, colY, 2.6, 8);
        }
      }
      /* Shear stress tau_x'y' on all 4 faces */
      const lt = K.clamp(Math.abs(txyp) * aScale * 1.15, 0, maxArr);
      if (lt > 3) {
        const d = txyp >= 0 ? 1 : -1;
        K.drawArrow(ctx, half + 10, d * lt * 0.5, half + 10, -d * lt * 0.5, pal.amber, 2.4, 7);
        K.drawArrow(ctx, -half - 10, -d * lt * 0.5, -half - 10, d * lt * 0.5, pal.amber, 2.4, 7);
        K.drawArrow(ctx, -d * lt * 0.5, -half - 10, d * lt * 0.5, -half - 10, pal.amber, 2.4, 7);
        K.drawArrow(ctx, d * lt * 0.5, half + 10, -d * lt * 0.5, half + 10, pal.amber, 2.4, 7);
      }

      /* Axis indicator inside square */
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.abs(txyp) < 1.5 ? 'τ=0!' : "x'y'", 0, 0);
      ctx.restore();

      ui.setReadout([
        { key: 'σ₁ / σ₂', val: K.fmt(s1, 1) + ' / ' + K.fmt(s2, 1) },
        { key: 'τ_max', val: K.fmt(R, 1) + ' MPa' },
        { key: "σ_x'(θ)", val: K.fmt(sxp, 1) + ' MPa' },
        { key: "τ_x'y'(θ)", val: K.fmt(txyp, 1) + ' MPa' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     11 · Force equilibrium PDE (el-equil)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-equil', function (mountEl, api) {
    let pal = api.getPalette();
    let mode = 'gravity';
    let dsxx = -20;
    let dsxy = 0;
    let bx = 20;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive differential element force equilibrium balance visualizer'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Equilibrium preset',
      value: mode,
      options: [
        { value: 'gravity', label: 'Gravity Bar' },
        { value: 'shear', label: 'Shear Gradient' },
        { value: 'custom', label: 'Unbalanced' }
      ],
      onChange: function (v) {
        mode = v;
        if (v === 'gravity') {
          dsxx = -20; dsxy = 0; bx = 20;
        } else if (v === 'shear') {
          dsxx = -15; dsxy = 15; bx = 0;
        } else {
          dsxx = 10; dsxy = 0; bx = 20;
        }
        slDx.setValue(dsxx, true);
        slBx.setValue(bx, true);
        draw();
      }
    });

    const slDx = K.addSlider(ui.toolbar, {
      label: '∂σ_xx/∂x',
      min: -40,
      max: 40,
      step: 5,
      value: dsxx,
      width: 145,
      format: function (v) { return Math.round(v); },
      onInput: function (v) { dsxx = v; draw(); }
    });

    const slBx = K.addSlider(ui.toolbar, {
      label: 'Body b_x',
      min: -40,
      max: 40,
      step: 5,
      value: bx,
      width: 140,
      format: function (v) { return Math.round(v); },
      onInput: function (v) { bx = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const compact = w < 440;
      const splitX = Math.round(w * 0.56);
      const res = dsxx + dsxy + bx;
      const eqOk = Math.abs(res) < 1e-6;

      /* Left: Differential Element FBD */
      const cx = splitX * 0.5;
      const cy = h * 0.54;
      const half = Math.min(splitX * 0.14, h * 0.20, 48);

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const fbdTitle = compact ? 'Element Free-Body' : 'Element Free-Body (x-balance)';
      const fbdTitleX = compact ? 12 : 16;
      fitText(ctx, fbdTitle, fbdTitleX, 10, Math.max(60, splitX - fbdTitleX - 8));

      ctx.fillStyle = eqOk ? pal.tealSoft : pal.cardinalSoft;
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.fillRect(cx - half, cy - half, half * 2, half * 2);
      ctx.strokeRect(cx - half, cy - half, half * 2, half * 2);

      /* Left face sigma_xx(x) pulling left; Right face sigma_xx(x+dx) pulling right */
      const sLeft = 45;
      const sRight = sLeft + dsxx;
      const aScale = 0.62;
      K.drawArrow(ctx, cx - half - 3, cy, cx - half - 3 - Math.max(12, sLeft * aScale), cy, pal.blue, 2.8, 9);
      const rLen = K.clamp(sRight * aScale, -48, 56);
      if (Math.abs(rLen) > 4) {
        if (rLen > 0) {
          K.drawArrow(ctx, cx + half + 3, cy, cx + half + 3 + rLen, cy, pal.cardinal, 2.8, 9);
        } else {
          K.drawArrow(ctx, cx + half + 3 - rLen, cy, cx + half + 3, cy, pal.cardinal, 2.8, 9);
        }
      }

      /* Top/bottom shear gradient arrows if present */
      if (Math.abs(dsxy) > 1) {
        const lenTop = 26 + dsxy * 0.5;
        const lenBot = 26;
        K.drawArrow(ctx, cx - lenTop * 0.5, cy - half - 12, cx + lenTop * 0.5, cy - half - 12, pal.amber, 2.4, 8);
        K.drawArrow(ctx, cx + lenBot * 0.5, cy + half + 12, cx - lenBot * 0.5, cy + half + 12, pal.amber, 2.4, 8);
      }

      /* Body force b_x inside element */
      if (Math.abs(bx) > 1) {
        const bLen = K.clamp(Math.abs(bx) * 0.9, 12, half * 1.45);
        const dir = bx >= 0 ? 1 : -1;
        K.drawArrow(ctx, cx - dir * bLen * 0.45, cy, cx + dir * bLen * 0.55, cy, pal.teal, 3, 9);
      }

      const topTagY = Math.max(44, cy - half - 32);
      drawTag(ctx, 'σ_xx(x)', 8, topTagY, pal, { align: 'left', color: pal.blue, minX: 6, maxX: splitX * 0.5 - 4 });
      drawTag(ctx, 'σ_xx + dσ', splitX - 8, topTagY, pal, { align: 'right', color: pal.cardinal, minX: splitX * 0.5 + 4, maxX: splitX - 6 });
      drawTag(ctx, 'b_x = ' + Math.round(bx), cx, Math.min(h - 18, cy + half + 32), pal, { color: pal.teal, minX: 6, maxX: splitX - 6 });

      /* Right: Force Balance Bar Chart */
      const bx0 = splitX + (compact ? 12 : 18);
      const bw = Math.max(80, w - bx0 - (compact ? 12 : 18));
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      fitText(ctx, 'Sum of Terms', bx0, 10, Math.max(40, w - bx0 - 8));

      const items = [
        { lbl: '∂σ_xx/∂x', val: dsxx, col: pal.cardinal },
        { lbl: '∂σ_xy/∂y', val: dsxy, col: pal.amber },
        { lbl: 'Body b_x', val: bx, col: pal.teal },
        { lbl: 'Net ΣF_x', val: res, col: eqOk ? pal.teal : pal.cardinal }
      ];

      const zeroX = bx0 + bw * 0.56;
      const maxVal = 60;
      const halfBar = bw * 0.40;
      const rowStart = 54;
      const rowStep = (h - 76) / items.length;

      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(zeroX, rowStart - 8);
      ctx.lineTo(zeroX, h - 22);
      ctx.stroke();

      items.forEach(function (it, idx) {
        const ry = rowStart + idx * rowStep + 14;
        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.lbl, bx0, ry - 16);

        const barL = K.clamp((it.val / maxVal) * halfBar, -halfBar, halfBar);
        ctx.fillStyle = K.withAlpha(it.col, 0.85);
        if (barL >= 0) {
          ctx.fillRect(zeroX, ry - 7, Math.max(2, barL), 14);
        } else {
          ctx.fillRect(zeroX + barL, ry - 7, Math.max(2, -barL), 14);
        }
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = it.col;
        ctx.textAlign = 'right';
        ctx.fillText((it.val > 0 ? '+' : '') + K.fmt(it.val, 0), bx0 + bw, ry - 16);
      });

      ui.setReadout([
        { key: '∂σ_xx/∂x', val: K.fmt(dsxx, 0) },
        { key: '∂σ_xy/∂y', val: K.fmt(dsxy, 0) },
        { key: 'Body b_x', val: K.fmt(bx, 0) },
        { key: 'Equilibrium', val: eqOk ? 'Balanced (0)' : 'Residual ' + K.fmt(res, 0) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     12 · Hooke's law & moduli (el-hooke)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-hooke', function (mountEl, api) {
    let pal = api.getPalette();
    let E = 200;
    let nu = 0.30;
    let stress = 180;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive uniaxial tensile bar and isotropic elastic moduli explorer'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Material preset',
      value: 'steel',
      options: [
        { value: 'steel', label: 'Steel' },
        { value: 'rubber', label: 'Rubber' },
        { value: 'auxetic', label: 'Auxetic' }
      ],
      onChange: function (v) {
        if (v === 'steel') { E = 200; nu = 0.30; }
        else if (v === 'rubber') { E = 5; nu = 0.48; }
        else { E = 30; nu = -0.30; }
        slE.setValue(E, true);
        slNu.setValue(nu, true);
        draw();
      }
    });

    const slE = K.addSlider(ui.toolbar, {
      label: 'Young E',
      min: 5,
      max: 250,
      step: 5,
      value: E,
      width: 132,
      format: function (v) { return Math.round(v) + ' GPa'; },
      onInput: function (v) { E = v; draw(); }
    });

    const slNu = K.addSlider(ui.toolbar, {
      label: 'Poisson ν',
      min: -0.40,
      max: 0.48,
      step: 0.02,
      value: nu,
      width: 138,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { nu = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const G = E / (2 * (1 + nu));
      const Kmod = E / (3 * (1 - 2 * nu));
      const lam = (E * nu) / ((1 + nu) * (1 - 2 * nu));
      const exx = (stress / (E * 1e3)); /* dimensionless strain */
      const eyy = -nu * exx;

      /* Top half: Tensile bar geometry with clear exaggerated axial & Poisson response */
      const barZoneH = h * 0.50;
      const barCx = w * 0.5;
      const barCy = barZoneH * 0.56;
      const L0 = Math.min(w * 0.46, 220);
      const H0 = 52;

      /* Visual stretch scaled so users always clearly see axial pull & lateral response */
      const visAxial = 0.24 * (0.45 + 0.55 * (1 - E / 280));
      const visLat = -nu * visAxial * 1.45;
      const Ld = L0 * (1 + visAxial);
      const Hd = H0 * (1 + visLat);

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const behaviorTag = nu < -0.01 ? 'Auxetic (widens under tension!)' : (nu > 0.44 ? 'Near-incompressible (K → ∞)' : 'Standard Poisson contraction');
      fitText(ctx, behaviorTag, 16, 10, w - 32);

      /* Undeformed reference outline */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.58);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(barCx - L0 * 0.5, barCy - H0 * 0.5, L0, H0);
      ctx.restore();

      /* Deformed bar */
      const barColor = nu < 0 ? pal.amber : pal.teal;
      ctx.fillStyle = K.withAlpha(barColor, 0.20);
      ctx.strokeStyle = barColor;
      ctx.lineWidth = 2.4;
      ctx.fillRect(barCx - Ld * 0.5, barCy - Hd * 0.5, Ld, Hd);
      ctx.strokeRect(barCx - Ld * 0.5, barCy - Hd * 0.5, Ld, Hd);

      /* Pulling arrows on left and right ends */
      K.drawArrow(ctx, barCx - Ld * 0.5 - 4, barCy, barCx - Ld * 0.5 - 40, barCy, pal.cardinal, 2.8, 9);
      K.drawArrow(ctx, barCx + Ld * 0.5 + 4, barCy, barCx + Ld * 0.5 + 40, barCy, pal.cardinal, 2.8, 9);

      /* Lateral strain arrows top & bottom */
      if (Math.abs(nu) > 0.02) {
        const outward = nu < 0;
        const aTopStart = outward ? barCy - Hd * 0.5 - 3 : barCy - H0 * 0.5 - 22;
        const aTopEnd = outward ? barCy - Hd * 0.5 - 22 : barCy - Hd * 0.5 - 3;
        const aBotStart = outward ? barCy + Hd * 0.5 + 3 : barCy + H0 * 0.5 + 22;
        const aBotEnd = outward ? barCy + Hd * 0.5 + 22 : barCy + Hd * 0.5 + 3;
        K.drawArrow(ctx, barCx, aTopStart, barCx, aTopEnd, pal.blue, 2.2, 8);
        K.drawArrow(ctx, barCx, aBotStart, barCx, aBotEnd, pal.blue, 2.2, 8);
      }

      /* Bottom half: Moduli Comparison Bar Chart (G/E, K/E, λ/E) */
      const chartY = barZoneH + 14;
      const chartH = h - chartY - 16;
      const mods = [
        { name: 'Young E', val: E, ratio: 1.0, col: pal.inkStrong },
        { name: 'Shear G', val: G, ratio: G / E, col: pal.teal },
        { name: 'Bulk K', val: Kmod, ratio: Kmod / E, col: pal.blue },
        { name: 'Lamé λ', val: lam, ratio: lam / E, col: pal.cardinal }
      ];
      const colW = (w - 40) / mods.length;
      const baseLine = h - 46;
      const maxBarH = Math.max(24, baseLine - chartY - 24);

      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(20, baseLine);
      ctx.lineTo(w - 20, baseLine);
      ctx.stroke();

      mods.forEach(function (m, idx) {
        const bx = 20 + idx * colW + colW * 0.22;
        const bw = colW * 0.56;
        /* Log-friendly normalized height for ratio in [-1, 10] */
        const norm = K.clamp(Math.sign(m.ratio) * Math.log1p(Math.abs(m.ratio) * 2.5) / Math.log1p(25), -0.35, 1.0);
        const bh = norm >= 0 ? norm * maxBarH : -Math.min(18, Math.abs(norm) * maxBarH);

        ctx.fillStyle = K.withAlpha(m.col, 0.78);
        if (bh >= 0) {
          ctx.fillRect(bx, baseLine - bh, bw, bh);
        } else {
          ctx.fillRect(bx, baseLine, bw, -bh);
        }

        const lblMaxW = Math.max(44, colW - 8);
        ctx.font = K.FONTS.mono;
        ctx.fillStyle = m.col;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        fitText(ctx, K.fmt(m.val, Math.abs(m.val) >= 100 ? 0 : 1) + ' GPa', bx + bw * 0.5, baseLine - Math.max(0, bh) - 4, lblMaxW);

        ctx.font = K.FONTS.sans;
        ctx.fillStyle = pal.text;
        ctx.textBaseline = 'top';
        fitText(ctx, m.name, bx + bw * 0.5, baseLine + 24, lblMaxW);
      });

      ui.setReadout([
        { key: 'Shear G', val: K.fmt(G, 1) + ' GPa' },
        { key: 'Bulk K', val: K.fmt(Kmod, 1) + ' GPa' },
        { key: 'Lamé λ', val: K.fmt(lam, 1) + ' GPa' },
        { key: 'ε_yy / ε_xx', val: K.fmt(-nu, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     13 · Strain energy density (el-energy)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-energy', function (mountEl, api) {
    let pal = api.getPalette();
    let mode = 'uniaxial';
    let loadFrac = 0.78;
    let nu = 0.30;
    let cycling = false;
    let cycleT = 0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive elastic strain energy density curve and volumetric versus distortional split'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Stress state mode',
      value: mode,
      options: [
        { value: 'uniaxial', label: 'Uniaxial' },
        { value: 'hydro', label: 'Hydrostatic' },
        { value: 'shear', label: 'Pure Shear' },
        { value: 'biaxial', label: 'Biaxial' }
      ],
      onChange: function (v) { mode = v; draw(); }
    });

    const slLoad = K.addSlider(ui.toolbar, {
      label: 'Load',
      min: 0.05,
      max: 1.0,
      step: 0.02,
      value: loadFrac,
      width: 120,
      format: function (v) { return Math.round(v * 100) + '%'; },
      onInput: function (v) { cycling = false; btnCycle.setActive(false); loadFrac = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Poisson ν',
      min: 0.05,
      max: 0.48,
      step: 0.01,
      value: nu,
      width: 128,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { nu = v; draw(); }
    });

    const btnCycle = K.addButton(ui.toolbar, 'Cycle Load', function () {
      cycling = !cycling;
      btnCycle.setActive(cycling);
    });

    function computeEnergies() {
      const E = 200; /* GPa = 200,000 MPa */
      const sigMax = 240; /* MPa */
      const s = loadFrac * sigMax;
      /* W in kJ/m^3 (= 1000 * MPa^2 / MPa => s^2 / E_GPa in kJ/m^3!)
         Wait: 1 MPa^2 / (1 GPa) = 10^12 / 10^9 J/m^3 = 10^3 J/m^3 = 1 kJ/m^3! Exact! */
      let Wvol = 0;
      let Wdist = 0;
      let epsPlot = 0;
      let sigPlot = s;
      if (mode === 'uniaxial') {
        Wvol = ((1 - 2 * nu) * s * s) / (6 * E);
        Wdist = ((1 + nu) * s * s) / (3 * E);
        epsPlot = s / E; /* in milli-strain (10^-3) */
      } else if (mode === 'hydro') {
        Wvol = (3 * (1 - 2 * nu) * s * s) / (2 * E);
        Wdist = 0;
        epsPlot = (3 * (1 - 2 * nu) * s) / E;
      } else if (mode === 'shear') {
        Wvol = 0;
        Wdist = ((1 + nu) * s * s) / E;
        epsPlot = (2 * (1 + nu) * s) / E;
      } else {
        /* Equal biaxial plane stress */
        Wvol = (2 * (1 - 2 * nu) * s * s) / (3 * E);
        Wdist = ((1 + nu) * s * s) / (3 * E);
        epsPlot = (2 * (1 - nu) * s) / E;
      }
      return { Wvol: Wvol, Wdist: Wdist, Wtot: Wvol + Wdist, sig: sigPlot, eps: epsPlot };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const en = computeEnergies();
      const splitX = Math.round(w * 0.62);

      /* Left: Stress-Strain Reversible Triangle */
      const plotRect = { x: 64, y: 36, w: Math.max(80, splitX - 80), h: Math.max(80, h - 86) };
      const maxEps = mode === 'shear' ? 4.0 : 3.2;
      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: maxEps,
        yMin: 0,
        yMax: 260,
        title: 'Elastic Loading Curve',
        xLabel: 'Strain (×10⁻³)',
        yLabel: 'Stress (MPa)',
        yLabelOffset: 50
      });

      const x0 = axes.toX(0);
      const y0 = axes.toY(0);
      const xP = axes.toX(Math.min(en.eps, maxEps));
      const yP = axes.toY(Math.min(en.sig, 260));

      /* Shaded area W = 1/2 sigma : eps */
      ctx.fillStyle = pal.tealSoft;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(xP, yP);
      ctx.lineTo(xP, y0);
      ctx.closePath();
      ctx.fill();

      /* Full reference elastic line */
      const fullEps = en.eps / Math.max(loadFrac, 0.01);
      const fullSig = en.sig / Math.max(loadFrac, 0.01);
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.40);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(axes.toX(Math.min(fullEps, maxEps)), axes.toY(Math.min(fullSig, 260)));
      ctx.stroke();
      ctx.restore();

      /* Active elastic segment */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(xP, yP);
      ctx.stroke();

      /* Active state dot */
      ctx.fillStyle = pal.cardinal;
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xP, yP, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (plotRect.w > 90 && plotRect.h > 60) {
        const wText = 'W = ' + K.fmt(en.Wtot, 1) + ' kJ/m³';
        if (xP < plotRect.x + plotRect.w * 0.54) {
          drawTag(ctx, wText, plotRect.x + plotRect.w - 8, plotRect.y + plotRect.h - 18, pal, {
            align: 'right',
            color: pal.teal,
            border: pal.teal,
            minX: plotRect.x + 4,
            maxX: plotRect.x + plotRect.w - 4,
            maxW: plotRect.w - 12
          });
        } else {
          drawTag(ctx, wText, plotRect.x + 8, plotRect.y + 18, pal, {
            align: 'left',
            color: pal.teal,
            border: pal.teal,
            minX: plotRect.x + 4,
            maxX: plotRect.x + plotRect.w - 4,
            maxW: plotRect.w - 12
          });
        }
      }

      /* Right: Stacked Volumetric vs Distortional Energy Split */
      const rx = splitX + 18;
      const rw = Math.max(90, w - splitX - 30);
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      fitText(ctx, 'Energy Split', rx, 12, rw);

      const volPct = en.Wtot > 1e-9 ? (en.Wvol / en.Wtot) * 100 : 0;
      const distPct = en.Wtot > 1e-9 ? (en.Wdist / en.Wtot) * 100 : 0;

      const barX = rx + rw * 0.26;
      const barW = Math.min(64, rw * 0.44);
      const barTop = 48;
      const barH = Math.max(80, h - 118);

      const hDist = barH * (distPct / 100);
      const hVol = barH * (volPct / 100);

      /* Distortional bottom, volumetric top */
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(barX, barTop + hVol, barW, hDist);
      ctx.fillStyle = pal.teal;
      ctx.fillRect(barX, barTop, barW, hVol);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(barX, barTop, barW, barH);

      /* Clean bottom legend */
      ctx.font = K.FONTS.sans;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = pal.teal;
      fitText(ctx, 'Vol: ' + K.fmt(volPct, 0) + '%', rx, barTop + barH + 14, rw);
      ctx.fillStyle = pal.cardinal;
      fitText(ctx, 'Shape: ' + K.fmt(distPct, 0) + '%', rx, barTop + barH + 36, rw);

      ui.setReadout([
        { key: 'Total W', val: K.fmt(en.Wtot, 1) + ' kJ/m³' },
        { key: 'W_vol', val: K.fmt(volPct, 1) + '%' },
        { key: 'W_dist', val: K.fmt(distPct, 1) + '%' },
        { key: 'Hysteresis', val: '0 (Reversible)' }
      ]);
    }

    draw();
    api.registerAnimationLoop(function (dt) {
      if (!cycling) return;
      cycleT += dt * 1.4;
      loadFrac = 0.08 + 0.90 * (0.5 - 0.5 * Math.cos(cycleT));
      slLoad.setValue(loadFrac, true);
      draw();
    });

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     14 · Plane stress vs. strain (el-plane)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-plane', function (mountEl, api) {
    let pal = api.getPalette();
    let sxx = 140;
    let syy = 60;
    let nu = 0.33;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Side-by-side comparison of thin-plate plane stress and thick-wall plane strain'
    });

    K.addSlider(ui.toolbar, {
      label: 'σ_xx',
      min: -80,
      max: 200,
      step: 10,
      value: sxx,
      width: 126,
      format: function (v) { return Math.round(v) + ' MPa'; },
      onInput: function (v) { sxx = v; draw(); }
    });
    K.addSlider(ui.toolbar, {
      label: 'σ_yy',
      min: -80,
      max: 200,
      step: 10,
      value: syy,
      width: 126,
      format: function (v) { return Math.round(v) + ' MPa'; },
      onInput: function (v) { syy = v; draw(); }
    });
    K.addSlider(ui.toolbar, {
      label: 'Poisson ν',
      min: 0.0,
      max: 0.48,
      step: 0.02,
      value: nu,
      width: 132,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { nu = v; draw(); }
    });

    function drawIsoBlock(ctx, cx, cy, bw, bh, depth, fillFace, fillSide, strokeCol) {
      const dx = depth * 0.72;
      const dy = -depth * 0.46;
      const x0 = cx - bw * 0.5;
      const y0 = cy - bh * 0.5;

      /* Top face */
      ctx.fillStyle = fillSide;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + dx, y0 + dy);
      ctx.lineTo(x0 + bw + dx, y0 + dy);
      ctx.lineTo(x0 + bw, y0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Right face */
      ctx.beginPath();
      ctx.moveTo(x0 + bw, y0);
      ctx.lineTo(x0 + bw + dx, y0 + dy);
      ctx.lineTo(x0 + bw + dx, y0 + bh + dy);
      ctx.lineTo(x0 + bw, y0 + bh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Front face */
      ctx.fillStyle = fillFace;
      ctx.fillRect(x0, y0, bw, bh);
      ctx.strokeRect(x0, y0, bw, bh);
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const E = 200e3; /* MPa */
      const ezzPS = (-nu / E) * (sxx + syy); /* plane stress thinning */
      const szzPE = nu * (sxx + syy); /* plane strain out-of-plane stress */
      const exxPS = (sxx - nu * syy) / E;
      const exxPE = ((1 + nu) / E) * ((1 - nu) * sxx - nu * syy);
      const stiffGain = 1 / Math.max(0.05, 1 - nu * nu);

      const midX = w * 0.5;
      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(midX, 14);
      ctx.lineTo(midX, h - 14);
      ctx.stroke();
      ctx.restore();

      const compact = w < 440;
      const cy = h * 0.55;
      const baseW = Math.min(w * 0.22, 92);
      const baseH = Math.min(h * 0.34, 86);

      /* Left: Plane Stress (Thin Plate) */
      const lCx = midX * 0.48;
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      fitText(ctx, compact ? 'Plane Stress' : 'Plane Stress (Thin Plate)', midX * 0.5, 12, Math.max(60, midX - 16));

      const depthPS0 = 22;
      const thinScale = K.clamp(1 - 0.0024 * nu * (sxx + syy), 0.38, 1.55);
      const depthPS = depthPS0 * thinScale;

      /* Reference ghost depth outline */
      ctx.save();
      ctx.setLineDash([4, 3]);
      drawIsoBlock(ctx, lCx, cy, baseW, baseH, depthPS0, 'transparent', 'transparent', K.withAlpha(pal.textMuted, 0.45));
      ctx.restore();

      drawIsoBlock(ctx, lCx, cy, baseW * 1.06, baseH * 1.02, depthPS, pal.tealSoft, K.withAlpha(pal.teal, 0.24), pal.teal);

      /* In-plane tension arrows */
      K.drawArrow(ctx, lCx + baseW * 0.56, cy, lCx + baseW * 0.56 + 26, cy, pal.cardinal, 2.4, 8);
      K.drawArrow(ctx, lCx - baseW * 0.56, cy, lCx - baseW * 0.56 - 26, cy, pal.cardinal, 2.4, 8);

      drawTag(ctx, 'σ_zz = 0', midX * 0.5, h - 48, pal, { color: pal.teal, maxW: midX - 14 });
      drawTag(ctx, 'ε_zz = ' + K.fmt(ezzPS * 1e3, 2) + '×10⁻³', midX * 0.5, h - 22, pal, { color: pal.textMuted, maxW: midX - 14 });

      /* Right: Plane Strain (Thick Dam / Wall) */
      const rCx = midX + midX * 0.44;
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.blue;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      fitText(ctx, compact ? 'Plane Strain' : 'Plane Strain (Thick Wall)', midX + midX * 0.5, 12, Math.max(60, midX - 16));

      const depthPE = 56;
      drawIsoBlock(ctx, rCx, cy, baseW, baseH, depthPE, pal.blueSoft, K.withAlpha(pal.blue, 0.24), pal.blue);

      /* Out-of-plane constraining stress arrow sigma_zz along z-axis */
      if (Math.abs(szzPE) > 2) {
        const dir = szzPE >= 0 ? 1 : -1;
        const fx = rCx;
        const fy = cy;
        if (dir > 0) {
          K.drawArrow(ctx, fx - 4, fy + 4, fx - 26, fy + 20, pal.cardinal, 2.8, 9);
        } else {
          K.drawArrow(ctx, fx - 26, fy + 20, fx - 4, fy + 4, pal.cardinal, 2.8, 9);
        }
      }
      /* In-plane arrows */
      K.drawArrow(ctx, rCx + baseW * 0.55 + depthPE * 0.45, cy - depthPE * 0.22, rCx + baseW * 0.55 + depthPE * 0.45 + 24, cy - depthPE * 0.22, pal.cardinal, 2.4, 8);

      drawTag(ctx, 'ε_zz = 0 (Locked)', midX + midX * 0.5, h - 48, pal, { color: pal.blue, maxW: midX - 14 });
      drawTag(ctx, 'σ_zz = ' + K.fmt(szzPE, 1) + ' MPa', midX + midX * 0.5, h - 22, pal, { color: pal.cardinal, maxW: midX - 14 });

      ui.setReadout([
        { key: 'Thin ε_zz', val: K.fmt(ezzPS * 1e3, 2) + '×10⁻³' },
        { key: 'Thick σ_zz', val: K.fmt(szzPE, 1) + ' MPa' },
        { key: 'E_eff / E', val: K.fmt(stiffGain, 2) + '×' },
        { key: 'ε_xx (PS/PE)', val: K.fmt(exxPS * 1e3, 2) + ' / ' + K.fmt(exxPE * 1e3, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     15 · Navier-Cauchy & Airy (el-airy)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-airy', function (mountEl, api) {
    let pal = api.getPalette();
    let caseId = 'cantilever';
    let fieldView = 'sxx';
    let loadScale = 1.0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive biharmonic Airy stress function visualizer'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Airy potential case',
      value: caseId,
      options: [
        { value: 'bending', label: 'Pure Bending' },
        { value: 'tension', label: 'Tension' },
        { value: 'cantilever', label: 'End Shear' }
      ],
      onChange: function (v) { caseId = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Displayed stress field',
      value: fieldView,
      options: [
        { value: 'sxx', label: 'σ_xx = φ,yy' },
        { value: 'sxy', label: 'σ_xy = -φ,xy' },
        { value: 'phi', label: 'Potential φ' }
      ],
      onChange: function (v) { fieldView = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Scale',
      min: 0.2,
      max: 2.0,
      step: 0.1,
      value: loadScale,
      width: 118,
      format: function (v) { return K.fmt(v, 1) + '×'; },
      onInput: function (v) { loadScale = v; draw(); }
    });

    function evalAiry(x, y) {
      /* Domain x in [0, 4], y in [-1, 1], c = 1, I = 2/3 */
      const c = 1.0;
      const I = (2 * c * c * c) / 3;
      if (caseId === 'bending') {
        const M = 60 * loadScale;
        return {
          phi: -(M / (6 * I)) * y * y * y,
          sxx: -(M / I) * y,
          syy: 0,
          sxy: 0
        };
      }
      if (caseId === 'tension') {
        const s0 = 80 * loadScale;
        return {
          phi: 0.5 * s0 * y * y,
          sxx: s0,
          syy: 0,
          sxy: 0
        };
      }
      /* Cantilever end shear P at x=0, fixed wall at x=4 */
      const P = 24 * loadScale;
      return {
        phi: (P / (2 * I)) * ((x * y * y * y) / 3 - c * c * x * y),
        sxx: (P * x * y) / I,
        syy: 0,
        sxy: (P / (2 * I)) * (c * c - y * y)
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const splitX = Math.round(w * 0.66);
      const padL = 22;
      const rect = { x: padL, y: 56, w: Math.max(100, splitX - padL - 18), h: Math.max(86, h - 94) };

      /* Determine max magnitude for symmetric diverging colormap */
      const cols = 42;
      const rows = 20;
      let maxAbs = 1e-6;
      let maxSxx = 0;
      let maxSxy = 0;
      for (let ix = 0; ix <= cols; ix++) {
        const x = (ix / cols) * 4;
        for (let iy = 0; iy <= rows; iy++) {
          const y = 1 - (iy / rows) * 2;
          const v = evalAiry(x, y);
          if (Math.abs(v.sxx) > maxSxx) maxSxx = Math.abs(v.sxx);
          if (Math.abs(v.sxy) > maxSxy) maxSxy = Math.abs(v.sxy);
          const pick = fieldView === 'sxx' ? v.sxx : (fieldView === 'sxy' ? v.sxy : v.phi);
          if (Math.abs(pick) > maxAbs) maxAbs = Math.abs(pick);
        }
      }

      /* Render 2D field heatmap */
      const cw = rect.w / cols;
      const ch = rect.h / rows;
      for (let iy = 0; iy < rows; iy++) {
        const y = 1 - ((iy + 0.5) / rows) * 2;
        for (let ix = 0; ix < cols; ix++) {
          const x = ((ix + 0.5) / cols) * 4;
          const v = evalAiry(x, y);
          const pick = fieldView === 'sxx' ? v.sxx : (fieldView === 'sxy' ? v.sxy : v.phi);
          ctx.fillStyle = K.divergingColor(pick, maxAbs, pal, 0.92);
          ctx.fillRect(rect.x + ix * cw, rect.y + iy * ch, cw + 0.8, ch + 0.8);
        }
      }

      /* Beam frame & neutral axis */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.ink, 0.45);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(rect.x, rect.y + rect.h * 0.5);
      ctx.lineTo(rect.x + rect.w, rect.y + rect.h * 0.5);
      ctx.stroke();
      ctx.restore();

      if (caseId === 'cantilever') {
        drawHatchWall(ctx, rect.x + rect.w, rect.y - 10, rect.y + rect.h + 10, 1, pal);
        K.drawArrow(ctx, rect.x + 8, rect.y - 22, rect.x + 8, rect.y - 2, pal.cardinal, 2.4, 8);
      }

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const titleMap = { sxx: 'Normal Stress σ_xx(x, y)', sxy: 'Shear Stress σ_xy(x, y)', phi: 'Airy Potential φ(x, y)' };
      fitText(ctx, titleMap[fieldView], rect.x, 10, Math.max(80, splitX - rect.x - 8));

      /* Right panel: Cross-section profile at x = 3.0 */
      const profX = splitX + 18;
      const profW = Math.max(70, w - splitX - 30);
      const profZero = profX + profW * 0.48;

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      fitText(ctx, 'Profile (y)', profX, 10, profW);

      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(profZero, rect.y);
      ctx.lineTo(profZero, rect.y + rect.h);
      ctx.stroke();

      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const y = 1 - (i / 40) * 2;
        const v = evalAiry(3.0, y);
        const pick = fieldView === 'sxx' ? v.sxx : (fieldView === 'sxy' ? v.sxy : v.phi);
        const px = profZero + (pick / maxAbs) * (profW * 0.44);
        const py = rect.y + (i / 40) * rect.h;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      fitText(ctx, 'Blue (−)  |  Red (+)', rect.x + rect.w * 0.5, rect.y + rect.h + 10, rect.w);

      const formulaName = caseId === 'bending' ? 'c₃ y³' : (caseId === 'tension' ? '½ σ₀ y²' : '⅓xy³ − c²xy');
      ui.setReadout([
        { key: 'Airy φ', val: formulaName },
        { key: '∇⁴φ', val: '0 (Exact)' },
        { key: 'Max |σ_xx|', val: K.fmt(maxSxx, 0) + ' MPa' },
        { key: 'Max |σ_xy|', val: K.fmt(maxSxy, 0) + ' MPa' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     16 · Euler-Bernoulli bending (el-beam)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-beam', function (mountEl, api) {
    let pal = api.getPalette();
    let mode = 'cantilever';
    let loadKN = 50;
    let xFrac = 0.35;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Interactive Euler-Bernoulli beam deflection, bending moment, and cross-section stress visualizer'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Beam support and load type',
      value: mode,
      options: [
        { value: 'cantilever', label: 'Cantilever' },
        { value: 'simple', label: 'Simply Supp.' },
        { value: 'uniform', label: 'Uniform q' }
      ],
      onChange: function (v) { mode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Load P',
      min: 10,
      max: 100,
      step: 5,
      value: loadKN,
      width: 132,
      format: function (v) { return Math.round(v) + ' kN'; },
      onInput: function (v) { loadKN = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Cut x/L',
      min: 0.05,
      max: 0.95,
      step: 0.05,
      value: xFrac,
      width: 132,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { xFrac = v; draw(); }
    });

    function evalBeam(u) {
      const L = 4.0;
      const b = 0.12;
      const hb = 0.24;
      const I = (b * hb * hb * hb) / 12;
      const E = 200e9;
      const EI = E * I;
      const P = loadKN * 1e3;
      const x = u * L;

      let wM = 0;
      let M = 0;
      if (mode === 'cantilever') {
        wM = (P * x * x * (3 * L - x)) / (6 * EI);
        M = -P * (L - x);
      } else if (mode === 'simple') {
        const s = Math.min(x, L - x);
        wM = (P * s * (3 * L * L - 4 * s * s)) / (48 * EI);
        M = 0.5 * P * s;
      } else {
        const q = P / L;
        wM = (q * x * (L * L * L - 2 * L * x * x + x * x * x)) / (24 * EI);
        M = 0.5 * q * x * (L - x);
      }
      const c = hb * 0.5;
      const topStressMPa = ((-M * c) / I) / 1e6;
      return { wMM: wM * 1000, MKNm: M / 1000, topMPa: topStressMPa, I: I, c: c };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 310, { minH: 310 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const compact = w < 440;
      const splitX = Math.round(w * (compact ? 0.60 : 0.65));
      const bx0 = compact ? 28 : 36;
      const beamW = Math.max(90, splitX - (compact ? 42 : 58));

      /* Peak values for clean visual normalization */
      const wMax = mode === 'cantilever' ? evalBeam(1).wMM : evalBeam(0.5).wMM;
      const mMaxAbs = Math.max(1, mode === 'cantilever' ? Math.abs(evalBeam(0).MKNm) : Math.abs(evalBeam(0.5).MKNm));

      /* --- Top-Left: Deflected Beam --- */
      const beamY0 = 58;
      const maxDeflPx = 36;

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      fitText(ctx, 'Deflection w(x)', compact ? 12 : 16, 10, Math.max(60, splitX - 24));

      /* Undeformed reference axis */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.50);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(bx0, beamY0);
      ctx.lineTo(bx0 + beamW, beamY0);
      ctx.stroke();
      ctx.restore();

      /* Deflected beam centerline */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const ev = evalBeam(u);
        const px = bx0 + u * beamW;
        const py = beamY0 + (ev.wMM / Math.max(wMax, 1e-6)) * maxDeflPx * (loadKN / 100);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Supports & Loads */
      if (mode === 'cantilever') {
        drawHatchWall(ctx, bx0, beamY0 - 20, beamY0 + 24, -1, pal);
        const tipY = beamY0 + maxDeflPx * (loadKN / 100);
        K.drawArrow(ctx, bx0 + beamW, tipY - 30, bx0 + beamW, tipY - 4, pal.cardinal, 2.5, 8);
      } else {
        drawPinSupport(ctx, bx0, beamY0 + 3, pal);
        drawRollerSupport(ctx, bx0 + beamW, beamY0 + 3, pal);
        if (mode === 'simple') {
          const midY = beamY0 + maxDeflPx * (loadKN / 100);
          K.drawArrow(ctx, bx0 + beamW * 0.5, midY - 30, bx0 + beamW * 0.5, midY - 4, pal.cardinal, 2.5, 8);
        } else {
          for (let k = 1; k <= 5; k++) {
            const lx = bx0 + (k / 6) * beamW;
            K.drawArrow(ctx, lx, beamY0 - 24, lx, beamY0 - 4, pal.cardinal, 1.8, 6);
          }
        }
      }

      /* --- Bottom-Left: Bending Moment Diagram M(x) --- */
      const mTop = Math.round(h * 0.52);
      const mH = h - mTop - 26;
      const mZeroY = mode === 'cantilever' ? mTop + 26 : mTop + mH - 12;

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      fitText(ctx, 'Bending Moment M(x)', compact ? 12 : 16, mTop - 4, Math.max(60, splitX - 24));

      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx0, mZeroY);
      ctx.lineTo(bx0 + beamW, mZeroY);
      ctx.stroke();

      const mScale = (mH - 36) / mMaxAbs;
      ctx.fillStyle = pal.blueSoft;
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx0, mZeroY);
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const ev = evalBeam(u);
        ctx.lineTo(bx0 + u * beamW, mZeroY - ev.MKNm * mScale);
      }
      ctx.lineTo(bx0 + beamW, mZeroY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Vertical inspection cursor at xFrac (split around M(x) heading to avoid text overlap) */
      const curX = bx0 + xFrac * beamW;
      ctx.save();
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(curX, 34);
      ctx.lineTo(curX, Math.max(40, mTop - 10));
      ctx.moveTo(curX, mTop + 18);
      ctx.lineTo(curX, h - 18);
      ctx.stroke();
      ctx.restore();

      const cur = evalBeam(xFrac);
      const curMY = mZeroY - cur.MKNm * mScale;
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(curX, curMY, 5, 0, Math.PI * 2);
      ctx.fill();

      /* --- Right Panel: Linear Cross-Section Stress σ_xx(y) = -My/I --- */
      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(splitX, 14);
      ctx.lineTo(splitX, h - 14);
      ctx.stroke();
      ctx.restore();

      const secX = splitX + (w - splitX) * 0.5;
      const secTop = 58;
      const secH = Math.max(120, h - 110);
      const secMid = secTop + secH * 0.5;

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      fitText(ctx, compact ? 'σ_xx(y)' : 'Section σ_xx(y)', secX, 10, Math.max(40, w - splitX - 14));

      /* Neutral axis horizontal line */
      ctx.save();
      ctx.strokeStyle = pal.textMuted;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(splitX + 18, secMid);
      ctx.lineTo(w - 18, secMid);
      ctx.stroke();
      ctx.restore();

      /* Cross-section vertical slice */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(secX, secTop);
      ctx.lineTo(secX, secTop + secH);
      ctx.stroke();

      /* Linear stress triangles & arrows */
      const maxAmp = Math.min((w - splitX) * 0.34, 54);
      const topShift = K.clamp((cur.topMPa / 220) * maxAmp, -maxAmp, maxAmp);

      /* Top half polygon */
      ctx.fillStyle = topShift >= 0 ? pal.cardinalSoft : pal.blueSoft;
      ctx.beginPath();
      ctx.moveTo(secX, secMid);
      ctx.lineTo(secX, secTop);
      ctx.lineTo(secX + topShift, secTop);
      ctx.closePath();
      ctx.fill();

      /* Bottom half polygon */
      ctx.fillStyle = topShift >= 0 ? pal.blueSoft : pal.cardinalSoft;
      ctx.beginPath();
      ctx.moveTo(secX, secMid);
      ctx.lineTo(secX, secTop + secH);
      ctx.lineTo(secX - topShift, secTop + secH);
      ctx.closePath();
      ctx.fill();

      /* Stress distribution profile line */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(secX + topShift, secTop);
      ctx.lineTo(secX - topShift, secTop + secH);
      ctx.stroke();

      /* Fiber arrows */
      for (let k = -3; k <= 3; k++) {
        if (k === 0) continue;
        const frac = k / 3;
        const ay = secMid - frac * (secH * 0.46);
        const ax = topShift * frac;
        if (Math.abs(ax) > 5) {
          const col = ax >= 0 ? pal.cardinal : pal.blue;
          K.drawArrow(ctx, secX, ay, secX + ax, ay, col, 2.0, 7);
        }
      }

      drawTag(ctx, cur.topMPa >= 0 ? 'Tension (+)' : 'Comp (−)', secX, secTop - 16, pal, { color: cur.topMPa >= 0 ? pal.cardinal : pal.blue, maxW: w - splitX - 12 });
      drawTag(ctx, cur.topMPa >= 0 ? 'Comp (−)' : 'Tension (+)', secX, secTop + secH + 18, pal, { color: cur.topMPa >= 0 ? pal.blue : pal.cardinal, maxW: w - splitX - 12 });

      ui.setReadout([
        { key: 'Max w', val: K.fmt(wMax, 1) + ' mm' },
        { key: 'M(x)', val: K.fmt(cur.MKNm, 1) + ' kN·m' },
        { key: 'Top σ_xx', val: K.fmt(cur.topMPa, 1) + ' MPa' },
        { key: 'Neutral y=0', val: '0 MPa' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     17 · Hole stress concentration: Kirsch solution (el-kirsch)
     ------------------------------------------------------------------------ */
  EduDeck.registerLab('el-kirsch', function (mountEl, api) {
    let pal = api.getPalette();
    let beta = 0.0;
    let probeDeg = 90;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Exact analytical Kirsch hoop stress field around a circular hole'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Far-field loading ratio',
      value: 'uniaxial',
      options: [
        { value: 'uniaxial', label: 'Uniaxial (β=0)' },
        { value: 'biaxial', label: 'Biaxial (β=1)' },
        { value: 'shear', label: 'Shear (β=-1)' }
      ],
      onChange: function (v) {
        beta = v === 'uniaxial' ? 0 : (v === 'biaxial' ? 1 : -1);
        slBeta.setValue(beta, true);
        draw();
      }
    });

    const slBeta = K.addSlider(ui.toolbar, {
      label: 'Ratio β',
      min: -1.0,
      max: 1.0,
      step: 0.1,
      value: beta,
      width: 126,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { beta = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Probe θ',
      min: 0,
      max: 180,
      step: 5,
      value: probeDeg,
      width: 128,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) { probeDeg = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 310, { minH: 310 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const compact = w < 440;
      const splitX = Math.round(w * (compact ? 0.46 : 0.50));

      /* --- Left Panel: Exact 2D Kirsch Hoop Stress Field around Hole --- */
      const side = Math.min(splitX - (compact ? 24 : 38), h - 68);
      const px0 = (splitX - side) * 0.5;
      const py0 = 38 + (h - 52 - side) * 0.5;
      const cx = px0 + side * 0.5;
      const cy = py0 + side * 0.5;
      const aPx = side * 0.18;

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const hoopTitle = compact ? 'Hoop σ_θθ/σ₀' : 'Hoop Stress σ_θθ / σ₀';
      const hoopTitleX = compact ? 10 : px0;
      fitText(ctx, hoopTitle, hoopTitleX, 10, Math.max(60, splitX - hoopTitleX - 8));

      const gridN = 36;
      const cell = side / gridN;
      const maxDisplay = 4.0;
      for (let ir = 0; ir < gridN; ir++) {
        for (let ic = 0; ic < gridN; ic++) {
          const x = px0 + (ic + 0.5) * cell;
          const y = py0 + (ir + 0.5) * cell;
          const r = Math.hypot(x - cx, y - cy);
          if (r < aPx * 0.96) continue;
          const th = Math.atan2(-(y - cy), x - cx);
          const kRes = kirschStress(r, th, aPx, 1.0, beta);
          ctx.fillStyle = K.divergingColor(kRes.stt, maxDisplay, pal, 0.94);
          ctx.fillRect(px0 + ic * cell, py0 + ir * cell, cell + 0.8, cell + 0.8);
        }
      }

      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px0, py0, side, side);

      /* Circular hole cutout */
      ctx.fillStyle = pal.canvasBg;
      ctx.beginPath();
      ctx.arc(cx, cy, aPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      /* Probe angle line and rim marker */
      const pRad = (probeDeg * Math.PI) / 180;
      const rimX = cx + Math.cos(pRad) * aPx;
      const rimY = cy - Math.sin(pRad) * aPx;
      ctx.save();
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(pRad) * side * 0.48, cy - Math.sin(pRad) * side * 0.48);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = pal.amber;
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rimX, rimY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Crown Kt peaks */
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(cx, cy - aPx, 4.5, 0, Math.PI * 2);
      ctx.arc(cx, cy + aPx, 4.5, 0, Math.PI * 2);
      ctx.fill();

      /* --- Right Panel: Rim Hoop Stress vs θ (0° to 180°) --- */
      const plotRect = {
        x: splitX + (compact ? 52 : 54),
        y: 44,
        w: Math.max(80, w - splitX - (compact ? 64 : 72)),
        h: Math.max(90, h - 98)
      };

      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 180,
        yMin: -4.2,
        yMax: 4.2,
        xTicks: compact ? [0, 90, 180] : [0, 45, 90, 135, 180],
        yTicks: [-4, -2, 0, 2, 4],
        xFormat: function (v) { return Math.round(v) + '°'; },
        yFormat: function (v) { return K.fmt(v, 0); },
        title: compact ? 'Rim Stress' : 'Rim Stress σ_θθ(a, θ) / σ₀',
        xLabel: compact ? 'Angle θ' : 'Angle θ around hole',
        yLabel: 'σ_θθ / σ₀',
        yLabelOffset: 40
      });

      /* Reference zero line and far-field 1.0 line */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.50);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(plotRect.x, axes.toY(0));
      ctx.lineTo(plotRect.x + plotRect.w, axes.toY(0));
      ctx.stroke();
      ctx.strokeStyle = K.withAlpha(pal.teal, 0.55);
      ctx.beginPath();
      ctx.moveTo(plotRect.x, axes.toY(1));
      ctx.lineTo(plotRect.x + plotRect.w, axes.toY(1));
      ctx.stroke();
      ctx.restore();

      /* Exact Kirsch rim curve */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let d = 0; d <= 180; d += 2) {
        const th = (d * Math.PI) / 180;
        const val = (1 + beta) - 2 * (1 - beta) * Math.cos(2 * th);
        const px = axes.toX(d);
        const py = axes.toY(K.clamp(val, -4.2, 4.2));
        if (d === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Active probe point on curve */
      const probeVal = (1 + beta) - 2 * (1 - beta) * Math.cos(2 * pRad);
      const pX = axes.toX(probeDeg);
      const pY = axes.toY(K.clamp(probeVal, -4.2, 4.2));
      ctx.fillStyle = pal.amber;
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pX, pY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const kt = Math.max(Math.abs((1 + beta) + 2 * (1 - beta)), Math.abs((1 + beta) - 2 * (1 - beta)));
      const rim0 = (1 + beta) - 2 * (1 - beta);
      const decay3a = kirschStress(3, Math.PI * 0.5, 1, 1.0, beta).stt;

      /* Lower-center band (θ ≈ 90°, y = -2.6) is mathematically curve-free for all β ∈ [-1, 1] */
      drawTag(ctx, 'K_t = ' + K.fmt(kt, 1), axes.toX(90), axes.toY(-2.6), pal, {
        color: pal.cardinal,
        border: pal.cardinal,
        minX: plotRect.x + 4,
        maxX: plotRect.x + plotRect.w - 4,
        maxW: plotRect.w - 8
      });

      ui.setReadout([
        { key: 'Peak K_t', val: K.fmt(kt, 2) },
        { key: 'σ_θ(a, θ)/σ₀', val: K.fmt(probeVal, 2) },
        { key: 'σ_θ(a, 0°)/σ₀', val: K.fmt(rim0, 2) },
        { key: 'r = 3a (90°)', val: K.fmt(decay3a, 2) + ' σ₀' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });
})();

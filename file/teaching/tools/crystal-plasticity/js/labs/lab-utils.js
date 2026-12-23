(function () {
  'use strict';

  const CPDECK = (window.CPDECK = window.CPDECK || {});
  CPDECK.labs = CPDECK.labs || {};

  function registerLab(id, fn) {
    if (typeof CPDECK.registerLab === 'function') {
      CPDECK.registerLab(id, fn);
    } else {
      CPDECK.labs[id] = fn;
    }
  }

  /* =========================================================================
   * Strict >= 15px Canvas Typography Floor (Swiss-Editorial Standard)
   * ========================================================================= */
  const FONT_SANS = '500 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_SANS_BOLD = '600 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_TITLE = '600 16px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_MONO = '500 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
  const FONT_MONO_BOLD = '600 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function fmt(v, digits) {
    const d = typeof digits === 'number' ? digits : 2;
    if (!isFinite(v)) return '--';
    const clean = Math.abs(v) < Math.pow(10, -(d + 2)) ? 0 : v;
    return clean.toFixed(d);
  }

  function fmtSci(v) {
    if (!isFinite(v)) return '--';
    const av = Math.abs(v);
    if (av === 0) return '0.00';
    if (av >= 1e-2 && av < 1e4) return v.toFixed(av < 1 ? 3 : 2);
    return v.toExponential(2);
  }

  function parseColorRgb(color) {
    if (!color || typeof color !== 'string') return [209, 77, 65];
    if (color.charAt(0) === '#') {
      let hex = color.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      const num = parseInt(hex, 16);
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }
    const m = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
    if (m) return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
    return [128, 128, 128];
  }

  function withAlpha(color, alpha) {
    const rgb = parseColorRgb(color);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp(alpha, 0, 1).toFixed(3) + ')';
  }

  function mixRgb(c1, c2, t) {
    const k = clamp(t, 0, 1);
    return [
      Math.round(lerp(c1[0], c2[0], k)),
      Math.round(lerp(c1[1], c2[1], k)),
      Math.round(lerp(c1[2], c2[2], k))
    ];
  }

  function stressHeatColor(tNorm, pal, alphaScale) {
    const t = clamp(tNorm, 0, 1);
    const a = typeof alphaScale === 'number' ? alphaScale : 0.88;
    const cLo = parseColorRgb(pal.blue);
    const cMid = parseColorRgb(pal.teal);
    const cHi = parseColorRgb(pal.amber);
    const cPeak = parseColorRgb(pal.cardinal);
    let rgb;
    if (t < 0.35) {
      rgb = mixRgb(cLo, cMid, t / 0.35);
    } else if (t < 0.7) {
      rgb = mixRgb(cMid, cHi, (t - 0.35) / 0.35);
    } else {
      rgb = mixRgb(cHi, cPeak, (t - 0.7) / 0.3);
    }
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }

  /* =========================================================================
   * 3D Vector, Matrix & Crystallography Primitives
   * ========================================================================= */
  function vecNorm(v) {
    return Math.hypot(v[0], v[1], v[2]);
  }

  function vecUnit(v) {
    const n = vecNorm(v);
    return n > 1e-14 ? [v[0] / n, v[1] / n, v[2] / n] : [0, 0, 1];
  }

  function vecDot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function vecCross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function mat3Mul(A, B) {
    const C = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0]
    ];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
      }
    }
    return C;
  }

  function mat3Det(A) {
    return (
      A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
      A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
      A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
    );
  }

  function mat3Vec(A, v) {
    return [
      A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
      A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
      A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]
    ];
  }

  // Bunge Z-X-Z Euler angles (radians) -> crystal-to-sample rotation Q
  function bungeEulerToMat(phi1, Phi, phi2) {
    const c1 = Math.cos(phi1), s1 = Math.sin(phi1);
    const cP = Math.cos(Phi), sP = Math.sin(Phi);
    const c2 = Math.cos(phi2), s2 = Math.sin(phi2);
    return [
      [c1 * c2 - s1 * s2 * cP, -c1 * s2 - s1 * c2 * cP, s1 * sP],
      [s1 * c2 + c1 * s2 * cP, -s1 * s2 + c1 * c2 * cP, -c1 * sP],
      [s2 * sP, c2 * sP, cP]
    ];
  }

  // Declarative crystal slip families (unit s, unit m, Miller labels, crss ratio)
  function buildFccSystems() {
    const planes = [
      { n: [1, 1, 1], label: '(111)' },
      { n: [-1, 1, 1], label: '(-111)' },
      { n: [1, -1, 1], label: '(1-11)' },
      { n: [1, 1, -1], label: '(11-1)' }
    ];
    const dirs = [
      { d: [1, -1, 0], label: '[1-10]' },
      { d: [1, 0, -1], label: '[10-1]' },
      { d: [0, 1, -1], label: '[01-1]' },
      { d: [1, 1, 0], label: '[110]' },
      { d: [1, 0, 1], label: '[101]' },
      { d: [0, 1, 1], label: '[011]' }
    ];
    const out = [];
    planes.forEach(function (pl) {
      dirs.forEach(function (dr) {
        if (vecDot(pl.n, dr.d) === 0) {
          out.push({
            m: vecUnit(pl.n),
            s: vecUnit(dr.d),
            label: pl.label + dr.label,
            family: '{111}<110>',
            crssRel: 1.0
          });
        }
      });
    });
    return out;
  }

  function buildBcc110Systems() {
    const planes = [
      { n: [1, 1, 0], label: '(110)' },
      { n: [1, -1, 0], label: '(1-10)' },
      { n: [1, 0, 1], label: '(101)' },
      { n: [1, 0, -1], label: '(10-1)' },
      { n: [0, 1, 1], label: '(011)' },
      { n: [0, 1, -1], label: '(01-1)' }
    ];
    const dirs = [
      { d: [1, 1, 1], label: '[111]' },
      { d: [-1, 1, 1], label: '[-111]' },
      { d: [1, -1, 1], label: '[1-11]' },
      { d: [1, 1, -1], label: '[11-1]' }
    ];
    const out = [];
    planes.forEach(function (pl) {
      dirs.forEach(function (dr) {
        if (vecDot(pl.n, dr.d) === 0) {
          out.push({
            m: vecUnit(pl.n),
            s: vecUnit(dr.d),
            label: pl.label + dr.label,
            family: '{110}<111>',
            crssRel: 1.0
          });
        }
      });
    });
    return out;
  }

  function buildHcpSystems(cOverA) {
    const ca = cOverA || 1.624; // Mg default
    const a1 = [1, 0, 0];
    const a2 = [-0.5, Math.sqrt(3) * 0.5, 0];
    const a3 = [-0.5, -Math.sqrt(3) * 0.5, 0];
    const out = [
      { m: [0, 0, 1], s: a1, label: 'Basal (0001)[11-20]', family: 'Basal', crssRel: 1.0 },
      { m: [0, 0, 1], s: a2, label: 'Basal (0001)[-2110]', family: 'Basal', crssRel: 1.0 },
      { m: [0, 0, 1], s: a3, label: 'Basal (0001)[1-210]', family: 'Basal', crssRel: 1.0 },
      { m: [0, 1, 0], s: a1, label: 'Prismatic {10-10}', family: 'Prismatic', crssRel: 3.5 },
      { m: vecUnit([-Math.sqrt(3) * 0.5, -0.5, 0]), s: a2, label: 'Prismatic {01-10}', family: 'Prismatic', crssRel: 3.5 },
      { m: vecUnit([Math.sqrt(3) * 0.5, -0.5, 0]), s: a3, label: 'Prismatic {-1100}', family: 'Prismatic', crssRel: 3.5 }
    ];
    // Pyramidal <c+a> {11-22}<11-23> representative systems
    const pyrAng = Math.atan(ca);
    const cp = Math.cos(pyrAng), sp = Math.sin(pyrAng);
    [a1, a2, a3].forEach(function (aDir, k) {
      const sVec = vecUnit([aDir[0] * cp, aDir[1] * cp, sp]);
      const mVec = vecUnit([aDir[0] * sp, aDir[1] * sp, -cp]);
      out.push({
        m: mVec,
        s: sVec,
        label: 'Pyr <c+a> #' + (k + 1),
        family: 'Pyramidal <c+a>',
        crssRel: 5.0
      });
    });
    return out;
  }

  const SLIP_FAMILIES = {
    fcc: buildFccSystems(),
    bcc: buildBcc110Systems(),
    hcp: buildHcpSystems(1.624)
  };

  function schmidFactor(axisUnit, sys) {
    return Math.abs(vecDot(axisUnit, sys.m) * vecDot(axisUnit, sys.s));
  }

  function solveLinearSystem(A, b) {
    const n = b.length;
    const M = new Array(n);
    const rhs = new Array(n);
    for (let i = 0; i < n; i++) {
      M[i] = A[i].slice();
      rhs[i] = b[i];
    }
    for (let k = 0; k < n; k++) {
      let piv = k;
      let maxVal = Math.abs(M[k][k]);
      for (let i = k + 1; i < n; i++) {
        const av = Math.abs(M[i][k]);
        if (av > maxVal) {
          maxVal = av;
          piv = i;
        }
      }
      if (maxVal < 1e-14) return null;
      if (piv !== k) {
        const tmpRow = M[k]; M[k] = M[piv]; M[piv] = tmpRow;
        const tmpB = rhs[k]; rhs[k] = rhs[piv]; rhs[piv] = tmpB;
      }
      const diag = M[k][k];
      for (let i = k + 1; i < n; i++) {
        const factor = M[i][k] / diag;
        if (factor === 0) continue;
        M[i][k] = 0;
        for (let j = k + 1; j < n; j++) M[i][j] -= factor * M[k][j];
        rhs[i] -= factor * rhs[k];
      }
    }
    const x = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = rhs[i];
      for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
      x[i] = s / M[i][i];
    }
    return x;
  }

  /* =========================================================================
   * HiDPI Canvas & Drawing Helpers
   * ========================================================================= */
  function setupCanvas(canvas, fallbackMinH, responsiveOpts) {
    if (!canvas || !canvas.parentElement) return null;
    const parent = canvas.parentElement;
    let rect = parent.getBoundingClientRect();
    const rawW = Math.floor(rect.width);
    if (rawW >= 24) {
      if (responsiveOpts && responsiveOpts.breakpoint && responsiveOpts.minH) {
        if (rawW < responsiveOpts.breakpoint) {
          const targetH = Math.round(responsiveOpts.minH) + 'px';
          if (parent.style.minHeight !== targetH) {
            parent.style.minHeight = targetH;
            parent.dataset.responsiveMinH = '1';
            rect = parent.getBoundingClientRect();
          }
        } else if (parent.dataset.responsiveMinH === '1') {
          parent.style.minHeight = '';
          delete parent.dataset.responsiveMinH;
          rect = parent.getBoundingClientRect();
        }
      }
      if (rect.height < 90 && fallbackMinH) {
        parent.style.minHeight = fallbackMinH + 'px';
        rect = parent.getBoundingClientRect();
      }
    }
    let w = Math.floor(parent.clientWidth || rect.width);
    let h = Math.floor(rect.height);
    if (w < 24 || h < 24) return null;
    const isPhone = typeof window !== 'undefined' && window.innerWidth <= 640;
    if (isPhone || h > (canvas.clientHeight || 0) + 2) {
      canvas.style.height = h + 'px';
      canvas.style.maxHeight = 'none';
      canvas.dataset.syncedH = '1';
      if (parent && parent.classList && parent.classList.contains('lab-stage')) {
        parent.style.minHeight = h + 'px';
      }
    } else if (canvas.dataset.syncedH === '1') {
      canvas.style.height = '100%';
      canvas.style.maxHeight = '';
      delete canvas.dataset.syncedH;
    }
    const cRect = canvas.getBoundingClientRect();
    const cw = Math.floor(cRect.width);
    const ch = Math.floor(cRect.height);
    if (cw >= 24 && ch >= 24 && (Math.abs(cw - w) > 2 || Math.abs(ch - h) > 2)) {
      w = cw;
      h = ch;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const tw = Math.round(w * dpr);
    const th = Math.round(h * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }

  function clearCanvas(ctx, w, h, pal) {
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
  }

  function drawFittedText(ctx, text, x, y, maxW) {
    const str = String(text == null ? '' : text);
    if (!str) return '';
    if (!maxW || maxW <= 0 || ctx.measureText(str).width <= maxW) {
      ctx.fillText(str, x, y);
      return str;
    }
    const ell = '…';
    const ellW = ctx.measureText(ell).width;
    if (maxW <= ellW) return '';
    let lo = 0;
    let hi = str.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(str.slice(0, mid) + ell).width <= maxW) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    const out = lo > 0 ? str.slice(0, lo).replace(/\s+$/, '') + ell : ell;
    ctx.fillText(out, x, y);
    return out;
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines) {
    const str = String(text == null ? '' : text).trim();
    if (!str || maxW <= 12) return 0;
    const lim = Math.max(1, maxLines || 2);
    if (lim === 1 || ctx.measureText(str).width <= maxW) {
      drawFittedText(ctx, str, x, y, maxW);
      return 1;
    }
    const words = str.split(/\s+/);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const cand = cur ? cur + ' ' + words[i] : words[i];
      if (!cur || ctx.measureText(cand).width <= maxW) {
        cur = cand;
      } else {
        lines.push(cur);
        cur = words[i];
        if (lines.length === lim - 1) {
          if (i + 1 < words.length) {
            cur = cur + ' ' + words.slice(i + 1).join(' ');
          }
          break;
        }
      }
    }
    if (cur) lines.push(cur);
    const count = Math.min(lines.length, lim);
    for (let k = 0; k < count; k++) {
      drawFittedText(ctx, lines[k], x, y + k * lineH, maxW);
    }
    return count;
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1.5) return;
    const lw = lineWidth || 2.1;
    const hl = Math.min(headLen || 10, len * 0.48);
    const ux = dx / len;
    const uy = dy / len;
    const bx = x2 - ux * hl;
    const by = y2 - uy * hl;
    const px = -uy * (hl * 0.42);
    const py = ux * (hl * 0.42);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(bx + px, by + py);
    ctx.lineTo(bx - px, by - py);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDashed(ctx, x1, y1, x2, y2, color, dash, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.4;
    ctx.setLineDash(dash || [5, 5]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawLabelPill(ctx, text, x, y, pal, opts) {
    const o = opts || {};
    ctx.save();
    ctx.font = o.font || FONT_SANS_BOLD;
    const metrics = ctx.measureText(text);
    const padX = o.padX || 8;
    const boxH = o.boxH || 24;
    const boxW = metrics.width + padX * 2;
    const align = o.align || 'center';
    let rx = x - boxW * 0.5;
    if (align === 'left') rx = x;
    if (align === 'right') rx = x - boxW;
    let ry = y - boxH * 0.5;

    if (o.clampTo) {
      const pad = typeof o.clampPad === 'number' ? o.clampPad : 4;
      const minX = o.clampTo.x + pad;
      const maxX = Math.max(minX, o.clampTo.x + o.clampTo.w - boxW - pad);
      const minY = o.clampTo.y + pad;
      const maxY = Math.max(minY, o.clampTo.y + o.clampTo.h - boxH - pad);
      rx = clamp(rx, minX, maxX);
      ry = clamp(ry, minY, maxY);
    }

    ctx.fillStyle = o.bg || pal.surface;
    ctx.fillRect(rx, ry, boxW, boxH);
    ctx.strokeStyle = o.border || pal.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(rx, ry, boxW, boxH);

    ctx.fillStyle = o.color || pal.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + boxW * 0.5, ry + boxH * 0.5 + 0.5);
    ctx.restore();
  }

  function drawPlotAxes(ctx, box, pal, opts) {
    const o = opts || {};
    const xTicks = o.xTicks || 4;
    const yTicks = o.yTicks || 4;
    const xMin = o.xMin !== undefined ? o.xMin : 0;
    const xMax = o.xMax !== undefined ? o.xMax : 1;
    const yMin = o.yMin !== undefined ? o.yMin : 0;
    const yMax = o.yMax !== undefined ? o.yMax : 1;

    ctx.save();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 1; i < xTicks; i++) {
      const gx = box.x + (box.w * i) / xTicks;
      ctx.beginPath();
      ctx.moveTo(gx, box.y);
      ctx.lineTo(gx, box.y + box.h);
      ctx.stroke();
    }
    for (let j = 1; j < yTicks; j++) {
      const gy = box.y + (box.h * j) / yTicks;
      ctx.beginPath();
      ctx.moveTo(box.x, gy);
      ctx.lineTo(box.x + box.w, gy);
      ctx.stroke();
    }

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(box.x, box.y, box.w, box.h);

    ctx.font = FONT_MONO;
    ctx.fillStyle = pal.textMuted;
    if (o.showXTicks !== false) {
      ctx.textBaseline = 'top';
      for (let i = 0; i <= xTicks; i++) {
        const val = lerp(xMin, xMax, i / xTicks);
        const tx = box.x + (box.w * i) / xTicks;
        const label = o.xFmt ? o.xFmt(val) : fmt(val, o.xDigits !== undefined ? o.xDigits : 1);
        const tw = ctx.measureText(label).width;
        if (i === 0 && o.showYTicks !== false && tw > 14) {
          ctx.textAlign = 'left';
          ctx.fillText(label, box.x, box.y + box.h + 8);
        } else if (i === xTicks && tw > 16) {
          ctx.textAlign = 'right';
          ctx.fillText(label, box.x + box.w + 4, box.y + box.h + 8);
        } else {
          ctx.textAlign = 'center';
          ctx.fillText(label, tx, box.y + box.h + 8);
        }
      }
    }
    if (o.showYTicks !== false) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let j = 0; j <= yTicks; j++) {
        const val = lerp(yMin, yMax, j / yTicks);
        const ty = box.y + box.h - (box.h * j) / yTicks - (j === 0 ? 2 : 0);
        const label = o.yFmt ? o.yFmt(val) : fmt(val, o.yDigits !== undefined ? o.yDigits : 0);
        ctx.fillText(label, box.x - 8, ty);
      }
    }

    let yLabelW = 0;
    if (o.yLabel) {
      ctx.font = FONT_SANS;
      yLabelW = ctx.measureText(o.yLabel).width;
    }
    if (o.title) {
      ctx.font = FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const titleMaxW = o.yLabel ? Math.max(60, box.w - yLabelW - 12) : Math.max(60, box.w);
      drawFittedText(ctx, o.title, box.x, box.y - 8, titleMaxW);
    }
    if (o.xLabel) {
      ctx.font = FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const xCenter = box.x + box.w * 0.5;
      const xMaxW = Math.max(80, Math.min(box.w, (xCenter - 8) * 2));
      drawFittedText(ctx, o.xLabel, xCenter, box.y + box.h + 27, xMaxW);
    }
    if (o.yLabel) {
      ctx.font = FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      drawFittedText(ctx, o.yLabel, box.x + box.w, box.y - 8, Math.max(50, box.w));
    }
    ctx.restore();
  }

  function drawPolyline(ctx, pts, box, xMin, xMax, yMin, yMax, color, lw, dash) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.3;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!isFinite(p[0]) || !isFinite(p[1])) {
        started = false;
        continue;
      }
      const px = box.x + ((p[0] - xMin) / (xMax - xMin)) * box.w;
      const py = box.y + box.h - ((p[1] - yMin) / (yMax - yMin)) * box.h;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  /* =========================================================================
   * Shared Lab DOM Shell Builders (Swiss-Editorial Lab Classes)
   * ========================================================================= */
  function formatMathHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/_([A-Za-z0-9α-ωΑ-Ω*∞]+)/g, '<sub>$1</sub>')
      .replace(/\^([A-Za-z0-9+\-*]+)/g, '<sup>$1</sup>');
  }

  function createLabDom(mountEl, opts) {
    const o = opts || {};
    mountEl.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'lab-shell';

    let toolbar = null;
    if (o.hasToolbar) {
      toolbar = document.createElement('div');
      toolbar.className = 'lab-toolbar';
      shell.appendChild(toolbar);
    }

    const touchAction = o.touchAction || 'pan-y';
    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    stage.style.position = 'relative';
    stage.style.touchAction = touchAction;
    if (o.cursor) stage.style.cursor = o.cursor;

    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = touchAction;
    canvas.style.cursor = o.cursor || 'default';
    stage.appendChild(canvas);
    shell.appendChild(stage);

    let readoutRow = null;
    const readouts = {};
    if (o.readouts && o.readouts.length) {
      readoutRow = document.createElement('div');
      readoutRow.className = 'lab-readout-row';
      o.readouts.forEach(function (item) {
        const chip = document.createElement('div');
        chip.className = 'lab-readout-chip';
        const keyEl = document.createElement('span');
        keyEl.className = 'lab-readout-key';
        keyEl.innerHTML = formatMathHtml(item.label);
        const valEl = document.createElement('span');
        valEl.className = 'lab-readout-val';
        valEl.textContent = item.value || '--';
        chip.appendChild(keyEl);
        chip.appendChild(valEl);
        readoutRow.appendChild(chip);
        readouts[item.id] = { chip: chip, key: keyEl, val: valEl };
      });
      shell.appendChild(readoutRow);
    }

    let controlsGrid = null;
    const sliders = {};
    if (o.sliders && o.sliders.length) {
      controlsGrid = document.createElement('div');
      controlsGrid.className = 'lab-controls-grid';
      o.sliders.forEach(function (s) {
        const wrap = document.createElement('div');
        wrap.className = 'lab-control';

        const head = document.createElement('div');
        head.className = 'lab-control-head';
        const labelEl = document.createElement('span');
        labelEl.innerHTML = formatMathHtml(s.label);
        const valEl = document.createElement('output');
        valEl.className = 'mono';
        valEl.textContent = s.format ? s.format(s.value) : String(s.value);
        head.appendChild(labelEl);
        head.appendChild(valEl);

        const input = document.createElement('input');
        input.type = 'range';
        input.className = 'lab-slider';
        input.min = String(s.min);
        input.max = String(s.max);
        input.step = String(s.step);
        input.value = String(s.value);
        input.setAttribute('aria-label', s.label);

        wrap.appendChild(head);
        wrap.appendChild(input);
        controlsGrid.appendChild(wrap);
        sliders[s.id] = { wrap: wrap, labelEl: labelEl, valEl: valEl, input: input, spec: s };
      });
      shell.appendChild(controlsGrid);
    }

    mountEl.appendChild(shell);

    return {
      shell: shell,
      toolbar: toolbar,
      stage: stage,
      canvas: canvas,
      readoutRow: readoutRow,
      readouts: readouts,
      controlsGrid: controlsGrid,
      sliders: sliders
    };
  }

  function createPillGroup(parent, items, activeId, onChange) {
    const group = document.createElement('div');
    group.className = 'lab-pill-group';
    const buttons = {};

    function setActive(id) {
      Object.keys(buttons).forEach(function (k) {
        buttons[k].classList.toggle('is-active', k === id);
      });
    }

    items.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab-pill' + (item.id === activeId ? ' is-active' : '');
      btn.innerHTML = formatMathHtml(item.label);
      btn.addEventListener('click', function () {
        if (!item.actionOnly) setActive(item.id);
        onChange(item.id);
      });
      group.appendChild(btn);
      buttons[item.id] = btn;
    });

    parent.appendChild(group);
    return { group: group, buttons: buttons, setActive: setActive };
  }

  CPDECK.labUtils = {
    registerLab: registerLab,
    FONT_SANS: FONT_SANS,
    FONT_SANS_BOLD: FONT_SANS_BOLD,
    FONT_TITLE: FONT_TITLE,
    FONT_MONO: FONT_MONO,
    FONT_MONO_BOLD: FONT_MONO_BOLD,
    clamp: clamp,
    lerp: lerp,
    fmt: fmt,
    fmtSci: fmtSci,
    parseColorRgb: parseColorRgb,
    withAlpha: withAlpha,
    mixRgb: mixRgb,
    stressHeatColor: stressHeatColor,
    vecNorm: vecNorm,
    vecUnit: vecUnit,
    vecDot: vecDot,
    vecCross: vecCross,
    mat3Mul: mat3Mul,
    mat3Det: mat3Det,
    mat3Vec: mat3Vec,
    bungeEulerToMat: bungeEulerToMat,
    SLIP_FAMILIES: SLIP_FAMILIES,
    schmidFactor: schmidFactor,
    solveLinearSystem: solveLinearSystem,
    setupCanvas: setupCanvas,
    clearCanvas: clearCanvas,
    drawFittedText: drawFittedText,
    drawWrappedText: drawWrappedText,
    drawArrow: drawArrow,
    drawDashed: drawDashed,
    drawLabelPill: drawLabelPill,
    drawPlotAxes: drawPlotAxes,
    drawPolyline: drawPolyline,
    formatMathHtml: formatMathHtml,
    createLabDom: createLabDom,
    createPillGroup: createPillGroup
  };
})();

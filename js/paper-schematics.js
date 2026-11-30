/* ==========================================================================
   Front-Page Selected Publications: Unified HiDPI 3D Canvas2D Engine (v2)
   Zero dependencies | Zero in-canvas text | Transparent over #f5f0e4 parchment
   All 5 flagship scenes registered declaratively in SCENE_REGISTRY.
   Round 4 Live-Pixel Red Team Polish applied across all 5 scenes.
   ========================================================================== */
(function () {
  'use strict';

  var W_REF = 288;
  var H_REF = 192;

  /* ---- Math & Vector Utilities ---- */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t) {
    var x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }
  function norm3(x, y, z) {
    var m = Math.hypot(x, y, z) || 1;
    return [x / m, y / m, z / m];
  }

  /* Global top-left-front studio key light (world y-up) + warm parchment bounce */
  var LIGHT = norm3(-0.55, 0.72, 0.42);
  var PARCHMENT_RGB = [245, 240, 228];

  function rgbStr(c, a) {
    var r = Math.round(clamp(c[0], 0, 255));
    var g = Math.round(clamp(c[1], 0, 255));
    var b = Math.round(clamp(c[2], 0, 255));
    return a === undefined
      ? ('rgb(' + r + ',' + g + ',' + b + ')')
      : ('rgba(' + r + ',' + g + ',' + b + ',' + clamp(a, 0, 1).toFixed(3) + ')');
  }

  function mixRGB(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  /* ---- Perspective 3D Camera & Blinn-Phong Shading ---- */
  function makeCamera(cx, cy, scale, dist, yaw, pitch) {
    return {
      cx: cx, cy: cy, k: scale, D: dist,
      cyaw: Math.cos(yaw), syaw: Math.sin(yaw),
      cp: Math.cos(pitch), sp: Math.sin(pitch)
    };
  }

  function project3D(x, y, z, cam) {
    var x1 = x * cam.cyaw + z * cam.syaw;
    var z1 = -x * cam.syaw + z * cam.cyaw;
    var y2 = y * cam.cp - z1 * cam.sp;
    var z2 = y * cam.sp + z1 * cam.cp;
    var p = cam.D / (cam.D - z2);
    return {
      sx: cam.cx + x1 * cam.k * p,
      sy: cam.cy - y2 * cam.k * p,
      xc: x1, yc: y2, zc: z2, p: p
    };
  }

  function shadeFacetRGB(p0, p1, p2, baseRGB, twoSided, specStrength) {
    var ux = p1.xc - p0.xc, uy = p1.yc - p0.yc, uz = p1.zc - p0.zc;
    var vx = p2.xc - p0.xc, vy = p2.yc - p0.yc, vz = p2.zc - p0.zc;
    var nx = uy * vz - uz * vy;
    var ny = uz * vx - ux * vz;
    var nz = ux * vy - uy * vx;
    var m = Math.hypot(nx, ny, nz) || 1;
    nx /= m; ny /= m; nz /= m;
    if (twoSided && nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    var ndl = clamp(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2], 0, 1);
    var hx = LIGHT[0], hy = LIGHT[1], hz = LIGHT[2] + 1;
    var hm = Math.hypot(hx, hy, hz) || 1;
    var ndh = clamp((nx * hx + ny * hy + nz * hz) / hm, 0, 1);
    var spec = Math.pow(ndh, 24) * (specStrength || 18);
    var lit = 0.56 + 0.48 * ndl;
    var shadowBounce = (1 - ndl) * 0.12;
    return [
      lerp(baseRGB[0] * lit, PARCHMENT_RGB[0], shadowBounce) + spec,
      lerp(baseRGB[1] * lit, PARCHMENT_RGB[1], shadowBounce) + spec,
      lerp(baseRGB[2] * lit, PARCHMENT_RGB[2], shadowBounce) + spec
    ];
  }

  /* ---- Metallic Blinn-Phong Sphere Sprite Cache ---- */
  var SPHERE_MATS = {
    steel:    ['#eef3f8', '#b9c8d7', '#71879e', '#3c5064', '#263646'],
    pewter:   ['#f2f5f9', '#cbd7e2', '#899eb2', '#52677c', '#35485b'],
    pearl:    ['#fbfcfd', '#e6edf4', '#b8c7d5', '#7c92a8', '#52677c'],
    ivory:    ['#fffdf9', '#f7f1e5', '#e4dac8', '#b8ad9a', '#8f8575'],
    plum:     ['#f4d8dc', '#c6828b', '#934853', '#602832', '#421820'],
    cardinal: ['#fcd9de', '#d85c6a', '#a42233', '#7c1420', '#4f0c14']
  };
  var spriteCache = {};

  function getSphereSprite(matName) {
    if (spriteCache[matName]) return spriteCache[matName];
    var stops = SPHERE_MATS[matName] || SPHERE_MATS.steel;
    var S = 96;
    var c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    var gctx = c.getContext('2d');
    if (!gctx) return null;
    var r = S * 0.44;
    var cx = S * 0.5, cy = S * 0.5;
    var grad = gctx.createRadialGradient(
      cx - r * 0.34, cy - r * 0.36, r * 0.05,
      cx, cy, r * 1.02
    );
    grad.addColorStop(0.00, stops[0]);
    grad.addColorStop(0.24, stops[1]);
    grad.addColorStop(0.58, stops[2]);
    grad.addColorStop(0.86, stops[3]);
    grad.addColorStop(1.00, stops[4]);
    gctx.beginPath();
    gctx.arc(cx, cy, r, 0, Math.PI * 2);
    gctx.fillStyle = grad;
    gctx.fill();

    var rim = gctx.createRadialGradient(
      cx + r * 0.36, cy + r * 0.40, r * 0.1,
      cx + r * 0.36, cy + r * 0.40, r * 0.85
    );
    rim.addColorStop(0.0, 'rgba(245, 240, 228, 0.24)');
    rim.addColorStop(1.0, 'rgba(245, 240, 228, 0)');
    gctx.globalCompositeOperation = 'source-atop';
    gctx.fillStyle = rim;
    gctx.fillRect(0, 0, S, S);
    gctx.globalCompositeOperation = 'source-over';

    spriteCache[matName] = c;
    return c;
  }

  function drawSphereSprite(ctx, matName, x, y, r, alpha) {
    var spr = getSphereSprite(matName);
    if (!spr || r <= 0.2) return;
    var drawR = r / 0.44;
    if (alpha !== undefined && alpha < 0.999) {
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.drawImage(spr, x - drawR, y - drawR, drawR * 2, drawR * 2);
      ctx.restore();
    } else {
      ctx.drawImage(spr, x - drawR, y - drawR, drawR * 2, drawR * 2);
    }
  }

  /* ---- Shared Archival Drawing Primitives ---- */
  function drawContactShadow(ctx, cx, cy, rx, ry, peakAlpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
    var a0 = peakAlpha || 0.10;
    g.addColorStop(0.00, 'rgba(72, 62, 48, ' + a0.toFixed(3) + ')');
    g.addColorStop(0.55, 'rgba(72, 62, 48, ' + (a0 * 0.42).toFixed(3) + ')');
    g.addColorStop(1.00, 'rgba(72, 62, 48, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrowHead(ctx, x0, y0, x1, y1, len, halfAngle, color) {
    var ang = Math.atan2(y1 - y0, x1 - x0);
    var a = halfAngle || 0.44;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - len * Math.cos(ang - a), y1 - len * Math.sin(ang - a));
    ctx.lineTo(x1 - len * Math.cos(ang + a), y1 - len * Math.sin(ang + a));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawPoly(ctx, pts, fill, stroke, lineWidth) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1.0;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function drawStateTick(ctx, mix) {
    if (mix <= 0.04) return;
    ctx.save();
    ctx.globalAlpha = clamp(mix, 0, 1) * 0.78;
    ctx.beginPath();
    ctx.moveTo(W_REF * 0.5 - 14, 187.5);
    ctx.lineTo(W_REF * 0.5 + 14, 187.5);
    ctx.strokeStyle = '#8C1515';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /* ========================================================================
     SCENE 1: dislocation-links (Akhondzadeh, Zhai et al., JMPS 2026)
     v2 Polish: Negative yaw (-0.82) opens BOTH 70.53 deg FCC {111} planes
     wide toward the viewer (2.5x projected area!); strictly perpendicular
     in-plane bowing vectors (-dw/L, +ds/L) open dramatic 15+ vu crimson arcs;
     continuous <110> sessile junction; balanced 4-decade semi-log plot that
     preserves crisp dashed single-exp in State B + x-axis ticks; centered -8 vu.
     ======================================================================== */
  function createDislocationLinks() {
    var COS_D = 1 / 3;
    var SIN_D = Math.sqrt(8) / 3; // exact 70.53 deg FCC {111} dihedral
    var Y_PL = -0.18;
    var X_SEAM = 0.0;

    function ptInactive(u, w) {
      return [X_SEAM + u, Y_PL, w];
    }
    function ptActive(s, w) {
      return [X_SEAM - s * COS_D, Y_PL + s * SIN_D, w];
    }

    function drawLinkSeg(ctx, p0, p1, w, col, sheen) {
      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.stroke();
      if (sheen) {
        ctx.beginPath();
        ctx.moveTo(p0.sx - 0.3, p0.sy - 0.45);
        ctx.lineTo(p1.sx - 0.3, p1.sy - 0.45);
        ctx.strokeStyle = sheen;
        ctx.lineWidth = Math.max(0.6, w * 0.28);
        ctx.stroke();
      }
    }

    return {
      render: function (ctx, t, view, stateMix) {
        var breath = view.hoverAmp * 0.09 * Math.sin(t * 0.85);
        var tau = clamp((1 - stateMix) + breath * (1 - stateMix), 0, 1);

        var yaw = -0.82 + view.px * 0.085;
        var pitch = 0.42 - view.py * 0.055;
        var cam = makeCamera(74, 114, 44.5, 11.5, yaw, pitch);

        drawContactShadow(ctx, 74, 164, 50, 8, 0.085);

        // Aligned crisp uniaxial [111] tension arrows (x = 74)
        if (tau > 0.06) {
          var arrCol = rgbStr(mixRGB([93, 116, 139], [140, 21, 21], tau), 0.92 * tau);
          var lenTop = 7 + 11 * tau;
          var lenBot = 7 + 10 * tau;
          ctx.strokeStyle = arrCol;
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          // Top arrow
          ctx.beginPath();
          ctx.moveTo(74, 47);
          ctx.lineTo(74, 47 - lenTop);
          ctx.stroke();
          drawArrowHead(ctx, 74, 47, 74, 47 - lenTop - 3.0, 6.6, 0.46, arrCol);
          // Bottom arrow
          ctx.beginPath();
          ctx.moveTo(74, 155);
          ctx.lineTo(74, 155 + lenBot);
          ctx.stroke();
          drawArrowHead(ctx, 74, 155, 74, 155 + lenBot + 3.0, 6.6, 0.46, arrCol);
        }

        // 1. Lower skirt of active (-111) plane peeking cleanly below (111)
        var actLow = [
          ptActive(-0.36, -0.84), ptActive(0.0, -0.84),
          ptActive(0.0,   0.84),  ptActive(-0.36, 0.84)
        ].map(function (q) { return project3D(q[0], q[1], q[2], cam); });
        drawPoly(ctx, actLow, 'rgba(130, 152, 174, 0.24)', 'rgba(59, 79, 100, 0.48)', 1.2);

        // 2. Horizontal inactive (111) plane (m = 0)
        var inactCorners = [
          ptInactive(-0.92, -0.84), ptInactive(0.92, -0.84),
          ptInactive(0.92,   0.84), ptInactive(-0.92, 0.84)
        ].map(function (q) { return project3D(q[0], q[1], q[2], cam); });
        var ig = ctx.createLinearGradient(inactCorners[0].sx, inactCorners[0].sy, inactCorners[2].sx, inactCorners[2].sy);
        ig.addColorStop(0.0, 'rgba(232, 239, 245, 0.80)');
        ig.addColorStop(1.0, 'rgba(186, 202, 218, 0.70)');
        drawPoly(ctx, inactCorners, ig, '#3b4f64', 1.45);

        // Inactive (111) straight steel dislocation network sharing continuous <110> sessile node at w = 0.08
        var inJ1 = ptInactive(0.38, -0.22);
        var inJ2 = ptInactive(0.56,  0.34);
        var inJ3 = ptInactive(-0.46, 0.26);
        var inSegs = [
          [ptInactive(0.0,  0.08), inJ1],
          [inJ1, ptInactive(0.92, -0.52)],
          [inJ1, inJ2],
          [inJ2, ptInactive(0.92,  0.56)],
          [inJ2, ptInactive(0.26,  0.84)],
          [ptInactive(0.0,  0.08), inJ3],
          [inJ3, ptInactive(-0.92, 0.44)],
          [inJ3, ptInactive(-0.58, -0.84)]
        ];
        for (var ii = 0; ii < inSegs.length; ii++) {
          var ip0 = project3D(inSegs[ii][0][0], inSegs[ii][0][1], inSegs[ii][0][2], cam);
          var ip1 = project3D(inSegs[ii][1][0], inSegs[ii][1][1], inSegs[ii][1][2], cam);
          drawLinkSeg(ctx, ip0, ip1, 1.85, '#465e76', 'rgba(238,244,250,0.45)');
        }

        // 3. Upper active (-111) plane opening wide face-on toward the viewer!
        var actUp = [
          ptActive(0.0, -0.84), ptActive(1.26, -0.84),
          ptActive(1.26, 0.84), ptActive(0.0,   0.84)
        ].map(function (q) { return project3D(q[0], q[1], q[2], cam); });
        var ag = ctx.createLinearGradient(actUp[1].sx, actUp[1].sy, actUp[3].sx, actUp[3].sy);
        ag.addColorStop(0.0, rgbStr(mixRGB([224, 233, 242], [244, 224, 224], tau * 0.45), 0.82));
        ag.addColorStop(1.0, rgbStr(mixRGB([178, 194, 210], [220, 198, 200], tau * 0.35), 0.72));
        drawPoly(ctx, actUp, ag, '#2c3e50', 1.55);

        // Crisp <110> crystallographic intersection seam
        var seamA = project3D.apply(null, ptActive(0.0, -0.84).concat([cam]));
        var seamB = project3D.apply(null, ptActive(0.0,  0.84).concat([cam]));
        drawLinkSeg(ctx, seamA, seamB, 2.05, '#243444', null);

        // Active plane network: massless junctions (pinSeam continuous with inactive network!)
        var pinSeam = ptActive(0.0,   0.08);
        var pinTopR = ptActive(0.82, -0.58);
        var pinTopL = ptActive(0.74,  0.58);

        // Short sub-critical straight in-plane links (l < l_c) closing Frank's rule
        var subLinks = [
          [pinSeam, ptActive(0.0,   0.84)],
          [pinTopR, ptActive(1.26, -0.66)],
          [pinTopR, ptActive(0.56, -0.84)],
          [pinTopL, ptActive(1.26,  0.64)],
          [pinTopL, ptActive(0.68,  0.84)]
        ];
        for (var si = 0; si < subLinks.length; si++) {
          var sp0 = project3D(subLinks[si][0][0], subLinks[si][0][1], subLinks[si][0][2], cam);
          var sp1 = project3D(subLinks[si][1][0], subLinks[si][1][1], subLinks[si][1][2], cam);
          drawLinkSeg(ctx, sp0, sp1, 1.85, '#465e76', 'rgba(238,244,250,0.45)');
        }

        // Exact in-plane perpendicular bowing helper (-dw/L, +ds/L)
        function drawActiveBow(s0, w0, s1, w1, bowAmp, width, showChevron) {
          var ds = s1 - s0, dw = w1 - w0;
          var segL = Math.hypot(ds, dw) || 1;
          var bowS = (-dw / segL) * bowAmp;
          var bowW = ( ds / segL) * bowAmp;

          var p0 = project3D.apply(null, ptActive(s0, w0).concat([cam]));
          var p1 = project3D.apply(null, ptActive(s1, w1).concat([cam]));

          if (tau > 0.10) {
            ctx.save();
            ctx.setLineDash([3.0, 2.8]);
            ctx.beginPath();
            ctx.moveTo(p0.sx, p0.sy);
            ctx.lineTo(p1.sx, p1.sy);
            ctx.strokeStyle = 'rgba(59, 79, 100, ' + (0.50 * tau).toFixed(3) + ')';
            ctx.lineWidth = 1.25;
            ctx.stroke();
            ctx.restore();
          }

          var pts = [];
          var N = 24;
          for (var k = 0; k <= N; k++) {
            var f = k / N;
            var sinf = Math.sin(Math.PI * f);
            var sVal = lerp(s0, s1, f) + bowS * tau * sinf;
            var wVal = lerp(w0, w1, f) + bowW * tau * sinf;
            var q = ptActive(sVal, wVal);
            pts.push(project3D(q[0], q[1], q[2], cam));
          }

          if (tau > 0.05) {
            ctx.beginPath();
            ctx.moveTo(pts[0].sx, pts[0].sy);
            for (var fi = 1; fi <= N; fi++) ctx.lineTo(pts[fi].sx, pts[fi].sy);
            ctx.closePath();
            ctx.fillStyle = 'rgba(140, 21, 21, ' + (0.18 * tau).toFixed(3) + ')';
            ctx.fill();
          }

          if (showChevron && tau > 0.25) {
            var ms = lerp(s0, s1, 0.5), mw = lerp(w0, w1, 0.5);
            var ch0 = project3D.apply(null, ptActive(ms + bowS * tau * 0.16, mw + bowW * tau * 0.16).concat([cam]));
            var ch1 = project3D.apply(null, ptActive(ms + bowS * tau * 0.72, mw + bowW * tau * 0.72).concat([cam]));
            ctx.beginPath();
            ctx.moveTo(ch0.sx, ch0.sy);
            ctx.lineTo(ch1.sx, ch1.sy);
            ctx.strokeStyle = 'rgba(140, 21, 21, ' + (0.82 * tau).toFixed(3) + ')';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            drawArrowHead(ctx, ch0.sx, ch0.sy, ch1.sx, ch1.sy, 5.5, 0.45, 'rgba(140, 21, 21, ' + (0.88 * tau).toFixed(3) + ')');
          }

          var arcCol = rgbStr(mixRGB([70, 94, 118], [140, 21, 21], tau));
          ctx.beginPath();
          ctx.moveTo(pts[0].sx, pts[0].sy);
          for (var ci = 1; ci <= N; ci++) ctx.lineTo(pts[ci].sx, pts[ci].sy);
          ctx.strokeStyle = arcCol;
          ctx.lineWidth = lerp(2.0, width, tau);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();

          if (tau > 0.15) {
            ctx.beginPath();
            ctx.moveTo(pts[0].sx - 0.3, pts[0].sy - 0.5);
            for (var ci2 = 1; ci2 <= N; ci2++) ctx.lineTo(pts[ci2].sx - 0.3, pts[ci2].sy - 0.5);
            ctx.strokeStyle = 'rgba(252, 216, 220, ' + (0.60 * tau).toFixed(3) + ')';
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        // Primary hero bow (bows UP-CENTER, 15+ vu crisp sagitta) + secondary bow (bows OUT-LEFT, zero overlap)
        drawActiveBow(0.0, 0.08, 0.82, -0.58, +0.44, 3.3, true);
        drawActiveBow(0.0, 0.08, 0.74,  0.58, +0.30, 2.7, false);

        // --- RIGHT ZONE: Balanced 4-Decade Semi-Log Dual-Exponential Plot ---
        var ox = 154, oy = 162, axW = 110, axH = 128;
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy - axH);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox + axW, oy);
        ctx.stroke();
        drawArrowHead(ctx, ox, oy, ox, oy - axH - 3.5, 5.8, 0.42, '#2c3e50');
        drawArrowHead(ctx, ox, oy, ox + axW + 3.5, oy, 5.8, 0.42, '#2c3e50');

        // 4-decade y-axis ticks (asymmetric 2 & 6 minor ticks) + 3 clean x-axis ticks
        var yTop = 38;
        var ySpan = oy - yTop; // 124 vu -> 31 vu per decade
        var decH = ySpan / 4;
        for (var d = 0; d < 4; d++) {
          var yBase = oy - d * decH;
          [1, 2, 6].forEach(function (m) {
            var yT = yBase - decH * Math.log10(m);
            if (yT < yTop + 1 || yT > oy - 1) return;
            ctx.beginPath();
            ctx.moveTo(ox, yT);
            ctx.lineTo(ox + (m === 1 ? 7.0 : 3.8), yT);
            ctx.strokeStyle = m === 1 ? 'rgba(44, 62, 80, 0.82)' : 'rgba(59, 79, 100, 0.58)';
            ctx.lineWidth = m === 1 ? 1.55 : 1.15;
            ctx.stroke();
          });
        }

        var L_MAX = 9.2;
        var xStart = ox + 3;
        var xSpan = axW - 6;
        [3.0, 6.0, 9.0].forEach(function (lx) {
          var xT = xStart + (lx / L_MAX) * xSpan;
          ctx.beginPath();
          ctx.moveTo(xT, oy);
          ctx.lineTo(xT, oy - 4.2);
          ctx.strokeStyle = 'rgba(59, 79, 100, 0.65)';
          ctx.lineWidth = 1.25;
          ctx.stroke();
        });

        var f2 = 0.18 * tau;
        var ratio = 4.8;
        var p0Norm = (1 - f2) + f2 / ratio;
        var LN10 = Math.LN10;

        function mapPlot(lVal, log10Val) {
          var x = xStart + (lVal / L_MAX) * xSpan;
          var frac = clamp(-log10Val / 4.0, 0, 1);
          return { x: x, y: yTop + frac * ySpan };
        }

        var nSteps = 44;
        var sglPts = [];
        var dblPts = [];
        for (var pi = 0; pi <= nSteps; pi++) {
          var lVal = (pi / nSteps) * L_MAX;
          var log10Sgl = -lVal / LN10;
          var pDbl = ((1 - f2) * Math.exp(-lVal) + (f2 / ratio) * Math.exp(-lVal / ratio)) / p0Norm;
          var log10Dbl = Math.log(Math.max(1e-6, pDbl)) / LN10;
          sglPts.push(mapPlot(lVal, log10Sgl));
          dblPts.push(mapPlot(lVal, log10Dbl));
        }

        // Subtle crimson separation wedge strictly between curves for l >= 2.0
        if (tau > 0.05) {
          var i0 = Math.floor((2.0 / L_MAX) * nSteps);
          ctx.beginPath();
          ctx.moveTo(dblPts[i0].x, dblPts[i0].y);
          for (var wi = i0 + 1; wi <= nSteps; wi++) ctx.lineTo(dblPts[wi].x, dblPts[wi].y);
          for (var wi2 = nSteps; wi2 >= i0; wi2--) ctx.lineTo(sglPts[wi2].x, sglPts[wi2].y);
          ctx.closePath();
          ctx.fillStyle = 'rgba(140, 21, 21, ' + (0.15 * tau).toFixed(3) + ')';
          ctx.fill();

          // Quiet vertical crimson crossover drop-line at critical length l_c = 3.8
          var pLc = ((1 - f2) * Math.exp(-3.8) + (f2 / ratio) * Math.exp(-3.8 / ratio)) / p0Norm;
          var kneePt = mapPlot(3.8, Math.log(Math.max(1e-6, pLc)) / LN10);
          ctx.save();
          ctx.setLineDash([2.6, 2.8]);
          ctx.beginPath();
          ctx.moveTo(kneePt.x, kneePt.y);
          ctx.lineTo(kneePt.x, oy - 1);
          ctx.strokeStyle = 'rgba(140, 21, 21, ' + (0.32 * tau).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }

        // Straight dashed single-exponential baseline (stays crisply dashed in State B!)
        ctx.save();
        ctx.setLineDash([5.0, 3.5]);
        ctx.beginPath();
        ctx.moveTo(sglPts[0].x, sglPts[0].y);
        ctx.lineTo(sglPts[nSteps].x, sglPts[nSteps].y);
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2.0;
        ctx.stroke();
        ctx.restore();

        // 3 hollow slate DDD markers along single-exponential baseline
        [1.4, 3.6, 6.2].forEach(function (lm) {
          var mp = mapPlot(lm, -lm / LN10);
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, 3.1, 0, Math.PI * 2);
          ctx.fillStyle = '#f5f0e4';
          ctx.fill();
          ctx.strokeStyle = '#2c3e50';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        });

        // Bold smooth log-sum-exp crimson double-exponential curve (fades cleanly to 0 in State B!)
        if (tau > 0.04) {
          ctx.save();
          ctx.globalAlpha = smoothstep(tau * 1.4);
          ctx.beginPath();
          ctx.moveTo(dblPts[0].x, dblPts[0].y);
          for (var di = 1; di <= nSteps; di++) ctx.lineTo(dblPts[di].x, dblPts[di].y);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 2.95;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();

          [4.0, 6.3, 8.5].forEach(function (lm) {
            var pD = ((1 - f2) * Math.exp(-lm) + (f2 / ratio) * Math.exp(-lm / ratio)) / p0Norm;
            var mp = mapPlot(lm, Math.log(Math.max(1e-6, pD)) / LN10);
            ctx.beginPath();
            ctx.arc(mp.x, mp.y, 3.4, 0, Math.PI * 2);
            ctx.fillStyle = '#8C1515';
            ctx.fill();
            ctx.strokeStyle = '#f5f0e4';
            ctx.lineWidth = 1.1;
            ctx.stroke();
          });
          ctx.restore();
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 2: polycrystal-gnn (Zhai, Computational Mechanics 2025)
     v2 Polish: Fixed yaw sign (-0.80) so all 3 faces (Top, FL, FR) form a
     rock-solid watertight 3D periodic Voronoi cube; calibrated scale k=42.0
     (sy in [37, 162]) clear of tension arrows & stateTick; continuous Top<->FR
     Voronoi seam; brightened brushed-steel & balanced crimson albedos;
     non-crowded State B subgraph [0,2,3,6,7] with padRing=6.8 inside cube!
     ======================================================================== */
  function createPolycrystalGnn() {
    var A = 1.0;

    function pTop(u, v) { return [u * A, A, v * A]; }
    function pFL(u, v)  { return [u * A, v * A, A]; }
    function pFR(u, v)  { return [A, v * A, u * A]; }

    // Luminous gallery-calibrated brushed-steel soft grains + 2 matched crimson hard grains (~15% ink)
    var GRAINS = {
      t0: { hard: true,  rgb: [156, 28, 38] },   // Hard H2 (Top-Left compact corner, bright top light)
      t1: { hard: false, rgb: [204, 216, 228] },
      t2: { hard: false, rgb: [182, 198, 214] },
      l0: { hard: false, rgb: [184, 200, 216] },
      l1: { hard: false, rgb: [200, 214, 226] },
      l2: { hard: false, rgb: [168, 184, 200] },
      r0: { hard: false, rgb: [178, 194, 210] },
      r3: { hard: false, rgb: [164, 182, 198] }, // Distinct grain completing Top<->FR Voronoi seam!
      r1: { hard: true,  rgb: [198, 38, 50] },   // Hard H1 (Front-Right, lifted for shaded FR face)
      r2: { hard: false, rgb: [152, 170, 188] }
    };

    var FACETS = [
      // TOP FACE (6 facets)
      { id: 0,  g: 't0', pts: [pTop(-1,-1), pTop(-0.12,-1), pTop(-0.08,-0.06), pTop(-1,-0.10)] },
      { id: 1,  g: 't1', pts: [pTop(-0.12,-1), pTop(1,-1), pTop(1,-0.12)] },
      { id: 2,  g: 't1', pts: [pTop(-0.12,-1), pTop(1,-0.12), pTop(-0.08,-0.06)] },
      { id: 3,  g: 't2', pts: [pTop(-1,-0.10), pTop(-0.08,-0.06), pTop(0.04,1), pTop(-1,1)] },
      { id: 4,  g: 't2', pts: [pTop(-0.08,-0.06), pTop(1,-0.12), pTop(0.04,1)] },
      { id: 5,  g: 't2', pts: [pTop(1,-0.12), pTop(1,1), pTop(0.04,1)] },
      // FRONT-LEFT FACE (5 facets; matches Top edge u = 0.04)
      { id: 6,  g: 'l0', pts: [pFL(-1,1), pFL(0.04,1), pFL(-0.04,-0.08), pFL(-1,0.06)] },
      { id: 7,  g: 'l1', pts: [pFL(0.04,1), pFL(1,1), pFL(1,0.08), pFL(-0.04,-0.08)] },
      { id: 8,  g: 'l2', pts: [pFL(-1,0.06), pFL(-0.04,-0.08), pFL(-0.10,-1), pFL(-1,-1)] },
      { id: 9,  g: 'l2', pts: [pFL(-0.04,-0.08), pFL(1,0.08), pFL(-0.10,-1)] },
      { id: 10, g: 'l2', pts: [pFL(1,0.08), pFL(1,-1), pFL(-0.10,-1)] },
      // FRONT-RIGHT FACE (5 facets; matches FL v = 0.08 and Top u = -0.12!)
      { id: 11, g: 'r0', pts: [pFR(1,1), pFR(-0.12,1), pFR(0.02,0.06), pFR(1,0.08)] },
      { id: 12, g: 'r3', pts: [pFR(-0.12,1), pFR(-1,1), pFR(-1,-0.04), pFR(0.02,0.06)] },
      { id: 13, g: 'r1', pts: [pFR(1,0.08), pFR(0.02,0.06), pFR(0.06,-1), pFR(1,-1)] },
      { id: 14, g: 'r2', pts: [pFR(0.02,0.06), pFR(-1,-0.04), pFR(0.06,-1)] },
      { id: 15, g: 'r2', pts: [pFR(-1,-0.04), pFR(-1,-1), pFR(0.06,-1)] }
    ];

    FACETS.forEach(function (f) {
      var cx = 0, cy = 0, cz = 0;
      for (var i = 0; i < f.pts.length; i++) {
        cx += f.pts[i][0]; cy += f.pts[i][1]; cz += f.pts[i][2];
      }
      f.cen = [cx / f.pts.length, cy / f.pts.length, cz / f.pts.length];
    });

    // 100% continuous inter-grain Voronoi boundaries across all 3 visible faces
    var GRAIN_SEAMS = [
      [pTop(-0.12,-1), pTop(-0.08,-0.06)],
      [pTop(-1,-0.10), pTop(-0.08,-0.06)],
      [pTop(-0.08,-0.06), pTop(1,-0.12)],
      [pTop(-0.08,-0.06), pTop(0.04,1)],
      [pFL(0.04,1), pFL(-0.04,-0.08)],
      [pFL(-1,0.06), pFL(-0.04,-0.08)],
      [pFL(-0.04,-0.08), pFL(1,0.08)],
      [pFR(-0.12,1), pFR(0.02,0.06)],
      [pFR(1,0.08), pFR(0.02,0.06)],
      [pFR(0.02,0.06), pFR(-1,-0.04)],
      [pFR(0.02,0.06), pFR(0.06,-1)]
    ];

    var CUBE_EDGES = [
      [[-A,A,-A],[A,A,-A]], [[A,A,-A],[A,A,A]], [[A,A,A],[-A,A,A]], [[-A,A,A],[-A,A,-A]],
      [[-A,-A,A],[A,-A,A]], [[A,-A,A],[A,-A,-A]],
      [[-A,-A,A],[-A,A,A]], [[A,-A,A],[A,A,A]], [[A,-A,-A],[A,A,-A]]
    ];

    // Both subgraphs verified with 22-54 vu pairwise centroid spacing and straddling soft <-> hard jumps!
    var SUBGRAPHS = [
      {
        nodes: [13, 11, 14, 5, 7],
        edges: [[13,11], [13,14], [11,5], [11,7], [13,7], [5,7]],
        pulses: [[7,13], [11,13]]
      },
      {
        nodes: [0, 2, 3, 6, 7],
        edges: [[0,2], [0,3], [3,6], [6,7], [3,7], [2,7]],
        pulses: [[3,0], [2,0]]
      }
    ];

    function drawSubgraph(ctx, sg, alpha, cam, t, hoverAmp) {
      if (alpha <= 0.03) return;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);

      var prMap = {};
      var prList = [];
      for (var ni = 0; ni < sg.nodes.length; ni++) {
        var fid = sg.nodes[ni];
        var f = FACETS[fid];
        var pr = project3D(f.cen[0], f.cen[1], f.cen[2], cam);
        pr.hard = GRAINS[f.g].hard;
        prMap[fid] = pr;
        prList.push(pr);
      }

      var avgX = 0, avgY = 0;
      for (var ci = 0; ci < prList.length; ci++) { avgX += prList[ci].sx; avgY += prList[ci].sy; }
      avgX /= prList.length; avgY /= prList.length;
      var ring = prList.slice().sort(function (a, b) {
        return Math.atan2(a.sy - avgY, a.sx - avgX) - Math.atan2(b.sy - avgY, b.sx - avgX);
      });
      var padRing = ring.map(function (pt) {
        var dx = pt.sx - avgX, dy = pt.sy - avgY;
        var d = Math.hypot(dx, dy) || 1;
        return { x: pt.sx + (dx / d) * 6.8, y: pt.sy + (dy / d) * 6.8 };
      });

      function traceLoop() {
        ctx.beginPath();
        for (var k = 0; k < padRing.length; k++) {
          var a = padRing[k], b = padRing[(k + 1) % padRing.length], c = padRing[(k + 2) % padRing.length];
          var m1x = 0.5 * (a.x + b.x), m1y = 0.5 * (a.y + b.y);
          var m2x = 0.5 * (b.x + c.x), m2y = 0.5 * (b.y + c.y);
          if (k === 0) ctx.moveTo(m1x, m1y);
          ctx.quadraticCurveTo(b.x, b.y, m2x, m2y);
        }
        ctx.closePath();
      }
      ctx.save();
      ctx.setLineDash([4.0, 3.0]);
      traceLoop();
      ctx.strokeStyle = 'rgba(245, 240, 228, 0.78)';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      traceLoop();
      ctx.strokeStyle = 'rgba(36, 52, 68, 0.80)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      for (var ei = 0; ei < sg.edges.length; ei++) {
        var e0 = prMap[sg.edges[ei][0]];
        var e1 = prMap[sg.edges[ei][1]];
        var touchesHard = e0.hard || e1.hard;
        ctx.beginPath();
        ctx.moveTo(e0.sx, e0.sy);
        ctx.lineTo(e1.sx, e1.sy);
        ctx.strokeStyle = 'rgba(245, 240, 228, 0.86)';
        ctx.lineWidth = 3.9;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(e0.sx, e0.sy);
        ctx.lineTo(e1.sx, e1.sy);
        ctx.strokeStyle = touchesHard ? '#8C1515' : '#243444';
        ctx.lineWidth = touchesHard ? 2.15 : 1.85;
        ctx.stroke();
      }

      if (hoverAmp > 0.04) {
        for (var pi = 0; pi < sg.pulses.length; pi++) {
          var u = ((t * 0.42 + pi * 0.48) % 1);
          var su = smoothstep(u);
          var q0 = prMap[sg.pulses[pi][0]], q1 = prMap[sg.pulses[pi][1]];
          var px = lerp(q0.sx, q1.sx, su);
          var py = lerp(q0.sy, q1.sy, su);
          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = '#faf6ee';
          ctx.fill();
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 1.35;
          ctx.stroke();
        }
      }

      for (var ki = 0; ki < prList.length; ki++) {
        var nd = prList[ki];
        var nr = nd.hard ? 4.3 : 3.9;
        ctx.beginPath();
        ctx.arc(nd.sx, nd.sy, nr + 1.9, 0, Math.PI * 2);
        ctx.fillStyle = '#f5f0e4';
        ctx.fill();

        if (nd.hard) {
          drawSphereSprite(ctx, 'ivory', nd.sx, nd.sy, nr, 1.0);
          ctx.beginPath();
          ctx.arc(nd.sx, nd.sy, nr, 0, Math.PI * 2);
          ctx.strokeStyle = '#681018';
          ctx.lineWidth = 1.9;
          ctx.stroke();
        } else {
          drawSphereSprite(ctx, 'pearl', nd.sx, nd.sy, nr, 1.0);
          ctx.beginPath();
          ctx.arc(nd.sx, nd.sy, nr, 0, Math.PI * 2);
          ctx.strokeStyle = '#243444';
          ctx.lineWidth = 1.7;
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    return {
      render: function (ctx, t, view, stateMix) {
        var sway = view.hoverAmp * 0.045 * Math.sin(t * 0.72);
        var yaw = -0.80 + view.px * 0.085 + sway;
        var pitch = 0.40 - view.py * 0.055;
        var cam = makeCamera(144, 95, 42.0, 13.0, yaw, pitch);

        drawContactShadow(ctx, 144, 165, 62, 8.5, 0.095);

        // Clean uniaxial tension arrows clear of cube top (37), cube bottom (161.5), and stateTick (187.5)
        ctx.strokeStyle = 'rgba(44, 62, 80, 0.72)';
        ctx.lineWidth = 1.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(144, 29);  ctx.lineTo(144, 15.5);
        ctx.moveTo(144, 167); ctx.lineTo(144, 175);
        ctx.stroke();
        drawArrowHead(ctx, 144, 29,  144, 12.5, 5.4, 0.45, 'rgba(44, 62, 80, 0.80)');
        drawArrowHead(ctx, 144, 167, 144, 178,  5.4, 0.45, 'rgba(44, 62, 80, 0.80)');

        for (var fi = 0; fi < FACETS.length; fi++) {
          var f = FACETS[fi];
          var gr = GRAINS[f.g];
          var prPts = f.pts.map(function (q) { return project3D(q[0], q[1], q[2], cam); });
          var shaded = shadeFacetRGB(prPts[0], prPts[1], prPts[2], gr.rgb, true, gr.hard ? 22 : 16);
          drawPoly(ctx, prPts, rgbStr(shaded), 'rgba(36, 52, 68, 0.26)', 0.95);
        }

        ctx.strokeStyle = '#243444';
        ctx.lineWidth = 2.05;
        ctx.lineCap = 'round';
        for (var si = 0; si < GRAIN_SEAMS.length; si++) {
          var a = project3D(GRAIN_SEAMS[si][0][0], GRAIN_SEAMS[si][0][1], GRAIN_SEAMS[si][0][2], cam);
          var b = project3D(GRAIN_SEAMS[si][1][0], GRAIN_SEAMS[si][1][1], GRAIN_SEAMS[si][1][2], cam);
          ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        }

        ctx.strokeStyle = '#243444';
        ctx.lineWidth = 2.1;
        for (var ci = 0; ci < CUBE_EDGES.length; ci++) {
          var ea = project3D(CUBE_EDGES[ci][0][0], CUBE_EDGES[ci][0][1], CUBE_EDGES[ci][0][2], cam);
          var eb = project3D(CUBE_EDGES[ci][1][0], CUBE_EDGES[ci][1][1], CUBE_EDGES[ci][1][2], cam);
          ctx.beginPath(); ctx.moveTo(ea.sx, ea.sy); ctx.lineTo(eb.sx, eb.sy); ctx.stroke();
        }

        drawSubgraph(ctx, SUBGRAPHS[0], 1 - stateMix, cam, t, view.hoverAmp);
        drawSubgraph(ctx, SUBGRAPHS[1], stateMix, cam, t, view.hoverAmp);

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 3: inverse-matopt (Zhai, Hao, Yeo, APL Materials 2024)
     v2 Polish: Peak shifted to (0.35, 0.26) + RUN crystal nodes spread to
     18.3-22.6 vu exposing crisp micro-bonds; coupling arc cleanly 14 vu
     clear of Node 1; clearly visible BO & RUN tight error bars + crisper
     9 metaheuristic whiskers/caps; lifted State B BO sightline (29 vu clear
     of x-axis); tactile 3.5 vu 3D bevel skirt on contour slab.
     ======================================================================== */
  function createInverseMatopt() {
    var METAS = [
      { x: 47.0,  y: 114, sig: 24, ph: 0.2 },
      { x: 55.5,  y: 74,  sig: 25, ph: 1.4 },
      { x: 64.0,  y: 106, sig: 21, ph: 2.5 },
      { x: 72.5,  y: 66,  sig: 26, ph: 3.6 },
      { x: 81.0,  y: 98,  sig: 23, ph: 4.7 },
      { x: 89.5,  y: 120, sig: 22, ph: 5.5 },
      { x: 98.0,  y: 76,  sig: 27, ph: 0.9 },
      { x: 106.5, y: 110, sig: 25, ph: 2.1 },
      { x: 115.0, y: 82,  sig: 23, ph: 3.3 }
    ];

    function slabPt(u, v, px, py) {
      var sx = 152 + u * 96 + (1 - v) * 22 + px * 2.5;
      var sy = 36 + v * 124 - u * 10 - py * 1.8;
      return { x: sx, y: sy };
    }

    var BO_PROBES = [
      [0.18, 0.80], [0.56, 0.84], [0.84, 0.72],
      [0.14, 0.48], [0.62, 0.50], [0.86, 0.36],
      [0.76, 0.16]
    ];

    // Spread 18.3-22.6 vu around inward peak (0.35, 0.26) -> 12-16 vu exposed micro-bonds!
    var RUN_NODES = [
      { u: 0.35, v: 0.26, r: 3.7, mat: 'cardinal' },
      { u: 0.16, v: 0.18, r: 3.0, mat: 'plum'     },
      { u: 0.50, v: 0.15, r: 3.0, mat: 'cardinal' },
      { u: 0.44, v: 0.42, r: 3.0, mat: 'plum'     }
    ];

    return {
      render: function (ctx, t, view, stateMix) {
        var boFocus = stateMix;
        var runAlpha = lerp(1.0, 0.36, boFocus);
        var metaAlpha = lerp(1.0, 0.36, boFocus);
        var boAlpha = lerp(0.90, 1.0, boFocus);

        drawContactShadow(ctx, 212, 169, 56, 8, 0.085);

        // --- LEFT ZONE: 11-Algorithm Mean +/- Sigma Benchmark ---
        var axX = 18, axTop = 25, axBot = 166;
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1.75;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(axX, axTop);
        ctx.lineTo(axX, axBot);
        ctx.lineTo(140, axBot);
        ctx.stroke();
        drawArrowHead(ctx, axX, axBot, axX, axTop - 3, 5.4, 0.42, '#2c3e50');

        // Optimal ceiling line strictly ABOVE RUN top error cap (y = 30 vs cap y = 31)
        ctx.save();
        ctx.setLineDash([3.5, 3.5]);
        ctx.beginPath();
        ctx.moveTo(axX + 2, 29.5);
        ctx.lineTo(139, 29.5);
        ctx.strokeStyle = 'rgba(59, 79, 100, 0.34)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        // #2..#10: 9 crisp staggered metaheuristics with end-caps & stronger visibility
        ctx.save();
        ctx.globalAlpha = metaAlpha;
        ctx.strokeStyle = 'rgba(44, 62, 80, 0.82)';
        ctx.lineWidth = 1.65;
        ctx.lineCap = 'round';
        for (var mi = 0; mi < METAS.length; mi++) {
          var m = METAS[mi];
          var wBreath = 1 + view.hoverAmp * 0.14 * Math.sin(t * 0.9 + m.ph);
          var sig = m.sig * wBreath;
          var y0 = clamp(m.y - sig, axTop + 6, axBot - 6);
          var y1 = clamp(m.y + sig, axTop + 6, axBot - 6);
          ctx.beginPath();
          ctx.moveTo(m.x, y0); ctx.lineTo(m.x, y1);
          ctx.moveTo(m.x - 1.8, y0); ctx.lineTo(m.x + 1.8, y0);
          ctx.moveTo(m.x - 1.8, y1); ctx.lineTo(m.x + 1.8, y1);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(m.x, m.y, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#2c3e50';
          ctx.fill();
        }
        ctx.restore();

        // #1 BO: visibly protruding tight +/-10.5 vu whisker + hollow pearl-slate ring (r = 4.0)
        ctx.save();
        ctx.globalAlpha = boAlpha;
        var boX = 29, boY = 102, boSig = 10.5;
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1.85;
        ctx.beginPath();
        ctx.moveTo(boX, boY - boSig); ctx.lineTo(boX, boY + boSig);
        ctx.moveTo(boX - 3.2, boY - boSig); ctx.lineTo(boX + 3.2, boY - boSig);
        ctx.moveTo(boX - 3.2, boY + boSig); ctx.lineTo(boX + 3.2, boY + boSig);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(boX, boY, 4.0, 0, Math.PI * 2);
        ctx.fillStyle = '#eef3f7';
        ctx.fill();
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2.0;
        ctx.stroke();
        if (boFocus > 0.08) {
          ctx.beginPath();
          ctx.arc(boX, boY, 7.0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(44, 62, 80, ' + (0.48 * boFocus).toFixed(3) + ')';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
        ctx.restore();

        // #11 RUN Champion: visibly protruding tight +/-10.0 vu crimson whisker + sphere (r = 4.7)
        ctx.save();
        ctx.globalAlpha = runAlpha;
        var runX = 133, runY = 41, runSig = 10.0;
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(runX, runY - runSig); ctx.lineTo(runX, runY + runSig);
        ctx.moveTo(runX - 3.4, runY - runSig); ctx.lineTo(runX + 3.4, runY - runSig);
        ctx.moveTo(runX - 3.4, runY + runSig); ctx.lineTo(runX + 3.4, runY + runSig);
        ctx.stroke();
        drawSphereSprite(ctx, 'cardinal', runX, runY, 4.7, 1.0);
        ctx.restore();

        // --- RIGHT ZONE: Shallow-Tilt Contour Slab with Tactile 3.5 vu Bevel Skirt ---
        var c0 = slabPt(0, 0, view.px, view.py);
        var c1 = slabPt(1, 0, view.px, view.py);
        var c2 = slabPt(1, 1, view.px, view.py);
        var c3 = slabPt(0, 1, view.px, view.py);
        var bevH = 3.6;

        // Bottom-front & right-side tactile bevel skirt
        drawPoly(ctx, [
          { sx: c3.x, sy: c3.y }, { sx: c2.x, sy: c2.y },
          { sx: c2.x, sy: c2.y + bevH }, { sx: c3.x, sy: c3.y + bevH }
        ], '#7c92a8', '#3b4f64', 1.2);
        drawPoly(ctx, [
          { sx: c2.x, sy: c2.y }, { sx: c1.x, sy: c1.y },
          { sx: c1.x, sy: c1.y + bevH }, { sx: c2.x, sy: c2.y + bevH }
        ], '#5e758c', '#3b4f64', 1.2);

        var slabPts = [
          { sx: c0.x, sy: c0.y }, { sx: c1.x, sy: c1.y },
          { sx: c2.x, sy: c2.y }, { sx: c3.x, sy: c3.y }
        ];
        var sg = ctx.createLinearGradient(c0.x, c0.y, c2.x, c2.y);
        sg.addColorStop(0.0, '#e9eff4');
        sg.addColorStop(0.55, '#d5e0ea');
        sg.addColorStop(1.0, '#c0d0df');
        drawPoly(ctx, slabPts, sg, '#3b4f64', 1.5);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y);
        ctx.closePath();
        ctx.clip();

        var peakC = slabPt(0.35, 0.26, view.px, view.py);
        var rings = [
          { rx: 84, ry: 66, fill: 'rgba(115, 137, 158, 0.08)', stroke: 'rgba(59, 79, 100, 0.24)', w: 1.2 },
          { rx: 58, ry: 45, fill: 'rgba(115, 137, 158, 0.11)', stroke: 'rgba(59, 79, 100, 0.35)', w: 1.3 },
          { rx: 38, ry: 30, fill: 'rgba(140, 21, 21, 0.08)',   stroke: 'rgba(140, 21, 21, 0.42)', w: 1.45 },
          { rx: 24, ry: 18, fill: 'rgba(140, 21, 21, 0.15)',   stroke: 'rgba(140, 21, 21, 0.72)', w: 1.6 }
        ];
        for (var ri = 0; ri < rings.length; ri++) {
          ctx.beginPath();
          ctx.ellipse(peakC.x, peakC.y, rings[ri].rx, rings[ri].ry, -0.18, 0, Math.PI * 2);
          ctx.fillStyle = rings[ri].fill;
          ctx.fill();
          ctx.strokeStyle = rings[ri].stroke;
          ctx.lineWidth = rings[ri].w;
          ctx.stroke();
        }

        if (boFocus > 0.05) {
          var boScreen = BO_PROBES.map(function (b) { return slabPt(b[0], b[1], view.px, view.py); });
          var meshPairs = [[0,1],[1,2],[0,3],[3,4],[4,5],[4,1],[4,2],[3,6],[6,5],[6,4]];
          ctx.save();
          ctx.setLineDash([2.8, 2.8]);
          ctx.strokeStyle = 'rgba(44, 62, 80, ' + (0.44 * boFocus).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          for (var mp = 0; mp < meshPairs.length; mp++) {
            var a = boScreen[meshPairs[mp][0]], b = boScreen[meshPairs[mp][1]];
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
          ctx.restore();
        }

        // Crisp erratic suboptimal metaheuristic drift curve + trapped terminal dot
        ctx.save();
        ctx.globalAlpha = metaAlpha * 0.85;
        ctx.setLineDash([3.2, 2.6]);
        ctx.strokeStyle = '#3b4f64';
        ctx.lineWidth = 1.45;
        var w1 = [slabPt(0.78,0.78,view.px,view.py), slabPt(0.42,0.70,view.px,view.py), slabPt(0.68,0.54,view.px,view.py), slabPt(0.50,0.64,view.px,view.py)];
        ctx.beginPath();
        ctx.moveTo(w1[0].x, w1[0].y);
        ctx.bezierCurveTo(w1[1].x, w1[1].y, w1[2].x, w1[2].y, w1[3].x, w1[3].y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(w1[3].x, w1[3].y, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = '#3b4f64';
        ctx.fill();
        ctx.restore();

        ctx.restore(); // end slab clip

        // 7 evenly spaced hollow pearl-slate BO exploration rings
        ctx.save();
        ctx.globalAlpha = boAlpha;
        for (var bi = 0; bi < BO_PROBES.length; bi++) {
          var bp = slabPt(BO_PROBES[bi][0], BO_PROBES[bi][1], view.px, view.py);
          var rBo = lerp(3.9, 4.4, boFocus);
          ctx.beginPath();
          ctx.arc(bp.x, bp.y, rBo, 0, Math.PI * 2);
          ctx.fillStyle = '#eef3f7';
          ctx.fill();
          ctx.strokeStyle = '#2c3e50';
          ctx.lineWidth = 1.85;
          ctx.stroke();
        }
        ctx.restore();

        // 4 spread RUN elemental-graph summit nodes (18-23 vu bonds!) + clear coupling arc
        ctx.save();
        ctx.globalAlpha = runAlpha;
        var rnPts = RUN_NODES.map(function (rn) {
          var p = slabPt(rn.u, rn.v, view.px, view.py);
          return { x: p.x, y: p.y, r: rn.r, mat: rn.mat };
        });
        for (var rk = 1; rk < rnPts.length; rk++) {
          ctx.beginPath();
          ctx.moveTo(rnPts[0].x, rnPts[0].y);
          ctx.lineTo(rnPts[rk].x, rnPts[rk].y);
          ctx.strokeStyle = 'rgba(245, 240, 228, 0.82)';
          ctx.lineWidth = 3.2;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(rnPts[0].x, rnPts[0].y);
          ctx.lineTo(rnPts[rk].x, rnPts[rk].y);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 1.75;
          ctx.stroke();
        }
        for (var rj = rnPts.length - 1; rj >= 0; rj--) {
          drawSphereSprite(ctx, rnPts[rj].mat, rnPts[rj].x, rnPts[rj].y, rnPts[rj].r, 1.0);
        }

        // Unobstructed coupling arc terminating 14 vu clear of RUN Node 1!
        var arcEndX = peakC.x - 28;
        var arcEndY = peakC.y - 16;
        ctx.save();
        ctx.setLineDash([4.0, 3.0]);
        ctx.beginPath();
        ctx.moveTo(runX + 5.2, runY - 2);
        ctx.quadraticCurveTo(157, 24, arcEndX, arcEndY);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.88)';
        ctx.lineWidth = 1.85;
        ctx.stroke();
        ctx.restore();
        drawArrowHead(ctx, 157, 24, arcEndX + 1.8, arcEndY + 1.2, 5.8, 0.44, '#8C1515');

        if (view.hoverAmp > 0.05 && boFocus < 0.5) {
          var pu = (t * 0.45) % 1;
          var omt = 1 - pu;
          var px = omt * omt * (runX + 5.2) + 2 * omt * pu * 157 + pu * pu * arcEndX;
          var py = omt * omt * (runY - 2)   + 2 * omt * pu * 24  + pu * pu * arcEndY;
          ctx.beginPath();
          ctx.arc(px, py, 2.6, 0, Math.PI * 2);
          ctx.fillStyle = '#8C1515';
          ctx.fill();
          ctx.strokeStyle = '#f5f0e4';
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
        ctx.restore();

        // Lifted State B arched BO sightline (29 vu clear above x-axis, zero ring clip!)
        if (boFocus > 0.06) {
          var boTarget = slabPt(BO_PROBES[0][0], BO_PROBES[0][1], view.px, view.py);
          ctx.save();
          ctx.globalAlpha = boFocus * 0.86;
          ctx.setLineDash([4.2, 3.2]);
          ctx.beginPath();
          ctx.moveTo(boX + 5.5, boY + 4);
          ctx.quadraticCurveTo(100, 148, boTarget.x - 9.0, boTarget.y + 1.0);
          ctx.strokeStyle = '#2c3e50';
          ctx.lineWidth = 1.65;
          ctx.stroke();
          drawArrowHead(ctx, 100, 148, boTarget.x - 6.8, boTarget.y + 0.5, 5.6, 0.44, '#2c3e50');
          ctx.restore();
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 4: antimicrobial-bo (Zhai & Yeo, ACS Biomater. Sci. Eng. 2023)
     v2 Polish:
     - State A: Lifted organic 4-lobe EPS raft (218, 37) cleanly decoupled
       11.2 vu above crimson Couette curl (zero red-beak collision!); true
       no-slip origin dot at wafer wall (24, 162); both slate arrows squarely
       inside wide open pillar bays; warm living ivory+plum cells & visible
       haloed snapping EPS tethers with rupture droplets!
     - State B: Smooth 9 vu wafer lift so standing-wave crimson harmonic
       waves sit at y = 169.5, 175.0 with 9.6 vu daylight above stateTick!
     ======================================================================== */
  function createAntimicrobialBo() {
    var U_SHEAR = [0.12, 0.50, 0.88];
    var U_VIB   = [0.10, 0.367, 0.633, 0.90];
    var ROWS    = [0.75, 0.25];

    function waferPt(u, v, shiftX, shiftY, vibLift) {
      var x = 24 + u * 186 + v * 42 + shiftX;
      var y = 162 - vibLift - v * 36 + shiftY;
      return { x: x, y: y };
    }

    function drawFrustum(ctx, bx, by, h, rBot, rTop, alpha) {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      var ryB = rBot * 0.42;
      var ryT = rTop * 0.42;
      var ty = by - h;

      ctx.beginPath();
      ctx.ellipse(bx + 1.5, by + 1.0, rBot * 1.18, ryB * 1.18, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(42, 56, 70, 0.16)';
      ctx.fill();

      var g = ctx.createLinearGradient(bx - rBot, by, bx + rBot, by);
      g.addColorStop(0.00, '#c6d5e3');
      g.addColorStop(0.24, '#e7eff6');
      g.addColorStop(0.58, '#7a91a7');
      g.addColorStop(0.88, '#465c72');
      g.addColorStop(1.00, '#324557');

      ctx.beginPath();
      ctx.moveTo(bx - rBot, by);
      ctx.ellipse(bx, by, rBot, ryB, 0, Math.PI, 0, true);
      ctx.lineTo(bx + rTop, ty);
      ctx.ellipse(bx, ty, rTop, ryT, 0, 0, Math.PI, false);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(36, 52, 68, 0.74)';
      ctx.lineWidth = 1.25;
      ctx.lineJoin = 'round';
      ctx.stroke();

      var tg = ctx.createLinearGradient(bx - rTop, ty - ryT, bx + rTop, ty + ryT);
      tg.addColorStop(0.0, '#f4f8fb');
      tg.addColorStop(1.0, '#b9cad9');
      ctx.beginPath();
      ctx.ellipse(bx, ty, rTop, ryT, 0, 0, Math.PI * 2);
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = '#3b4f64';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Organic 4-lobe undulating Bezier EPS sheath + warm living ivory/plum cocci
    function drawBiofilmRaft(ctx, cx, cy, tiltRad, scale, alpha) {
      if (alpha <= 0.03) return;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(cx, cy);
      ctx.rotate(tiltRad);
      ctx.scale(scale, scale);

      ctx.beginPath();
      ctx.moveTo(-27, 2);
      ctx.bezierCurveTo(-29, -10, -17, -14, -9, -10);
      ctx.bezierCurveTo(-4, -15, 6, -15, 11, -10);
      ctx.bezierCurveTo(21, -14, 30, -7, 27, 3);
      ctx.bezierCurveTo(26, 12, 13, 15, 1, 11);
      ctx.bezierCurveTo(-10, 15, -26, 13, -27, 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(176, 150, 124, 0.46)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(116, 84, 66, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      var cells = [
        { x: -15, y:  2.0, r: 6.1, mat: 'ivory' },
        { x:  -5, y: -3.4, r: 7.2, mat: 'plum'  },
        { x:   7, y:  2.8, r: 6.6, mat: 'ivory' },
        { x:  16, y: -2.0, r: 5.9, mat: 'ivory' },
        { x:   2, y: -1.2, r: 6.4, mat: 'plum'  }
      ];
      for (var i = 0; i < cells.length; i++) {
        drawSphereSprite(ctx, cells[i].mat, cells[i].x, cells[i].y, cells[i].r, 1.0);
      }
      ctx.restore();
    }

    return {
      render: function (ctx, t, view, stateMix) {
        var vib = stateMix;
        var shear = 1 - vib;
        var vibLift = 9.0 * vib;

        var vibOsc = (vib > 0.2 && view.hoverAmp > 0.02)
          ? Math.sin(t * 1.9) * 1.8 * vib * view.hoverAmp
          : 0;
        var shX = view.px * 3.0 + vibOsc;
        var shY = -view.py * 1.8;

        drawContactShadow(ctx, 138 + shX * 0.5, lerp(173, 164, vib), 108, 9, 0.095);

        // State B: Acoustic standing-wave tapered crimson harmonic arcs (9.6 vu clear of stateTick!)
        if (vib > 0.06) {
          ctx.save();
          ctx.globalAlpha = vib;
          var wavePhase = view.hoverAmp * 1.2 * Math.sin(t * 1.9);
          [
            { y: 169.5, amp: 2.0, w: 1.95, col: 'rgba(140, 21, 21, 0.86)' },
            { y: 175.0, amp: 1.4, w: 1.35, col: 'rgba(140, 21, 21, 0.50)' }
          ].forEach(function (wv) {
            ctx.beginPath();
            for (var k = 0; k <= 32; k++) {
              var f = k / 32;
              var wx = 52 + f * 130 + shX;
              var env = Math.sin(f * Math.PI);
              var wy = wv.y + env * Math.sin(f * Math.PI * 3 + wavePhase) * wv.amp;
              if (k === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
            }
            ctx.strokeStyle = wv.col;
            ctx.lineWidth = wv.w;
            ctx.lineCap = 'round';
            ctx.stroke();
          });
          ctx.restore();
        }

        // Parametric Oblique Metallic Wafer
        var fl = waferPt(0, 0, shX, shY, vibLift);
        var fr = waferPt(1, 0, shX, shY, vibLift);
        var br = waferPt(1, 1, shX, shY, vibLift);
        var bl = waferPt(0, 1, shX, shY, vibLift);
        var bev = 11;

        var wg = ctx.createLinearGradient(bl.x, bl.y, fr.x, fr.y);
        wg.addColorStop(0.0, '#e2ebf2');
        wg.addColorStop(1.0, '#b7c7d6');
        drawPoly(ctx, [
          { sx: bl.x, sy: bl.y }, { sx: br.x, sy: br.y },
          { sx: fr.x, sy: fr.y }, { sx: fl.x, sy: fl.y }
        ], wg, '#3b4f64', 1.4);

        drawPoly(ctx, [
          { sx: fl.x, sy: fl.y }, { sx: fr.x, sy: fr.y },
          { sx: fr.x, sy: fr.y + bev }, { sx: fl.x, sy: fl.y + bev }
        ], '#6c8298', '#2c3e50', 1.4);

        drawPoly(ctx, [
          { sx: fr.x, sy: fr.y }, { sx: br.x, sy: br.y },
          { sx: br.x, sy: br.y + bev }, { sx: fr.x, sy: fr.y + bev }
        ], '#485d72', '#2c3e50', 1.4);

        // Linear Couette Shear Profile u(z) = gamma_dot * z anchored to true wall (24, 162)!
        if (shear > 0.06) {
          ctx.save();
          ctx.globalAlpha = shear;
          var xWall = 24 + shX;
          var yWall = 162 - vibLift + shY;
          ctx.save();
          ctx.setLineDash([3.2, 3.0]);
          ctx.beginPath();
          ctx.moveTo(xWall, yWall); ctx.lineTo(xWall, 67 + shY);
          ctx.moveTo(xWall, yWall); ctx.lineTo(196 + shX, 67 + shY);
          ctx.strokeStyle = 'rgba(59, 79, 100, 0.52)';
          ctx.lineWidth = 1.35;
          ctx.stroke();
          ctx.restore();

          // No-slip origin dot at true wall corner
          ctx.beginPath();
          ctx.arc(xWall, yWall, 2.1, 0, Math.PI * 2);
          ctx.fillStyle = '#2c3e50';
          ctx.fill();

          // Two slate arrows strictly linear in height z and centered inside open pillar bays!
          [
            { y: 120, len: 76,  w: 1.75, col: 'rgba(59, 79, 100, 0.68)' },
            { y: 86,  len: 138, w: 2.0,  col: 'rgba(59, 79, 100, 0.84)' }
          ].forEach(function (ar) {
            var yA = ar.y + shY;
            var x1 = xWall + ar.len;
            ctx.beginPath(); ctx.moveTo(xWall, yA); ctx.lineTo(x1, yA);
            ctx.strokeStyle = ar.col; ctx.lineWidth = ar.w; ctx.lineCap = 'round'; ctx.stroke();
            drawArrowHead(ctx, xWall, yA, x1 + 3.2, yA, 5.6, 0.44, ar.col);
          });
          ctx.restore();
        }

        // Painter-sorted 3D Truncated-Cone Pillars (back row v=0.75 -> front row v=0.25)
        for (var rIdx = 0; rIdx < ROWS.length; rIdx++) {
          var vVal = ROWS[rIdx];
          if (shear > 0.04) {
            var hA = lerp(58, 34, vib);
            var rBA = lerp(6.4, 8.6, vib);
            var rTA = lerp(4.2, 4.8, vib);
            for (var ui = 0; ui < U_SHEAR.length; ui++) {
              var pA = waferPt(U_SHEAR[ui], vVal, shX, shY, vibLift);
              drawFrustum(ctx, pA.x, pA.y, hA, rBA, rTA, shear);
            }
          }
          if (vib > 0.04) {
            var hB = lerp(44, 28, vib);
            var rBB = lerp(7.4, 9.6, vib);
            var rTB = lerp(4.4, 5.0, vib);
            for (var vi = 0; vi < U_VIB.length; vi++) {
              var pB = waferPt(U_VIB[vi], vVal, shX, shY, vibLift);
              drawFrustum(ctx, pB.x, pB.y, hB, rBB, rTB, vib);
            }
          }
        }

        // State A: Fast crimson top Couette streamline routed cleanly UNDER lifted organic EPS raft (11.2 vu daylight!)
        if (shear > 0.06) {
          ctx.save();
          ctx.globalAlpha = shear;
          var drift = view.hoverAmp * 2.8 * Math.sin(t * 0.95);
          var xS0 = 24 + shX, yS = 67 + shY;
          ctx.beginPath();
          ctx.moveTo(xS0, yS);
          ctx.lineTo(186 + shX, yS);
          ctx.quadraticCurveTo(228 + shX, 66 + shY, 260 + shX, 48 + shY);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 2.7;
          ctx.lineCap = 'round';
          ctx.stroke();
          drawArrowHead(ctx, 228 + shX, 66 + shY, 264 + shX, 45 + shY, 7.0, 0.44, '#8C1515');

          // Visible haloed snapping viscoelastic EPS tethers + 2 rupture droplets!
          var tipBack = waferPt(0.88, 0.75, shX, shY, vibLift);
          var tipFront = waferPt(0.88, 0.25, shX, shY, vibLift);
          var rxA = 218 + shX + drift, ryA = 37 + shY - drift * 0.35;

          function drawTether(x0, y0, cx, cy, x1, y1, dx, dy) {
            ctx.save();
            ctx.setLineDash([3.4, 2.2]);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1);
            ctx.strokeStyle = 'rgba(245, 240, 228, 0.80)';
            ctx.lineWidth = 2.8; ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1);
            ctx.strokeStyle = 'rgba(116, 44, 46, 0.80)';
            ctx.lineWidth = 1.55; ctx.stroke();
            ctx.restore();
            ctx.beginPath();
            ctx.arc(dx, dy, 1.55, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(130, 56, 58, 0.85)';
            ctx.fill();
          }
          drawTether(tipBack.x, tipBack.y - 58, tipBack.x + 4, 62 + shY, rxA + 4, ryA + 11, tipBack.x + 3, 62 + shY);
          drawTether(tipFront.x, tipFront.y - 58, tipFront.x + 8, 72 + shY, rxA - 12, ryA + 10, tipFront.x + 5, 72 + shY);

          drawBiofilmRaft(ctx, rxA, ryA, -0.24, 0.94, 1.0);
          ctx.restore();
        }

        // State B: Clean upward detachment vectors & lifted organic EPS raft
        if (vib > 0.06) {
          ctx.save();
          ctx.globalAlpha = vib;
          var lift = view.hoverAmp * 2.2 * Math.sin(t * 1.9);
          [104, 162].forEach(function (ax) {
            var bx = ax + shX;
            ctx.beginPath();
            ctx.moveTo(bx, 96 + shY);
            ctx.lineTo(bx, 76 + shY - lift * 0.5);
            ctx.strokeStyle = '#8C1515';
            ctx.lineWidth = 2.0;
            ctx.lineCap = 'round';
            ctx.stroke();
            drawArrowHead(ctx, bx, 96 + shY, bx, 73 + shY - lift * 0.5, 5.8, 0.44, '#8C1515');
          });
          drawBiofilmRaft(ctx, 134 + shX, 55 + shY - lift, 0.0, 0.98, 1.0);
          ctx.restore();
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 5: biofilm-porous (Zhai & Yeo, JMBBM 2023)
     v2 Polish:
     - Monolithic evenodd 4-layer 3D open-cell 2x2x2 cubic-strut scaffold
       with ZERO Jenga seams and TWO TRUE OPEN ROOF PORE CHIMNEYS!
     - Continuous ascending crimson biofilm necks physically erupting OUT OF
       the open roof mouths (occluded in front by Layer 4's top lip) and
       fusing directly into 4 gallery-balanced crimson domes (zero 13-vu gap!).
     - State B choked slits (tBeam 13.0 -> 19.0) show luminous trapped
       ivory/plum cells anchored dynamically at winBotY!
     - Left unconfined isometric base slab matching ISO_DX=18, ISO_DY=-12
       with all 7 fuller pewter/pearl/steel globes seated strictly on deck!
     - Subtle full-height elevation hairline (x=14) + serifed right bracket!
     ======================================================================== */
  function createBiofilmPorous() {
    var ISO_DX = 18;
    var ISO_DY = -12;

    function drawIsoSlab(ctx, x0, y0, x1, y1, fCol, tCol, sCol, eCol) {
      drawPoly(ctx, [
        { sx: x0, sy: y0 }, { sx: x0 + ISO_DX, sy: y0 + ISO_DY },
        { sx: x1 + ISO_DX, sy: y0 + ISO_DY }, { sx: x1, sy: y0 }
      ], tCol, eCol, 1.05);
      drawPoly(ctx, [
        { sx: x1, sy: y0 }, { sx: x1 + ISO_DX, sy: y0 + ISO_DY },
        { sx: x1 + ISO_DX, sy: y1 + ISO_DY }, { sx: x1, sy: y1 }
      ], sCol, eCol, 1.05);
      drawPoly(ctx, [
        { sx: x0, sy: y0 }, { sx: x1, sy: y0 },
        { sx: x1, sy: y1 }, { sx: x0, sy: y1 }
      ], fCol, eCol, 1.15);
    }

    function addRectPath(ctx, x, y, w, h) {
      ctx.rect(x, y, w, h);
    }

    return {
      render: function (ctx, t, view, stateMix) {
        var choke = stateMix;
        var openF = 1 - choke;
        var surge = view.hoverAmp * 2.0 * Math.sin(t * 0.9) * openF;
        var shX = view.px * 2.0;
        var shY = -view.py * 1.2;

        // --- SHARED TOP-QUARTER TARGET GROWTH BAND (y: 18..56) + HEIGHT CONTEXT ---
        ctx.fillStyle = 'rgba(140, 21, 21, 0.068)';
        ctx.fillRect(14, 18, 258, 38);
        ctx.save();
        ctx.setLineDash([5.2, 3.8]);
        ctx.beginPath();
        ctx.moveTo(14, 56);
        ctx.lineTo(272, 56);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.78)';
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.restore();

        // Quiet full-height elevation hairline on left (x = 14) with floor / 0.75H / H ticks
        ctx.strokeStyle = 'rgba(59, 79, 100, 0.30)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(14, 18); ctx.lineTo(14, 166);
        ctx.moveTo(14, 18); ctx.lineTo(18, 18);
        ctx.moveTo(14, 56); ctx.lineTo(18, 56);
        ctx.moveTo(14, 166); ctx.lineTo(18, 166);
        ctx.stroke();

        // Inward-serifed crimson target-zone dimension bracket on right (x = 272)
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.68)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(268, 18); ctx.lineTo(272, 18); ctx.lineTo(272, 56); ctx.lineTo(268, 56);
        ctx.stroke();

        // --- LEFT CONTROL: Matching Isometric Base Slab + 7 Grounded Unconfined Globes ---
        drawContactShadow(ctx, 60, 167, 46, 7.5, 0.09);
        drawIsoSlab(ctx, 16, 160, 92, 166, '#7c92a8', '#dce5ee', '#475d73', 'rgba(36, 52, 68, 0.72)');

        // Deck AO grounding ellipse strictly on top face (y = 148..160)
        ctx.beginPath();
        ctx.ellipse(60, 154, 34, 4.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(36, 52, 68, 0.22)';
        ctx.fill();

        // Outward lateral-spread chevrons
        ctx.strokeStyle = 'rgba(72, 92, 112, 0.60)';
        ctx.lineWidth = 1.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(27, 130); ctx.lineTo(17, 130);
        ctx.moveTo(93, 130); ctx.lineTo(103, 130);
        ctx.stroke();
        drawArrowHead(ctx, 27, 130, 15, 130, 4.6, 0.45, 'rgba(72, 92, 112, 0.68)');
        drawArrowHead(ctx, 93, 130, 105, 130, 4.6, 0.45, 'rgba(72, 92, 112, 0.68)');

        // 7 fuller pewter/pearl/steel globes seated strictly on isometric deck (y_bot <= 159.5 < 160!)
        var unconf = [
          { x: 44, y: 145.5, r: 8.2, mat: 'steel'  },
          { x: 77, y: 145.5, r: 8.2, mat: 'steel'  },
          { x: 61, y: 136.5, r: 8.8, mat: 'pearl'  },
          { x: 33, y: 150.5, r: 7.8, mat: 'steel'  },
          { x: 87, y: 150.5, r: 7.8, mat: 'steel'  },
          { x: 50, y: 150.0, r: 8.8, mat: 'pewter' },
          { x: 70, y: 150.0, r: 8.8, mat: 'pewter' }
        ];
        for (var ui = 0; ui < unconf.length; ui++) {
          drawSphereSprite(ctx, unconf[ui].mat, unconf[ui].x, unconf[ui].y, unconf[ui].r, 1.0);
        }

        // --- RIGHT HERO: Monolithic 4-Layer 3D Open-Cell 2x2x2 Porous Metamaterial ---
        var X0 = 124 + shX, X1 = 244 + shX;
        var Y0 = 78 + shY,  Y1 = 166 + shY;
        var tBeam = lerp(13.0, 19.0, choke);
        var midX = 0.5 * (X0 + X1);
        var midY = 0.5 * (Y0 + Y1);
        var colX = [X0, midX - tBeam * 0.5, X1 - tBeam];
        var rowY = [Y0, midY - tBeam * 0.5, Y1 - tBeam];

        var wLX = colX[0] + tBeam, wLW = colX[1] - wLX;
        var wRX = colX[1] + tBeam, wRW = colX[2] - wRX;
        var wTY = rowY[0] + tBeam, wTH = rowY[1] - wTY;
        var wBY = rowY[1] + tBeam, wBH = rowY[2] - wBY;

        var bayL = wLX + wLW * 0.5;
        var bayR = wRX + wRW * 0.5;
        var winBotY = wBY + wBH * 0.5;
        var winTopY = wTY + wTH * 0.5;
        var mouthY  = Y0 + ISO_DY * 0.5;

        drawContactShadow(ctx, 194 + shX, 169, 68, 8.5, 0.10);

        // LAYER 1: Back monolithic frame (evenodd) + recessed interior bay ledges & pier bevels
        ctx.save();
        ctx.beginPath();
        addRectPath(ctx, X0 + ISO_DX, Y0 + ISO_DY, X1 - X0, Y1 - Y0);
        addRectPath(ctx, wLX + ISO_DX, wTY + ISO_DY, wLW, wTH);
        addRectPath(ctx, wRX + ISO_DX, wTY + ISO_DY, wRW, wTH);
        addRectPath(ctx, wLX + ISO_DX, wBY + ISO_DY, wLW, wBH);
        addRectPath(ctx, wRX + ISO_DX, wBY + ISO_DY, wRW, wBH);
        ctx.fillStyle = '#586e84';
        ctx.fill('evenodd');
        ctx.strokeStyle = 'rgba(36, 52, 68, 0.48)';
        ctx.lineWidth = 0.95;
        ctx.stroke();
        ctx.restore();

        // Recessed isometric inner bay floors & inner right pier walls for solid 3D pore depth
        [[wLX, wLW], [wRX, wRW]].forEach(function (bx) {
          [wTY + wTH, wBY + wBH].forEach(function (floorY) {
            drawPoly(ctx, [
              { sx: bx[0], sy: floorY },
              { sx: bx[0] + ISO_DX, sy: floorY + ISO_DY },
              { sx: bx[0] + bx[1] + ISO_DX, sy: floorY + ISO_DY },
              { sx: bx[0] + bx[1], sy: floorY }
            ], '#9cb1c4', 'rgba(36, 52, 68, 0.42)', 0.85);
          });
          [wTY, wBY].forEach(function (topY) {
            var hWin = (topY === wTY) ? wTH : wBH;
            drawPoly(ctx, [
              { sx: bx[0], sy: topY },
              { sx: bx[0] + ISO_DX, sy: topY + ISO_DY },
              { sx: bx[0] + ISO_DX, sy: topY + hWin + ISO_DY },
              { sx: bx[0], sy: topY + hWin }
            ], '#455b70', 'rgba(36, 52, 68, 0.42)', 0.85);
          });
        });

        // LAYER 2: Open-Cell Roof Perimeter (Back roof rail + 3 connecting z-crossbars -> 2 OPEN ROOF CHIMNEYS!)
        var roofEdge = 'rgba(36, 52, 68, 0.65)';
        var backRailDepth = 4.0;
        drawPoly(ctx, [
          { sx: X0 + ISO_DX, sy: Y0 + ISO_DY },
          { sx: X1 + ISO_DX, sy: Y0 + ISO_DY },
          { sx: X1 + ISO_DX - backRailDepth * 1.5, sy: Y0 + ISO_DY + backRailDepth },
          { sx: X0 + ISO_DX - backRailDepth * 1.5, sy: Y0 + ISO_DY + backRailDepth }
        ], '#dce5ee', roofEdge, 0.95);
        for (var zi = 0; zi < 3; zi++) {
          var zx = colX[zi];
          drawPoly(ctx, [
            { sx: zx, sy: Y0 },
            { sx: zx + ISO_DX, sy: Y0 + ISO_DY },
            { sx: zx + tBeam + ISO_DX, sy: Y0 + ISO_DY },
            { sx: zx + tBeam, sy: Y0 }
          ], '#e3ebf2', roofEdge, 0.95);
        }

        // LAYER 3: Interior Biofilm + Erupting Open-Chimney Necks (DRAWN BEFORE FRONT RAIL LIP!)
        if (openF > 0.06) {
          ctx.save();
          ctx.globalAlpha = openF;
          // Ascending interior columns visible through lower & upper open windows
          [bayL, bayR].forEach(function (bx, idx) {
            var sOff = idx === 0 ? 0 : 0.6;
            drawSphereSprite(ctx, 'pewter',   bx + 5, winBotY + 2, 6.0, 1.0);
            drawSphereSprite(ctx, 'plum',     bx + 6, winTopY + 1 - surge * 0.4, 6.2, 1.0);
            // Continuous erupting chimney neck seated right inside open roof mouth!
            drawSphereSprite(ctx, 'cardinal', bx + 8, mouthY + 2 - surge * 0.7 - sOff, 7.2, 1.0);
          });

          // 4 balanced crimson domes fused directly onto the erupting chimney necks (ZERO 13-vu air gap!)
          var crown = [
            { x: bayL + 7,  y: 55 + shY - surge * 0.9, r: 7.8 },
            { x: bayR + 7,  y: 56 + shY - surge * 0.8, r: 7.6 },
            { x: bayL + 21, y: 42 + shY - surge * 1.1, r: 8.4 },
            { x: bayR - 11, y: 44 + shY - surge * 1.0, r: 7.8 }
          ];
          for (var ci = 0; ci < crown.length; ci++) {
            drawSphereSprite(ctx, 'cardinal', crown[ci].x, crown[ci].y, crown[ci].r, 1.0);
          }
          ctx.restore();
        }

        // State B: Luminous high-contrast trapped ivory/plum cells anchored right inside pinched lower slits!
        if (choke > 0.06) {
          ctx.save();
          ctx.globalAlpha = choke;
          [bayL, bayR].forEach(function (bx) {
            drawSphereSprite(ctx, 'plum',  bx + 2.5, winBotY + 1, 5.5, 1.0);
            drawSphereSprite(ctx, 'ivory', bx + 9.5, winBotY,     5.8, 1.0);
          });
          ctx.restore();
        }

        // LAYER 4: Monolithic Front Face (evenodd compound path — ZERO Jenga seam lines!)
        var fg = ctx.createLinearGradient(X0, Y0, X1, Y1);
        fg.addColorStop(0.0, '#a2b6c9');
        fg.addColorStop(0.55, '#7c92a8');
        fg.addColorStop(1.0, '#627990');
        ctx.save();
        ctx.beginPath();
        addRectPath(ctx, X0, Y0, X1 - X0, Y1 - Y0);
        addRectPath(ctx, wLX, wTY, wLW, wTH);
        addRectPath(ctx, wRX, wTY, wRW, wTH);
        addRectPath(ctx, wLX, wBY, wLW, wBH);
        addRectPath(ctx, wRX, wBY, wRW, wBH);
        ctx.fillStyle = fg;
        ctx.fill('evenodd');
        ctx.strokeStyle = 'rgba(36, 52, 68, 0.78)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();

        // Continuous Right Isometric Bevel with 2 side-window cutouts (evenodd)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(X1, Y0);
        ctx.lineTo(X1 + ISO_DX, Y0 + ISO_DY);
        ctx.lineTo(X1 + ISO_DX, Y1 + ISO_DY);
        ctx.lineTo(X1, Y1);
        ctx.closePath();
        [wTY, wBY].forEach(function (topY) {
          var hWin = (topY === wTY) ? wTH : wBH;
          var d0 = 0.25, d1 = 0.75;
          ctx.moveTo(X1 + ISO_DX * d0, topY + ISO_DY * d0);
          ctx.lineTo(X1 + ISO_DX * d1, topY + ISO_DY * d1);
          ctx.lineTo(X1 + ISO_DX * d1, topY + hWin + ISO_DY * d1);
          ctx.lineTo(X1 + ISO_DX * d0, topY + hWin + ISO_DY * d0);
          ctx.closePath();
        });
        ctx.fillStyle = '#475d73';
        ctx.fill('evenodd');
        ctx.strokeStyle = 'rgba(36, 52, 68, 0.78)';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();

        // Crisp upward Stanford Crimson flux arrows emerging cleanly alongside the erupting chimney necks!
        if (openF > 0.08) {
          ctx.save();
          ctx.globalAlpha = openF;
          [bayL - 6, bayR + 20].forEach(function (ax) {
            var yStart = 66 + shY;
            var yEnd = 46 + shY - surge * 0.8;
            ctx.beginPath(); ctx.moveTo(ax, yStart); ctx.lineTo(ax, yEnd);
            ctx.strokeStyle = 'rgba(245, 240, 228, 0.80)';
            ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
            ctx.beginPath(); ctx.moveTo(ax, yStart); ctx.lineTo(ax, yEnd);
            ctx.strokeStyle = '#8C1515';
            ctx.lineWidth = 1.95; ctx.stroke();
            drawArrowHead(ctx, ax, yStart, ax, yEnd - 3.0, 5.6, 0.45, '#8C1515');
          });
          ctx.restore();
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     DECLARATIVE SCENE REGISTRY (Zero scene-name conditionals in coordinator)
     ======================================================================== */
  var SCENE_REGISTRY = {
    'dislocation-links': { create: createDislocationLinks },
    'polycrystal-gnn':   { create: createPolycrystalGnn },
    'inverse-matopt':    { create: createInverseMatopt },
    'antimicrobial-bo':  { create: createAntimicrobialBo },
    'biofilm-porous':    { create: createBiofilmPorous }
  };

  /* ========================================================================
     UNIFIED ARCHIVAL-PLATE LIFECYCLE, HOVER AWAKENING & 2-STATE A/B MANAGER
     ======================================================================== */
  function initPaperSchematics() {
    var stages = document.querySelectorAll('.paper-schematic-stage[data-paper-schematic]');
    if (!stages.length) return;

    var listEl = stages[0].closest ? stages[0].closest('.paper-list') : null;
    var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reduceMotion = reduceMQ ? reduceMQ.matches : false;
    var instances = [];
    var rafId = null;
    var lastNow = 0;

    function isAskAiOpen() {
      var drawer = document.getElementById('paper-ask-ai-drawer');
      if (!drawer) return false;
      return !drawer.hidden && (drawer.classList.contains('is-open') || drawer.getAttribute('aria-hidden') === 'false');
    }

    function updateListDimming() {
      if (!listEl) return;
      var anyHover = false;
      for (var i = 0; i < instances.length; i++) {
        if (instances[i].hoverAwake) { anyHover = true; break; }
      }
      listEl.classList.toggle('has-active-stage', anyHover);
    }

    function Instance(stage) {
      this.stage = stage;
      this.sceneId = stage.getAttribute('data-paper-schematic');
      this.desc = SCENE_REGISTRY[this.sceneId];
      if (!this.desc) return;
      this.canvas = stage.querySelector('.paper-schematic-canvas');
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      if (!this.ctx) return;

      this.scene = this.desc.create();
      this.visible = true;
      this.toggled = false;
      this.stateMix = 0;
      this.simTime = 0;
      this.hoverPending = false;
      this.hoverAwake = false;
      this.hoverTimer = null;
      this.lastInputWasPointer = false;
      this.view = { px: 0, py: 0, tgtPx: 0, tgtPy: 0, hoverAmp: 0 };

      this.bindEvents();
      this.resize();
    }

    Instance.prototype.resize = function () {
      var rect = this.stage.getBoundingClientRect();
      var cssW = rect.width > 20 ? rect.width : 180;
      var cssH = rect.height > 20 ? rect.height : Math.round(cssW * H_REF / W_REF);
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var bw = Math.max(1, Math.round(cssW * dpr));
      var bh = Math.max(1, Math.round(cssH * dpr));
      if (this.canvas.width !== bw || this.canvas.height !== bh) {
        this.canvas.width = bw;
        this.canvas.height = bh;
      }
      this.draw();
    };

    Instance.prototype.clearHover = function () {
      if (this.hoverTimer) { clearTimeout(this.hoverTimer); this.hoverTimer = null; }
      this.hoverPending = false;
      if (this.hoverAwake) {
        this.hoverAwake = false;
        this.stage.classList.remove('is-stage-active');
        updateListDimming();
      }
      this.view.tgtPx = 0;
      this.view.tgtPy = 0;
      ensureLoop();
    };

    Instance.prototype.toggleState = function () {
      this.toggled = !this.toggled;
      this.stage.setAttribute('aria-pressed', this.toggled ? 'true' : 'false');
      if (reduceMotion) {
        this.stateMix = this.toggled ? 1 : 0;
        this.draw();
      } else {
        ensureLoop();
      }
    };

    Instance.prototype.bindEvents = function () {
      var self = this;
      var stage = this.stage;

      stage.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || reduceMotion || isAskAiOpen()) return;
        self.hoverPending = true;
        if (self.hoverTimer) clearTimeout(self.hoverTimer);
        self.hoverTimer = setTimeout(function () {
          self.hoverTimer = null;
          if (!self.hoverPending || isAskAiOpen()) return;
          self.hoverAwake = true;
          stage.classList.add('is-stage-active');
          updateListDimming();
          ensureLoop();
        }, 120);
      });

      stage.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || reduceMotion) return;
        var rect = stage.getBoundingClientRect();
        if (!rect.width) return;
        var sx = (e.clientX - rect.left) / rect.width;
        var sy = (e.clientY - rect.top) / rect.height;
        self.view.tgtPx = clamp((sx - 0.5) * 2, -1, 1);
        self.view.tgtPy = clamp((sy - 0.5) * 2, -1, 1);
        if (self.hoverAwake) ensureLoop();
      });

      stage.addEventListener('pointerleave', function () { self.clearHover(); });
      stage.addEventListener('pointerdown', function () { self.lastInputWasPointer = true; });
      stage.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') self.lastInputWasPointer = false;
      });
      stage.addEventListener('click', function () {
        self.toggleState();
        if (self.lastInputWasPointer) {
          self.lastInputWasPointer = false;
          if (document.activeElement === stage && typeof stage.blur === 'function') stage.blur();
        }
      });
    };

    Instance.prototype.needsStep = function () {
      var tgtMix = this.toggled ? 1 : 0;
      if (this.hoverAwake && !reduceMotion) return true;
      if (Math.abs(this.stateMix - tgtMix) > 0.002) return true;
      if (this.view.hoverAmp > 0.004) return true;
      if (Math.abs(this.view.px - this.view.tgtPx) > 0.004) return true;
      if (Math.abs(this.view.py - this.view.tgtPy) > 0.004) return true;
      return false;
    };

    Instance.prototype.step = function (dt) {
      var tgtMix = this.toggled ? 1 : 0;
      if (reduceMotion) {
        this.stateMix = tgtMix;
        this.view.hoverAmp = 0;
        this.view.px = 0;
        this.view.py = 0;
        return;
      }

      var mixDamp = 1 - Math.exp(-dt * 6.2);
      this.stateMix += (tgtMix - this.stateMix) * mixDamp;
      if (Math.abs(this.stateMix - tgtMix) <= 0.002) this.stateMix = tgtMix;

      var tgtAmp = this.hoverAwake ? 1 : 0;
      var ampDamp = 1 - Math.exp(-dt * (this.hoverAwake ? 5.0 : 6.8));
      this.view.hoverAmp += (tgtAmp - this.view.hoverAmp) * ampDamp;
      if (Math.abs(this.view.hoverAmp - tgtAmp) <= 0.004) this.view.hoverAmp = tgtAmp;

      var pDamp = 1 - Math.exp(-dt * 8.0);
      this.view.px += (this.view.tgtPx - this.view.px) * pDamp;
      this.view.py += (this.view.tgtPy - this.view.py) * pDamp;
      if (!this.hoverAwake && Math.abs(this.view.px) <= 0.004) this.view.px = 0;
      if (!this.hoverAwake && Math.abs(this.view.py) <= 0.004) this.view.py = 0;

      if (this.view.hoverAmp > 0.004) this.simTime += dt;
      else this.simTime = 0;
    };

    Instance.prototype.draw = function () {
      var bw = this.canvas.width;
      var bh = this.canvas.height;
      if (!bw || !bh) return;
      var ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, bw, bh);
      ctx.setTransform(bw / W_REF, 0, 0, bh / H_REF, 0, 0);
      this.scene.render(ctx, this.simTime, this.view, this.stateMix);
    };

    for (var i = 0; i < stages.length; i++) {
      var inst = new Instance(stages[i]);
      if (inst.ctx) instances.push(inst);
    }
    if (!instances.length) return;

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function (entries) {
        entries.forEach(function (entry) {
          for (var j = 0; j < instances.length; j++) {
            if (instances[j].stage === entry.target) instances[j].resize();
          }
        });
      });
      instances.forEach(function (inst) { ro.observe(inst.stage); });
    } else {
      window.addEventListener('resize', function () {
        instances.forEach(function (inst) { inst.resize(); });
      });
    }

    if (typeof IntersectionObserver === 'function') {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          for (var j = 0; j < instances.length; j++) {
            if (instances[j].stage === entry.target) {
              instances[j].visible = entry.isIntersecting;
              if (!entry.isIntersecting) instances[j].clearHover();
            }
          }
        });
      }, { rootMargin: '60px 0px', threshold: 0.01 });
      instances.forEach(function (inst) { io.observe(inst.stage); });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        lastNow = 0;
      } else {
        instances.forEach(function (inst) { inst.draw(); });
        ensureLoop();
      }
    });

    if (reduceMQ && typeof reduceMQ.addEventListener === 'function') {
      reduceMQ.addEventListener('change', function (e) {
        reduceMotion = e.matches;
        instances.forEach(function (inst) {
          if (reduceMotion) inst.clearHover();
          inst.stateMix = inst.toggled ? 1 : 0;
          inst.draw();
        });
      });
    }

    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('.paper-ask-ai-btn')) {
        instances.forEach(function (inst) { inst.clearHover(); });
      }
    });

    function tick(now) {
      rafId = null;
      if (document.hidden || isAskAiOpen()) { lastNow = 0; return; }
      var dt = lastNow ? Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001)) : 0.016;
      lastNow = now;

      var anyMore = false;
      for (var k = 0; k < instances.length; k++) {
        var ins = instances[k];
        if (!ins.visible) continue;
        if (ins.needsStep()) {
          ins.step(dt);
          ins.draw();
          if (ins.needsStep()) anyMore = true;
        }
      }

      if (anyMore) rafId = requestAnimationFrame(tick);
      else lastNow = 0;
    }

    function ensureLoop() {
      if (rafId || document.hidden || isAskAiOpen()) return;
      var anyNeed = false;
      for (var k = 0; k < instances.length; k++) {
        if (instances[k].visible && instances[k].needsStep()) { anyNeed = true; break; }
      }
      if (anyNeed) { lastNow = 0; rafId = requestAnimationFrame(tick); }
    }

    instances.forEach(function (inst) { inst.draw(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPaperSchematics);
  } else {
    initPaperSchematics();
  }
})();

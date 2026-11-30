/* ==========================================================================
   Front-Page Selected Publications: Unified HiDPI 3D Canvas2D Engine
   Zero dependencies | Zero in-canvas text | Transparent over #f5f0e4 parchment
   All 5 flagship scenes registered declaratively in SCENE_REGISTRY.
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
    ctx.moveTo(W_REF * 0.5 - 14, 186);
    ctx.lineTo(W_REF * 0.5 + 14, 186);
    ctx.strokeStyle = '#8C1515';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /* ========================================================================
     SCENE 1: dislocation-links (Akhondzadeh, Zhai et al., JMPS 2026)
     Exact FCC [111] 70.53 deg slip-plane dihedral (horizontal inactive m=0
     plane vs steeply inclined active m=0.272 plane, massless line junctions,
     sessile pinning node on <110> intersection seam) paired with 4-decade
     semi-log two-population curve (single-exp vs smooth log-sum-exp double-exp).
     State A (Loaded, tau=1) <-> State B (Stress-Relaxed, tau=0, Fig. 4).
     ======================================================================== */
  function createDislocationLinks() {
    var COS_D = 1 / 3;
    var SIN_D = Math.sqrt(8) / 3; // 0.942809 -> exact 70.53 deg FCC {111} dihedral
    var Y_PL = -0.18;
    var X_SEAM = -0.04;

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
        // State A (mix=0) -> Loaded (tau=1); State B (mix=1) -> Stress-Relaxed (tau=0)
        var breath = view.hoverAmp * 0.09 * Math.sin(t * 0.85);
        var tau = clamp((1 - stateMix) + breath * (1 - stateMix), 0, 1);

        var yaw = 0.50 + view.px * 0.085;
        var pitch = 0.36 - view.py * 0.055;
        var cam = makeCamera(80, 112, 41.5, 11.5, yaw, pitch);

        drawContactShadow(ctx, 80, 166, 54, 9, 0.09);

        // Uniaxial [111] vertical tension arrows (retract cleanly as tau -> 0)
        if (tau > 0.06) {
          var arrCol = rgbStr(mixRGB([93, 116, 139], [140, 21, 21], tau), 0.86 * tau);
          var len = 6 + 10 * tau;
          ctx.strokeStyle = arrCol;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          // Top arrow
          ctx.beginPath();
          ctx.moveTo(77, 36);
          ctx.lineTo(77, 36 - len);
          ctx.stroke();
          drawArrowHead(ctx, 77, 36, 77, 36 - len - 2.5, 5.8, 0.44, arrCol);
          // Bottom arrow
          ctx.beginPath();
          ctx.moveTo(81, 156);
          ctx.lineTo(81, 156 + len);
          ctx.stroke();
          drawArrowHead(ctx, 81, 156, 81, 156 + len + 2.5, 5.8, 0.44, arrCol);
        }

        // 1. Lower skirt of inclined active (-111) plane below intersection seam
        var actLow = [
          ptActive(-0.42, -0.84), ptActive(0.0, -0.84),
          ptActive(0.0,  0.84),   ptActive(-0.42,  0.84)
        ].map(function (q) { return project3D(q[0], q[1], q[2], cam); });
        drawPoly(ctx, actLow, 'rgba(130, 152, 174, 0.24)', 'rgba(59, 79, 100, 0.46)', 1.2);

        // 2. Horizontal inactive (111) plane (m = 0)
        var inactCorners = [
          ptInactive(-0.98, -0.84), ptInactive(0.98, -0.84),
          ptInactive(0.98,   0.84), ptInactive(-0.98, 0.84)
        ].map(function (q) { return project3D(q[0], q[1], q[2], cam); });
        var ig = ctx.createLinearGradient(inactCorners[0].sx, inactCorners[0].sy, inactCorners[2].sx, inactCorners[2].sy);
        ig.addColorStop(0.0, 'rgba(232, 239, 245, 0.78)');
        ig.addColorStop(1.0, 'rgba(186, 202, 218, 0.68)');
        drawPoly(ctx, inactCorners, ig, '#3b4f64', 1.45);

        // Inactive (111) straight steel dislocation network: massless triple junctions, zero dangling ends
        var inJ1 = ptInactive(0.32, -0.18);
        var inJ2 = ptInactive(0.54,  0.34);
        var inJ3 = ptInactive(-0.48, 0.24);
        var inSegs = [
          [ptInactive(0.0, -0.32), inJ1],
          [inJ1, ptInactive(0.98, -0.52)],
          [inJ1, inJ2],
          [inJ2, ptInactive(0.98, 0.56)],
          [inJ2, ptInactive(0.24, 0.84)],
          [ptInactive(0.0, 0.16), inJ3],
          [inJ3, ptInactive(-0.98, 0.44)],
          [inJ3, ptInactive(-0.62, -0.84)]
        ];
        for (var ii = 0; ii < inSegs.length; ii++) {
          var ip0 = project3D(inSegs[ii][0][0], inSegs[ii][0][1], inSegs[ii][0][2], cam);
          var ip1 = project3D(inSegs[ii][1][0], inSegs[ii][1][1], inSegs[ii][1][2], cam);
          drawLinkSeg(ctx, ip0, ip1, 1.85, '#465e76', 'rgba(238,244,250,0.45)');
        }

        // 3. Upper active (-111) plane (70.53 deg dihedral, m = 0.272)
        var actUp = [
          ptActive(0.0, -0.84), ptActive(1.20, -0.84),
          ptActive(1.20, 0.84), ptActive(0.0,   0.84)
        ].map(function (q) { return project3D(q[0], q[1], q[2], cam); });
        var ag = ctx.createLinearGradient(actUp[1].sx, actUp[1].sy, actUp[3].sx, actUp[3].sy);
        ag.addColorStop(0.0, rgbStr(mixRGB([224, 233, 242], [242, 224, 224], tau * 0.45), 0.78));
        ag.addColorStop(1.0, rgbStr(mixRGB([178, 194, 210], [218, 198, 200], tau * 0.35), 0.68));
        drawPoly(ctx, actUp, ag, '#2c3e50', 1.55);

        // Crisp <110> crystallographic intersection seam
        var seamA = project3D.apply(null, ptActive(0.0, -0.84).concat([cam]));
        var seamB = project3D.apply(null, ptActive(0.0,  0.84).concat([cam]));
        drawLinkSeg(ctx, seamA, seamB, 2.0, '#243444', null);

        // Active plane network: massless pinning junctions (pin1 directly on <110> sessile seam!)
        var pinSeam = ptActive(0.0,  0.16); // sessile junction on <110> seam
        var pinMid  = ptActive(0.86, 0.40);
        var pinTop  = ptActive(0.76, -0.44);

        // Short sub-critical straight in-plane links (l < l_c) closing Frank's rule at every junction
        var subLinks = [
          [pinSeam, ptActive(0.0, 0.84)],
          [pinMid,  ptActive(1.20, 0.56)],
          [pinMid,  ptActive(0.88, 0.84)],
          [pinTop,  ptActive(1.20, -0.60)],
          [pinTop,  ptActive(0.46, -0.84)]
        ];
        for (var si = 0; si < subLinks.length; si++) {
          var sp0 = project3D(subLinks[si][0][0], subLinks[si][0][1], subLinks[si][0][2], cam);
          var sp1 = project3D(subLinks[si][1][0], subLinks[si][1][1], subLinks[si][1][2], cam);
          drawLinkSeg(ctx, sp0, sp1, 1.85, '#465e76', 'rgba(238,244,250,0.45)');
        }

        // Helper for bowing active long link on (-111) plane (from (s0,w0) to (s1,w1))
        function drawActiveBow(s0, w0, s1, w1, bowS, bowW, width, showChevron) {
          var p0 = project3D.apply(null, ptActive(s0, w0).concat([cam]));
          var p1 = project3D.apply(null, ptActive(s1, w1).concat([cam]));
          // Dashed relaxed chord (visible under load)
          if (tau > 0.12) {
            ctx.save();
            ctx.setLineDash([3.0, 2.8]);
            ctx.beginPath();
            ctx.moveTo(p0.sx, p0.sy);
            ctx.lineTo(p1.sx, p1.sy);
            ctx.strokeStyle = 'rgba(59, 79, 100, ' + (0.48 * tau).toFixed(3) + ')';
            ctx.lineWidth = 1.25;
            ctx.stroke();
            ctx.restore();
          }

          var pts = [];
          var N = 22;
          for (var k = 0; k <= N; k++) {
            var f = k / N;
            var sinf = Math.sin(Math.PI * f);
            var sVal = lerp(s0, s1, f) + bowS * tau * sinf;
            var wVal = lerp(w0, w1, f) + bowW * tau * sinf;
            var q = ptActive(sVal, wVal);
            pts.push(project3D(q[0], q[1], q[2], cam));
          }

          // Translucent crimson swept-slip fan
          if (tau > 0.05) {
            ctx.beginPath();
            ctx.moveTo(pts[0].sx, pts[0].sy);
            for (var fi = 1; fi <= N; fi++) ctx.lineTo(pts[fi].sx, pts[fi].sy);
            ctx.closePath();
            ctx.fillStyle = 'rgba(140, 21, 21, ' + (0.14 * tau).toFixed(3) + ')';
            ctx.fill();
          }

          // Glide-velocity chevron inside primary bow (v_long > v_short)
          if (showChevron && tau > 0.25) {
            var ch0 = project3D.apply(null, ptActive(lerp(s0, s1, 0.5) + bowS * tau * 0.18, lerp(w0, w1, 0.5) + bowW * tau * 0.18).concat([cam]));
            var ch1 = project3D.apply(null, ptActive(lerp(s0, s1, 0.5) + bowS * tau * 0.72, lerp(w0, w1, 0.5) + bowW * tau * 0.72).concat([cam]));
            ctx.beginPath();
            ctx.moveTo(ch0.sx, ch0.sy);
            ctx.lineTo(ch1.sx, ch1.sy);
            ctx.strokeStyle = 'rgba(140, 21, 21, ' + (0.78 * tau).toFixed(3) + ')';
            ctx.lineWidth = 1.45;
            ctx.stroke();
            drawArrowHead(ctx, ch0.sx, ch0.sy, ch1.sx, ch1.sy, 5.5, 0.45, 'rgba(140, 21, 21, ' + (0.85 * tau).toFixed(3) + ')');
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
            ctx.strokeStyle = 'rgba(252, 216, 220, ' + (0.58 * tau).toFixed(3) + ')';
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        // Primary long active link (pinSeam -> pinTop, pinned to <110> seam!) & secondary (pinSeam -> pinMid)
        drawActiveBow(0.0, 0.16, 0.76, -0.44, 0.30, -0.44, 3.3, true);
        drawActiveBow(0.0, 0.16, 0.86,  0.40, 0.24,  0.34, 2.8, false);

        // --- RIGHT ZONE: Open 4-Decade Semi-Log Dual-Exponential Plot ---
        var ox = 162, oy = 166, axW = 108, axH = 138;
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

        // 4-decade logarithmic ticks with asymmetric 2 & 6 minor ticks (0.301, 0.778)
        var yTop = 32;
        var ySpan = oy - yTop; // 134 vu -> 33.5 vu per decade
        var decH = ySpan / 4;
        for (var d = 0; d < 4; d++) {
          var yBase = oy - d * decH;
          [1, 2, 6].forEach(function (m) {
            var yT = yBase - decH * Math.log10(m);
            if (yT < yTop + 1 || yT > oy - 1) return;
            ctx.beginPath();
            ctx.moveTo(ox, yT);
            ctx.lineTo(ox + (m === 1 ? 6.0 : 3.4), yT);
            ctx.strokeStyle = m === 1 ? 'rgba(44, 62, 80, 0.78)' : 'rgba(59, 79, 100, 0.56)';
            ctx.lineWidth = m === 1 ? 1.5 : 1.15;
            ctx.stroke();
          });
        }

        // Exact 4-decade math: l in [0, 9.2], single-exp hits -4.00 decades at l=9.2;
        // double-exp (f2 = 0.15*tau, l2/l1 = 4.5) crosses at l_c = 4.16 (-1.81 decades = 45% down!)
        var L_MAX = 9.2;
        var xStart = ox + 3;
        var xSpan = axW - 6;
        var f2 = 0.15 * tau;
        var ratio = 4.5;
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

        // Subtle crimson separation wedge strictly between curves for l > 2.2
        if (tau > 0.05) {
          var i0 = Math.floor((2.2 / L_MAX) * nSteps);
          ctx.beginPath();
          ctx.moveTo(dblPts[i0].x, dblPts[i0].y);
          for (var wi = i0 + 1; wi <= nSteps; wi++) ctx.lineTo(dblPts[wi].x, dblPts[wi].y);
          for (var wi2 = nSteps; wi2 >= i0; wi2--) ctx.lineTo(sglPts[wi2].x, sglPts[wi2].y);
          ctx.closePath();
          ctx.fillStyle = 'rgba(140, 21, 21, ' + (0.14 * tau).toFixed(3) + ')';
          ctx.fill();
        }

        // Straight dashed single-exponential inactive/relaxed baseline
        ctx.save();
        ctx.setLineDash([5.0, 3.5]);
        ctx.beginPath();
        ctx.moveTo(sglPts[0].x, sglPts[0].y);
        ctx.lineTo(sglPts[nSteps].x, sglPts[nSteps].y);
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2.0;
        ctx.stroke();
        ctx.restore();

        // 3 hollow slate DDD markers along single-exponential line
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

        // Bold smooth concave-up log-sum-exp crimson double-exponential curve
        var curveCol = rgbStr(mixRGB([59, 79, 100], [140, 21, 21], tau));
        ctx.beginPath();
        ctx.moveTo(dblPts[0].x, dblPts[0].y);
        for (var di = 1; di <= nSteps; di++) ctx.lineTo(dblPts[di].x, dblPts[di].y);
        ctx.strokeStyle = curveCol;
        ctx.lineWidth = lerp(2.0, 2.8, tau);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // 3 solid crimson markers along active tail
        if (tau > 0.08) {
          [4.2, 6.4, 8.5].forEach(function (lm) {
            var pD = ((1 - f2) * Math.exp(-lm) + (f2 / ratio) * Math.exp(-lm / ratio)) / p0Norm;
            var mp = mapPlot(lm, Math.log(Math.max(1e-6, pD)) / LN10);
            ctx.beginPath();
            ctx.arc(mp.x, mp.y, 3.4, 0, Math.PI * 2);
            ctx.fillStyle = curveCol;
            ctx.fill();
            ctx.strokeStyle = '#f5f0e4';
            ctx.lineWidth = 1.1;
            ctx.stroke();
          });
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 2: polycrystal-gnn (Zhai, Computational Mechanics 2025)
     Monumental centered 3D periodic Voronoi polycrystal RVE with sharp
     grain-discontinuous CPFEM von Mises stress (6 brushed metallic steel
     soft grains + 2 compact hard crimson grains <= 16% ink), 16 clean FEM
     facets, and embedded 5-node irregular 2-hop cell-centroid dual subgraph
     with parchment collars & pearl-ivory cores (zero red-on-red mud!).
     State A (Subgraph G_sub^(1) front-right) <-> State B (G_sub^(2) top-left).
     ======================================================================== */
  function createPolycrystalGnn() {
    var A = 1.0;

    // Parametric face coordinates -> 3D point on visible cube faces
    // Top face (y = +A): (u,v) in [-1,1]^2 -> [u, +A, v]
    // Front-Left face (z = +A): (u,v) in [-1,1]^2 -> [u, v, +A]
    // Front-Right face (x = +A): (u,v) in [-1,1]^2 -> [+A, v, u]
    function pTop(u, v) { return [u * A, A, v * A]; }
    function pFL(u, v)  { return [u * A, v * A, A]; }
    function pFR(u, v)  { return [A, v * A, u * A]; }

    // 8 crisp planar crystal grains across 3 visible faces, subdivided into 16 clean FEM facets
    // Each grain shares matching split vertices across cube edges for authentic periodic RVE seams!
    // Soft metallic steel albedos + 2 compact hard crimson grains (gHardFR ~10%, gHardTL ~5% -> ~15% crimson!)
    var GRAINS = {
      t0: { hard: true,  rgb: [164, 34, 51] },   // Hard Grain H2 (Top-Left compact corner, ~5%)
      t1: { hard: false, rgb: [204, 216, 228] }, // Soft Top-Back-Right
      t2: { hard: false, rgb: [178, 194, 210] }, // Soft Top-Front-Center
      l0: { hard: false, rgb: [166, 182, 198] }, // Soft FL-Upper-Left
      l1: { hard: false, rgb: [192, 206, 220] }, // Soft FL-Upper-Right
      l2: { hard: false, rgb: [142, 160, 178] }, // Soft FL-Bottom
      r0: { hard: false, rgb: [152, 170, 188] }, // Soft FR-Upper
      r1: { hard: true,  rgb: [152, 28, 42] },   // Hard Grain H1 (FR-Lower-Front, ~10%)
      r2: { hard: false, rgb: [122, 140, 158] }  // Soft FR-Back-Lower
    };

    // 16 clean, large, well-proportioned FEM facets (every pair of adjacent centroids >= 22 vu apart!)
    // Top face internal junction: T_mid = (-0.08, -0.06), edge splits: (-1,-0.10), (-0.12,-1), (1,-0.12), (0.04,1)
    var FACETS = [
      // TOP FACE (6 clean facets)
      { id: 0,  g: 't0', pts: [pTop(-1,-1), pTop(-0.12,-1), pTop(-0.08,-0.06), pTop(-1,-0.10)] },       // Hard H2 (compact TL)
      { id: 1,  g: 't1', pts: [pTop(-0.12,-1), pTop(1,-1), pTop(1,-0.12)] },
      { id: 2,  g: 't1', pts: [pTop(-0.12,-1), pTop(1,-0.12), pTop(-0.08,-0.06)] },
      { id: 3,  g: 't2', pts: [pTop(-1,-0.10), pTop(-0.08,-0.06), pTop(0.04,1), pTop(-1,1)] },
      { id: 4,  g: 't2', pts: [pTop(-0.08,-0.06), pTop(1,-0.12), pTop(0.04,1)] },
      { id: 5,  g: 't2', pts: [pTop(1,-0.12), pTop(1,1), pTop(0.04,1)] },
      // FRONT-LEFT FACE (5 clean facets; matches top edge split u = 0.04!)
      { id: 6,  g: 'l0', pts: [pFL(-1,1), pFL(0.04,1), pFL(-0.04,-0.08), pFL(-1,0.06)] },
      { id: 7,  g: 'l1', pts: [pFL(0.04,1), pFL(1,1), pFL(1,0.08), pFL(-0.04,-0.08)] },
      { id: 8,  g: 'l2', pts: [pFL(-1,0.06), pFL(-0.04,-0.08), pFL(-0.10,-1), pFL(-1,-1)] },
      { id: 9,  g: 'l2', pts: [pFL(-0.04,-0.08), pFL(1,0.08), pFL(-0.10,-1)] },
      { id: 10, g: 'l2', pts: [pFL(1,0.08), pFL(1,-1), pFL(-0.10,-1)] },
      // FRONT-RIGHT FACE (5 clean facets; matches FL split v = 0.08 and Top split u = -0.12!)
      { id: 11, g: 'r0', pts: [pFR(1,1), pFR(-0.12,1), pFR(0.02,0.06), pFR(1,0.08)] },
      { id: 12, g: 'r0', pts: [pFR(-0.12,1), pFR(-1,1), pFR(-1,-0.04), pFR(0.02,0.06)] },
      { id: 13, g: 'r1', pts: [pFR(1,0.08), pFR(0.02,0.06), pFR(0.06,-1), pFR(1,-1)] },                  // Hard H1 (front-right)
      { id: 14, g: 'r2', pts: [pFR(0.02,0.06), pFR(-1,-0.04), pFR(0.06,-1)] },
      { id: 15, g: 'r2', pts: [pFR(-1,-0.04), pFR(-1,-1), pFR(0.06,-1)] }
    ];

    // Precompute exact 3D cell centroids for each FEM facet
    FACETS.forEach(function (f) {
      var cx = 0, cy = 0, cz = 0;
      for (var i = 0; i < f.pts.length; i++) {
        cx += f.pts[i][0]; cy += f.pts[i][1]; cz += f.pts[i][2];
      }
      f.cen = [cx / f.pts.length, cy / f.pts.length, cz / f.pts.length];
    });

    // Explicit grain boundary polylines (drawn bold at 2.1 vu to emphasize crisp CPFEM discontinuities)
    var GRAIN_SEAMS = [
      // Top face grain seams
      [pTop(-0.12,-1), pTop(-0.08,-0.06)],
      [pTop(-1,-0.10), pTop(-0.08,-0.06)],
      [pTop(-0.08,-0.06), pTop(1,-0.12)],
      [pTop(-0.08,-0.06), pTop(0.04,1)],
      // Front-Left face grain seams
      [pFL(0.04,1), pFL(-0.04,-0.08)],
      [pFL(-1,0.06), pFL(-0.04,-0.08)],
      [pFL(-0.04,-0.08), pFL(1,0.08)],
      // Front-Right face grain seams
      [pFR(1,0.08), pFR(0.02,0.06)],
      [pFR(0.02,0.06), pFR(-1,-0.04)],
      [pFR(0.02,0.06), pFR(0.06,-1)]
    ];

    // Outer cube edges
    var CUBE_EDGES = [
      [[-A,A,-A],[A,A,-A]], [[A,A,-A],[A,A,A]], [[A,A,A],[-A,A,A]], [[-A,A,A],[-A,A,-A]],
      [[-A,-A,A],[A,-A,A]], [[A,-A,A],[A,-A,-A]],
      [[-A,-A,A],[-A,A,A]], [[A,-A,A],[A,A,A]], [[A,-A,-A],[A,A,-A]]
    ];

    // Two 5-node irregular 2-hop cell-centroid dual subgraphs, each straddling a real soft <-> hard grain boundary!
    var SUBGRAPHS = [
      {
        // State A (G_sub^(1)): Front-Right hard grain H1 (facet 13) + adjacent soft facets (5, 7, 11, 14)
        nodes: [13, 11, 14, 5, 7],
        edges: [[13,11], [13,14], [11,5], [11,7], [13,7], [5,7]],
        pulses: [[7,13], [11,13]]
      },
      {
        // State B (G_sub^(2)): Top-Left hard grain H2 (facet 0) + adjacent soft facets (2, 3, 6, 4)
        nodes: [0, 2, 3, 6, 4],
        edges: [[0,2], [0,3], [3,6], [2,4], [3,4], [0,4]],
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

      // Soft dashed convex-loop sampling perimeter around the 5 cell centroids (parchment-understroked!)
      var avgX = 0, avgY = 0;
      for (var ci = 0; ci < prList.length; ci++) { avgX += prList[ci].sx; avgY += prList[ci].sy; }
      avgX /= prList.length; avgY /= prList.length;
      var ring = prList.slice().sort(function (a, b) {
        return Math.atan2(a.sy - avgY, a.sx - avgX) - Math.atan2(b.sy - avgY, b.sx - avgX);
      });
      var padRing = ring.map(function (pt) {
        var dx = pt.sx - avgX, dy = pt.sy - avgY;
        var d = Math.hypot(dx, dy) || 1;
        return { x: pt.sx + (dx / d) * 9.5, y: pt.sy + (dy / d) * 9.5 };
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
      ctx.setLineDash([4.2, 3.2]);
      traceLoop();
      ctx.strokeStyle = 'rgba(245, 240, 228, 0.72)';
      ctx.lineWidth = 3.6;
      ctx.stroke();
      traceLoop();
      ctx.strokeStyle = 'rgba(36, 52, 68, 0.78)';
      ctx.lineWidth = 1.65;
      ctx.stroke();
      ctx.restore();

      // 6 unequal-length spatial-distance dual edges crossing shared FEM faces (parchment-haloed!)
      for (var ei = 0; ei < sg.edges.length; ei++) {
        var e0 = prMap[sg.edges[ei][0]];
        var e1 = prMap[sg.edges[ei][1]];
        var touchesHard = e0.hard || e1.hard;
        ctx.beginPath();
        ctx.moveTo(e0.sx, e0.sy);
        ctx.lineTo(e1.sx, e1.sy);
        ctx.strokeStyle = 'rgba(245, 240, 228, 0.85)';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(e0.sx, e0.sy);
        ctx.lineTo(e1.sx, e1.sy);
        ctx.strokeStyle = touchesHard ? '#8C1515' : '#243444';
        ctx.lineWidth = touchesHard ? 2.25 : 1.95;
        ctx.stroke();
      }

      // Hover-awakened message-passing pearl pulses gliding inward across the grain boundary
      if (hoverAmp > 0.04) {
        for (var pi = 0; pi < sg.pulses.length; pi++) {
          var u = ((t * 0.42 + pi * 0.48) % 1);
          var su = smoothstep(u);
          var q0 = prMap[sg.pulses[pi][0]], q1 = prMap[sg.pulses[pi][1]];
          var px = lerp(q0.sx, q1.sx, su);
          var py = lerp(q0.sy, q1.sy, su);
          ctx.beginPath();
          ctx.arc(px, py, 3.0, 0, Math.PI * 2);
          ctx.fillStyle = '#faf6ee';
          ctx.fill();
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      // 5 cell-centroid dual nodes with high-contrast 2.2 vu parchment collars (ZERO red-on-red mud!)
      for (var ki = 0; ki < prList.length; ki++) {
        var nd = prList[ki];
        var nr = nd.hard ? 4.8 : 4.4;
        // Bold parchment collar
        ctx.beginPath();
        ctx.arc(nd.sx, nd.sy, nr + 2.1, 0, Math.PI * 2);
        ctx.fillStyle = '#f5f0e4';
        ctx.fill();

        if (nd.hard) {
          // Bright pearl-ivory core + deep crimson rim (pops cleanly against hard crimson grain!)
          drawSphereSprite(ctx, 'ivory', nd.sx, nd.sy, nr, 1.0);
          ctx.beginPath();
          ctx.arc(nd.sx, nd.sy, nr, 0, Math.PI * 2);
          ctx.strokeStyle = '#681018';
          ctx.lineWidth = 2.0;
          ctx.stroke();
        } else {
          // Luminous pearl-silver metallic core + deep slate rim
          drawSphereSprite(ctx, 'pearl', nd.sx, nd.sy, nr, 1.0);
          ctx.beginPath();
          ctx.arc(nd.sx, nd.sy, nr, 0, Math.PI * 2);
          ctx.strokeStyle = '#243444';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    return {
      render: function (ctx, t, view, stateMix) {
        var sway = view.hoverAmp * 0.045 * Math.sin(t * 0.72);
        var yaw = 0.74 + view.px * 0.09 + sway;
        var pitch = 0.44 - view.py * 0.055;
        var cam = makeCamera(144, 98, 53.5, 13.0, yaw, pitch);

        drawContactShadow(ctx, 144, 169, 78, 10, 0.10);

        // Subtle uniaxial tension loading ticks outside RVE top/bottom
        ctx.strokeStyle = 'rgba(59, 79, 100, 0.52)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(144, 24); ctx.lineTo(144, 15);
        ctx.moveTo(144, 170); ctx.lineTo(144, 179);
        ctx.stroke();
        drawArrowHead(ctx, 144, 24, 144, 13, 4.8, 0.45, 'rgba(59, 79, 100, 0.62)');
        drawArrowHead(ctx, 144, 170, 144, 181, 4.8, 0.45, 'rgba(59, 79, 100, 0.62)');

        // Render all 16 FEM facets with exact grain-discontinuous Blinn-Phong shading
        for (var fi = 0; fi < FACETS.length; fi++) {
          var f = FACETS[fi];
          var gr = GRAINS[f.g];
          var prPts = f.pts.map(function (q) { return project3D(q[0], q[1], q[2], cam); });
          var shaded = shadeFacetRGB(prPts[0], prPts[1], prPts[2], gr.rgb, true, gr.hard ? 22 : 16);
          drawPoly(ctx, prPts, rgbStr(shaded), 'rgba(36, 52, 68, 0.26)', 0.95);
        }

        // Bold crisp inter-grain Voronoi boundaries (emphasizing discontinuous stress jumps)
        ctx.strokeStyle = '#243444';
        ctx.lineWidth = 2.05;
        ctx.lineCap = 'round';
        for (var si = 0; si < GRAIN_SEAMS.length; si++) {
          var a = project3D(GRAIN_SEAMS[si][0][0], GRAIN_SEAMS[si][0][1], GRAIN_SEAMS[si][0][2], cam);
          var b = project3D(GRAIN_SEAMS[si][1][0], GRAIN_SEAMS[si][1][1], GRAIN_SEAMS[si][1][2], cam);
          ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        }

        // Clean outer RVE silhouette edges
        ctx.strokeStyle = '#243444';
        ctx.lineWidth = 2.1;
        for (var ci = 0; ci < CUBE_EDGES.length; ci++) {
          var ea = project3D(CUBE_EDGES[ci][0][0], CUBE_EDGES[ci][0][1], CUBE_EDGES[ci][0][2], cam);
          var eb = project3D(CUBE_EDGES[ci][1][0], CUBE_EDGES[ci][1][1], CUBE_EDGES[ci][1][2], cam);
          ctx.beginPath(); ctx.moveTo(ea.sx, ea.sy); ctx.lineTo(eb.sx, eb.sy); ctx.stroke();
        }

        // Cross-fade embedded cell-centroid dual subgraphs G_sub^(1) <-> G_sub^(2)
        drawSubgraph(ctx, SUBGRAPHS[0], 1 - stateMix, cam, t, view.hoverAmp);
        drawSubgraph(ctx, SUBGRAPHS[1], stateMix, cam, t, view.hoverAmp);

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 3: inverse-matopt (Zhai, Hao, Yeo, APL Materials 2024)
     Mirror counter-balance to Scene 1!
     LEFT (x: 16..140): Flat honest 11-algorithm mean +/- sigma dot-and-whisker
       benchmark (#1 BO hollow ring + tight bar | 9 staggered high-variance
       metaheuristics | #11 RUN crimson summit sphere + tight bar).
     RIGHT (x: 150..272): Shallow-tilt (~22 deg) crystal-property contour slab
       with broad BO rings, erratic metaheuristic wander arcs, and a 4-node
       elemental crystal graph packed on the upper-left crimson peak linked by
       a short unobstructed 47 vu crimson coupling arc!
     State A (Full 11 + RUN Exploitation) <-> State B (BO Exploration Focus).
     ======================================================================== */
  function createInverseMatopt() {
    // 9 metaheuristics: pitch=8.5 vu (x = 47..115), staggered means |dy| >= 14 vu, tall erratic whiskers
    var METAS = [
      { x: 47.0,  y: 114, sig: 24, ph: 0.2 },
      { x: 55.5,  y: 74,  sig: 26, ph: 1.4 },
      { x: 64.0,  y: 106, sig: 21, ph: 2.5 },
      { x: 72.5,  y: 66,  sig: 27, ph: 3.6 },
      { x: 81.0,  y: 98,  sig: 23, ph: 4.7 },
      { x: 89.5,  y: 120, sig: 22, ph: 5.5 },
      { x: 98.0,  y: 76,  sig: 28, ph: 0.9 },
      { x: 106.5, y: 110, sig: 25, ph: 2.1 },
      { x: 115.0, y: 82,  sig: 23, ph: 3.3 }
    ];

    // Right shallow-tilt contour slab corners (parallelogram tilted ~22 deg)
    // Parametric slabPoint(u, v) in [0,1]^2 -> screen (x, y)
    function slabPt(u, v, px, py) {
      var sx = 152 + u * 96 + (1 - v) * 22 + px * 2.5;
      var sy = 36 + v * 124 - u * 10 - py * 1.8;
      return { x: sx, y: sy };
    }

    // 7 evenly distributed BO exploration rings across the slab
    var BO_PROBES = [
      [0.18, 0.80], [0.56, 0.84], [0.84, 0.72],
      [0.14, 0.48], [0.58, 0.48], [0.86, 0.34],
      [0.64, 0.16]
    ];

    // 4 RUN summit elemental-graph nodes around upper-left peak (u=0.28, v=0.22), 15-18 vu apart
    var RUN_NODES = [
      { u: 0.28, v: 0.22, r: 4.1, mat: 'cardinal' }, // summit core
      { u: 0.13, v: 0.18, r: 3.4, mat: 'cardinal' },
      { u: 0.40, v: 0.12, r: 3.4, mat: 'plum' },
      { u: 0.34, v: 0.34, r: 3.4, mat: 'cardinal' }
    ];

    return {
      render: function (ctx, t, view, stateMix) {
        // stateMix=0: State A (All 11 + RUN focus); stateMix=1: State B (BO exploration spotlight)
        var boFocus = stateMix;
        var runAlpha = lerp(1.0, 0.34, boFocus);
        var metaAlpha = lerp(1.0, 0.28, boFocus);
        var boAlpha = lerp(0.88, 1.0, boFocus);

        drawContactShadow(ctx, 212, 168, 56, 8, 0.085);

        // --- LEFT ZONE: Clean 11-Algorithm Mean +/- Sigma Benchmark Strip ---
        var axX = 18, axTop = 26, axBot = 166;
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1.75;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(axX, axTop);
        ctx.lineTo(axX, axBot);
        ctx.lineTo(140, axBot);
        ctx.stroke();
        drawArrowHead(ctx, axX, axBot, axX, axTop - 3, 5.4, 0.42, '#2c3e50');

        // Quiet optimal ceiling reference line
        ctx.save();
        ctx.setLineDash([3.5, 3.5]);
        ctx.beginPath();
        ctx.moveTo(axX + 2, 34);
        ctx.lineTo(139, 34);
        ctx.strokeStyle = 'rgba(59, 79, 100, 0.26)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();

        // #2..#10: 9 Metaheuristic high-variance staggered dot-and-whiskers (pitch = 8.5 vu, r = 2.0 vu)
        ctx.save();
        ctx.globalAlpha = metaAlpha;
        for (var mi = 0; mi < METAS.length; mi++) {
          var m = METAS[mi];
          var wBreath = 1 + view.hoverAmp * 0.14 * Math.sin(t * 0.9 + m.ph);
          var sig = m.sig * wBreath;
          var y0 = clamp(m.y - sig, axTop + 5, axBot - 5);
          var y1 = clamp(m.y + sig, axTop + 5, axBot - 5);
          ctx.beginPath();
          ctx.moveTo(m.x, y0);
          ctx.lineTo(m.x, y1);
          ctx.strokeStyle = 'rgba(66, 86, 108, 0.72)';
          ctx.lineWidth = 1.35;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(m.x, m.y, 2.05, 0, Math.PI * 2);
          ctx.fillStyle = '#32465a';
          ctx.fill();
        }
        ctx.restore();

        // #1 BO (x = 29, y = 102): hollow pearl-slate ring + razor-tight +/-7 vu bar
        ctx.save();
        ctx.globalAlpha = boAlpha;
        var boX = 29, boY = 102, boSig = 7.0;
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(boX, boY - boSig); ctx.lineTo(boX, boY + boSig);
        ctx.moveTo(boX - 2.6, boY - boSig); ctx.lineTo(boX + 2.6, boY - boSig);
        ctx.moveTo(boX - 2.6, boY + boSig); ctx.lineTo(boX + 2.6, boY + boSig);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(boX, boY, 4.3, 0, Math.PI * 2);
        ctx.fillStyle = '#eef3f7';
        ctx.fill();
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2.0;
        ctx.stroke();
        if (boFocus > 0.08) {
          ctx.beginPath();
          ctx.arc(boX, boY, 7.2, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(44, 62, 80, ' + (0.45 * boFocus).toFixed(3) + ')';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
        ctx.restore();

        // #11 RUN Champion (x = 135, y = 39): tallest crimson sphere + razor-tight +/-6 vu crimson bar
        ctx.save();
        ctx.globalAlpha = runAlpha;
        var runX = 135, runY = 39, runSig = 6.0;
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(runX, runY - runSig); ctx.lineTo(runX, runY + runSig);
        ctx.moveTo(runX - 3.0, runY - runSig); ctx.lineTo(runX + 3.0, runY - runSig);
        ctx.moveTo(runX - 3.0, runY + runSig); ctx.lineTo(runX + 3.0, runY + runSig);
        ctx.stroke();
        drawSphereSprite(ctx, 'cardinal', runX, runY, 5.2, 1.0);
        ctx.restore();

        // --- RIGHT ZONE: Shallow-Tilt (~22 deg) Crystal-Property Contour Slab ---
        var c0 = slabPt(0, 0, view.px, view.py);
        var c1 = slabPt(1, 0, view.px, view.py);
        var c2 = slabPt(1, 1, view.px, view.py);
        var c3 = slabPt(0, 1, view.px, view.py);
        var slabPts = [
          { sx: c0.x, sy: c0.y }, { sx: c1.x, sy: c1.y },
          { sx: c2.x, sy: c2.y }, { sx: c3.x, sy: c3.y }
        ];
        var sg = ctx.createLinearGradient(c0.x, c0.y, c2.x, c2.y);
        sg.addColorStop(0.0, '#e9eff4');
        sg.addColorStop(0.55, '#d5e0ea');
        sg.addColorStop(1.0, '#c0d0df');
        drawPoly(ctx, slabPts, sg, '#3b4f64', 1.5);

        // Clip smooth topographic iso-contours inside the slab around upper-left peak (u=0.28, v=0.22)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y);
        ctx.closePath();
        ctx.clip();

        var peakC = slabPt(0.28, 0.22, view.px, view.py);
        var rings = [
          { rx: 86, ry: 68, fill: 'rgba(115, 137, 158, 0.08)', stroke: 'rgba(59, 79, 100, 0.24)', w: 1.2 },
          { rx: 60, ry: 47, fill: 'rgba(115, 137, 158, 0.11)', stroke: 'rgba(59, 79, 100, 0.34)', w: 1.3 },
          { rx: 38, ry: 30, fill: 'rgba(140, 21, 21, 0.08)',   stroke: 'rgba(140, 21, 21, 0.40)', w: 1.4 },
          { rx: 22, ry: 17, fill: 'rgba(140, 21, 21, 0.16)',   stroke: 'rgba(140, 21, 21, 0.72)', w: 1.6 }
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

        // State B BO global surrogate triangulation mesh
        if (boFocus > 0.05) {
          var boScreen = BO_PROBES.map(function (b) { return slabPt(b[0], b[1], view.px, view.py); });
          var meshPairs = [[0,1],[1,2],[0,3],[3,4],[4,5],[4,1],[4,2],[3,6],[6,5],[6,4]];
          ctx.save();
          ctx.setLineDash([2.8, 2.8]);
          ctx.strokeStyle = 'rgba(44, 62, 80, ' + (0.42 * boFocus).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          for (var mp = 0; mp < meshPairs.length; mp++) {
            var a = boScreen[meshPairs[mp][0]], b = boScreen[meshPairs[mp][1]];
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
          ctx.restore();
        }

        // 2 erratic metaheuristic drift loops in lower-right suboptimal basin
        ctx.save();
        ctx.globalAlpha = metaAlpha * 0.72;
        ctx.setLineDash([3.2, 2.8]);
        ctx.strokeStyle = '#3b4f64';
        ctx.lineWidth = 1.3;
        var w1 = [slabPt(0.76,0.78,view.px,view.py), slabPt(0.42,0.70,view.px,view.py), slabPt(0.66,0.52,view.px,view.py), slabPt(0.50,0.62,view.px,view.py)];
        ctx.beginPath();
        ctx.moveTo(w1[0].x, w1[0].y);
        ctx.bezierCurveTo(w1[1].x, w1[1].y, w1[2].x, w1[2].y, w1[3].x, w1[3].y);
        ctx.stroke();
        ctx.restore();

        ctx.restore(); // end slab clip

        // 7 evenly spaced hollow pearl-slate BO exploration rings across the slab
        ctx.save();
        ctx.globalAlpha = boAlpha;
        for (var bi = 0; bi < BO_PROBES.length; bi++) {
          var bp = slabPt(BO_PROBES[bi][0], BO_PROBES[bi][1], view.px, view.py);
          var rBo = lerp(4.0, 4.5, boFocus);
          ctx.beginPath();
          ctx.arc(bp.x, bp.y, rBo, 0, Math.PI * 2);
          ctx.fillStyle = '#eef3f7';
          ctx.fill();
          ctx.strokeStyle = '#2c3e50';
          ctx.lineWidth = 1.85;
          ctx.stroke();
        }
        ctx.restore();

        // 4 RUN crimson summit beads + 3 crisp luminous micro-bonds (4-node elemental crystal graph!)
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
          ctx.strokeStyle = 'rgba(245, 240, 228, 0.78)';
          ctx.lineWidth = 3.2;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(rnPts[0].x, rnPts[0].y);
          ctx.lineTo(rnPts[rk].x, rnPts[rk].y);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 1.7;
          ctx.stroke();
        }
        for (var rj = rnPts.length - 1; rj >= 0; rj--) {
          drawSphereSprite(ctx, rnPts[rj].mat, rnPts[rj].x, rnPts[rj].y, rnPts[rj].r, 1.0);
        }

        // Short unobstructed 47 vu crimson coupling arc from #11 RUN -> crimson summit ring
        var arcEndX = peakC.x - 16;
        var arcEndY = peakC.y - 4;
        ctx.save();
        ctx.setLineDash([4.0, 3.0]);
        ctx.beginPath();
        ctx.moveTo(runX + 5.5, runY - 1);
        ctx.quadraticCurveTo(155, 28, arcEndX, arcEndY);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.85)';
        ctx.lineWidth = 1.85;
        ctx.stroke();
        ctx.restore();
        drawArrowHead(ctx, 155, 28, arcEndX + 2, arcEndY + 1, 5.6, 0.44, '#8C1515');

        // Hover-only single luminous coupling pulse along arc
        if (view.hoverAmp > 0.05 && boFocus < 0.5) {
          var pu = (t * 0.45) % 1;
          var omt = 1 - pu;
          var px = omt * omt * (runX + 5.5) + 2 * omt * pu * 155 + pu * pu * arcEndX;
          var py = omt * omt * (runY - 1)   + 2 * omt * pu * 28  + pu * pu * arcEndY;
          ctx.beginPath();
          ctx.arc(px, py, 2.7, 0, Math.PI * 2);
          ctx.fillStyle = '#8C1515';
          ctx.fill();
          ctx.strokeStyle = '#f5f0e4';
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
        ctx.restore();

        // State B arched BO sightline running cleanly underneath (#2..#11 dimmed!)
        if (boFocus > 0.06) {
          var boTarget = slabPt(BO_PROBES[0][0], BO_PROBES[0][1], view.px, view.py);
          ctx.save();
          ctx.globalAlpha = boFocus * 0.82;
          ctx.setLineDash([4.2, 3.2]);
          ctx.beginPath();
          ctx.moveTo(boX + 2, boY + 8);
          ctx.quadraticCurveTo(96, 174, boTarget.x - 6, boTarget.y + 4);
          ctx.strokeStyle = '#2c3e50';
          ctx.lineWidth = 1.65;
          ctx.stroke();
          drawArrowHead(ctx, 96, 174, boTarget.x - 4, boTarget.y + 3, 5.4, 0.44, '#2c3e50');
          ctx.restore();
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 4: antimicrobial-bo (Zhai & Yeo, ACS Biomater. Sci. Eng. 2023)
     Full-width parametric oblique metallic micro-topography wafer:
       Front (24,162)-(210,162), Back (66,126)-(252,126), bevel y=162..173.
     State A (99.77% Fluidic Shear Optimum): 3x2 sparse tall slim metallic
       tapered pillars (NO toxic red caps!) + exact linear Couette profile
       u(z) = gamma_dot * z (y=132 short, y=100 med, y=66 long crimson arrow
       sweeping across elevated pillar tips) peeling a cohesive EPS-sheathed
       biofilm raft cleanly off the right tips!
     State B (Low-Freq Vibration Optimum): smooth morph to 4x2 dense short
       stout trapezoidal cones + 2 broad low-freq crimson harmonic wave-arcs
       below bevel lifting the EPS biofilm straight UPWARD!
     ======================================================================== */
  function createAntimicrobialBo() {
    var U_SHEAR = [0.12, 0.50, 0.88];
    var U_VIB   = [0.10, 0.367, 0.633, 0.90];
    var ROWS    = [0.75, 0.25]; // back row first, then front row (exact painter order!)

    function waferPt(u, v, shiftX, shiftY) {
      var x = 24 + u * 186 + v * 42 + shiftX;
      var y = 162 - v * 36 + shiftY;
      return { x: x, y: y };
    }

    function drawFrustum(ctx, bx, by, h, rBot, rTop, alpha) {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      var ryB = rBot * 0.42;
      var ryT = rTop * 0.42;
      var ty = by - h;

      // Grounding ambient-occlusion ellipse on wafer deck
      ctx.beginPath();
      ctx.ellipse(bx + 1.5, by + 1.0, rBot * 1.18, ryB * 1.18, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(42, 56, 70, 0.16)';
      ctx.fill();

      // Cylindrical Blinn-Phong metallic steel frustum body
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
      ctx.strokeStyle = 'rgba(36, 52, 68, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Clean specular pearl-steel top cap (NO toxic red coating!)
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

    function drawBiofilmRaft(ctx, cx, cy, tiltRad, scale, alpha) {
      if (alpha <= 0.03) return;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(cx, cy);
      ctx.rotate(tiltRad);
      ctx.scale(scale, scale);

      // Warm archival-stone EPS gel sheath enveloping the 5 cohesive bacterial spheres
      ctx.beginPath();
      ctx.ellipse(0, 0, 30, 14.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(182, 172, 154, 0.36)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 120, 104, 0.56)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      var cells = [
        { x: -16, y:  2.5, r: 6.4, mat: 'pewter' },
        { x:  -5, y: -3.5, r: 7.4, mat: 'pearl'  },
        { x:   7, y:  3.0, r: 6.8, mat: 'pewter' },
        { x:  17, y: -2.0, r: 6.2, mat: 'pearl'  },
        { x:   2, y: -1.5, r: 6.8, mat: 'ivory'  }
      ];
      for (var i = 0; i < cells.length; i++) {
        drawSphereSprite(ctx, cells[i].mat, cells[i].x, cells[i].y, cells[i].r, 1.0);
      }
      ctx.restore();
    }

    return {
      render: function (ctx, t, view, stateMix) {
        // stateMix=0: State A (Shear-Flow 3x2 Tall Slim); stateMix=1: State B (Vibration 4x2 Stout Cones)
        var vib = stateMix;
        var shear = 1 - vib;

        // Calm low-frequency vibration micro-ripple ONLY on hover in State B
        var vibOsc = (vib > 0.2 && view.hoverAmp > 0.02)
          ? Math.sin(t * 1.9) * 1.8 * vib * view.hoverAmp
          : 0;
        var shX = view.px * 3.0 + vibOsc;
        var shY = -view.py * 1.8;

        drawContactShadow(ctx, 138 + shX * 0.5, 173, 108, 9, 0.095);

        // State B: 2 broad low-frequency Stanford Crimson harmonic wave-arcs beneath wafer front bevel
        if (vib > 0.06) {
          ctx.save();
          ctx.globalAlpha = vib;
          var wavePhase = view.hoverAmp * 1.2 * Math.sin(t * 1.9);
          [
            { y: 176.5, amp: 2.2, w: 2.0, col: 'rgba(140, 21, 21, 0.84)' },
            { y: 181.5, amp: 1.6, w: 1.4, col: 'rgba(140, 21, 21, 0.48)' }
          ].forEach(function (wv) {
            ctx.beginPath();
            for (var k = 0; k <= 28; k++) {
              var f = k / 28;
              var wx = 44 + f * 150 + shX;
              var wy = wv.y + Math.sin(f * Math.PI * 2 + wavePhase) * wv.amp;
              if (k === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
            }
            ctx.strokeStyle = wv.col;
            ctx.lineWidth = wv.w;
            ctx.lineCap = 'round';
            ctx.stroke();
          });
          ctx.restore();
        }

        // Parametric Oblique Metallic Wafer (front 24..210 y=162, back 66..252 y=126, bevel y=162..173)
        var fl = waferPt(0, 0, shX, shY);
        var fr = waferPt(1, 0, shX, shY);
        var br = waferPt(1, 1, shX, shY);
        var bl = waferPt(0, 1, shX, shY);
        var bev = 11;

        // Top deck
        var wg = ctx.createLinearGradient(bl.x, bl.y, fr.x, fr.y);
        wg.addColorStop(0.0, '#e2ebf2');
        wg.addColorStop(1.0, '#b7c7d6');
        drawPoly(ctx, [
          { sx: bl.x, sy: bl.y }, { sx: br.x, sy: br.y },
          { sx: fr.x, sy: fr.y }, { sx: fl.x, sy: fl.y }
        ], wg, '#3b4f64', 1.4);

        // Front bevel
        drawPoly(ctx, [
          { sx: fl.x, sy: fl.y }, { sx: fr.x, sy: fr.y },
          { sx: fr.x, sy: fr.y + bev }, { sx: fl.x, sy: fl.y + bev }
        ], '#6c8298', '#2c3e50', 1.4);

        // Right bevel
        drawPoly(ctx, [
          { sx: fr.x, sy: fr.y }, { sx: br.x, sy: br.y },
          { sx: br.x, sy: br.y + bev }, { sx: fr.x, sy: fr.y + bev }
        ], '#485d72', '#2c3e50', 1.4);

        // Linear Couette Shear Profile u(z) = gamma_dot * z behind/across pillars (State A)
        if (shear > 0.06) {
          ctx.save();
          ctx.globalAlpha = shear;
          // Quiet vertical origin hairline & linear velocity envelope
          ctx.save();
          ctx.setLineDash([3.0, 3.0]);
          ctx.beginPath();
          ctx.moveTo(24 + shX, 153 + shY);
          ctx.lineTo(24 + shX, 66 + shY);
          ctx.moveTo(24 + shX, 153 + shY);
          ctx.lineTo(214 + shX, 66 + shY);
          ctx.strokeStyle = 'rgba(59, 79, 100, 0.32)';
          ctx.lineWidth = 1.15;
          ctx.stroke();
          ctx.restore();

          // Lower two laminar slate arrows strictly linear in height z above y=153
          [
            { y: 132, len: 46,  w: 1.65, col: 'rgba(59, 79, 100, 0.56)' },
            { y: 100, len: 112, w: 1.95, col: 'rgba(59, 79, 100, 0.78)' }
          ].forEach(function (ar) {
            var yA = ar.y + shY;
            var x0 = 24 + shX, x1 = x0 + ar.len;
            ctx.beginPath(); ctx.moveTo(x0, yA); ctx.lineTo(x1, yA);
            ctx.strokeStyle = ar.col; ctx.lineWidth = ar.w; ctx.lineCap = 'round'; ctx.stroke();
            drawArrowHead(ctx, x0, yA, x1 + 3, yA, 5.4, 0.44, ar.col);
          });
          ctx.restore();
        }

        // Painter-sorted 3D Truncated-Cone Pillar Array (back row v=0.75, then front row v=0.25)
        for (var rIdx = 0; rIdx < ROWS.length; rIdx++) {
          var vVal = ROWS[rIdx];
          // Draw State A 3x2 sparse tall slim pillars (fading out cleanly during morph)
          if (shear > 0.04) {
            var hA = lerp(58, 34, vib);
            var rBA = lerp(6.4, 8.6, vib);
            var rTA = lerp(4.2, 4.8, vib);
            for (var ui = 0; ui < U_SHEAR.length; ui++) {
              var pA = waferPt(U_SHEAR[ui], vVal, shX, shY);
              drawFrustum(ctx, pA.x, pA.y, hA, rBA, rTA, shear);
            }
          }
          // Draw State B 4x2 dense short stout trapezoidal cones (fading in cleanly during morph)
          if (vib > 0.04) {
            var hB = lerp(44, 28, vib);
            var rBB = lerp(7.4, 9.6, vib);
            var rTB = lerp(4.4, 5.0, vib);
            for (var vi = 0; vi < U_VIB.length; vi++) {
              var pB = waferPt(U_VIB[vi], vVal, shX, shY);
              drawFrustum(ctx, pB.x, pB.y, hB, rBB, rTB, vib);
            }
          }
        }

        // Top fast crimson Couette shear streamline (y=66) sweeping directly across pillar tips + peel curl!
        if (shear > 0.06) {
          ctx.save();
          ctx.globalAlpha = shear;
          var drift = view.hoverAmp * 2.8 * Math.sin(t * 0.95);
          var xS0 = 24 + shX, yS = 66 + shY;
          var xS1 = 216 + shX;
          ctx.beginPath();
          ctx.moveTo(xS0, yS);
          ctx.lineTo(xS1 - 24, yS);
          ctx.quadraticCurveTo(xS1 + 14, yS - 2, xS1 + 42, yS - 24);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 2.7;
          ctx.lineCap = 'round';
          ctx.stroke();
          drawArrowHead(ctx, xS1 + 14, yS - 2, xS1 + 45, yS - 26, 7.2, 0.44, '#8C1515');

          // Two delicate snapping EPS tether threads from right-pillar tips to lifting raft
          var tipBack = waferPt(0.88, 0.75, shX, shY);
          var tipFront = waferPt(0.88, 0.25, shX, shY);
          ctx.save();
          ctx.setLineDash([2.4, 2.4]);
          ctx.strokeStyle = 'rgba(140, 21, 21, 0.45)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(tipBack.x, tipBack.y - 58);
          ctx.quadraticCurveTo(tipBack.x + 6, tipBack.y - 72, 214 + shX + drift, 56 + shY);
          ctx.moveTo(tipFront.x, tipFront.y - 58);
          ctx.quadraticCurveTo(tipFront.x + 14, tipFront.y - 78, 224 + shX + drift, 62 + shY);
          ctx.stroke();
          ctx.restore();

          // Peeling cohesive EPS biofilm raft lifted cleanly off right tips
          drawBiofilmRaft(ctx, 224 + shX + drift, 52 + shY - drift * 0.35, -0.28, 0.94, 1.0);
          ctx.restore();
        }

        // State B: EPS biofilm lifting straight UPWARD above stout cones with crimson vertical chevrons
        if (vib > 0.06) {
          ctx.save();
          ctx.globalAlpha = vib;
          var lift = view.hoverAmp * 2.4 * Math.sin(t * 1.9);
          // Two crimson upward detachment vectors
          [104, 166].forEach(function (ax) {
            var bx = ax + shX;
            ctx.beginPath();
            ctx.moveTo(bx, 114 + shY);
            ctx.lineTo(bx, 93 + shY - lift * 0.5);
            ctx.strokeStyle = '#8C1515';
            ctx.lineWidth = 2.0;
            ctx.lineCap = 'round';
            ctx.stroke();
            drawArrowHead(ctx, bx, 114 + shY, bx, 90 + shY - lift * 0.5, 5.8, 0.44, '#8C1515');
          });
          drawBiofilmRaft(ctx, 136 + shX, 68 + shY - lift, 0.0, 1.0, 1.0);
          ctx.restore();
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 5: biofilm-porous (Zhai & Yeo, JMBBM 2023)
     Shared Top-Quarter Target Growth Band (y: 18..56) bridging:
       LEFT (Unconfined Space, Fig. 7A): 7 fuller overlapping pewter-steel
         globes spreading laterally (+20% total biomass, 0% in Target Band).
       RIGHT (BO-EI 3D Open-Cell Cubic-Strut Metamaterial, Fig. 2 & 7B):
         Explicit 3-face Blinn-Phong shaded isometric 2x2x2 open-cell struts
         squeezing bottom-seeded cells straight UPWARD through wide open
         windows into 4 bold crimson breakthrough domes in the Target Band!
     State A (BO-EI Optimal t=13.5 -> +128% breakthrough) <->
     State B (Choked High-Dbar t=22.0 -> windows pinched, biofilm trapped low).
     ======================================================================== */
  function createBiofilmPorous() {
    var ISO_DX = 16;
    var ISO_DY = -12;

    // Draw an explicit 3-face Blinn-Phong isometric rectangular box (front x0..x1, y0..y1)
    function drawIsoBox(ctx, x0, y0, x1, y1, frontCol, topCol, sideCol, edgeCol) {
      // Top face
      drawPoly(ctx, [
        { sx: x0, sy: y0 },
        { sx: x0 + ISO_DX, sy: y0 + ISO_DY },
        { sx: x1 + ISO_DX, sy: y0 + ISO_DY },
        { sx: x1, sy: y0 }
      ], topCol, edgeCol, 1.05);
      // Right bevel face
      drawPoly(ctx, [
        { sx: x1, sy: y0 },
        { sx: x1 + ISO_DX, sy: y0 + ISO_DY },
        { sx: x1 + ISO_DX, sy: y1 + ISO_DY },
        { sx: x1, sy: y1 }
      ], sideCol, edgeCol, 1.05);
      // Front face
      drawPoly(ctx, [
        { sx: x0, sy: y0 },
        { sx: x1, sy: y0 },
        { sx: x1, sy: y1 },
        { sx: x0, sy: y1 }
      ], frontCol, edgeCol, 1.15);
    }

    return {
      render: function (ctx, t, view, stateMix) {
        // stateMix=0: State A (BO-EI Optimal open pores); stateMix=1: State B (Choked high-Dbar)
        var choke = stateMix;
        var openF = 1 - choke;
        var surge = view.hoverAmp * 2.2 * Math.sin(t * 0.9) * openF;
        var shX = view.px * 2.2;
        var shY = -view.py * 1.4;

        // --- SHARED TOP-QUARTER TARGET GROWTH BAND (y: 18..56, exact top 25% L_obj) ---
        ctx.fillStyle = 'rgba(140, 21, 21, 0.068)';
        ctx.fillRect(16, 18, 256, 38);
        ctx.save();
        ctx.setLineDash([5.2, 3.8]);
        ctx.beginPath();
        ctx.moveTo(16, 56);
        ctx.lineTo(272, 56);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.78)';
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.restore();
        // Crisp target-band end bracket ticks
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.62)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(16, 18); ctx.lineTo(16, 56);
        ctx.moveTo(272, 18); ctx.lineTo(272, 56);
        ctx.stroke();

        // --- LEFT CONTROL: Unconfined Lateral Growth (+20% fuller total volume, 0% in Target Band) ---
        drawContactShadow(ctx, 60, 171, 44, 7, 0.09);
        // Minimal metallic floor plate
        drawPoly(ctx, [
          { sx: 18, sy: 164 }, { sx: 102, sy: 164 },
          { sx: 102, sy: 170 }, { sx: 18, sy: 170 }
        ], '#8ca1b5', '#3b4f64', 1.25);

        // Quiet outward horizontal lateral-spread chevrons on unconfined flanks
        ctx.strokeStyle = 'rgba(72, 92, 112, 0.56)';
        ctx.lineWidth = 1.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(30, 126); ctx.lineTo(20, 126);
        ctx.moveTo(90, 126); ctx.lineTo(100, 126);
        ctx.stroke();
        drawArrowHead(ctx, 30, 126, 18, 126, 4.6, 0.45, 'rgba(72, 92, 112, 0.64)');
        drawArrowHead(ctx, 90, 126, 102, 126, 4.6, 0.45, 'rgba(72, 92, 112, 0.64)');

        // 7 generous overlapping pewter/pearl globes spreading broadly along floor (stalling far below y=56!)
        var unconf = [
          { x: 30, y: 156, r: 8.6, mat: 'steel'  },
          { x: 90, y: 156, r: 8.6, mat: 'steel'  },
          { x: 48, y: 155, r: 9.6, mat: 'pewter' },
          { x: 72, y: 155, r: 9.6, mat: 'pewter' },
          { x: 40, y: 141, r: 8.4, mat: 'pearl'  },
          { x: 78, y: 141, r: 8.4, mat: 'pearl'  },
          { x: 60, y: 136, r: 9.2, mat: 'pewter' }
        ];
        for (var ui = 0; ui < unconf.length; ui++) {
          drawSphereSprite(ctx, unconf[ui].mat, unconf[ui].x, unconf[ui].y, unconf[ui].r, 1.0);
        }

        // --- RIGHT HERO: Explicit 3-Face Blinn-Phong 3D Open-Cell 2x2x2 Porous Metamaterial ---
        var X0 = 126 + shX, X1 = 248 + shX; // 122 vu front span (+16 iso -> 264)
        var Y0 = 78 + shY,  Y1 = 166 + shY; // 88 vu front height (-12 iso -> 66)
        var tBeam = lerp(13.5, 22.0, choke); // wide open windows -> pinched slits!
        var midX = 0.5 * (X0 + X1);
        var midY = 0.5 * (Y0 + Y1);
        var colX = [X0, midX - tBeam * 0.5, X1 - tBeam];
        var rowY = [Y0, midY - tBeam * 0.5, Y1 - tBeam];
        var bayL = 0.5 * (colX[0] + tBeam + colX[1]);
        var bayR = 0.5 * (colX[1] + tBeam + colX[2]);

        drawContactShadow(ctx, 195 + shX, 171, 68, 8.5, 0.10);

        // Layer 1: Recessed darker back piers inside the open windows (authentic 3D depth!)
        for (var bi = 0; bi < 3; bi++) {
          var bx0 = colX[bi] + ISO_DX * 0.85;
          drawPoly(ctx, [
            { sx: bx0, sy: Y0 + ISO_DY * 0.85 },
            { sx: bx0 + tBeam * 0.85, sy: Y0 + ISO_DY * 0.85 },
            { sx: bx0 + tBeam * 0.85, sy: Y1 + ISO_DY * 0.85 },
            { sx: bx0, sy: Y1 + ISO_DY * 0.85 }
          ], '#586e84', 'rgba(36, 52, 68, 0.42)', 0.9);
        }

        // Layer 2: Interior biofilm ascending vertically inside the 2 open pore chimneys!
        // In State A: slender vertical plum->crimson plumes rising cleanly into Target Band.
        // In State B (choked): biofilm compresses low into pewter trapped near floor.
        var interiorNodes = [
          // Left vertical pore chimney
          { x: bayL + 5, y: lerp(150, 155, choke), r: 6.2, mat: 'pewter' },
          { x: bayL + 6, y: lerp(124, 145, choke) - surge * 0.4, r: lerp(6.0, 5.2, choke), mat: choke > 0.5 ? 'pewter' : 'plum' },
          { x: bayL + 6, y: lerp(96,  132, choke) - surge * 0.7, r: lerp(6.2, 4.6, choke), mat: choke > 0.5 ? 'pewter' : 'cardinal' },
          // Right vertical pore chimney
          { x: bayR + 5, y: lerp(150, 155, choke), r: 6.2, mat: 'pewter' },
          { x: bayR + 6, y: lerp(122, 144, choke) - surge * 0.4, r: lerp(6.0, 5.2, choke), mat: choke > 0.5 ? 'pewter' : 'plum' },
          { x: bayR + 6, y: lerp(94,  130, choke) - surge * 0.7, r: lerp(6.2, 4.6, choke), mat: choke > 0.5 ? 'pewter' : 'cardinal' }
        ];
        for (var ii = 0; ii < interiorNodes.length; ii++) {
          var nd = interiorNodes[ii];
          drawSphereSprite(ctx, nd.mat, nd.x, nd.y, nd.r, 1.0);
        }

        // Layer 3: Foreground 3-face Blinn-Phong machined metallic cubic-strut frame
        var fCol = '#7c92a8', tCol = '#dce5ee', sCol = '#475d73', eCol = 'rgba(36, 52, 68, 0.72)';
        // Bottom, middle, and top horizontal rails + 3 vertical piers (ordered bottom-to-top for clean iso overlaps)
        drawIsoBox(ctx, X0, rowY[2], X1, rowY[2] + tBeam, fCol, tCol, sCol, eCol);
        for (var pi = 0; pi < 3; pi++) {
          drawIsoBox(ctx, colX[pi], rowY[1] + tBeam, colX[pi] + tBeam, rowY[2], fCol, tCol, sCol, eCol);
        }
        drawIsoBox(ctx, X0, rowY[1], X1, rowY[1] + tBeam, fCol, tCol, sCol, eCol);
        for (var pi2 = 0; pi2 < 3; pi2++) {
          drawIsoBox(ctx, colX[pi2], rowY[0] + tBeam, colX[pi2] + tBeam, rowY[1], fCol, tCol, sCol, eCol);
        }
        drawIsoBox(ctx, X0, rowY[0], X1, rowY[0] + tBeam, fCol, tCol, sCol, eCol);

        // Layer 4: Upward Stanford Crimson confinement-transport arrows + Target-Zone Breakthrough Crown!
        if (openF > 0.08) {
          ctx.save();
          ctx.globalAlpha = openF;
          [bayL + 8, bayR + 8].forEach(function (ax) {
            var yStart = 76 + shY;
            var yEnd = 52 + shY - surge * 0.8;
            // Parchment halo
            ctx.beginPath(); ctx.moveTo(ax, yStart); ctx.lineTo(ax, yEnd);
            ctx.strokeStyle = 'rgba(245, 240, 228, 0.85)';
            ctx.lineWidth = 4.2; ctx.lineCap = 'round'; ctx.stroke();
            // Crimson arrow
            ctx.beginPath(); ctx.moveTo(ax, yStart); ctx.lineTo(ax, yEnd);
            ctx.strokeStyle = '#8C1515';
            ctx.lineWidth = 2.2; ctx.stroke();
            drawArrowHead(ctx, ax, yStart, ax, yEnd - 3, 6.2, 0.45, '#8C1515');
          });

          // 4 bold glossy Stanford Crimson breakthrough domes erupting cleanly into Top-Quarter Target Band!
          var crown = [
            { x: bayL + 8,  y: 44 + shY - surge,       r: 8.6 },
            { x: bayR + 8,  y: 45 + shY - surge * 0.9, r: 8.4 },
            { x: bayL + 22, y: 31 + shY - surge * 1.1, r: 9.4 },
            { x: bayR - 10, y: 34 + shY - surge,       r: 8.2 }
          ];
          for (var ci = 0; ci < crown.length; ci++) {
            var cd = crown[ci];
            drawSphereSprite(ctx, 'cardinal', cd.x, lerp(cd.y, 70, choke), cd.r * lerp(1.0, 0.55, choke), 1.0);
          }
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
     Still plates at rest (0 fps); single-card 120ms mouse hover awakening;
     universal 2-state A<->B click/tap/keyboard toggle; pointer-tap blur().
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
      this.view = {
        px: 0, py: 0,
        tgtPx: 0, tgtPy: 0,
        hoverAmp: 0
      };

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
      if (this.hoverTimer) {
        clearTimeout(this.hoverTimer);
        this.hoverTimer = null;
      }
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

      stage.addEventListener('pointerleave', function () {
        self.clearHover();
      });

      stage.addEventListener('pointerdown', function () {
        self.lastInputWasPointer = true;
      });

      stage.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          self.lastInputWasPointer = false;
        }
      });

      stage.addEventListener('click', function () {
        self.toggleState();
        if (self.lastInputWasPointer) {
          self.lastInputWasPointer = false;
          if (document.activeElement === stage && typeof stage.blur === 'function') {
            stage.blur();
          }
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

      if (this.view.hoverAmp > 0.004) {
        this.simTime += dt;
      } else {
        this.simTime = 0;
      }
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

    // Pause active hover dimming whenever Ask AI drawer opens
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('.paper-ask-ai-btn')) {
        instances.forEach(function (inst) { inst.clearHover(); });
      }
    });

    function tick(now) {
      rafId = null;
      if (document.hidden || isAskAiOpen()) {
        lastNow = 0;
        return;
      }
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

      if (anyMore) {
        rafId = requestAnimationFrame(tick);
      } else {
        lastNow = 0;
      }
    }

    function ensureLoop() {
      if (rafId || document.hidden || isAskAiOpen()) return;
      var anyNeed = false;
      for (var k = 0; k < instances.length; k++) {
        if (instances[k].visible && instances[k].needsStep()) { anyNeed = true; break; }
      }
      if (anyNeed) {
        lastNow = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    // Synchronous initial paint of all 5 still canonical plates (0 fps at rest!)
    instances.forEach(function (inst) { inst.draw(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPaperSchematics);
  } else {
    initPaperSchematics();
  }
})();

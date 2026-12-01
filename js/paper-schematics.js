/* ==========================================================================
   Front-Page Selected Publications: Unified HiDPI 3D Canvas2D Engine (v4)
   Zero dependencies | Zero in-canvas text | Transparent over #f5f0e4 parchment
   All 5 flagship scenes registered declaratively in SCENE_REGISTRY.
   v4 Rebuild: Sculptural 3D APL Materials landscape+BCC crystal, flipped BO
   optimal 3D antimicrobial wafer, and 3D porous metamaterial simulation cube.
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
    rose:     ['#f8dde0', '#d88b96', '#b05362', '#7c2e3c', '#521b26'],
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

  function drawRimmedSphere(ctx, matName, x, y, r, alpha, rimCol, rimW) {
    if (r <= 0.2 || (alpha !== undefined && alpha <= 0.01)) return;
    if (rimCol) {
      ctx.save();
      if (alpha !== undefined && alpha < 0.999) ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.beginPath();
      ctx.arc(x, y, r + (rimW || 0.7) * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = rimW || 0.75;
      ctx.stroke();
      ctx.restore();
    }
    drawSphereSprite(ctx, matName, x, y, r, alpha);
  }

  function drawShadedRod(ctx, p0, p1, width, color, sheenColor) {
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (sheenColor && width >= 1.35) {
      ctx.beginPath();
      ctx.moveTo(p0.sx - 0.35, p0.sy - 0.50);
      ctx.lineTo(p1.sx - 0.35, p1.sy - 0.50);
      ctx.strokeStyle = sheenColor;
      ctx.lineWidth = Math.max(0.50, width * 0.28);
      ctx.stroke();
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
     v7 Polish (Live-Pixel Red Team Convergence):
     - Left Hero: Enlarged translucent 3D DDD crystal simulation cube
       (scale=43.5, yaw=-0.42, pitch=0.30). 16 internal Frank's-rule nodes
       + 13 exits across ALL 6 cube faces (+/-x,+/-y,+/-z): 29 richer
       steel-slate curved forest links + 8 strictly acyclic open crisscrossing
       crimson bowed links (perfect matching -> ZERO closed red loop/pretzel!).
     - Right Lower: Clipped 4-decade semi-log plot (zero axis bleed, no origin
       tick nub) with 18-bin unified stepped histogram evaluated at exponential
       bin centroid, dashed single-exp baseline, and 2.45 vu crimson curve.
     - Right Upper-Right: Exact 66x58 vu spherical stereographic standard
       triangle [001]-[011]-[111] with 15 crisp orientation dots (7 interior!)
       + 1 highlighted crimson active orientation dot.
     ======================================================================== */
  function createDislocationLinks() {
    var B = 1.0;

    // 16 well-staggered internal Frank's-rule junctions across all 8 octants (ZERO junction spheres!)
    var N = [
      [-0.58,  0.58, -0.48], // 0  top-left-back
      [ 0.08,  0.64, -0.56], // 1  top-mid-back
      [ 0.62,  0.48, -0.44], // 2  top-right-back
      [-0.70, -0.52, -0.26], // 3  bot-left-back
      [ 0.14, -0.56, -0.48], // 4  bot-mid-back
      [ 0.64, -0.34, -0.46], // 5  bot-right-back
      [-0.68,  0.14,  0.12], // 6  far-left-mid
      [-0.08,  0.14, -0.14], // 7  core-upper
      [ 0.48,  0.10,  0.04], // 8  mid-right
      [ 0.22, -0.14,  0.12], // 9  core-lower-right
      [-0.58,  0.54,  0.50], // 10 top-left-front
      [-0.04,  0.62,  0.54], // 11 top-mid-front
      [ 0.56,  0.44,  0.46], // 12 top-right-front
      [-0.56, -0.44,  0.54], // 13 bot-left-front
      [ 0.04, -0.52,  0.56], // 14 bot-mid-front
      [ 0.58, -0.50,  0.54]  // 15 bot-right-front
    ];

    // 13 face-flush boundary exits spanning ALL 6 cube faces (+/-x, +/-y, +/-z)
    var F = [
      [-0.62,  0.97, -0.44], // 0  +y top-back-left
      [ 0.97,  0.56, -0.44], // 1  +x right-top-back
      [ 0.97, -0.38, -0.46], // 2  +x right-bot-back
      [-0.97,  0.22,  0.22], // 3  -x left-mid
      [-0.97, -0.48,  0.52], // 4  -x left-bot-front
      [-0.62,  0.97,  0.48], // 5  +y top-front-left
      [ 0.60,  0.97,  0.44], // 6  +y top-front-right
      [ 0.56, -0.97,  0.48], // 7  -y bot-front-right
      [ 0.16, -0.97, -0.48], // 8  -y bot-back-mid
      [-0.58, -0.48, -0.97], // 9  -z back-bot-left
      [ 0.18,  0.58, -0.97], // 10 -z back-top-mid
      [-0.14,  0.56,  0.97], // 11 +z front-top-mid
      [ 0.16, -0.50,  0.97]  // 12 +z front-bot-mid
    ];

    // 29 curved steel-slate inactive forest links (16 volume-spanning internal + 13 all-6-face exits)
    var INACT = [
      { a: N[0],  b: N[1],  bow: [-0.02,  0.07, -0.05] },
      { a: N[1],  b: N[2],  bow: [ 0.03,  0.06, -0.05] },
      { a: N[0],  b: N[6],  bow: [-0.07, -0.03,  0.05] },
      { a: N[6],  b: N[13], bow: [-0.06,  0.03,  0.06] },
      { a: N[3],  b: N[4],  bow: [ 0.00, -0.08, -0.05] },
      { a: N[4],  b: N[5],  bow: [ 0.04, -0.06, -0.05] },
      { a: N[2],  b: N[8],  bow: [ 0.07,  0.03, -0.04] },
      { a: N[5],  b: N[8],  bow: [ 0.06, -0.04,  0.04] },
      { a: N[7],  b: N[1],  bow: [-0.06,  0.05, -0.04] },
      { a: N[7],  b: N[11], bow: [ 0.05,  0.05,  0.06] },
      { a: N[7],  b: N[9],  bow: [-0.06, -0.03,  0.05] },
      { a: N[9],  b: N[4],  bow: [ 0.06, -0.05, -0.05] },
      { a: N[9],  b: N[15], bow: [ 0.06, -0.05,  0.06] },
      { a: N[10], b: N[11], bow: [-0.02,  0.07,  0.05] },
      { a: N[12], b: N[15], bow: [ 0.07,  0.00,  0.05] },
      { a: N[13], b: N[14], bow: [-0.02, -0.07,  0.05] },
      { a: N[0],  b: F[0],  bow: [-0.04,  0.02, -0.05] },
      { a: N[2],  b: F[1],  bow: [ 0.03,  0.05, -0.04] },
      { a: N[5],  b: F[2],  bow: [ 0.03, -0.05, -0.04] },
      { a: N[6],  b: F[3],  bow: [-0.02,  0.05,  0.04] },
      { a: N[13], b: F[4],  bow: [-0.03, -0.05,  0.04] },
      { a: N[10], b: F[5],  bow: [-0.05,  0.02,  0.04] },
      { a: N[12], b: F[6],  bow: [ 0.05,  0.02,  0.04] },
      { a: N[15], b: F[7],  bow: [ 0.05, -0.02,  0.04] },
      { a: N[4],  b: F[8],  bow: [ 0.04, -0.02, -0.04] },
      { a: N[3],  b: F[9],  bow: [-0.05, -0.04, -0.03] },
      { a: N[1],  b: F[10], bow: [ 0.04,  0.04, -0.03] },
      { a: N[11], b: F[11], bow: [-0.04,  0.04,  0.03] },
      { a: N[14], b: F[12], bow: [ 0.04, -0.04,  0.03] }
    ];

    // 8 strictly acyclic open crisscrossing crimson bowed links (perfect matching on N[0..15] -> ZERO red cycles!)
    var ACT = [
      { a: N[10], b: N[12], bow: [ 0.00,  0.26,  0.14], ph: 0.2 }, // Upper-front sweeping arch
      { a: N[6],  b: N[14], bow: [-0.22, -0.12,  0.16], ph: 1.0 }, // Left-mid to bot-center-front oblique
      { a: N[11], b: N[15], bow: [ 0.18,  0.08,  0.18], ph: 1.9 }, // Upper-mid-front to bot-right-front cross
      { a: N[13], b: N[8],  bow: [-0.08, -0.22,  0.16], ph: 2.8 }, // Bot-left-front to mid-right sweep
      { a: N[0],  b: N[2],  bow: [ 0.02,  0.26, -0.16], ph: 3.7 }, // Upper-back long parallax arch
      { a: N[7],  b: N[5],  bow: [ 0.16,  0.14, -0.16], ph: 4.5 }, // Core to bot-right-back diagonal
      { a: N[1],  b: N[4],  bow: [-0.24,  0.04, -0.16], ph: 5.3 }, // Top-back to bot-back vertical bow
      { a: N[3],  b: N[9],  bow: [-0.12,  0.22, -0.10], ph: 6.0 }  // Bot-left-back to core-lower medium bow
    ];

    // Deterministic empirical Poisson histogram scatter across 18 clean stepped bins
    var HIST_JITTER = [0.00, -0.7, 1.1, -0.9, 1.3, -1.2, 1.5, -1.3, 1.7, -2.0, 2.2, -1.9, 2.1, -2.2, 1.9, -1.8, 2.2, -1.6];

    // Exact spherical stereographic projection for FCC standard triangle [001]-[011]-[111]
    // X(h,k,l) = h/(1+l), Y(h,k,l) = k/(1+l) for unit vector (0 <= k <= h <= l)
    var IPF_X0 = 207.0, IPF_Y0 = 78.8, IPF_SC = 159.34;
    function ipfPt(h, k, l) {
      var m = Math.hypot(h, k, l) || 1;
      var uh = h / m, uk = k / m, ul = l / m;
      var X = uh / (1 + ul);
      var Y = uk / (1 + ul);
      return { x: IPF_X0 + IPF_SC * X, y: IPF_Y0 - IPF_SC * Y };
    }
    var IPF_001 = ipfPt(0, 0, 1); // (207.0, 78.8)
    var IPF_011 = ipfPt(1, 0, 1); // (273.0, 78.8)
    var IPF_111 = ipfPt(1, 1, 1); // (265.3, 20.5)
    var IPF_ARC = [];
    for (var ai = 0; ai <= 16; ai++) {
      IPF_ARC.push(ipfPt(1, ai / 16, 1));
    }

    // 15 well-spaced orientation dots (3 corners + 5 symmetry-edge anchors + 7 interior orientations!)
    var IPF_DOTS = [
      ipfPt(0, 0, 1), ipfPt(1, 0, 1), ipfPt(1, 1, 1),
      ipfPt(1, 0, 3), ipfPt(2, 0, 3),
      ipfPt(1, 1, 3), ipfPt(2, 2, 3),
      ipfPt(3, 1, 3),
      ipfPt(3, 1, 8), ipfPt(5, 1, 9), ipfPt(7, 1, 8),
      ipfPt(3, 2, 6), ipfPt(4, 3, 6), ipfPt(7, 4, 8), ipfPt(6, 5, 7)
    ];
    var IPF_ACTIVE = ipfPt(5, 2, 7); // Open lower-central interior active loading axis

    function evalCurve(link, f, bowScale) {
      var s = Math.sin(Math.PI * f) * bowScale;
      return [
        lerp(link.a[0], link.b[0], f) + link.bow[0] * s,
        lerp(link.a[1], link.b[1], f) + link.bow[1] * s,
        lerp(link.a[2], link.b[2], f) + link.bow[2] * s
      ];
    }

    return {
      render: function (ctx, t, view, stateMix) {
        var m = smoothstep(stateMix);
        var breath = view.hoverAmp * 0.08 * Math.sin(t * 0.90);
        var tau = clamp((1 - m) + breath * (1 - m), 0, 1);

        var sway = view.hoverAmp * 0.025 * Math.sin(t * 0.72);
        var yaw = -0.42 + view.px * 0.075 + sway;
        var pitch = 0.30 - view.py * 0.048;
        var cam = makeCamera(77, 99, 43.5, 13.0, yaw, pitch);

        // --- ZONE A (LEFT HERO): 3D TRANSLUCENT DDD CRYSTAL SIMULATION CUBE (ZERO ARROWS, ZERO NODE BALLS) ---
        drawContactShadow(ctx, 76, 165, 42, 7.0, 0.075);

        // Cube vertices
        var c000 = project3D(-B, -B, -B, cam), c100 = project3D( B, -B, -B, cam);
        var c110 = project3D( B,  B, -B, cam), c010 = project3D(-B,  B, -B, cam);
        var c001 = project3D(-B, -B,  B, cam), c101 = project3D( B, -B,  B, cam);
        var c111 = project3D( B,  B,  B, cam), c011 = project3D(-B,  B,  B, cam);

        // Whisper back-face translucent crystal fills
        drawPoly(ctx, [c000, c010, c011, c001], 'rgba(206, 216, 228, 0.20)', null, 0); // x = -1
        drawPoly(ctx, [c000, c100, c110, c010], 'rgba(218, 226, 236, 0.16)', null, 0); // z = -1
        drawPoly(ctx, [c000, c100, c101, c001], 'rgba(182, 196, 212, 0.18)', null, 0); // y = -1

        // 3 faint dashed back edges from hidden corner (-1, -1, -1)
        ctx.save();
        ctx.setLineDash([3.0, 2.8]);
        ctx.strokeStyle = 'rgba(110, 128, 146, 0.42)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(c000.sx, c000.sy); ctx.lineTo(c100.sx, c100.sy);
        ctx.moveTo(c000.sx, c000.sy); ctx.lineTo(c010.sx, c010.sy);
        ctx.moveTo(c000.sx, c000.sy); ctx.lineTo(c001.sx, c001.sy);
        ctx.stroke();
        ctx.restore();

        // Globally Painter-sorted 3D dislocation chunks (19 inactive x 4 chunks + 6 active x 9 chunks)
        var chunks = [];
        for (var ii = 0; ii < INACT.length; ii++) {
          var il = INACT[ii];
          var nIn = 4;
          for (var ic = 0; ic < nIn; ic++) {
            var f0 = Math.max(0, ic / nIn - 0.012);
            var f1 = Math.min(1, (ic + 1) / nIn + 0.012);
            var q0 = evalCurve(il, f0, 1.0);
            var q1 = evalCurve(il, f1, 1.0);
            var p0 = project3D(q0[0], q0[1], q0[2], cam);
            var p1 = project3D(q1[0], q1[1], q1[2], cam);
            chunks.push({ act: false, p0: p0, p1: p1, zc: 0.5 * (p0.zc + p1.zc) });
          }
        }
        for (var ai2 = 0; ai2 < ACT.length; ai2++) {
          var al = ACT[ai2];
          var localBreath = 1 + 0.07 * view.hoverAmp * Math.sin(t * 1.0 + al.ph);
          // Smooth relaxation in State B preserves gentle 0.18 organic equilibrium curvature
          var bScale = lerp(0.18, 1.0 * localBreath, tau);
          var nAc = 9;
          for (var ac = 0; ac < nAc; ac++) {
            var g0 = Math.max(0, ac / nAc - 0.012);
            var g1 = Math.min(1, (ac + 1) / nAc + 0.012);
            var qa = evalCurve(al, g0, bScale);
            var qb = evalCurve(al, g1, bScale);
            var pa = project3D(qa[0], qa[1], qa[2], cam);
            var pb = project3D(qb[0], qb[1], qb[2], cam);
            chunks.push({ act: true, p0: pa, p1: pb, zc: 0.5 * (pa.zc + pb.zc) });
          }
        }
        chunks.sort(function (u, v) { return u.zc - v.zc; });

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (var ci = 0; ci < chunks.length; ci++) {
          var ch = chunks[ci];
          var df = clamp((ch.zc + 1.45) / 2.90, 0, 1);
          var midP = 0.5 * (ch.p0.p + ch.p1.p);
          if (!ch.act) {
            var iw = lerp(1.15, 1.62, df) * midP;
            var iCol = rgbStr(mixRGB([112, 132, 152], [44, 62, 82], df), lerp(0.50, 0.88, df));
            ctx.beginPath();
            ctx.moveTo(ch.p0.sx, ch.p0.sy);
            ctx.lineTo(ch.p1.sx, ch.p1.sy);
            ctx.strokeStyle = iCol;
            ctx.lineWidth = iw;
            ctx.stroke();
          } else {
            var aw = lerp(lerp(1.18, 1.65, df), lerp(1.85, 2.35, df), tau) * midP;
            var sRGB = mixRGB([112, 132, 152], [44, 62, 82], df);
            var cRGB = mixRGB([164, 58, 66], [140, 21, 21], df);
            var aCol = rgbStr(mixRGB(sRGB, cRGB, tau), lerp(lerp(0.50, 0.88, df), lerp(0.76, 1.0, df), tau));
            ctx.beginPath();
            ctx.moveTo(ch.p0.sx, ch.p0.sy);
            ctx.lineTo(ch.p1.sx, ch.p1.sy);
            ctx.strokeStyle = aCol;
            ctx.lineWidth = aw;
            ctx.stroke();
            if (tau > 0.18 && df > 0.40) {
              ctx.beginPath();
              ctx.moveTo(ch.p0.sx - 0.25, ch.p0.sy - 0.45);
              ctx.lineTo(ch.p1.sx - 0.25, ch.p1.sy - 0.45);
              ctx.strokeStyle = 'rgba(252, 216, 220, ' + (0.48 * tau * df).toFixed(3) + ')';
              ctx.lineWidth = Math.max(0.55, aw * 0.26);
              ctx.stroke();
            }
          }
        }

        // Subtle crystal top sheen + razor-thin front wireframe edges (thinner than active dislocations!)
        drawPoly(ctx, [c010, c110, c111, c011], 'rgba(246, 250, 254, 0.08)', null, 0);
        ctx.strokeStyle = 'rgba(92, 110, 128, 0.78)';
        ctx.lineWidth = 1.08;
        ctx.beginPath();
        ctx.moveTo(c010.sx, c010.sy); ctx.lineTo(c110.sx, c110.sy); ctx.lineTo(c100.sx, c100.sy);
        ctx.lineTo(c101.sx, c101.sy); ctx.lineTo(c001.sx, c001.sy); ctx.lineTo(c011.sx, c011.sy);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(92, 110, 128, 0.56)';
        ctx.lineWidth = 0.98;
        ctx.beginPath();
        ctx.moveTo(c111.sx, c111.sy); ctx.lineTo(c011.sx, c011.sy);
        ctx.moveTo(c111.sx, c111.sy); ctx.lineTo(c110.sx, c110.sy);
        ctx.moveTo(c111.sx, c111.sy); ctx.lineTo(c101.sx, c101.sy);
        ctx.stroke();

        // --- ZONE B (RIGHT LOWER): CLIPPED 4-DECADE SEMI-LOG 18-BIN HISTOGRAM + DOUBLE-EXPONENTIAL LAW ---
        var ox = 156, oy = 162, yTop = 40, ySpan = 122;
        var xSpan = 112, axW = xSpan + 4; // symmetrical 4 vu axis overhang at top and right
        var LN10 = Math.LN10;
        var LAM1 = 16.5, LAM2 = 5.9, W2 = 0.145 * tau;
        var U_SGL_END = (4.0 * LN10) / LAM1; // 0.5582 -> x = 218.5

        function mapY(pVal) {
          if (pVal <= 1e-4) return oy;
          var log10P = Math.log(pVal) / LN10;
          return yTop + clamp(-log10P / 4.0, 0, 1) * ySpan;
        }
        function pAct(u) {
          return (1 - W2) * Math.exp(-LAM1 * u) + W2 * Math.exp(-LAM2 * u);
        }

        // Clip interior curves, histogram, and dashed baseline strictly inside axes (zero below-axis bleed!)
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, yTop - 4, xSpan + 2, oy - (yTop - 4));
        ctx.clip();

        // 18-bin unified closed stepped histogram evaluated at exact exponential-bin centroid (bi + 0.28)/nBins
        var nBins = 18;
        var binW = xSpan / nBins;
        var stepPts = [];
        for (var bi = 0; bi < nBins; bi++) {
          var uEval = (bi + 0.28) / nBins;
          var x0 = ox + bi * binW;
          var x1 = x0 + binW;
          var pVal = pAct(uEval);
          var yB = mapY(pVal);
          if (yB < oy - 0.5) {
            yB = clamp(yB + HIST_JITTER[bi] * (0.35 + 0.65 * uEval), yTop, oy);
          } else {
            yB = oy;
          }
          stepPts.push({ x0: x0, x1: x1, y: yB });
        }
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        for (var sb = 0; sb < nBins; sb++) {
          ctx.lineTo(stepPts[sb].x0, stepPts[sb].y);
          ctx.lineTo(stepPts[sb].x1, stepPts[sb].y);
        }
        ctx.lineTo(ox + xSpan, oy);
        ctx.closePath();
        ctx.fillStyle = 'rgba(82, 108, 134, 0.24)';
        ctx.fill();

        // Crisp stepped top skyline only — breaks cleanly at single-exp cutoff in State B (zero x-axis overdraw!)
        ctx.beginPath();
        var started = false;
        for (var st = 0; st < nBins; st++) {
          if (stepPts[st].y < oy - 0.5) {
            if (!started) {
              ctx.moveTo(stepPts[st].x0, stepPts[st].y);
              started = true;
            } else {
              ctx.lineTo(stepPts[st].x0, stepPts[st].y);
            }
            ctx.lineTo(stepPts[st].x1, stepPts[st].y);
          } else if (started) {
            ctx.lineTo(stepPts[st].x0, oy);
            break;
          }
        }
        ctx.strokeStyle = 'rgba(68, 92, 116, 0.78)';
        ctx.lineWidth = 1.15;
        ctx.lineJoin = 'miter';
        ctx.stroke();

        // Sample double-exponential & single-exponential curves
        var nSteps = 44;
        var dblPts = [];
        var sglPts = [];
        for (var si = 0; si <= nSteps; si++) {
          var u = si / nSteps;
          var xp = ox + u * xSpan;
          dblPts.push({ x: xp, y: mapY(pAct(u)) });
          sglPts.push({ x: xp, y: mapY(Math.exp(-LAM1 * u)) });
        }

        // Airy crimson separation wedge between active double-exp & inactive single-exp baseline
        if (tau > 0.05) {
          ctx.beginPath();
          ctx.moveTo(dblPts[0].x, dblPts[0].y);
          for (var w1 = 1; w1 <= nSteps; w1++) ctx.lineTo(dblPts[w1].x, dblPts[w1].y);
          for (var w2 = nSteps; w2 >= 0; w2--) ctx.lineTo(sglPts[w2].x, sglPts[w2].y);
          ctx.closePath();
          ctx.fillStyle = 'rgba(140, 21, 21, ' + (0.14 * tau).toFixed(3) + ')';
          ctx.fill();
        }

        // Steep dashed single-exponential inactive baseline (strictly clipped above y = 162!)
        ctx.save();
        ctx.setLineDash([4.6, 3.0]);
        ctx.beginPath();
        ctx.moveTo(ox, yTop);
        ctx.lineTo(ox + U_SGL_END * xSpan, oy);
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1.90;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();

        // Sleek smooth Stanford Crimson active double-exponential curve (preserves discrete steps underneath!)
        if (tau > 0.04) {
          ctx.save();
          ctx.globalAlpha = smoothstep(tau * 1.4);
          ctx.beginPath();
          ctx.moveTo(dblPts[0].x, dblPts[0].y);
          for (var di = 1; di <= nSteps; di++) ctx.lineTo(dblPts[di].x, dblPts[di].y);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 2.45;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore(); // end interior plot clip

        // Plain crisp L-axes stroked AFTER clipped interior + 4 outward decade y-ticks (d=1..4, zero origin nub!) + 4 x-ticks
        ctx.strokeStyle = '#3e4a56';
        ctx.lineWidth = 1.40;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, yTop - 4);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox + axW, oy);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(62, 74, 86, 0.72)';
        ctx.lineWidth = 1.10;
        for (var d = 1; d <= 4; d++) {
          var yTk = oy - d * (ySpan / 4);
          ctx.beginPath();
          ctx.moveTo(ox - 3.2, yTk);
          ctx.lineTo(ox, yTk);
          ctx.stroke();
        }
        for (var xt = 1; xt <= 4; xt++) {
          var xTk = ox + xt * (xSpan / 4);
          ctx.beginPath();
          ctx.moveTo(xTk, oy);
          ctx.lineTo(xTk, oy + 3.0);
          ctx.stroke();
        }

        // --- ZONE C (UPPER-RIGHT NEGATIVE SPACE): EXACT [001]-[011]-[111] STEREOGRAPHIC TRIANGLE ---
        function traceIpfPath() {
          ctx.beginPath();
          ctx.moveTo(IPF_001.x, IPF_001.y);
          ctx.lineTo(IPF_011.x, IPF_011.y);
          for (var k = 1; k < IPF_ARC.length; k++) ctx.lineTo(IPF_ARC[k].x, IPF_ARC[k].y);
          ctx.closePath();
        }

        ctx.save();
        traceIpfPath();
        ctx.fillStyle = 'rgba(255, 253, 248, 0.36)';
        ctx.fill();
        ctx.clip();

        // Whispered editorial corner washes (muted crimson [001], steel-blue [111], desaturated sage-slate [011])
        [
          { pt: IPF_001, r: 30, col: 'rgba(140, 21, 21, ' + (0.04 + 0.10 * tau).toFixed(3) + ')' },
          { pt: IPF_111, r: 32, col: 'rgba(82, 108, 134, 0.15)' },
          { pt: IPF_011, r: 28, col: 'rgba(91, 122, 108, 0.12)' }
        ].forEach(function (w) {
          var rg = ctx.createRadialGradient(w.pt.x, w.pt.y, 1, w.pt.x, w.pt.y, w.r);
          rg.addColorStop(0, w.col);
          rg.addColorStop(1, 'rgba(245, 240, 228, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(w.pt.x, w.pt.y, w.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();

        // Crisp stereographic triangle boundary with authentic outward-curved [011]-[111] arc
        traceIpfPath();
        ctx.strokeStyle = '#485868';
        ctx.lineWidth = 1.35;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // 15 crisp unstroked crystal orientation dots (7 interior + 5 edge + 3 corners, r = 1.65 vu)
        ctx.fillStyle = '#566d84';
        for (var id = 0; id < IPF_DOTS.length; id++) {
          ctx.beginPath();
          ctx.arc(IPF_DOTS[id].x, IPF_DOTS[id].y, 1.65, 0, Math.PI * 2);
          ctx.fill();
        }

        // Highlighted active crystal loading orientation dot (crimson + spaced halo in State A -> hollow slate in State B)
        if (tau > 0.06) {
          ctx.beginPath();
          ctx.arc(IPF_ACTIVE.x, IPF_ACTIVE.y, 5.4 + 0.65 * breath, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(140, 21, 21, ' + (0.48 * tau).toFixed(3) + ')';
          ctx.lineWidth = 1.15;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(IPF_ACTIVE.x, IPF_ACTIVE.y, 2.95, 0, Math.PI * 2);
        if (tau > 0.35) {
          ctx.fillStyle = rgbStr(mixRGB([86, 109, 132], [140, 21, 21], tau));
          ctx.fill();
        } else {
          ctx.fillStyle = '#f5f0e4';
          ctx.fill();
          ctx.strokeStyle = '#3e4a56';
          ctx.lineWidth = 1.45;
          ctx.stroke();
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
     v4 Rebuild:
     - Compact upper-left translucent 3D 4-bar benchmark cluster quoting
       FIGURE_MatOpt.png (distinguishing Benchmarking from /code).
     - Silky stroke-free 16x11 Blinn-Phong 3D rugged alpine landscape with
       visible front-right valley pit (pitch=0.54), uniform 0.08 bevel skirt,
       and 3 ultra-light iso-contours.
     - State A (Default): 2 dark-charcoal dashed stalled metaheuristic tracks
       on secondary peaks + 1 bold solid Stanford Crimson champion climb to
       global summit, paired via whisper-soft tangent rays to an airy 9-atom,
       12-rod 3D BCC cubic crystal unit cell (ivory-pearl corners + crimson core).
     - State B (Click): Unconverged near-equal benchmark bars + 5 dispersed
       exploratory particles with uphill arrows + same 9-atom crystal smoothly
       shearing into a strained orthorhombic precursor lattice (slate core).
     ======================================================================== */
  function createInverseMatopt() {
    var NX = 16, NZ = 11;
    var XMIN = -1.62, XMAX = 1.62, ZMIN = -0.90, ZMAX = 0.90;
    var DY_SKIRT = 0.08;

    function surfH(x, z) {
      var hGlobal = 1.06 * Math.exp(-((x + 0.58) * (x + 0.58) / 0.26 + (z + 0.24) * (z + 0.24) / 0.22));
      var hLoc1   = 0.52 * Math.exp(-((x + 0.04) * (x + 0.04) / 0.16 + (z - 0.36) * (z - 0.36) / 0.15));
      var hLoc2   = 0.46 * Math.exp(-((x - 0.78) * (x - 0.78) / 0.20 + (z + 0.20) * (z + 0.20) / 0.18));
      var hPit    = -0.25 * Math.exp(-((x - 0.78) * (x - 0.78) / 0.16 + (z - 0.26) * (z - 0.26) / 0.15));
      return hGlobal + hLoc1 + hLoc2 + hPit - 0.14;
    }

    function buildPath(pts) {
      var out = [];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        for (var s = 0; s < 6; s++) {
          var f = s / 6;
          var px = lerp(a[0], b[0], f);
          var pz = lerp(a[1], b[1], f);
          out.push([px, surfH(px, pz) + 0.042, pz]);
        }
      }
      var last = pts[pts.length - 1];
      out.push([last[0], surfH(last[0], last[1]) + 0.042, last[1]]);
      return out;
    }

    var pathWin    = buildPath([[-0.16, 0.76], [-0.46, 0.48], [-0.62, 0.12], [-0.58, -0.24]]);
    var pathStall1 = buildPath([[ 1.32, 0.00], [ 1.06, -0.12], [ 0.78, -0.20]]);
    var pathStall2 = buildPath([[ 0.54, 0.66], [ 0.24,  0.52], [-0.04,  0.36]]);

    var EXPLORERS = [
      { p: [-1.16,  0.42], to: [-0.88,  0.14], mat: 'pewter' },
      { p: [-0.94, -0.44], to: [-0.70, -0.28], mat: 'steel'  },
      { p: [-0.22,  0.60], to: [-0.08,  0.38], mat: 'pewter' },
      { p: [ 0.50, -0.22], to: [ 0.85, -0.20], mat: 'steel', focus: true },
      { p: [ 1.08,  0.14], to: [ 0.88, -0.06], mat: 'pewter' }
    ];

    var ISO_LEVELS = [0.16, 0.44, 0.72];

    var CUBE_VERTS = [
      [-1, -1, -1], [ 1, -1, -1], [-1,  1, -1], [ 1,  1, -1],
      [-1, -1,  1], [ 1, -1,  1], [-1,  1,  1], [ 1,  1,  1]
    ];
    var CUBE_EDGES = [
      [0, 1], [2, 3], [4, 5], [6, 7],
      [0, 2], [1, 3], [4, 6], [5, 7],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];

    function drawIsoBar(ctx, bx, by, w, h, topCol, leftCol, rightCol, edgeCol) {
      var dx = 4.0, dy = -2.4;
      drawPoly(ctx, [
        { sx: bx, sy: by - h }, { sx: bx + dx, sy: by - h + dy },
        { sx: bx + w + dx, sy: by - h + dy }, { sx: bx + w, sy: by - h }
      ], topCol, edgeCol, 0.85);
      drawPoly(ctx, [
        { sx: bx + w, sy: by - h }, { sx: bx + w + dx, sy: by - h + dy },
        { sx: bx + w + dx, sy: by + dy }, { sx: bx + w, sy: by }
      ], rightCol, edgeCol, 0.85);
      drawPoly(ctx, [
        { sx: bx, sy: by - h }, { sx: bx + w, sy: by - h },
        { sx: bx + w, sy: by }, { sx: bx, sy: by }
      ], leftCol, edgeCol, 0.90);
    }

    var gridTop = [];
    var gridBot = [];
    var quads = [];

    return {
      render: function (ctx, t, view, stateMix) {
        var m = smoothstep(stateMix);
        var openA = 1 - m;
        var cam = makeCamera(
          144, 117, 56.5, 12.5,
          -0.40 + view.px * 0.085,
          0.54 - view.py * 0.05
        );

        drawContactShadow(ctx, 144, 171, 102, 10.5, 0.095);

        // --- 1. UPPER-LEFT COMPACT 3D TRANSLUCENT BENCHMARK BAR CLUSTER ---
        var barXs = [21, 32, 43, 54];
        var barYs = [75, 73.5, 72, 70.5];
        var hA = [21, 31, 24, 44];
        var hB = [21, 24, 22, 26];
        for (var bi = 0; bi < 4; bi++) {
          var bh = lerp(hA[bi], hB[bi], m);
          var isWin = (bi === 3);
          var cMix = isWin ? lerp(1.0, 0.25, m) : 0;
          var fTop   = rgbStr(mixRGB([206, 218, 228], [218, 108, 116], cMix), isWin ? lerp(0.90, 0.66, m) : 0.74);
          var fFront = rgbStr(mixRGB([136, 154, 172], [156, 36, 44],   cMix), isWin ? lerp(0.90, 0.68, m) : 0.72);
          var fSide  = rgbStr(mixRGB([92,  112, 132], [112, 20, 26],   cMix), isWin ? lerp(0.92, 0.70, m) : 0.78);
          var fEdge  = isWin ? 'rgba(104, 18, 22, 0.76)' : 'rgba(47, 57, 68, 0.62)';
          drawIsoBar(ctx, barXs[bi], barYs[bi], 7.4, bh, fTop, fFront, fSide, fEdge);
        }
        ctx.strokeStyle = 'rgba(47, 57, 68, 0.56)';
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(19, 75.5);
        ctx.lineTo(63, 69.5);
        ctx.stroke();

        // --- 2. SILKY STROKE-FREE 16x11 3D RUGGED OBJECTIVE LANDSCAPE + BEVEL SKIRT ---
        gridTop.length = 0;
        gridBot.length = 0;
        for (var ix = 0; ix <= NX; ix++) {
          var rT = [], rB = [];
          var x = lerp(XMIN, XMAX, ix / NX);
          for (var iz = 0; iz <= NZ; iz++) {
            var z = lerp(ZMIN, ZMAX, iz / NZ);
            var h = surfH(x, z);
            var pt = project3D(x, h, z, cam);
            pt.h = h;
            rT.push(pt);
            if (ix === NX || iz === NZ) {
              rB.push(project3D(x, h - DY_SKIRT, z, cam));
            } else {
              rB.push(null);
            }
          }
          gridTop.push(rT);
          gridBot.push(rB);
        }

        quads.length = 0;
        for (var i = 0; i < NX; i++) {
          for (var j = 0; j < NZ; j++) {
            var p00 = gridTop[i][j],     p10 = gridTop[i + 1][j];
            var p11 = gridTop[i + 1][j + 1], p01 = gridTop[i][j + 1];
            quads.push({
              kind: 'surf',
              zc: 0.25 * (p00.zc + p10.zc + p11.zc + p01.zc),
              pts: [p00, p10, p11, p01],
              h: 0.25 * (p00.h + p10.h + p11.h + p01.h)
            });
          }
        }
        // Front-left bevel skirt (iz = NZ) & front-right bevel skirt (ix = NX)
        for (var sxI = 0; sxI < NX; sxI++) {
          var t0 = gridTop[sxI][NZ], t1 = gridTop[sxI + 1][NZ];
          var b1 = gridBot[sxI + 1][NZ], b0 = gridBot[sxI][NZ];
          quads.push({
            kind: 'skirtL',
            zc: 0.25 * (t0.zc + t1.zc + b1.zc + b0.zc) - 0.02,
            pts: [t0, t1, b1, b0]
          });
        }
        for (var szI = 0; szI < NZ; szI++) {
          var r0 = gridTop[NX][szI], r1 = gridTop[NX][szI + 1];
          var rb1 = gridBot[NX][szI + 1], rb0 = gridBot[NX][szI];
          quads.push({
            kind: 'skirtR',
            zc: 0.25 * (r0.zc + r1.zc + rb1.zc + rb0.zc) - 0.02,
            pts: [r0, r1, rb1, rb0]
          });
        }
        quads.sort(function (a, b) { return a.zc - b.zc; });

        for (var qi = 0; qi < quads.length; qi++) {
          var q = quads[qi];
          if (q.kind === 'skirtL') {
            drawPoly(ctx, q.pts, '#6f859b', '#6f859b', 0.4);
            continue;
          }
          if (q.kind === 'skirtR') {
            drawPoly(ctx, q.pts, '#50667c', '#50667c', 0.4);
            continue;
          }
          var u = clamp((q.h + 0.36) / 1.28, 0, 1);
          var base;
          if (u < 0.24) {
            base = mixRGB([124, 144, 164], [194, 208, 221], u / 0.24);
          } else {
            base = mixRGB([194, 208, 221], [156, 174, 192], (u - 0.24) / 0.76);
          }
          if (u > 0.84) {
            base = mixRGB(base, [176, 84, 94], ((u - 0.84) / 0.16) * 0.22 * lerp(1.0, 0.35, m));
          }
          var shaded = shadeFacetRGB(q.pts[0], q.pts[1], q.pts[2], base, true, 16);
          var fillCol = rgbStr(shaded);
          drawPoly(ctx, q.pts, fillCol, fillCol, 0.38);

          var tris = [[q.pts[0], q.pts[1], q.pts[2]], [q.pts[0], q.pts[2], q.pts[3]]];
          for (var li = 0; li < ISO_LEVELS.length; li++) {
            var iso = ISO_LEVELS[li];
            for (var ti = 0; ti < 2; ti++) {
              var tr = tris[ti];
              var hits = [];
              for (var ei = 0; ei < 3; ei++) {
                var a = tr[ei], b = tr[(ei + 1) % 3];
                if ((a.h - iso) * (b.h - iso) < 0) {
                  var f = (iso - a.h) / (b.h - a.h);
                  hits.push([lerp(a.sx, b.sx, f), lerp(a.sy, b.sy, f)]);
                }
              }
              if (hits.length === 2) {
                ctx.beginPath();
                ctx.moveTo(hits[0][0], hits[0][1]);
                ctx.lineTo(hits[1][0], hits[1][1]);
                ctx.strokeStyle = (li === 2)
                  ? ('rgba(140, 21, 21, ' + (0.46 * lerp(1.0, 0.35, m)).toFixed(3) + ')')
                  : 'rgba(47, 62, 78, 0.22)';
                ctx.lineWidth = (li === 2) ? 0.90 : 0.70;
                ctx.stroke();
              }
            }
          }
        }

        // Whisper-soft back terrain outline (iz = 0 & ix = 0) so pale top-left plate edge stays crisp
        ctx.strokeStyle = 'rgba(42, 56, 72, 0.28)';
        ctx.lineWidth = 0.85;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (var bkX = 0; bkX <= NX; bkX++) {
          var pBkX = gridTop[bkX][0];
          if (bkX === 0) ctx.moveTo(pBkX.sx, pBkX.sy); else ctx.lineTo(pBkX.sx, pBkX.sy);
        }
        ctx.stroke();
        ctx.beginPath();
        for (var bkZ = 0; bkZ <= NZ; bkZ++) {
          var pBkZ = gridTop[0][bkZ];
          if (bkZ === 0) ctx.moveTo(pBkZ.sx, pBkZ.sy); else ctx.lineTo(pBkZ.sx, pBkZ.sy);
        }
        ctx.stroke();

        // Crisp architectural rim along front top & bottom cut edges
        ctx.strokeStyle = 'rgba(42, 56, 72, 0.62)';
        ctx.lineWidth = 1.10;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (var rl = 0; rl <= NX; rl++) {
          var pL = gridTop[rl][NZ];
          if (rl === 0) ctx.moveTo(pL.sx, pL.sy); else ctx.lineTo(pL.sx, pL.sy);
        }
        for (var rr = NZ - 1; rr >= 0; rr--) {
          var pR = gridTop[NX][rr];
          ctx.lineTo(pR.sx, pR.sy);
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(36, 48, 62, 0.56)';
        ctx.lineWidth = 1.00;
        ctx.beginPath();
        for (var bl = 0; bl <= NX; bl++) {
          var pbL = gridBot[bl][NZ];
          if (bl === 0) ctx.moveTo(pbL.sx, pbL.sy); else ctx.lineTo(pbL.sx, pbL.sy);
        }
        for (var br = NZ - 1; br >= 0; br--) {
          var pbR = gridBot[NX][br];
          ctx.lineTo(pbR.sx, pbR.sy);
        }
        ctx.stroke();

        // --- 3. ON-SURFACE OPTIMIZATION TRAJECTORIES (STATE A) / EXPLORERS (STATE B) ---
        var peakP = project3D(-0.58, surfH(-0.58, -0.24) + 0.044, -0.24, cam);

        function drawTrack(pts3, dashed, haloCol, strokeCol, width) {
          var pr = pts3.map(function (q) { return project3D(q[0], q[1], q[2], cam); });
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          if (haloCol) {
            ctx.beginPath();
            for (var h1 = 0; h1 < pr.length; h1++) {
              if (h1 === 0) ctx.moveTo(pr[h1].sx, pr[h1].sy); else ctx.lineTo(pr[h1].sx, pr[h1].sy);
            }
            ctx.strokeStyle = haloCol;
            ctx.lineWidth = width + 1.65;
            ctx.stroke();
          }
          if (dashed) ctx.setLineDash([3.6, 2.8]);
          ctx.beginPath();
          for (var k = 0; k < pr.length; k++) {
            if (k === 0) ctx.moveTo(pr[k].sx, pr[k].sy); else ctx.lineTo(pr[k].sx, pr[k].sy);
          }
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = width;
          ctx.stroke();
          ctx.restore();
          return pr;
        }

        if (openA > 0.04) {
          ctx.save();
          ctx.globalAlpha = openA;

          // Summit dashed crimson beacon ring (clean unobstructed halo around single crimson hero)
          ctx.save();
          ctx.setLineDash([2.8, 2.2]);
          ctx.beginPath();
          ctx.arc(peakP.sx, peakP.sy, 9.0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(140, 21, 21, 0.86)';
          ctx.lineWidth = 1.40;
          ctx.stroke();
          ctx.restore();

          // 2 high-contrast charcoal dashed stalled trails + hollow pearl-slate stalled spheres
          [pathStall1, pathStall2].forEach(function (stPath) {
            var sPr = drawTrack(stPath, true, 'rgba(245, 240, 228, 0.78)', '#2a3440', 1.75);
            var endP = sPr[sPr.length - 1];
            ctx.beginPath();
            ctx.arc(endP.sx, endP.sy, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = '#eef3f7';
            ctx.fill();
            ctx.strokeStyle = '#2a3440';
            ctx.lineWidth = 1.65;
            ctx.stroke();
          });

          // Bold solid Stanford Crimson champion climb terminating cleanly at beacon ring rim
          var wPr = drawTrack(pathWin, false, 'rgba(245, 240, 228, 0.86)', '#8C1515', 2.50);
          var preEnd = wPr[wPr.length - 3];
          drawArrowHead(ctx, preEnd.sx, preEnd.sy, peakP.sx - 3.2, peakP.sy + 9.0, 5.2, 0.44, '#8C1515');

          // Hover probe gliding calmly up champion climb
          if (view.hoverAmp > 0.05) {
            var uf = ((t * 0.32) % 1) * (wPr.length - 1);
            var idx = Math.floor(uf), fr = uf - idx;
            var pa = wPr[idx], pb = wPr[Math.min(wPr.length - 1, idx + 1)];
            var gx = lerp(pa.sx, pb.sx, fr), gy = lerp(pa.sy, pb.sy, fr);
            ctx.beginPath();
            ctx.arc(gx, gy, 3.0, 0, Math.PI * 2);
            ctx.fillStyle = '#8C1515';
            ctx.fill();
            ctx.strokeStyle = '#f5f0e4';
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }

          // Single immaculate Stanford Crimson summit sphere (zero cluttered side-ears)
          drawRimmedSphere(ctx, 'cardinal', peakP.sx, peakP.sy, 5.2, 1.0, 'rgba(245, 240, 228, 0.88)', 0.90);
          ctx.restore();
        }

        var expFocusP = project3D(0.50, surfH(0.50, -0.22) + 0.044, -0.22, cam);
        if (m > 0.04) {
          ctx.save();
          ctx.globalAlpha = m;
          var expReach = 1.0 + 0.12 * view.hoverAmp * Math.sin(t * 1.4);
          var expDraw = EXPLORERS.map(function (ex) {
            var p0 = project3D(ex.p[0], surfH(ex.p[0], ex.p[1]) + 0.044, ex.p[1], cam);
            var tx = lerp(ex.p[0], ex.to[0], expReach);
            var tz = lerp(ex.p[1], ex.to[1], expReach);
            var p1 = project3D(tx, surfH(tx, tz) + 0.044, tz, cam);
            return { p0: p0, p1: p1, mat: ex.mat, focus: ex.focus };
          });
          expDraw.sort(function (a, b) { return a.p0.zc - b.p0.zc; });
          for (var ei2 = 0; ei2 < expDraw.length; ei2++) {
            var ed = expDraw[ei2];
            ctx.beginPath();
            ctx.moveTo(ed.p0.sx, ed.p0.sy);
            ctx.lineTo(ed.p1.sx, ed.p1.sy);
            ctx.strokeStyle = 'rgba(245, 240, 228, 0.78)';
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(ed.p0.sx, ed.p0.sy);
            ctx.lineTo(ed.p1.sx, ed.p1.sy);
            ctx.strokeStyle = '#8C1515';
            ctx.lineWidth = 1.85;
            ctx.stroke();
            drawArrowHead(ctx, ed.p0.sx, ed.p0.sy, ed.p1.sx, ed.p1.sy, 4.8, 0.44, '#8C1515');
            if (ed.focus) {
              ctx.save();
              ctx.setLineDash([2.4, 2.2]);
              ctx.beginPath();
              ctx.arc(ed.p0.sx, ed.p0.sy, 7.0, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(47, 62, 78, 0.68)';
              ctx.lineWidth = 1.2;
              ctx.stroke();
              ctx.restore();
            }
            drawRimmedSphere(ctx, ed.mat, ed.p0.sx, ed.p0.sy, 3.8 * ed.p0.p, 1.0, 'rgba(245, 240, 228, 0.85)', 0.9);
          }
          ctx.restore();
        }

        // --- 4. EXACT SILHOUETTE-TANGENT CALLOUT RAYS -> MORPHING 9-ATOM 3D BCC CRYSTAL ---
        var floatY = view.hoverAmp * 1.6 * Math.sin(t * 0.95);
        var swayC  = view.hoverAmp * 0.075 * Math.sin(t * 0.65);
        var cCx = 232 + view.px * 2.0;
        var cCy = 49 + floatY - view.py * 1.2;
        var camC = makeCamera(cCx, cCy, 22.0, 10.5, 0.52 + swayC + view.px * 0.08, 0.42 - view.py * 0.05);

        // Project 9-atom crystal unit cell FIRST so callout tangent rays frame its exact silhouette in both states
        var vertsP = CUBE_VERTS.map(function (v) {
          var vx = v[0] + 0.34 * m * v[1];
          var vy = v[1] * lerp(1.0, 0.82, m);
          var vz = v[2] - 0.22 * m * v[0];
          return project3D(vx, vy, vz, camC);
        });
        var centerP = project3D(0, 0, 0, camC);

        var origCx = lerp(peakP.sx, expFocusP.sx, m);
        var origCy = lerp(peakP.sy, expFocusP.sy, m);
        var dirDx = centerP.sx - origCx, dirDy = centerP.sy - origCy;
        var dirLen = Math.hypot(dirDx, dirDy) || 1;
        var offR = lerp(9.2, 7.6, m);
        var rayOriginX = origCx + (dirDx / dirLen) * offR;
        var rayOriginY = origCy + (dirDy / dirLen) * offR;
        var baseAng = Math.atan2(dirDy, dirDx);

        var minRel = Infinity, maxRel = -Infinity, minV = vertsP[0], maxV = vertsP[0];
        for (var tv = 0; tv < vertsP.length; tv++) {
          var rel = Math.atan2(vertsP[tv].sy - rayOriginY, vertsP[tv].sx - rayOriginX) - baseAng;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          if (rel < minRel) { minRel = rel; minV = vertsP[tv]; }
          if (rel > maxRel) { maxRel = rel; maxV = vertsP[tv]; }
        }
        function pullBack(vx, vy, dist) {
          var dx = vx - rayOriginX, dy = vy - rayOriginY;
          var L = Math.hypot(dx, dy) || 1;
          var s = Math.max(0.2, (L - dist) / L);
          return { x: rayOriginX + dx * s, y: rayOriginY + dy * s };
        }
        var rayA = pullBack(minV.sx, minV.sy, 4.6);
        var rayB = pullBack(maxV.sx, maxV.sy, 4.6);

        var wgGrad = ctx.createLinearGradient(rayOriginX, rayOriginY, centerP.sx, centerP.sy);
        var wgRGB = mixRGB([140, 21, 21], [59, 79, 100], m);
        wgGrad.addColorStop(0.0, rgbStr(wgRGB, 0.095));
        wgGrad.addColorStop(0.55, rgbStr(wgRGB, 0.032));
        wgGrad.addColorStop(1.0, rgbStr(wgRGB, 0.0));
        ctx.beginPath();
        ctx.moveTo(rayOriginX, rayOriginY);
        ctx.lineTo(rayA.x, rayA.y);
        ctx.lineTo(rayB.x, rayB.y);
        ctx.closePath();
        ctx.fillStyle = wgGrad;
        ctx.fill();

        ctx.save();
        ctx.setLineDash([2.4, 2.8]);
        ctx.strokeStyle = rgbStr(wgRGB, 0.42);
        ctx.lineWidth = 0.90;
        ctx.beginPath();
        ctx.moveTo(rayOriginX, rayOriginY); ctx.lineTo(rayA.x, rayA.y);
        ctx.moveTo(rayOriginX, rayOriginY); ctx.lineTo(rayB.x, rayB.y);
        ctx.stroke();
        ctx.restore();

        var crystalItems = [];
        for (var ce = 0; ce < CUBE_EDGES.length; ce++) {
          var ea = vertsP[CUBE_EDGES[ce][0]];
          var eb = vertsP[CUBE_EDGES[ce][1]];
          crystalItems.push({ kind: 'rod', zc: 0.5 * (ea.zc + eb.zc), a: ea, b: eb });
        }
        for (var cv = 0; cv < vertsP.length; cv++) {
          crystalItems.push({ kind: 'corner', zc: vertsP[cv].zc, p: vertsP[cv] });
        }
        crystalItems.push({ kind: 'core', zc: centerP.zc, p: centerP });
        crystalItems.sort(function (a, b) { return a.zc - b.zc; });

        for (var ci = 0; ci < crystalItems.length; ci++) {
          var it = crystalItems[ci];
          if (it.kind === 'rod') {
            var depthU = clamp((it.zc + 1.45) / 2.90, 0, 1);
            var isBack = it.zc < -0.58;
            var rw = isBack ? 0.90 : lerp(1.25, 1.65, depthU);
            var rAlpha = isBack ? 0.30 : lerp(0.58, 0.92, depthU);
            var rCol = rgbStr(mixRGB([112, 130, 148], [47, 57, 68], depthU), rAlpha);
            drawShadedRod(ctx, it.a, it.b, rw, rCol, isBack ? null : 'rgba(245, 240, 228, 0.56)');
          } else if (it.kind === 'core') {
            if (openA > 0.04) {
              ctx.beginPath();
              ctx.arc(it.p.sx, it.p.sy, 8.2, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(140, 21, 21, ' + (0.11 * openA).toFixed(3) + ')';
              ctx.fill();
              drawSphereSprite(ctx, 'cardinal', it.p.sx, it.p.sy, 5.1 * it.p.p, openA);
            }
            if (m > 0.04) {
              drawSphereSprite(ctx, 'steel', it.p.sx, it.p.sy, 4.9 * it.p.p, m);
            }
          } else {
            var cFront = it.p.zc > 0;
            var cr = (cFront ? 3.55 : 3.05) * it.p.p;
            drawRimmedSphere(
              ctx,
              cFront ? 'ivory' : 'pearl',
              it.p.sx, it.p.sy, cr, 1.0,
              'rgba(47, 57, 68, ' + (cFront ? '0.68' : '0.46') + ')',
              cFront ? 0.85 : 0.65
            );
          }
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 4: antimicrobial-bo (Zhai & Yeo, ACS Biomater. Sci. Eng. 2023)
     v4 Rebuild (Red-Team Hardened):
     - FLIPPED POLARITY so State A (Default Rest) shows the paper's triumph:
       converged RBF GP surrogate (5 obs pinched tight around left-center
       crimson peak + graceful right exploration tail, pruned to 6 crisp layers
       with zero dash soup!) coupled via sleek asymmetric closed-loop arcs
       to a dominant 3D beveled isometric machined micro-pillar wafer (4x3,
       yaw=-0.54, r=3.8, h=16, sunlit corridors!) with a bold Stanford Crimson
       detachment lift sweep clearing 14 sculpted warm organic biofilm spheres
       (plum + rimmed ivory + rose) + 2 tiny tip-residual beads!
     - State B (Click): Early BO iteration (3 obs, wide uncertainty lobes,
       exploratory crimson query on right lobe) + sparse tall 3x2 pillars
       (r=3.3, h=24) trapping 16 cohesive biofilm beads over warm EPS inside
       the wide inter-pillar valley under weak flat grey shear.
     ======================================================================== */
  function createAntimicrobialBo() {
    var N_GP = 48;
    function fTrue(u) {
      return 0.24
        + 0.56 * Math.exp(-Math.pow(u - 0.36, 2) / 0.020)
        + 0.24 * Math.exp(-Math.pow(u - 0.68, 2) / 0.044)
        + 0.05 * Math.sin(Math.PI * u);
    }

    function solveLin(A, b) {
      var n = b.length;
      var M = [];
      for (var i = 0; i < n; i++) M.push(A[i].concat([b[i]]));
      for (var col = 0; col < n; col++) {
        var piv = col;
        for (var r = col + 1; r < n; r++) {
          if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
        }
        var tmp = M[col]; M[col] = M[piv]; M[piv] = tmp;
        var div = M[col][col] || 1e-8;
        for (var r2 = col + 1; r2 < n; r2++) {
          var f = M[r2][col] / div;
          for (var c = col; c <= n; c++) M[r2][c] -= f * M[col][c];
        }
      }
      var x = new Array(n);
      for (var k = n - 1; k >= 0; k--) {
        var s = M[k][n];
        for (var j = k + 1; j < n; j++) s -= M[k][j] * x[j];
        x[k] = s / (M[k][k] || 1e-8);
      }
      return x;
    }

    function computeGP(obsX) {
      var n = obsX.length;
      var sf2 = 0.24 * 0.24, ell2 = 0.125 * 0.125, m0 = 0.42;
      function kern(a, b) { return sf2 * Math.exp(-Math.pow(a - b, 2) / (2 * ell2)); }
      var K = [], y = [];
      for (var i = 0; i < n; i++) {
        var row = [];
        for (var j = 0; j < n; j++) row.push(kern(obsX[i], obsX[j]) + (i === j ? 1e-5 : 0));
        K.push(row);
        y.push(fTrue(obsX[i]) - m0);
      }
      var alpha = solveLin(K, y);
      var mu = [], sig = [];
      for (var g = 0; g <= N_GP; g++) {
        var u = g / N_GP;
        var kv = [];
        for (var ii = 0; ii < n; ii++) kv.push(kern(u, obsX[ii]));
        var mean = m0;
        for (var jj = 0; jj < n; jj++) mean += kv[jj] * alpha[jj];
        var v = solveLin(K, kv);
        var kvv = 0;
        for (var kk = 0; kk < n; kk++) kvv += kv[kk] * v[kk];
        var variance = Math.max(0, sf2 - kvv);
        mu.push(mean);
        sig.push(Math.sqrt(variance));
      }
      return { mu: mu, sig: sig };
    }

    // State A (default): 5 well-spaced obs pinched cleanly around global optimum u = 0.36
    // State B (click): 3 early obs opening a wide exploratory right lobe; qU_exp = exact UCB argmax!
    var OBS_OPT = [0.08, 0.23, 0.36, 0.50, 0.90];
    var OBS_EXP = [0.08, 0.42, 0.92];
    var GP_OPT = computeGP(OBS_OPT);
    var GP_EXP = computeGP(OBS_EXP);
    var bestUcbIdx = Math.round(0.68 * N_GP), bestUcbVal = -Infinity;
    for (var ui = Math.round(0.54 * N_GP); ui <= Math.round(0.84 * N_GP); ui++) {
      var ucbV = GP_EXP.mu[ui] + GP_EXP.sig[ui];
      if (ucbV > bestUcbVal) { bestUcbVal = ucbV; bestUcbIdx = ui; }
    }
    var Q_U_EXP = bestUcbIdx / N_GP;

    // 16 cohesive organic biofilm beads: 100% lifted cleanly above the cradling crimson sweep in State A
    // (leaving the machined 4x3 optimal wafer spotless!) <-> nestled deep inside the 3x2 valley in State B
    var BEADS = [
      { a: [ 0.14, 1.54, -0.18], b: [-0.52, 0.18, -0.26], r: 3.6, mat: 'plum',  ph: 0.2 },
      { a: [ 0.30, 1.72,  0.04], b: [-0.30, 0.20, -0.12], r: 4.0, mat: 'ivory', ph: 1.1 },
      { a: [ 0.48, 1.90, -0.12], b: [-0.10, 0.22, -0.30], r: 3.8, mat: 'rose',  ph: 2.0 },
      { a: [ 0.66, 2.08,  0.14], b: [ 0.12, 0.20, -0.16], r: 4.1, mat: 'plum',  ph: 2.8 },
      { a: [ 0.84, 2.26, -0.06], b: [ 0.34, 0.18, -0.24], r: 3.9, mat: 'ivory', ph: 3.6 },
      { a: [ 0.98, 2.42,  0.08], b: [ 0.50, 0.20, -0.04], r: 3.6, mat: 'plum',  ph: 4.4 },
      { a: [ 0.28, 1.94,  0.20], b: [-0.46, 0.24,  0.18], r: 3.6, mat: 'ivory', ph: 0.7 },
      { a: [ 0.48, 2.14,  0.22], b: [-0.22, 0.28,  0.22], r: 4.0, mat: 'plum',  ph: 1.7 },
      { a: [ 0.68, 2.34, -0.20], b: [ 0.02, 0.32,  0.16], r: 3.7, mat: 'rose',  ph: 2.5 },
      { a: [ 0.86, 2.50,  0.16], b: [ 0.26, 0.26,  0.24], r: 3.8, mat: 'ivory', ph: 3.2 },
      { a: [ 0.42, 1.66,  0.18], b: [-0.34, 0.44, -0.04], r: 3.8, mat: 'plum',  ph: 4.0 },
      { a: [ 0.60, 1.86, -0.18], b: [-0.08, 0.48,  0.02], r: 4.1, mat: 'ivory', ph: 4.8 },
      { a: [ 0.78, 2.04,  0.16], b: [ 0.18, 0.46,  0.06], r: 3.8, mat: 'rose',  ph: 5.4 },
      { a: [ 0.94, 2.20, -0.14], b: [ 0.40, 0.40,  0.12], r: 3.6, mat: 'plum',  ph: 0.5 },
      { a: [-0.02, 1.32, -0.10], b: [-0.16, 0.62, -0.14], r: 3.2, mat: 'plum',  ph: 1.5 },
      { a: [ 0.16, 1.44,  0.12], b: [ 0.14, 0.60,  0.10], r: 3.3, mat: 'ivory', ph: 3.0 }
    ];

    function drawPillar3D(ctx, wx, wz, hW, rW, cam, pitch, alpha) {
      if (alpha <= 0.02 || hW <= 0.02) return;
      var pBot = project3D(wx, 0, wz, cam);
      var pTop = project3D(wx, hW, wz, cam);
      var rxB = rW * cam.k * pBot.p;
      var ryB = rxB * Math.sin(pitch) * 0.92;
      var rxT = rW * cam.k * pTop.p;
      var ryT = rxT * Math.sin(pitch) * 0.92;

      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);

      // Base ambient-occlusion ellipse
      ctx.beginPath();
      ctx.ellipse(pBot.sx + 1.1, pBot.sy + 0.7, rxB * 1.24, ryB * 1.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 48, 62, 0.22)';
      ctx.fill();

      // Machined metallic cylindrical body
      var g = ctx.createLinearGradient(pBot.sx - rxB, pBot.sy, pBot.sx + rxB, pBot.sy);
      g.addColorStop(0.00, '#b8c8d8');
      g.addColorStop(0.25, '#eef4f9');
      g.addColorStop(0.56, '#7a90a6');
      g.addColorStop(0.86, '#465c72');
      g.addColorStop(1.00, '#314356');

      ctx.beginPath();
      ctx.moveTo(pBot.sx - rxB, pBot.sy);
      ctx.ellipse(pBot.sx, pBot.sy, rxB, ryB, 0, Math.PI, 0, true);
      ctx.lineTo(pTop.sx + rxT, pTop.sy);
      ctx.ellipse(pTop.sx, pTop.sy, rxT, ryT, 0, 0, Math.PI, false);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 56, 72, 0.74)';
      ctx.lineWidth = 1.20;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Chamfered elliptical top cap
      var tg = ctx.createLinearGradient(pTop.sx - rxT, pTop.sy - ryT, pTop.sx + rxT, pTop.sy + ryT);
      tg.addColorStop(0.0, '#f7fafc');
      tg.addColorStop(1.0, '#c0d0de');
      ctx.beginPath();
      ctx.ellipse(pTop.sx, pTop.sy, rxT, ryT, 0, 0, Math.PI * 2);
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = '#364a5e';
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.restore();
    }

    return {
      render: function (ctx, t, view, stateMix) {
        // m = 0 -> State A (Default Rest: Converged BO Optimal 4x3 + Clean Detachment!)
        // m = 1 -> State B (Click: Iteration 1 Early Exploration + Fouled 3x2 Valley!)
        var m = smoothstep(stateMix);
        var optF = 1 - m;

        // --- ZONE 1 (LEFT, 31% WIDTH): PRUNED 6-LAYER RBF GP SURROGATE (x = 18..98, 4 vu inner margin) ---
        var gx0 = 18, gxW = 78, gxStart = 22, gxSpan = 70, gyBase = 160, gySpan = 124;

        var upper = [], lower = [], meanPts = [];
        var breath = 1 + 0.04 * view.hoverAmp * Math.sin(t * 1.1);
        for (var gi = 0; gi <= N_GP; gi++) {
          var u = gi / N_GP;
          var gx = gxStart + u * gxSpan;
          var mu = lerp(GP_OPT.mu[gi], GP_EXP.mu[gi], m);
          var sg = lerp(GP_OPT.sig[gi], GP_EXP.sig[gi], m) * breath;
          var yM = gyBase - clamp(mu, 0.08, 0.94) * gySpan;
          var yU = gyBase - clamp(mu + sg, 0.08, 0.97) * gySpan;
          var yL = gyBase - clamp(mu - sg, 0.06, 0.94) * gySpan;
          meanPts.push([gx, yM]);
          upper.push([gx, yU]);
          lower.push([gx, yL]);
        }

        // Layer 1: Borderless soft steel confidence band fill (ZERO dash soup!)
        ctx.beginPath();
        ctx.moveTo(upper[0][0], upper[0][1]);
        for (var i1 = 1; i1 <= N_GP; i1++) ctx.lineTo(upper[i1][0], upper[i1][1]);
        for (var i2 = N_GP; i2 >= 0; i2--) ctx.lineTo(lower[i2][0], lower[i2][1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(93, 116, 139, 0.24)';
        ctx.fill();

        // Layer 2: Subtle Stanford Crimson highlight over active peak/query region + State B UCB crest arc
        var iLo = Math.round(lerp(0.24, 0.54, m) * N_GP);
        var iHi = Math.round(lerp(0.48, 0.84, m) * N_GP);
        ctx.beginPath();
        ctx.moveTo(upper[iLo][0], upper[iLo][1]);
        for (var c1 = iLo + 1; c1 <= iHi; c1++) ctx.lineTo(upper[c1][0], upper[c1][1]);
        for (var c2 = iHi; c2 >= iLo; c2--) ctx.lineTo(meanPts[c2][0], meanPts[c2][1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(140, 21, 21, 0.16)';
        ctx.fill();
        if (m > 0.08) {
          ctx.beginPath();
          ctx.moveTo(upper[iLo][0], upper[iLo][1]);
          for (var c3 = iLo + 1; c3 <= iHi; c3++) ctx.lineTo(upper[c3][0], upper[c3][1]);
          ctx.strokeStyle = 'rgba(140, 21, 21, ' + (0.48 * m).toFixed(3) + ')';
          ctx.lineWidth = 1.15;
          ctx.stroke();
        }

        // Layer 3: Minimal L-axes
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1.65;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx0, 30);
        ctx.lineTo(gx0, gyBase);
        ctx.lineTo(gx0 + gxW, gyBase);
        ctx.stroke();
        drawArrowHead(ctx, gx0, gyBase, gx0, 27, 5.0, 0.42, '#2c3e50');
        drawArrowHead(ctx, gx0, gyBase, gx0 + gxW + 3.2, gyBase, 5.0, 0.42, '#2c3e50');

        // Layer 4: Faint crimson drop-line at active query/optimum (exact mathematical UCB zenith in State B!)
        var qU = lerp(0.36, Q_U_EXP, m);
        var qx = gxStart + qU * gxSpan;
        var qyOpt = gyBase - fTrue(0.36) * gySpan;
        var qyExp = gyBase - clamp(GP_EXP.mu[bestUcbIdx] + GP_EXP.sig[bestUcbIdx], 0.10, 0.96) * gySpan;
        var qy = lerp(qyOpt, qyExp, m) - 4.5 * Math.sin(Math.PI * m);
        ctx.save();
        ctx.setLineDash([2.8, 2.6]);
        ctx.beginPath();
        ctx.moveTo(qx, qy + 5.0);
        ctx.lineTo(qx, gyBase - 1);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.48)';
        ctx.lineWidth = 1.05;
        ctx.stroke();
        ctx.restore();

        // Layer 5: Bold posterior mean mu(u)
        ctx.beginPath();
        ctx.moveTo(meanPts[0][0], meanPts[0][1]);
        for (var m1 = 1; m1 <= N_GP; m1++) ctx.lineTo(meanPts[m1][0], meanPts[m1][1]);
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2.15;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Layer 6: Well-spaced observed steel dots + Stanford Crimson optimum/query sphere
        function drawObsDot(uVal, alpha) {
          if (alpha <= 0.04) return;
          var ox = gxStart + uVal * gxSpan;
          var oy = gyBase - fTrue(uVal) * gySpan;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(ox, oy, 3.9, 0, Math.PI * 2);
          ctx.fillStyle = '#f5f0e4';
          ctx.fill();
          ctx.restore();
          drawSphereSprite(ctx, 'steel', ox, oy, 3.1, alpha);
        }
        drawObsDot(0.08, 1.0);
        drawObsDot(lerp(0.50, 0.42, m), 1.0);
        drawObsDot(lerp(0.90, 0.92, m), 1.0);
        drawObsDot(0.23, smoothstep(1 - m * 1.35));

        ctx.beginPath();
        ctx.arc(qx, qy, 6.4 + 0.65 * view.hoverAmp * Math.sin(t * 1.8), 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.44)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(qx, qy, 5.0, 0, Math.PI * 2);
        ctx.fillStyle = '#f5f0e4';
        ctx.fill();
        drawSphereSprite(ctx, 'cardinal', qx, qy, 4.2, 1.0);

        // --- ZONE 2 (CENTER): SLEEK ASYMMETRIC CLOSED-LOOP ARCS (x = 100..134) ---
        ctx.beginPath();
        ctx.moveTo(102, 70);
        ctx.quadraticCurveTo(118, 57, 131, 70);
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 2.15;
        ctx.lineCap = 'round';
        ctx.stroke();
        drawArrowHead(ctx, 118, 57, 134, 72.5, 5.8, 0.44, '#8C1515');

        ctx.beginPath();
        ctx.moveTo(132, 128);
        ctx.quadraticCurveTo(117, 139, 104, 128);
        ctx.strokeStyle = 'rgba(59, 79, 100, 0.72)';
        ctx.lineWidth = 1.45;
        ctx.lineCap = 'round';
        ctx.stroke();
        drawArrowHead(ctx, 117, 139, 101, 125.5, 4.8, 0.44, 'rgba(59, 79, 100, 0.78)');

        if (view.hoverAmp > 0.05) {
          var pf = (t * 0.48) % 1, omf = 1 - pf;
          var fx = omf * omf * 102 + 2 * omf * pf * 118 + pf * pf * 131;
          var fy = omf * omf * 70  + 2 * omf * pf * 57  + pf * pf * 70;
          ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = '#8C1515'; ctx.fill();
          ctx.strokeStyle = '#f5f0e4'; ctx.lineWidth = 0.9; ctx.stroke();

          var pr = (t * 0.48 + 0.5) % 1, omr = 1 - pr;
          var rx = omr * omr * 132 + 2 * omr * pr * 117 + pr * pr * 104;
          var ry = omr * omr * 128 + 2 * omr * pr * 139 + pr * pr * 128;
          ctx.beginPath(); ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
          ctx.fillStyle = '#3b4f64'; ctx.fill();
          ctx.strokeStyle = '#f5f0e4'; ctx.lineWidth = 0.9; ctx.stroke();
        }

        // --- ZONE 3 (RIGHT, 55% WIDTH): DOMINANT 3D ISOMETRIC MACHINED MICRO-PILLAR WAFER ---
        var yaw = -0.54 + view.px * 0.055 + 0.025 * view.hoverAmp * Math.sin(t * 0.65);
        var pitch = 0.46 - view.py * 0.035;
        var cam = makeCamera(206, 134, 44.0, 14.0, yaw, pitch);

        drawContactShadow(ctx, 207, 173, 66, 8.0, 0.095);

        // Beveled 3D metallic substrate slab (wx +/-1.06, wz +/-0.90, thickness 0.26)
        var WX = 1.06, WZ = 0.90, WT = 0.26;
        var tBL = project3D(-WX, 0, -WZ, cam), tBR = project3D( WX, 0, -WZ, cam);
        var tFR = project3D( WX, 0,  WZ, cam), tFL = project3D(-WX, 0,  WZ, cam);
        var bFR = project3D( WX, -WT, WZ, cam), bFL = project3D(-WX, -WT, WZ, cam);
        var bBR = project3D( WX, -WT, -WZ, cam);

        var colFL = rgbStr(shadeFacetRGB(tFL, tFR, bFR, [144, 166, 186], true, 14));
        var colFR = rgbStr(shadeFacetRGB(tFR, tBR, bBR, [106, 126, 146], true, 12));
        drawPoly(ctx, [tFL, tFR, bFR, bFL], colFL, '#2c3e50', 1.35);
        drawPoly(ctx, [tFR, tBR, bBR, bFR], colFR, '#2c3e50', 1.35);

        var wg = ctx.createLinearGradient(tBL.sx, tBL.sy, tFR.sx, tFR.sy);
        wg.addColorStop(0.0, '#e9f0f6');
        wg.addColorStop(1.0, '#bcccd9');
        drawPoly(ctx, [tBL, tBR, tFR, tFL], wg, '#2c3e50', 1.35);

        // Subtle warm-plum EPS cushion inside wide valley during State B fouling
        if (m > 0.08) {
          var epsC = project3D(0.02, 0.08, 0.02, cam);
          ctx.save();
          ctx.globalAlpha = m * 0.22;
          ctx.beginPath();
          ctx.ellipse(epsC.sx, epsC.sy, 38, 12, -0.14, 0, Math.PI * 2);
          ctx.fillStyle = '#7e3c4c';
          ctx.fill();
          ctx.restore();
        }

        // Build unified Painter-sorted list of active 3D pillars + low/valley biofilm beads
        var hMain = lerp(0.39, 0.59, m); // 16.0 vu optimal -> 24.2 vu tall sparse
        var rMain = lerp(0.088, 0.076, m);
        var zRows = [-0.62, 0.62];
        var drawLow = [];
        var drawHigh = [];

        // 4 corner pillars (always pinned) + 2 pairs splitting/merging on front & back edges
        for (var zi = 0; zi < zRows.length; zi++) {
          var wz = zRows[zi];
          drawLow.push({ kind: 'pillar', wx: -0.78, wz: wz, h: hMain, r: rMain, a: 1.0, zc: project3D(-0.78, 0, wz, cam).zc });
          drawLow.push({ kind: 'pillar', wx:  0.78, wz: wz, h: hMain, r: rMain, a: 1.0, zc: project3D( 0.78, 0, wz, cam).zc });
          var wxL = lerp(-0.26, 0.0, m);
          var wxR = lerp( 0.26, 0.0, m);
          drawLow.push({ kind: 'pillar', wx: wxL, wz: wz, h: hMain, r: rMain, a: 1.0, zc: project3D(wxL, 0, wz, cam).zc });
          var aRight = smoothstep((1 - m - 0.05) / 0.22);
          if (aRight > 0.02) {
            drawLow.push({ kind: 'pillar', wx: wxR, wz: wz, h: hMain, r: rMain, a: aRight, zc: project3D(wxR, 0, wz, cam).zc });
          }
        }
        // 4 middle-row pillars extruding smoothly in State A, retracting flush in State B
        var hMid = 0.39 * smoothstep((1 - m - 0.10) / 0.88);
        if (hMid > 0.02) {
          var wxMid = [-0.78, -0.26, 0.26, 0.78];
          for (var mi = 0; mi < wxMid.length; mi++) {
            drawLow.push({
              kind: 'pillar', wx: wxMid[mi], wz: 0.0, h: hMid, r: 0.088, a: 1.0,
              zc: project3D(wxMid[mi], 0, 0.0, cam).zc
            });
          }
        }

        // Project all 16 organic biofilm spheres (split into low <= 1.05 and elevated > 1.05)
        for (var bi = 0; bi < BEADS.length; bi++) {
          var bd = BEADS[bi];
          var arcLift = 0.36 * Math.sin(Math.PI * m);
          var drX = view.hoverAmp * lerp(0.05, 0.02, m) * Math.cos(t * 1.1 + bd.ph);
          var drY = view.hoverAmp * lerp(0.05, 0.02, m) * Math.sin(t * 1.3 + bd.ph);
          var bx = lerp(bd.a[0], bd.b[0], m) + drX;
          var by = lerp(bd.a[1], bd.b[1], m) + arcLift + drY;
          var bz = lerp(bd.a[2], bd.b[2], m);
          var bp = project3D(bx, by, bz, cam);
          var rad = bd.r * bp.p;
          var item = { kind: 'bead', p: bp, r: rad, mat: bd.mat, zc: bp.zc, high: by > 1.05 };
          if (item.high) drawHigh.push(item); else drawLow.push(item);
        }

        drawLow.sort(function (a, b) { return a.zc - b.zc; });
        drawHigh.sort(function (a, b) { return a.zc - b.zc; });

        function renderBead(it) {
          var rim = (it.mat === 'ivory') ? 'rgba(92, 72, 58, 0.48)' : null;
          drawRimmedSphere(ctx, it.mat, it.p.sx, it.p.sy, it.r, 1.0, rim, 0.85);
        }

        // Layer 5A: Interleaved pillars + valley beads
        for (var dl = 0; dl < drawLow.length; dl++) {
          var obj = drawLow[dl];
          if (obj.kind === 'pillar') {
            drawPillar3D(ctx, obj.wx, obj.wz, obj.h, obj.r, cam, pitch, obj.a);
          } else {
            renderBead(obj);
          }
        }

        // Layer 5B: Cradling Crimson Detachment Sweep (State A: lifts cleanly UNDER plume) / Skimming Shear (State B)
        if (optF > 0.04) {
          ctx.save();
          ctx.globalAlpha = optF;
          // Soft translucent crimson lift wake cradling beneath lifted biofilm cloud
          ctx.beginPath();
          ctx.moveTo(152, 92);
          ctx.bezierCurveTo(190, 92, 224, 68, 266, 32);
          ctx.lineTo(271, 44);
          ctx.bezierCurveTo(232, 78, 196, 99, 156, 98);
          ctx.closePath();
          ctx.fillStyle = 'rgba(140, 21, 21, 0.085)';
          ctx.fill();

          // Bold Stanford Crimson primary detachment sweep cradling cleanly underneath the cloud
          ctx.beginPath();
          ctx.moveTo(146, 94);
          ctx.bezierCurveTo(188, 94, 226, 72, 266, 38);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 2.60;
          ctx.lineCap = 'round';
          ctx.stroke();
          drawArrowHead(ctx, 228, 70, 270, 34, 6.6, 0.44, '#8C1515');
          ctx.restore();
        }
        if (m > 0.04) {
          ctx.save();
          ctx.globalAlpha = m * 0.72;
          ctx.beginPath();
          ctx.moveTo(148, 84);
          ctx.bezierCurveTo(188, 82, 224, 80, 260, 78);
          ctx.strokeStyle = '#4a6076';
          ctx.lineWidth = 1.70;
          ctx.lineCap = 'round';
          ctx.stroke();
          drawArrowHead(ctx, 224, 80, 264, 77.7, 5.2, 0.44, '#4a6076');
          ctx.restore();
        }

        // Layer 5C: Elevated detached organic biofilm beads riding buoyantly above the crimson sweep
        for (var dh = 0; dh < drawHigh.length; dh++) {
          renderBead(drawHigh[dh]);
        }

        // Layer 6: Companion dashed foreground crimson lift filament hugging lower edge of lift wake
        if (optF > 0.04) {
          ctx.save();
          ctx.globalAlpha = optF * 0.56;
          ctx.setLineDash([4.0, 3.0]);
          if (view.hoverAmp > 0.02) ctx.lineDashOffset = -t * 14 * view.hoverAmp;
          ctx.beginPath();
          ctx.moveTo(164, 100);
          ctx.bezierCurveTo(200, 96, 232, 78, 262, 52);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 1.40;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }

        drawStateTick(ctx, stateMix);
      }
    };
  }

  /* ========================================================================
     SCENE 5: biofilm-porous (Zhai & Yeo, JMBBM 2023)
     v10 Pure 3-Specimen Metallic Porous Metamaterial Triad (Zero Red):
     - Showcases ALL THREE canonical periodic porous metamaterial families
       from Zhai & Yeo (JMBBM 2023) simultaneously in an upright architectural
       triad over #f5f0e4 parchment (ZERO red parts, ZERO biofilm, ZERO glass
       box, ZERO text), unified under shared camera yaw0=-0.60, pitch0=0.53:
       1. Bottom-Left (Cool Brushed Titanium): 3x3 deeply fluted cylindrical-
          pore honeycomb monolith with outward semi-cylindrical arcade lobes
          and 9 deep concave-lit cylindrical through-bores.
       2. Top-Center (Bright Machined Stainless Steel): 2x2x2 open-cell
          orthogonal cubic strut-truss lattice (81 disjoint boxes, exact
          monotonic traversal, edge-only coplanar seam sealing, interior AO).
       3. Bottom-Right (Satin Pewter-Nickel + Lathe-Turned Cut Discs): 2x2x2
          periodic truncated-sphere granular porous lattice with exact
          analytical cut-plane half-space clipping (zero phantom bulge!).
     - Click Toggle (State A <-> State B): Smooth continuous parametric
       porosity morph (D_bar) across ALL THREE architectures simultaneously
       (open high-porosity <-> dense low-porosity), zero double-exposure.
     ======================================================================== */
  function createBiofilmPorous() {
    var H_TRUSS = 1.00;
    var STEEL_TRUSS = {
      y: [212, 220, 230],
      z: [210, 219, 229],
      x: [214, 222, 232]
    };

    function isSolidCell(ix, iy, iz) {
      if (ix < 0 || ix > 4 || iy < 0 || iy > 4 || iz < 0 || iz > 4) return false;
      var ev = ((ix & 1) === 0 ? 1 : 0) + ((iy & 1) === 0 ? 1 : 0) + ((iz & 1) === 0 ? 1 : 0);
      return ev >= 2;
    }

    /* ---- Specimen 2 (Top-Center): 2x2x2 Open-Cell Cubic Strut-Truss (81 disjoint boxes) ---- */
    function renderStrutTruss(ctx, cam, wBeam) {
      var hw = wBeam * 0.5;
      var B = [-H_TRUSS, -H_TRUSS + wBeam, -hw, hw, H_TRUSS - wBeam, H_TRUSS];

      var P = new Array(216);
      for (var vx = 0; vx < 6; vx++) {
        for (var vy = 0; vy < 6; vy++) {
          for (var vz = 0; vz < 6; vz++) {
            P[(vx * 6 + vy) * 6 + vz] = project3D(B[vx], B[vy], B[vz], cam);
          }
        }
      }
      function gp(i, j, k) { return P[(i * 6 + j) * 6 + k]; }

      function drawTrussFace(ix, iy, iz, axis, fDepth) {
        var isExt = (axis === 'x' && ix === 4) || (axis === 'y' && iy === 4) || (axis === 'z' && iz === 4);
        var ao = isExt
          ? (0.93 + 0.07 * fDepth)
          : (axis === 'y' ? (0.93 + 0.07 * fDepth) : (0.72 + 0.20 * fDepth));
        var base = STEEL_TRUSS[axis];
        var q, edgeChecks, topHighlightEdge = -1;

        if (axis === 'y') {
          q = [gp(ix, iy + 1, iz), gp(ix + 1, iy + 1, iz), gp(ix + 1, iy + 1, iz + 1), gp(ix, iy + 1, iz + 1)];
          edgeChecks = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
          if (iy === 4) topHighlightEdge = 2;
        } else if (axis === 'z') {
          q = [gp(ix, iy + 1, iz + 1), gp(ix + 1, iy + 1, iz + 1), gp(ix + 1, iy, iz + 1), gp(ix, iy, iz + 1)];
          edgeChecks = [[0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]];
        } else {
          q = [gp(ix + 1, iy + 1, iz + 1), gp(ix + 1, iy + 1, iz), gp(ix + 1, iy, iz), gp(ix + 1, iy, iz + 1)];
          edgeChecks = [[0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]];
        }

        var shaded = shadeFacetRGB(q[0], q[1], q[2], base, true, 16);
        var col = [shaded[0] * ao, shaded[1] * ao, shaded[2] * ao];
        var fillStr = rgbStr(col);

        ctx.beginPath();
        ctx.moveTo(q[0].sx, q[0].sy);
        ctx.lineTo(q[1].sx, q[1].sy);
        ctx.lineTo(q[2].sx, q[2].sy);
        ctx.lineTo(q[3].sx, q[3].sy);
        ctx.closePath();
        ctx.fillStyle = fillStr;
        ctx.fill();

        var dir = axis === 'x' ? [1, 0, 0] : (axis === 'y' ? [0, 1, 0] : [0, 0, 1]);
        var creaseW = isExt ? 0.82 : lerp(0.56, 0.70, fDepth);
        var creaseCol = isExt
          ? 'rgba(42, 50, 60, 0.80)'
          : ('rgba(42, 50, 60, ' + lerp(0.42, 0.68, fDepth).toFixed(2) + ')');

        for (var ei = 0; ei < 4; ei++) {
          var nb = edgeChecks[ei];
          var nx = ix + nb[0], ny = iy + nb[1], nz = iz + nb[2];
          var nSolid = isSolidCell(nx, ny, nz);
          var nStep = isSolidCell(nx + dir[0], ny + dir[1], nz + dir[2]);
          var isCoplanarMerge = nSolid && !nStep;

          var a = q[ei], b = q[(ei + 1) & 3];
          if (isCoplanarMerge) {
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.strokeStyle = fillStr;
            ctx.lineWidth = 0.55;
            ctx.lineCap = 'butt';
            ctx.stroke();
          } else {
            if ((ei === topHighlightEdge || (iy === 4 && axis === 'y' && ei === 1)) && !nSolid) {
              ctx.beginPath();
              ctx.moveTo(a.sx, a.sy - 0.30);
              ctx.lineTo(b.sx, b.sy - 0.30);
              ctx.strokeStyle = 'rgba(255, 253, 248, 0.52)';
              ctx.lineWidth = 0.58;
              ctx.lineCap = 'round';
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.strokeStyle = creaseCol;
            ctx.lineWidth = creaseW;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }
      }

      // Camera eye is strictly in (+x,+y,+z) octant > 5 units outside [-1,+1]^3 -> exact monotonic traversal
      for (var ix = 0; ix < 5; ix++) {
        for (var iy = 0; iy < 5; iy++) {
          for (var iz = 0; iz < 5; iz++) {
            if (!isSolidCell(ix, iy, iz)) continue;
            var fDepth = (ix + iy + iz) / 12;
            if (!isSolidCell(ix, iy + 1, iz)) drawTrussFace(ix, iy, iz, 'y', fDepth);
            if (!isSolidCell(ix, iy, iz + 1)) drawTrussFace(ix, iy, iz, 'z', fDepth);
            if (!isSolidCell(ix + 1, iy, iz)) drawTrussFace(ix, iy, iz, 'x', fDepth);
          }
        }
      }
    }

    /* ---- Specimen 1 (Bottom-Left): 3x3 Deeply Fluted Cylindrical-Pore Honeycomb (Pure Titanium) ---- */
    var H_HONEY = 0.94;
    var A_CELL = (2 * H_HONEY) / 3;
    var Y_TOP = 0.74;
    var Y_BOT = -0.74;
    var LOBE_AMP = 0.068;
    var SUB_PER_CELL = 5;
    var BORE_CENTERS = [-A_CELL, 0.0, A_CELL];

    function lobeOut(uLoc) {
      return LOBE_AMP * Math.sin(Math.PI * uLoc);
    }

    function projectCircleY(cx, y, cz, rad, segs, cam) {
      var pts = [];
      for (var s = 0; s < segs; s++) {
        var ang = (s / segs) * Math.PI * 2;
        pts.push(project3D(cx + rad * Math.cos(ang), y, cz + rad * Math.sin(ang), cam));
      }
      return pts;
    }

    function renderHoneycomb(ctx, cam, rPore) {
      // 1. Fluted +z front-left vertical wall (15 shaded vertical strips)
      var zTopPts = [];
      var zBotPts = [];
      for (var ci = 0; ci < 3; ci++) {
        var x0 = -H_HONEY + ci * A_CELL;
        for (var si = 0; si <= SUB_PER_CELL; si++) {
          if (ci > 0 && si === 0) continue;
          var u = si / SUB_PER_CELL;
          var wx = x0 + u * A_CELL;
          var wz = H_HONEY + lobeOut(u);
          zTopPts.push(project3D(wx, Y_TOP, wz, cam));
          zBotPts.push(project3D(wx, Y_BOT, wz, cam));
        }
      }
      var nZ = zTopPts.length - 1;
      for (var zi = 0; zi < nZ; zi++) {
        var quadZ = [zTopPts[zi], zTopPts[zi + 1], zBotPts[zi + 1], zBotPts[zi]];
        var colZ = rgbStr(shadeFacetRGB(quadZ[0], quadZ[1], quadZ[2], [194, 206, 218], true, 16));
        drawPoly(ctx, quadZ, colZ, null, 0);
        if (zi > 0 && (zi % SUB_PER_CELL) !== 0) {
          ctx.beginPath();
          ctx.moveTo(zTopPts[zi].sx, zTopPts[zi].sy);
          ctx.lineTo(zBotPts[zi].sx, zBotPts[zi].sy);
          ctx.strokeStyle = colZ;
          ctx.lineWidth = 0.58;
          ctx.lineCap = 'butt';
          ctx.stroke();
        }
      }

      // 2. Fluted +x front-right vertical wall (15 shaded vertical strips)
      var xTopPts = [];
      var xBotPts = [];
      for (var cj = 0; cj < 3; cj++) {
        var z0 = -H_HONEY + cj * A_CELL;
        for (var sj = 0; sj <= SUB_PER_CELL; sj++) {
          if (cj > 0 && sj === 0) continue;
          var uj = sj / SUB_PER_CELL;
          var wz2 = z0 + uj * A_CELL;
          var wx2 = H_HONEY + lobeOut(uj);
          xTopPts.push(project3D(wx2, Y_TOP, wz2, cam));
          xBotPts.push(project3D(wx2, Y_BOT, wz2, cam));
        }
      }
      var nX = xTopPts.length - 1;
      for (var xi = 0; xi < nX; xi++) {
        var uMid = ((xi % SUB_PER_CELL) + 0.5) / SUB_PER_CELL;
        var fluteMod = 1.0 + 0.088 * Math.cos(Math.PI * uMid);
        var quadX = [xTopPts[xi + 1], xTopPts[xi], xBotPts[xi], xBotPts[xi + 1]];
        var shX = shadeFacetRGB(quadX[0], quadX[1], quadX[2], [198, 210, 222], true, 14);
        var colX = rgbStr([shX[0] * fluteMod, shX[1] * fluteMod, shX[2] * fluteMod]);
        drawPoly(ctx, quadX, colX, null, 0);
        if (xi > 0 && (xi % SUB_PER_CELL) !== 0) {
          ctx.beginPath();
          ctx.moveTo(xTopPts[xi].sx, xTopPts[xi].sy);
          ctx.lineTo(xBotPts[xi].sx, xBotPts[xi].sy);
          ctx.strokeStyle = colX;
          ctx.lineWidth = 0.58;
          ctx.lineCap = 'butt';
          ctx.stroke();
        }
      }

      // Delicate vertical flute valley creases
      ctx.lineCap = 'round';
      for (var vg = 1; vg <= 2; vg++) {
        var idx = vg * SUB_PER_CELL;
        ctx.beginPath();
        ctx.moveTo(zTopPts[idx].sx, zTopPts[idx].sy);
        ctx.lineTo(zBotPts[idx].sx, zBotPts[idx].sy);
        ctx.strokeStyle = 'rgba(42, 54, 68, 0.44)';
        ctx.lineWidth = 0.54;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(xTopPts[idx].sx, xTopPts[idx].sy);
        ctx.lineTo(xBotPts[idx].sx, xBotPts[idx].sy);
        ctx.strokeStyle = 'rgba(38, 50, 64, 0.48)';
        ctx.lineWidth = 0.54;
        ctx.stroke();
      }

      // Outer vertical silhouette + scalloped bottom edge
      ctx.beginPath();
      ctx.moveTo(zTopPts[0].sx, zTopPts[0].sy);
      ctx.lineTo(zBotPts[0].sx, zBotPts[0].sy);
      for (var bz = 1; bz <= nZ; bz++) ctx.lineTo(zBotPts[bz].sx, zBotPts[bz].sy);
      for (var bx = nX - 1; bx >= 0; bx--) ctx.lineTo(xBotPts[bx].sx, xBotPts[bx].sy);
      ctx.lineTo(xTopPts[0].sx, xTopPts[0].sy);
      ctx.strokeStyle = 'rgba(42, 50, 60, 0.84)';
      ctx.lineWidth = 0.86;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Front-center vertical corner spine
      ctx.beginPath();
      ctx.moveTo(zTopPts[nZ].sx, zTopPts[nZ].sy);
      ctx.lineTo(zBotPts[nZ].sx, zBotPts[nZ].sy);
      ctx.strokeStyle = 'rgba(42, 50, 60, 0.72)';
      ctx.lineWidth = 0.78;
      ctx.stroke();

      // 3. Unified 4-sided scalloped top plateau (100% pure cool brushed titanium)
      var topPoly = [];
      for (var bci = 0; bci < 3; bci++) {
        var bx0 = -H_HONEY + bci * A_CELL;
        for (var bsi = 0; bsi <= SUB_PER_CELL; bsi++) {
          if (bci > 0 && bsi === 0) continue;
          var bu = bsi / SUB_PER_CELL;
          topPoly.push(project3D(bx0 + bu * A_CELL, Y_TOP, -H_HONEY - lobeOut(bu), cam));
        }
      }
      for (var rci = 1; rci <= nX; rci++) topPoly.push(xTopPts[rci]);
      for (var fci = nZ - 1; fci >= 0; fci--) topPoly.push(zTopPts[fci]);
      for (var lci = 2; lci >= 0; lci--) {
        var lz0 = -H_HONEY + lci * A_CELL;
        for (var lsi = SUB_PER_CELL - 1; lsi >= 0; lsi--) {
          if (lci === 0 && lsi === 0) continue;
          var lu = lsi / SUB_PER_CELL;
          topPoly.push(project3D(-H_HONEY - lobeOut(lu), Y_TOP, lz0 + lu * A_CELL, cam));
        }
      }

      var topL = project3D(-H_HONEY, Y_TOP, -H_HONEY, cam);
      var topR = project3D( H_HONEY, Y_TOP,  H_HONEY, cam);
      var stGrad = ctx.createLinearGradient(topL.sx, topL.sy, topR.sx, topR.sy);
      stGrad.addColorStop(0.0, '#e5ecf3');
      stGrad.addColorStop(0.55, '#d0dce8');
      stGrad.addColorStop(1.0, '#becdd9');
      drawPoly(ctx, topPoly, stGrad, 'rgba(42, 50, 60, 0.84)', 0.85);

      // Subtle warm-white studio bevel along front-left and front-right top scalloped lips
      ctx.beginPath();
      ctx.moveTo(zTopPts[0].sx, zTopPts[0].sy - 0.35);
      for (var hz = 1; hz <= nZ; hz++) ctx.lineTo(zTopPts[hz].sx, zTopPts[hz].sy - 0.35);
      for (var hx = nX - 1; hx >= 0; hx--) ctx.lineTo(xTopPts[hx].sx, xTopPts[hx].sy - 0.35);
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.54)';
      ctx.lineWidth = 0.60;
      ctx.stroke();

      // 4. All 9 Deep 3D Cylindrical Through-Bores (inverted concave inner lighting + deep abyss)
      for (var gx = 0; gx < 3; gx++) {
        for (var gz = 0; gz < 3; gz++) {
          var cxB = BORE_CENTERS[gx], czB = BORE_CENTERS[gz];
          var rimPts = projectCircleY(cxB, Y_TOP, czB, rPore, 24, cam);
          var deepPts = projectCircleY(cxB + 0.018, Y_TOP - 0.125, czB - 0.014, rPore * 0.99, 24, cam);
          var cP = project3D(cxB, Y_TOP, czB, cam);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(rimPts[0].sx, rimPts[0].sy);
          for (var r1 = 1; r1 < rimPts.length; r1++) ctx.lineTo(rimPts[r1].sx, rimPts[r1].sy);
          ctx.closePath();
          ctx.clip();

          var bGrad = ctx.createLinearGradient(cP.sx - 7.5, cP.sy + 1.5, cP.sx + 7.5, cP.sy - 2.0);
          bGrad.addColorStop(0.0, '#364758');
          bGrad.addColorStop(0.55, '#687e94');
          bGrad.addColorStop(1.0, '#aabdd0');
          ctx.fillStyle = bGrad;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(deepPts[0].sx, deepPts[0].sy);
          for (var d1 = 1; d1 < deepPts.length; d1++) ctx.lineTo(deepPts[d1].sx, deepPts[d1].sy);
          ctx.closePath();
          ctx.fillStyle = '#1b2735';
          ctx.fill();
          ctx.restore();

          // Delicate bright catch-light along front-lower chamfer lip + jewel-scale rim outline
          ctx.beginPath();
          for (var al = 0; al <= 9; al++) {
            var rp = rimPts[al];
            if (al === 0) ctx.moveTo(rp.sx, rp.sy + 0.35);
            else ctx.lineTo(rp.sx, rp.sy + 0.35);
          }
          ctx.strokeStyle = 'rgba(255, 253, 248, 0.46)';
          ctx.lineWidth = 0.50;
          ctx.stroke();

          drawPoly(ctx, rimPts, null, 'rgba(38, 48, 60, 0.80)', 0.68);
        }
      }
    }

    /* ---- Specimen 3 (Bottom-Right): 2x2x2 Periodic Truncated-Sphere Metamaterial ---- */
    var SPHERE_OFFSETS = [];
    for (var sxI = -1; sxI <= 1; sxI += 2) {
      for (var syI = -1; syI <= 1; syI += 2) {
        for (var szI = -1; szI <= 1; szI += 2) {
          SPHERE_OFFSETS.push([sxI, syI, szI]);
        }
      }
    }
    var D_CUT = 0.420; // Fixed RVE boundary cut-planes (x,z = +0.920): R_B=0.580 < sqrt(2)*0.420=0.594

    // Andrew's monotone-chain 2D convex hull for exact truncated-sphere silhouettes
    function convexHull2D(pts) {
      if (pts.length <= 3) return pts;
      var s = pts.slice().sort(function (a, b) {
        return a.sx !== b.sx ? a.sx - b.sx : a.sy - b.sy;
      });
      function cross(o, a, b) {
        return (a.sx - o.sx) * (b.sy - o.sy) - (a.sy - o.sy) * (b.sx - o.sx);
      }
      var lower = [];
      for (var i = 0; i < s.length; i++) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], s[i]) <= 0) lower.pop();
        lower.push(s[i]);
      }
      var upper = [];
      for (var j = s.length - 1; j >= 0; j--) {
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], s[j]) <= 0) upper.pop();
        upper.push(s[j]);
      }
      lower.pop();
      upper.pop();
      return lower.concat(upper);
    }

    function renderTruncatedSpheres(ctx, cam, R, stateM) {
      var rc = Math.sqrt(Math.max(0.001, R * R - D_CUT * D_CUT));
      // Exact world-space camera eye for project3D (x1=0, y2=0, z2=+D)
      var eyeX = -cam.D * cam.cp * cam.syaw;
      var eyeY =  cam.D * cam.sp;
      var eyeZ =  cam.D * cam.cp * cam.cyaw;

      // Project & sort all 8 spheres strictly back-to-front by camera depth zc
      var items = [];
      for (var i = 0; i < SPHERE_OFFSETS.length; i++) {
        var o = SPHERE_OFFSETS[i];
        var px = o[0] * 0.50, py = o[1] * 0.50, pz = o[2] * 0.50;
        var cp = project3D(px, py, pz, cam);
        items.push({
          ix: o[0], iy: o[1], iz: o[2],
          px: px, py: py, pz: pz,
          p: cp, zc: cp.zc,
          ao: 0.78 + 0.22 * ((o[0] + o[1] + o[2] + 3) / 6)
        });
      }
      items.sort(function (a, b) { return a.zc - b.zc; });

      function projectCutDisc(px, py, pz, axis, rad, segs) {
        var pts = [];
        for (var k = 0; k < segs; k++) {
          var ang = (k / segs) * Math.PI * 2;
          var ca = Math.cos(ang), sa = Math.sin(ang);
          if (axis === 'z') {
            pts.push(project3D(px + rad * ca, py + rad * sa, pz + D_CUT, cam));
          } else {
            pts.push(project3D(px + D_CUT, py + rad * sa, pz + rad * ca, cam));
          }
        }
        return pts;
      }

      var drewCavity = false;
      var cenP = project3D(0, 0, 0, cam);
      var cutDiscQueue = [];

      // PASS 1: Exact convex-hull truncated sphere silhouettes (back-to-front, zero phantom cap bulge!)
      for (var si = 0; si < items.length; si++) {
        var sp = items[si];

        if (!drewCavity && sp.zc >= cenP.zc) {
          drewCavity = true;
          var cavR = 13.5 * (1 - 0.22 * stateM);
          var cg = ctx.createRadialGradient(cenP.sx, cenP.sy, 1, cenP.sx, cenP.sy, cavR);
          cg.addColorStop(0.0, 'rgba(34, 44, 56, ' + lerp(0.26, 0.12, stateM).toFixed(3) + ')');
          cg.addColorStop(1.0, 'rgba(34, 44, 56, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cenP.sx, cenP.sy, cavR, 0, Math.PI * 2);
          ctx.fill();
        }

        var vx = eyeX - sp.px, vy = eyeY - sp.py, vz = eyeZ - sp.pz;
        var dist = Math.hypot(vx, vy, vz) || 1;
        var ux = vx / dist, uy = vy / dist, uz = vz / dist;
        // Orthonormal basis (eu, ev) for exact perspective 3D horizon circle on sphere
        var eu = norm3(uz, 0, -ux);
        var ev = norm3(uy * eu[2] - uz * eu[1], uz * eu[0] - ux * eu[2], ux * eu[1] - uy * eu[0]);
        var shift = (R * R) / dist;
        var rLimb = R * Math.sqrt(Math.max(0.01, 1 - (R * R) / (dist * dist)));
        var xMax = sp.px + D_CUT + 1e-5;
        var zMax = sp.pz + D_CUT + 1e-5;

        var hullPts = [];
        var nLimb = 48;
        for (var li = 0; li < nLimb; li++) {
          var phi = (li / nLimb) * Math.PI * 2;
          var cph = Math.cos(phi), sph = Math.sin(phi);
          var qx = sp.px + shift * ux + rLimb * (cph * eu[0] + sph * ev[0]);
          var qy = sp.py + shift * uy + rLimb * (cph * eu[1] + sph * ev[1]);
          var qz = sp.pz + shift * uz + rLimb * (cph * eu[2] + sph * ev[2]);
          if (sp.ix > 0 && qx > xMax) continue;
          if (sp.iz > 0 && qz > zMax) continue;
          hullPts.push(project3D(qx, qy, qz, cam));
        }

        if (sp.iz > 0) {
          var discZ = projectCutDisc(sp.px, sp.py, sp.pz, 'z', rc, 28);
          for (var dz = 0; dz < discZ.length; dz++) hullPts.push(discZ[dz]);
          cutDiscQueue.push({ axis: 'z', px: sp.px, py: sp.py, pz: sp.pz, pts: discZ });
        }
        if (sp.ix > 0) {
          var discX = projectCutDisc(sp.px, sp.py, sp.pz, 'x', rc, 28);
          for (var dx = 0; dx < discX.length; dx++) hullPts.push(discX[dx]);
          cutDiscQueue.push({ axis: 'x', px: sp.px, py: sp.py, pz: sp.pz, pts: discX });
        }

        var sil = convexHull2D(hullPts);
        var rs = R * cam.k * sp.p.p;
        var ao = sp.ao;
        var s0 = rgbStr([236 * ao + 14 * (1 - ao), 241 * ao + 14 * (1 - ao), 247 * ao + 14 * (1 - ao)]);
        var s1 = rgbStr([184 * ao, 194 * ao, 206 * ao]);
        var s2 = rgbStr([118 * ao, 130 * ao, 145 * ao]);
        var s3 = rgbStr([78 * ao, 88 * ao, 102 * ao]);
        var s4 = rgbStr([96 * ao, 106 * ao, 118 * ao]);
        var sg = ctx.createRadialGradient(
          sp.p.sx - rs * 0.34, sp.p.sy - rs * 0.38, rs * 0.06,
          sp.p.sx, sp.p.sy, rs * 1.04
        );
        sg.addColorStop(0.00, s0);
        sg.addColorStop(0.32, s1);
        sg.addColorStop(0.72, s2);
        sg.addColorStop(0.92, s3);
        sg.addColorStop(1.00, s4);

        drawPoly(ctx, sil, sg, 'rgba(42, 48, 56, ' + (0.64 + 0.18 * ao).toFixed(2) + ')', 0.82);
      }

      // PASS 2: Dedicated coplanar RVE cut-disc pass AFTER all 8 spheres (Euclidean-exact 100% unoccluded!)
      for (var qi = 0; qi < cutDiscQueue.length; qi++) {
        var cd = cutDiscQueue[qi];
        var dAxis = cd.axis;
        var dPts = cd.pts;
        var dc = project3D(
          cd.px + (dAxis === 'x' ? D_CUT : 0),
          cd.py,
          cd.pz + (dAxis === 'z' ? D_CUT : 0),
          cam
        );
        var dg = ctx.createLinearGradient(dc.sx - 6, dc.sy - 6, dc.sx + 6, dc.sy + 6);
        if (dAxis === 'z') {
          dg.addColorStop(0.0, '#dfe5ec');
          dg.addColorStop(1.0, '#c2ccd8');
        } else {
          dg.addColorStop(0.0, '#adb7c4');
          dg.addColorStop(1.0, '#8d98a8');
        }
        drawPoly(ctx, dPts, dg, 'rgba(42, 48, 56, 0.82)', 0.70);

        // Crisp upper-left / upper-front specular bevel catch-light along machined disc rim
        var ba0 = (dAxis === 'z') ? 5 : 1;
        var ba1 = (dAxis === 'z') ? 15 : 10;
        ctx.beginPath();
        for (var ba = ba0; ba <= ba1; ba++) {
          var bp = dPts[ba % dPts.length];
          if (ba === ba0) ctx.moveTo(bp.sx, bp.sy);
          else ctx.lineTo(bp.sx, bp.sy);
        }
        ctx.strokeStyle = dAxis === 'z' ? 'rgba(255, 253, 248, 0.68)' : 'rgba(238, 243, 249, 0.44)';
        ctx.lineWidth = 0.44;
        ctx.stroke();
      }
    }

    return {
      render: function (ctx, t, view, stateMix) {
        var m = smoothstep(stateMix);
        var sway = view.hoverAmp * 0.022 * Math.sin(t * 0.55);
        var yaw = -0.60 + view.px * 0.08 + sway;
        var pitch = 0.53 - view.py * 0.04;

        // Calm phase-staggered buoyancy strictly during hover (0 at rest!)
        var bob1 = view.hoverAmp * 0.70 * Math.sin(t * 0.70);
        var bob2 = view.hoverAmp * 0.70 * Math.sin(t * 0.70 + 2.1);
        var bob3 = view.hoverAmp * 0.70 * Math.sin(t * 0.70 + 4.2);

        // Tight grounded contact shadows clear of drawStateTick (y = 187.5)
        drawContactShadow(ctx, 144, 104.5, 27, 5.5, 0.055);
        drawContactShadow(ctx,  64, 169.5, 31, 6.2, 0.105);
        drawContactShadow(ctx, 223, 170.0, 29, 6.0, 0.105);

        // 1. Top-Center (Specimen 2): 2x2x2 Open-Cell Cubic Strut-Truss (Bright Stainless Steel)
        var cam2 = makeCamera(144, 57.0 + bob2, 29.5, 14.0, yaw, pitch);
        renderStrutTruss(ctx, cam2, lerp(0.205, 0.330, m));

        // 2. Bottom-Left (Specimen 1): 3x3 Deeply Fluted Cylindrical-Pore Honeycomb (Cool Titanium)
        var cam1 = makeCamera(64, 123.0 + bob1, 30.0, 14.0, yaw, pitch);
        renderHoneycomb(ctx, cam1, lerp(0.215, 0.152, m));

        // 3. Bottom-Right (Specimen 3): 2x2x2 Periodic Truncated-Sphere Lattice (Satin Pewter-Nickel)
        var cam3 = makeCamera(223, 123.0 + bob3, 31.0, 14.0, yaw, pitch);
        renderTruncatedSpheres(ctx, cam3, lerp(0.500, 0.580, m), m);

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

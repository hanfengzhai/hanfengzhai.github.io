/* ==========================================================================
   Code Page: Unified Interactive 3D Canvas2D Schematics Engine (Round 2 Polish)
   Zero dependencies · HiDPI Retina · Shared Blinn-Phong Metallic Sprites
   Virtual space: 288 x 192 (exact 3:2) · Seamless #f5f0e4 archival parchment
   Scenes (declarative registry — zero ad-hoc per-figure scripts):
     1. opendis           -> Hero open steel chamber + high emerging crimson H-junction
     2. dislocation-links -> Sculpted {111} crimson bow | Sharp convex semi-log tail
     3. gnn-polyplas      -> Inset 7-grain Voronoi FEM slab + haloed 1-hop subgraph star
     4. matdes-bench      -> Topographic race + summit target ring + upright 3-atom triad
     5. pylamdo           -> Pinched 1D GP ribbon <-> 4 tangent-capped active pillars
     6. bubblenet         -> Confined microchannel cap-bubble + L->R 3-branch semi-PINN
     7. dft-qe            -> Non-eclipsing 5-atom tetrahedron + smooth periodic Bloch wave
   ========================================================================== */
(function () {
  'use strict';

  var W_REF = 288;
  var H_REF = 192;

  // Luminous parchment-calibrated metallic sphere shaders (parity with /research/)
  var SPHERE_PALETTES = {
    steel: {
      stops: ['#f2f6fa', '#a5bad0', '#5e748b', '#2f4052', '#70879e'],
      rim: 'rgba(42, 58, 74, 0.38)',
      glint: 0.78
    },
    pewter: {
      stops: ['#ffffff', '#dce5ee', '#8da0b4', '#46586b', '#869aae'],
      rim: 'rgba(54, 70, 88, 0.42)',
      glint: 0.80
    },
    pearl: {
      stops: ['#ffffff', '#f5f7fa', '#d3dce4', '#7e8f9f', '#b4c0cc'],
      rim: 'rgba(66, 80, 96, 0.42)',
      glint: 0.84
    },
    plum: {
      stops: ['#f7ebee', '#b896a2', '#7e4a59', '#3f242f', '#724656'],
      rim: 'rgba(56, 30, 42, 0.40)',
      glint: 0.72
    },
    cardinal: {
      stops: ['#fde8ea', '#dc5e6c', '#a42233', '#54121c', '#88202f'],
      rim: 'rgba(78, 16, 26, 0.46)',
      glint: 0.82
    }
  };

  // Studio key light (top-left-front)
  var LIGHT_LEN = Math.hypot(-0.48, 0.68, 0.56);
  var LX = -0.48 / LIGHT_LEN;
  var LY = 0.68 / LIGHT_LEN;
  var LZ = 0.56 / LIGHT_LEN;
  var HX_R = LX, HY_R = LY, HZ_R = LZ + 1;
  var H_LEN = Math.hypot(HX_R, HY_R, HZ_R);
  var HX = HX_R / H_LEN, HY = HY_R / H_LEN, HZ = HZ_R / H_LEN;

  var SPRITE_SIZE = 96;
  var sphereSprites = null;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function mixRGB(a, b, t) {
    var u = clamp(t, 0, 1);
    return [
      Math.round(a[0] + (b[0] - a[0]) * u),
      Math.round(a[1] + (b[1] - a[1]) * u),
      Math.round(a[2] + (b[2] - a[2]) * u)
    ];
  }

  function rgbStr(rgb, alpha) {
    if (alpha === undefined || alpha >= 0.999) {
      return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
    }
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha.toFixed(3) + ')';
  }

  function makeCamera(cx, cy, k, D, psi, phi) {
    return {
      cx: cx, cy: cy, k: k, D: D,
      cp: Math.cos(psi), sp: Math.sin(psi),
      ct: Math.cos(phi), st: Math.sin(phi)
    };
  }

  function project3D(x, y, z, cam) {
    var x1 = x * cam.cp + z * cam.sp;
    var z1 = -x * cam.sp + z * cam.cp;
    var xc = x1;
    var yc = y * cam.ct - z1 * cam.st;
    var zc = y * cam.st + z1 * cam.ct;
    var p = cam.D / (cam.D - zc);
    return {
      sx: cam.cx + xc * cam.k * p,
      sy: cam.cy - yc * cam.k * p,
      p: p,
      xc: xc,
      yc: yc,
      zc: zc
    };
  }

  function shadeFacetRGB(p0, p1, p2, baseRGB, flipBack, specStrength) {
    var ax = p1.xc - p0.xc, ay = p1.yc - p0.yc, az = p1.zc - p0.zc;
    var bx = p2.xc - p0.xc, by = p2.yc - p0.yc, bz = p2.zc - p0.zc;
    var nx = ay * bz - az * by;
    var ny = az * bx - ax * bz;
    var nz = ax * by - ay * bx;
    var nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    if (flipBack && nz < 0) {
      nx = -nx; ny = -ny; nz = -nz;
    }
    var diff = Math.max(0, nx * LX + ny * LY + nz * LZ);
    var ndh = Math.max(0, nx * HX + ny * HY + nz * HZ);
    var spec = (specStrength || 20) * Math.pow(ndh, 22);
    var lit = 0.56 + 0.44 * diff;
    return [
      clamp(Math.round(baseRGB[0] * lit + spec), 0, 255),
      clamp(Math.round(baseRGB[1] * lit + spec), 0, 255),
      clamp(Math.round(baseRGB[2] * lit + spec), 0, 255)
    ];
  }

  function ensureSphereSprites() {
    if (sphereSprites) return sphereSprites;
    sphereSprites = {};
    var half = SPRITE_SIZE / 2;
    var r = half - 3;
    Object.keys(SPHERE_PALETTES).forEach(function (name) {
      var pal = SPHERE_PALETTES[name];
      var c = document.createElement('canvas');
      c.width = SPRITE_SIZE;
      c.height = SPRITE_SIZE;
      var g = c.getContext('2d');
      var grad = g.createRadialGradient(
        half - r * 0.34, half - r * 0.34, r * 0.04,
        half, half, r
      );
      grad.addColorStop(0.00, pal.stops[0]);
      grad.addColorStop(0.24, pal.stops[1]);
      grad.addColorStop(0.58, pal.stops[2]);
      grad.addColorStop(0.86, pal.stops[3]);
      grad.addColorStop(1.00, pal.stops[4]);

      g.beginPath();
      g.arc(half, half, r, 0, Math.PI * 2);
      g.fillStyle = grad;
      g.fill();

      var glint = g.createRadialGradient(
        half - r * 0.36, half - r * 0.38, 0,
        half - r * 0.36, half - r * 0.38, r * 0.32
      );
      glint.addColorStop(0, 'rgba(255,255,255,' + pal.glint.toFixed(2) + ')');
      glint.addColorStop(0.55, 'rgba(255,255,255,0.16)');
      glint.addColorStop(1, 'rgba(255,255,255,0)');
      g.beginPath();
      g.arc(half, half, r, 0, Math.PI * 2);
      g.fillStyle = glint;
      g.fill();

      g.beginPath();
      g.arc(half, half, r - 0.5, 0, Math.PI * 2);
      g.strokeStyle = pal.rim;
      g.lineWidth = 1.1;
      g.stroke();

      sphereSprites[name] = c;
    });
    return sphereSprites;
  }

  function drawSphereSprite(ctx, material, sx, sy, radius, dimAlpha) {
    if (radius <= 0.4) return;
    var sprites = ensureSphereSprites();
    var sprite = sprites[material] || sprites.steel;
    var drawR = radius / ((SPRITE_SIZE / 2 - 3) / (SPRITE_SIZE / 2));
    ctx.drawImage(sprite, sx - drawR, sy - drawR, drawR * 2, drawR * 2);
    if (dimAlpha && dimAlpha > 0.01) {
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 240, 228, ' + clamp(dimAlpha, 0, 0.55).toFixed(3) + ')';
      ctx.fill();
    }
  }

  function drawContactShadow(ctx, cx, cy, rx, ry, peakAlpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
    var a0 = peakAlpha || 0.10;
    g.addColorStop(0, 'rgba(68, 58, 46, ' + a0.toFixed(3) + ')');
    g.addColorStop(0.55, 'rgba(68, 58, 46, ' + (a0 * 0.42).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(68, 58, 46, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrowHead(ctx, x0, y0, x1, y1, len, halfAngle, color) {
    var ang = Math.atan2(y1 - y0, x1 - x0);
    var a = halfAngle || 0.42;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - len * Math.cos(ang - a), y1 - len * Math.sin(ang - a));
    ctx.lineTo(x1 - len * Math.cos(ang + a), y1 - len * Math.sin(ang + a));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawQuad(ctx, pts, fill, stroke, lineWidth) {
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
      ctx.lineWidth = lineWidth || 0.85;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function drawShadedRod(ctx, p0, p1, width, color, sheenColor) {
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (sheenColor && width >= 1.6) {
      ctx.beginPath();
      ctx.moveTo(p0.sx - 0.35, p0.sy - 0.55);
      ctx.lineTo(p1.sx - 0.35, p1.sy - 0.55);
      ctx.strokeStyle = sheenColor;
      ctx.lineWidth = Math.max(0.55, width * 0.28);
      ctx.stroke();
    }
  }

  // Exact 2D Sutherland-Hodgman polygon half-plane clip: keep a*x + b*y <= c
  function clipPoly2D(poly, a, b, c) {
    var out = [];
    var n = poly.length;
    if (!n) return out;
    for (var i = 0; i < n; i++) {
      var p1 = poly[i];
      var p2 = poly[(i + 1) % n];
      var d1 = a * p1[0] + b * p1[1] - c;
      var d2 = a * p2[0] + b * p2[1] - c;
      var in1 = d1 <= 1e-6;
      var in2 = d2 <= 1e-6;
      if (in1 && in2) {
        out.push(p2);
      } else if (in1 && !in2) {
        var t1 = d1 / (d1 - d2);
        out.push([p1[0] + (p2[0] - p1[0]) * t1, p1[1] + (p2[1] - p1[1]) * t1]);
      } else if (!in1 && in2) {
        var t2 = d1 / (d1 - d2);
        out.push([p1[0] + (p2[0] - p1[0]) * t2, p1[1] + (p2[1] - p1[1]) * t2]);
        out.push(p2);
      }
    }
    return out;
  }

  /* ========================================================================
     SCENE 1: OpenDiS — Hero Open Steel Box + High Emerging Crimson H-Junction
     Round 2 Polish: larger heroic scale matching grid weight, trimmed flaps,
     and H-junction elevated clearly above the rim into bright parchment sky.
     ======================================================================== */
  function createOpenDiS() {
    var H_BOT = -0.68;
    var H_RIM = 0.20;
    var S = 0.86;

    function evalQuad3(p0, pc, p1, u) {
      var omt = 1 - u;
      return [
        omt * omt * p0[0] + 2 * omt * u * pc[0] + u * u * p1[0],
        omt * omt * p0[1] + 2 * omt * u * pc[1] + u * u * p1[1],
        omt * omt * p0[2] + 2 * omt * u * pc[2] + u * u * p1[2]
      ];
    }

    function sampleArm(p0, pc, p1, steps, cam) {
      var pts = [];
      for (var i = 0; i <= steps; i++) {
        var u = i / steps;
        var q = evalQuad3(p0, pc, p1, u);
        var pr = project3D(q[0], q[1], q[2], cam);
        pr.wy = q[1];
        pts.push(pr);
      }
      return pts;
    }

    function drawSplitCurve(ctx, pts, drawBelow, width, color, sheen) {
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        var yMid = 0.5 * (a.wy + b.wy);
        if ((drawBelow && yMid <= H_RIM) || (!drawBelow && yMid > H_RIM)) {
          drawShadedRod(ctx, a, b, width, color, sheen);
        }
      }
    }

    return {
      initState: function () { return { pulse: 0 }; },
      onAction: function (st) { st.pulse = 1.0; },
      update: function (dt, st) {
        if (st.pulse > 0) st.pulse = Math.max(0, st.pulse - dt * 0.85);
      },
      isActive: function (st) { return st.pulse > 0.008; },
      render: function (ctx, t, view, st) {
        var psi = 0.70 + view.orbitYaw + view.ptrX * 0.14;
        var phi = 0.45 + view.orbitPitch - view.ptrY * 0.08;
        var cam = makeCamera(144, 118, 53.0, 13.5, psi, phi);

        drawContactShadow(ctx, 144, 174, 88, 11, 0.10);

        var b00 = project3D(-S, H_BOT, -S, cam);
        var b10 = project3D( S, H_BOT, -S, cam);
        var b11 = project3D( S, H_BOT,  S, cam);
        var b01 = project3D(-S, H_BOT,  S, cam);
        var t00 = project3D(-S, H_RIM, -S, cam);
        var t10 = project3D( S, H_RIM, -S, cam);
        var t11 = project3D( S, H_RIM,  S, cam);
        var t01 = project3D(-S, H_RIM,  S, cam);

        // Trimmed architectural flaps so the upper H-junction sits against open parchment sky
        var flapBackL = [
          t00, t10,
          project3D( S, H_RIM + 0.19, -S - 0.34, cam),
          project3D(-S, H_RIM + 0.19, -S - 0.34, cam)
        ];
        var flapBackR = [
          t10, t11,
          project3D( S + 0.34, H_RIM + 0.18,  S, cam),
          project3D( S + 0.34, H_RIM + 0.18, -S, cam)
        ];
        var flapFrontL = [
          t00, t01,
          project3D(-S - 0.38, H_RIM - 0.08,  S, cam),
          project3D(-S - 0.38, H_RIM - 0.08, -S, cam)
        ];
        var flapFrontR = [
          t01, t11,
          project3D( S, H_RIM - 0.08, S + 0.38, cam),
          project3D(-S, H_RIM - 0.08, S + 0.38, cam)
        ];

        var edgeCol = 'rgba(42, 58, 74, 0.48)';

        // LAYER 1: Back flaps + recessed dark interior cavity + periodic floor grid
        drawQuad(ctx, flapBackL, rgbStr(shadeFacetRGB(flapBackL[0], flapBackL[1], flapBackL[2], [218, 228, 238], true, 22)), edgeCol, 0.9);
        drawQuad(ctx, flapBackR, rgbStr(shadeFacetRGB(flapBackR[0], flapBackR[1], flapBackR[2], [198, 211, 224], true, 18)), edgeCol, 0.9);
        drawQuad(ctx, [b00, b10, b11, b01], '#44576a', 'rgba(30, 42, 54, 0.42)', 0.8);
        drawQuad(ctx, [b00, b10, t10, t00], '#5e7489', edgeCol, 0.85);
        drawQuad(ctx, [b10, b11, t11, t10], '#4e6378', edgeCol, 0.85);

        ctx.strokeStyle = 'rgba(218, 228, 238, 0.18)';
        ctx.lineWidth = 0.7;
        for (var g = -1; g <= 1; g += 2) {
          var gx = g * 0.36;
          var ga = project3D(gx, H_BOT + 0.01, -S, cam), gb = project3D(gx, H_BOT + 0.01, S, cam);
          ctx.beginPath(); ctx.moveTo(ga.sx, ga.sy); ctx.lineTo(gb.sx, gb.sy); ctx.stroke();
          var gc = project3D(-S, H_BOT + 0.01, gx, cam), gd = project3D(S, H_BOT + 0.01, gx, cam);
          ctx.beginPath(); ctx.moveTo(gc.sx, gc.sy); ctx.lineTo(gd.sx, gd.sy); ctx.stroke();
        }

        // Dynamic Burgers-conserving H-junction riding clearly ABOVE the box rim
        var idleBreath = Math.sin((Math.PI * 2 / 11.0) * t) * (view.hovering ? 0.14 : 0.07);
        var reactionDip = st.pulse > 0 ? Math.sin(st.pulse * Math.PI) * 0.55 : 0;
        var halfLen = clamp(0.45 + idleBreath - reactionDip * 0.34, 0.14, 0.58);
        var jCenter = [-0.02, 0.78, 0.02];
        var jDir = [0.76, 0.16, 0.40];
        var j1 = [jCenter[0] - jDir[0] * halfLen, jCenter[1] - jDir[1] * halfLen, jCenter[2] - jDir[2] * halfLen];
        var j2 = [jCenter[0] + jDir[0] * halfLen, jCenter[1] + jDir[1] * halfLen, jCenter[2] + jDir[2] * halfLen];

        // 2 lower arms anchored deep inside cavity; 2 upper arms flaring high into clear sky
        var aIn1 = [-0.66, -0.34, -0.78];
        var aIn2 = [ 0.70, -0.30, -0.32];
        var aOut1 = [-1.14, 1.18, -0.20];
        var aOut2 = [ 1.04, 1.04,  0.34];

        var bowAmp = 0.12 + 0.05 * Math.sin(t * 0.7) + 0.08 * reactionDip;
        var arm1 = sampleArm(aIn1, [-0.56, 0.24, -0.46], j1, 18, cam);
        var arm2 = sampleArm(aIn2, [ 0.56, 0.22,  0.02], j2, 18, cam);
        var arm3 = sampleArm(aOut1, [-0.82, 1.04 + bowAmp, -0.18], j1, 14, cam);
        var arm4 = sampleArm(aOut2, [ 0.74, 0.96 + bowAmp * 0.8, 0.28], j2, 14, cam);

        // LAYER 2: Interior dislocation legs strictly below H_RIM + wall anchor rings
        drawSplitCurve(ctx, arm1, true, 2.3, '#8fa6bd', 'rgba(242,247,252,0.45)');
        drawSplitCurve(ctx, arm2, true, 2.3, '#738ba3', 'rgba(232,240,248,0.40)');
        [arm1[0], arm2[0]].forEach(function (anc) {
          ctx.beginPath();
          ctx.arc(anc.sx, anc.sy, 3.0 * anc.p, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(232, 240, 248, 0.68)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        });

        // LAYER 3: Front walls + trimmed splayed front flaps
        drawQuad(ctx, [b00, b01, t01, t00], rgbStr(shadeFacetRGB(b00, b01, t01, [186, 200, 214], true, 16)), edgeCol, 0.9);
        drawQuad(ctx, [b01, b11, t11, t01], rgbStr(shadeFacetRGB(b01, b11, t11, [120, 140, 160], true, 14)), edgeCol, 0.9);
        drawQuad(ctx, flapFrontL, rgbStr(shadeFacetRGB(flapFrontL[0], flapFrontL[1], flapFrontL[2], [220, 230, 240], true, 24)), edgeCol, 0.9);
        drawQuad(ctx, flapFrontR, rgbStr(shadeFacetRGB(flapFrontR[0], flapFrontR[1], flapFrontR[2], [164, 182, 198], true, 18)), edgeCol, 0.9);

        // LAYER 4: High-contrast emerging arms + heroic crimson zipped junction in open sky
        drawSplitCurve(ctx, arm1, false, 2.6, '#3f566c', 'rgba(242,248,254,0.52)');
        drawSplitCurve(ctx, arm2, false, 2.6, '#5c748c', 'rgba(245,250,255,0.55)');
        drawSplitCurve(ctx, arm3, false, 2.6, '#5c748c', 'rgba(245,250,255,0.55)');
        drawSplitCurve(ctx, arm4, false, 2.6, '#3f566c', 'rgba(242,248,254,0.52)');

        var pj1 = project3D(j1[0], j1[1], j1[2], cam);
        var pj2 = project3D(j2[0], j2[1], j2[2], cam);
        drawShadedRod(ctx, pj1, pj2, 3.6, '#8C1515', 'rgba(253, 216, 220, 0.70)');

        var nodes = [
          { p: arm3[0], r: 4.8, mat: 'pewter' },
          { p: arm4[0], r: 4.8, mat: 'steel' },
          { p: pj1, r: 5.8, mat: 'cardinal' },
          { p: pj2, r: 5.8, mat: 'cardinal' }
        ];
        nodes.sort(function (a, b) { return a.p.zc - b.p.zc; });
        for (var ni = 0; ni < nodes.length; ni++) {
          drawSphereSprite(ctx, nodes[ni].mat, nodes[ni].p.sx, nodes[ni].p.sy, nodes[ni].r * nodes[ni].p.p, 0);
        }
      }
    };
  }

  /* ========================================================================
     SCENE 2: Dislocation Link Analysis — Sculpted {111} Bow | Sharp Semi-Log
     Round 2 Polish: larger gradient-shaded {111} slip hexagon matching plot
     height, tighter gutter, unmistakable convex double-exp knee & 3-decade
     visible logarithmic minor ticks.
     ======================================================================== */
  function createDislocationLinks() {
    var e1 = [1 / Math.SQRT2, 1 / Math.SQRT2, 0];
    var e2 = [1 / Math.sqrt(6), -1 / Math.sqrt(6), 2 / Math.sqrt(6)];
    function planePt(u, v) {
      return [u * e1[0] + v * e2[0], u * e1[1] + v * e2[1], u * e1[2] + v * e2[2]];
    }

    var hexPts = [];
    for (var hi = 0; hi < 6; hi++) {
      var ang = (Math.PI / 3) * hi + Math.PI / 6;
      hexPts.push(planePt(1.24 * Math.cos(ang), 1.24 * Math.sin(ang)));
    }

    return {
      initState: function () { return { hardened: true, pulse: 0 }; },
      onAction: function (st) {
        st.hardened = !st.hardened;
        st.pulse = 1.0;
      },
      update: function (dt, st) {
        if (st.pulse > 0) st.pulse = Math.max(0, st.pulse - dt * 0.9);
      },
      isActive: function (st) { return st.pulse > 0.008; },
      render: function (ctx, t, view, st) {
        var baseTau = st.hardened ? 0.80 : 0.24;
        var idleWave = 0.12 * Math.sin((Math.PI * 2 / 12.0) * t);
        var scrub = (view.hovering && view.vx > 148)
          ? clamp((view.vx - 156) / 112, 0.06, 0.98)
          : null;
        var tau = scrub !== null
          ? clamp(0.20 + 0.78 * scrub, 0.15, 1.0)
          : clamp(baseTau + idleWave + 0.16 * st.pulse, 0.15, 1.0);

        // --- LEFT ZONE: Sculpted Full-Height {111} Slip Hexagon + Bowed Active Link ---
        var cam = makeCamera(74, 96, 49.0, 12.5, 0.42 + view.ptrX * 0.12, 0.36 - view.ptrY * 0.08);
        drawContactShadow(ctx, 76, 170, 58, 10, 0.09);

        var hexPrj = hexPts.map(function (p) { return project3D(p[0], p[1], p[2], cam); });
        // Subtle 2.5px lower bevel edge for architectural solidity
        ctx.beginPath();
        ctx.moveTo(hexPrj[0].sx, hexPrj[0].sy + 2.5);
        for (var hb = 1; hb < 6; hb++) ctx.lineTo(hexPrj[hb].sx, hexPrj[hb].sy + 2.5);
        ctx.closePath();
        ctx.fillStyle = 'rgba(72, 92, 112, 0.28)';
        ctx.fill();

        var hGrad = ctx.createLinearGradient(hexPrj[3].sx, hexPrj[4].sy, hexPrj[0].sx, hexPrj[1].sy);
        hGrad.addColorStop(0, '#eaf0f5');
        hGrad.addColorStop(0.55, '#d6e1eb');
        hGrad.addColorStop(1, '#c3d2e0');
        drawQuad(ctx, hexPrj, hGrad, '#465d74', 1.2);

        // Subtle internal {111} glide direction hairline guides
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.20)';
        ctx.lineWidth = 0.75;
        for (var gi = -1; gi <= 1; gi++) {
          var gA = project3D.apply(null, planePt(-0.92, gi * 0.46).concat([cam]));
          var gB = project3D.apply(null, planePt( 0.92, gi * 0.46).concat([cam]));
          ctx.beginPath(); ctx.moveTo(gA.sx, gA.sy); ctx.lineTo(gB.sx, gB.sy); ctx.stroke();
        }

        // Short taut inactive-like slate link
        var sA3 = planePt(-0.66, 0.44), sB3 = planePt(-0.46, -0.34);
        var sA = project3D(sA3[0], sA3[1], sA3[2], cam);
        var sB = project3D(sB3[0], sB3[1], sB3[2], cam);
        var sMid3 = planePt(-0.50, 0.05);
        var sMid = project3D(sMid3[0], sMid3[1], sMid3[2], cam);
        ctx.beginPath();
        ctx.moveTo(sA.sx, sA.sy);
        ctx.quadraticCurveTo(sMid.sx, sMid.sy, sB.sx, sB.sy);
        ctx.strokeStyle = '#475e75';
        ctx.lineWidth = 1.9;
        ctx.stroke();

        // Short fading outer stub arms at pinning nodes
        var pA3 = planePt(-0.10, 0.64), pB3 = planePt(-0.16, -0.62);
        var stubs = [
          [pA3, planePt(-0.34, 1.00)],
          [pA3, planePt( 0.24, 0.96)],
          [pB3, planePt(-0.40, -0.94)],
          [pB3, planePt( 0.22, -0.94)]
        ];
        stubs.forEach(function (pair) {
          var q0 = project3D(pair[0][0], pair[0][1], pair[0][2], cam);
          var q1 = project3D(pair[1][0], pair[1][1], pair[1][2], cam);
          var grd = ctx.createLinearGradient(q0.sx, q0.sy, q1.sx, q1.sy);
          grd.addColorStop(0, 'rgba(62, 82, 102, 0.62)');
          grd.addColorStop(1, 'rgba(62, 82, 102, 0)');
          ctx.beginPath();
          ctx.moveTo(q0.sx, q0.sy);
          ctx.lineTo(q1.sx, q1.sy);
          ctx.strokeStyle = grd;
          ctx.lineWidth = 1.45;
          ctx.stroke();
        });

        // Bold actively bowing crimson dislocation arc on {111}
        var pA = project3D(pA3[0], pA3[1], pA3[2], cam);
        var pB = project3D(pB3[0], pB3[1], pB3[2], cam);
        var bowAmp = 0.28 + 0.72 * tau;
        var arcPts = [];
        for (var ai = 0; ai <= 24; ai++) {
          var af = ai / 24;
          var uVal = lerp(-0.10, -0.16, af) + bowAmp * Math.sin(Math.PI * af);
          var vVal = lerp(0.64, -0.62, af);
          var ap = planePt(uVal, vVal);
          arcPts.push(project3D(ap[0], ap[1], ap[2], cam));
        }

        ctx.save();
        ctx.setLineDash([2.8, 2.8]);
        ctx.beginPath();
        ctx.moveTo(pA.sx, pA.sy);
        ctx.lineTo(pB.sx, pB.sy);
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.44)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.moveTo(arcPts[0].sx, arcPts[0].sy);
        for (var wi = 1; wi < arcPts.length; wi++) ctx.lineTo(arcPts[wi].sx, arcPts[wi].sy);
        ctx.closePath();
        ctx.fillStyle = 'rgba(140, 21, 21, ' + (0.09 + 0.08 * tau).toFixed(3) + ')';
        ctx.fill();

        // Crisp shear driving vector inside bow
        var sh0 = project3D.apply(null, planePt(0.00, 0.0).concat([cam]));
        var sh1 = project3D.apply(null, planePt(0.00 + Math.max(0.22, bowAmp * 0.54), 0.0).concat([cam]));
        ctx.beginPath(); ctx.moveTo(sh0.sx, sh0.sy); ctx.lineTo(sh1.sx, sh1.sy);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.78)'; ctx.lineWidth = 1.35; ctx.stroke();
        drawArrowHead(ctx, sh0.sx, sh0.sy, sh1.sx, sh1.sy, 6.0, 0.44, 'rgba(140, 21, 21, 0.85)');

        ctx.beginPath();
        ctx.moveTo(arcPts[0].sx, arcPts[0].sy);
        for (var ci = 1; ci < arcPts.length; ci++) ctx.lineTo(arcPts[ci].sx, arcPts[ci].sy);
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 3.1;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(arcPts[0].sx - 0.3, arcPts[0].sy - 0.5);
        for (var ci2 = 1; ci2 < arcPts.length; ci2++) ctx.lineTo(arcPts[ci2].sx - 0.3, arcPts[ci2].sy - 0.5);
        ctx.strokeStyle = 'rgba(253, 216, 220, 0.60)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        drawSphereSprite(ctx, 'steel', sA.sx, sA.sy, 4.0 * sA.p, 0);
        drawSphereSprite(ctx, 'steel', sB.sx, sB.sy, 4.0 * sB.p, 0);
        drawSphereSprite(ctx, 'cardinal', pA.sx, pA.sy, 5.1 * pA.p, 0);
        drawSphereSprite(ctx, 'cardinal', pB.sx, pB.sy, 5.1 * pB.p, 0);

        // --- RIGHT ZONE: Crisp Semi-Log Plot with Unmistakable Convex Elbow ---
        var ox = 156, oy = 158, axW = 114, axH = 122;
        ctx.strokeStyle = '#364a5e';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(ox, oy - axH);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox + axW, oy);
        ctx.stroke();
        drawArrowHead(ctx, ox, oy, ox, oy - axH - 3, 5.4, 0.42, '#364a5e');
        drawArrowHead(ctx, ox, oy, ox + axW + 3, oy, 5.4, 0.42, '#364a5e');

        // Clearly legible 3-decade logarithmic minor tick marks on y-axis
        ctx.strokeStyle = 'rgba(48, 66, 84, 0.64)';
        ctx.lineWidth = 1.0;
        var decadeH = 37;
        for (var dec = 0; dec < 3; dec++) {
          var yBase = oy - dec * decadeH;
          [1, 2, 3, 5, 7].forEach(function (m) {
            var yT = yBase - decadeH * Math.log10(m);
            if (yT < oy - axH + 7 || yT >= oy - 1) return;
            var tickL = m === 1 ? 5.5 : 3.2;
            ctx.beginPath(); ctx.moveTo(ox, yT); ctx.lineTo(ox + tickL, yT); ctx.stroke();
          });
        }

        // Sharp convex double-exponential knee: hugs steep single-exp initially,
        // then bends decisively upward into heavy long-link tail
        var lam1 = 7.2;
        var lam2 = lerp(2.2, 0.72, tau);
        var w2 = lerp(0.008, 0.055, tau);
        var w1 = 1 - w2;
        var yTop = oy - axH + 12;
        var ySpan = axH - 16;
        var logFloor = -5.4;

        function mapY(logVal) {
          var frac = clamp(logVal / logFloor, 0, 1);
          return yTop + frac * ySpan;
        }

        var nPlot = 44;
        var dblPts = [];
        var sglPts = [];
        for (var pi = 0; pi <= nPlot; pi++) {
          var u = pi / nPlot;
          var xP = ox + 4 + u * (axW - 8);
          var logSgl = -lam1 * u;
          var logDbl = Math.log(w1 * Math.exp(-lam1 * u) + w2 * Math.exp(-lam2 * u));
          sglPts.push({ x: xP, y: mapY(logSgl) });
          dblPts.push({ x: xP, y: mapY(logDbl) });
        }

        ctx.beginPath();
        ctx.moveTo(dblPts[0].x, dblPts[0].y);
        for (var k1 = 1; k1 <= nPlot; k1++) ctx.lineTo(dblPts[k1].x, dblPts[k1].y);
        for (var k2 = nPlot; k2 >= 0; k2--) ctx.lineTo(sglPts[k2].x, sglPts[k2].y);
        ctx.closePath();
        ctx.fillStyle = 'rgba(140, 21, 21, 0.11)';
        ctx.fill();

        // Straight dashed single-exponential inactive baseline (stopping cleanly at x-axis)
        var sglEnd = nPlot;
        while (sglEnd > 1 && sglPts[sglEnd - 1].y >= oy - 4.2) sglEnd--;
        ctx.save();
        ctx.setLineDash([3.8, 3.2]);
        ctx.beginPath();
        ctx.moveTo(sglPts[0].x, sglPts[0].y);
        ctx.lineTo(sglPts[sglEnd].x, sglPts[sglEnd].y);
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.78)';
        ctx.lineWidth = 1.45;
        ctx.stroke();
        ctx.restore();

        // Bold strictly convex crimson double-exponential curve
        ctx.beginPath();
        ctx.moveTo(dblPts[0].x, dblPts[0].y);
        for (var k3 = 1; k3 <= nPlot; k3++) ctx.lineTo(dblPts[k3].x, dblPts[k3].y);
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Synchronized crimson tracker bead seated squarely on the lifted tail elbow
        var trackU = scrub !== null ? scrub : clamp(0.32 + 0.48 * tau, 0.18, 0.88);
        var txP = ox + 4 + trackU * (axW - 8);
        var tyP = mapY(Math.log(w1 * Math.exp(-lam1 * trackU) + w2 * Math.exp(-lam2 * trackU)));

        ctx.save();
        ctx.setLineDash([2.2, 2.6]);
        ctx.beginPath();
        ctx.moveTo(txP, tyP + 5);
        ctx.lineTo(txP, oy);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.48)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();

        drawSphereSprite(ctx, 'cardinal', txP, tyP, 5.1, 0);
      }
    };
  }

  /* ========================================================================
     SCENE 3: GNN FEM Polycrystal Plasticity — Inset Voronoi Slab + Haloed Star
     Round 2 Polish: slightly inset slab with metallic sheen, 5 well-spaced
     neighbor centroids strictly inside d < sr - 10 (zero ring collision),
     parchment edge halos separating GNN graph from Voronoi lines, larger
     r=2.7 message droplets.
     ======================================================================== */
  function createGnnPolyplas() {
    var X0 = 30, X1 = 258, Y0 = 28, Y1 = 156;
    var boxPoly = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]];
    var seeds = [
      { x: 68,  y: 58,  tone: '#dce4ec' },
      { x: 142, y: 50,  tone: '#c9d5e1' },
      { x: 220, y: 60,  tone: '#d5dfe8' },
      { x: 62,  y: 122, tone: '#c2cfdc' },
      { x: 134, y: 118, tone: '#d7e0e9' },
      { x: 202, y: 124, tone: '#bdcad8' },
      { x: 242, y: 110, tone: '#cfdbe6' }
    ];

    var cells = [];
    var allTris = [];
    for (var i = 0; i < seeds.length; i++) {
      var poly = boxPoly.slice();
      var si = seeds[i];
      for (var j = 0; j < seeds.length; j++) {
        if (i === j) continue;
        var sj = seeds[j];
        var a = sj.x - si.x;
        var b = sj.y - si.y;
        var mx = 0.5 * (si.x + sj.x);
        var my = 0.5 * (si.y + sj.y);
        poly = clipPoly2D(poly, a, b, a * mx + b * my);
      }
      if (poly.length < 3) continue;
      var cx = 0, cy = 0;
      for (var k = 0; k < poly.length; k++) { cx += poly[k][0]; cy += poly[k][1]; }
      cx /= poly.length; cy /= poly.length;
      cells.push({ poly: poly, cx: cx, cy: cy, tone: si.tone });

      for (var k2 = 0; k2 < poly.length; k2++) {
        var v0 = poly[k2], v1 = poly[(k2 + 1) % poly.length];
        allTris.push({
          pts: [[cx, cy], v0, v1],
          cx: (cx + v0[0] + v1[0]) / 3,
          cy: (cy + v0[1] + v1[1]) / 3,
          grain: i
        });
      }
    }

    var SPOT_R = 54;
    var spots = [
      { x: 142, y: 90 },
      { x: 100, y: 90 },
      { x: 186, y: 92 }
    ];

    function buildSubgraph(spot) {
      var ranked = allTris.map(function (tr) {
        return { tr: tr, d: Math.hypot(tr.cx - spot.x, tr.cy - spot.y) };
      }).sort(function (a, b) { return a.d - b.d; });
      var center = ranked[0].tr;
      // Pick up to 5 angularly well-separated neighbor centroids strictly inside d < SPOT_R - 11
      var cands = ranked.slice(1).filter(function (r) {
        var dc = Math.hypot(r.tr.cx - center.cx, r.tr.cy - center.cy);
        return dc > 15 && dc < SPOT_R - 11;
      });
      var chosen = [];
      for (var ci = 0; ci < cands.length && chosen.length < 5; ci++) {
        var tr = cands[ci].tr;
        var ang = Math.atan2(tr.cy - center.cy, tr.cx - center.cx);
        var tooClose = false;
        for (var k = 0; k < chosen.length; k++) {
          var da = Math.abs(ang - chosen[k].ang);
          if (da > Math.PI) da = Math.PI * 2 - da;
          if (da < 0.72) { tooClose = true; break; }
        }
        if (!tooClose) chosen.push({ tr: tr, ang: ang });
      }
      // Fallback if fewer than 5
      for (var fi = 0; fi < cands.length && chosen.length < 5; fi++) {
        var tr2 = cands[fi].tr;
        if (chosen.every(function (c) { return c.tr !== tr2; })) chosen.push({ tr: tr2, ang: 0 });
      }
      return {
        center: center,
        neighbors: chosen.map(function (c) { return c.tr; })
      };
    }

    var subgraphs = spots.map(buildSubgraph);

    return {
      initState: function () { return { spotIdx: 0, pulse: 0 }; },
      onAction: function (st) {
        st.spotIdx = (st.spotIdx + 1) % subgraphs.length;
        st.pulse = 1.0;
      },
      update: function (dt, st) {
        if (st.pulse > 0) st.pulse = Math.max(0, st.pulse - dt * 0.8);
      },
      isActive: function (st) { return st.pulse > 0.008; },
      render: function (ctx, t, view, st) {
        var sg = subgraphs[st.spotIdx];
        var ox = view.ptrX * 2.4;
        var oy = view.ptrY * 1.6;

        drawContactShadow(ctx, 144 + ox * 0.5, 172, 108, 11, 0.095);

        ctx.save();
        ctx.translate(ox, oy);

        // 2.5D beveled lower metallic slab thickness
        ctx.beginPath();
        ctx.moveTo(X0, Y1);
        ctx.lineTo(X1, Y1);
        ctx.lineTo(X1 - 4, Y1 + 7);
        ctx.lineTo(X0 + 4, Y1 + 7);
        ctx.closePath();
        ctx.fillStyle = '#687d92';
        ctx.fill();
        ctx.strokeStyle = 'rgba(42, 58, 74, 0.50)';
        ctx.lineWidth = 0.85;
        ctx.stroke();

        // 7 metallic Voronoi grains + subtle diagonal metallic sheen
        for (var ci = 0; ci < cells.length; ci++) {
          var cell = cells[ci];
          ctx.beginPath();
          ctx.moveTo(cell.poly[0][0], cell.poly[0][1]);
          for (var pi = 1; pi < cell.poly.length; pi++) ctx.lineTo(cell.poly[pi][0], cell.poly[pi][1]);
          ctx.closePath();
          ctx.fillStyle = cell.tone;
          ctx.fill();
        }
        var sheen = ctx.createLinearGradient(X0, Y0, X1, Y1);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
        sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
        sheen.addColorStop(1, 'rgba(40, 56, 72, 0.08)');
        ctx.fillStyle = sheen;
        ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);

        // Quiet global FEM triangle mesh
        ctx.strokeStyle = 'rgba(54, 74, 94, 0.22)';
        ctx.lineWidth = 0.72;
        for (var ti = 0; ti < allTris.length; ti++) {
          var tr = allTris[ti].pts;
          ctx.beginPath();
          ctx.moveTo(tr[0][0], tr[0][1]);
          ctx.lineTo(tr[1][0], tr[1][1]);
          ctx.lineTo(tr[2][0], tr[2][1]);
          ctx.closePath();
          ctx.stroke();
        }

        // Voronoi grain boundaries (softer so GNN graph stands cleanly above)
        ctx.strokeStyle = 'rgba(48, 68, 88, 0.68)';
        ctx.lineWidth = 1.25;
        for (var ci2 = 0; ci2 < cells.length; ci2++) {
          var poly2 = cells[ci2].poly;
          ctx.beginPath();
          ctx.moveTo(poly2[0][0], poly2[0][1]);
          for (var pi2 = 1; pi2 < poly2.length; pi2++) ctx.lineTo(poly2[pi2][0], poly2[pi2][1]);
          ctx.closePath();
          ctx.stroke();
        }

        ctx.strokeStyle = '#2d4054';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);

        // Circular Subgraph Sampling Spotlight
        var sx = sg.center.cx, sy = sg.center.cy;
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy, SPOT_R, 0, Math.PI * 2);
        ctx.clip();

        var gSpot = ctx.createRadialGradient(sx, sy, 4, sx, sy, SPOT_R);
        gSpot.addColorStop(0, 'rgba(156, 32, 48, 0.22)');
        gSpot.addColorStop(0.55, 'rgba(250, 246, 236, 0.22)');
        gSpot.addColorStop(1, 'rgba(250, 246, 236, 0.05)');
        ctx.fillStyle = gSpot;
        ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);

        ctx.strokeStyle = 'rgba(42, 60, 78, 0.42)';
        ctx.lineWidth = 0.85;
        for (var ti2 = 0; ti2 < allTris.length; ti2++) {
          var tr2 = allTris[ti2].pts;
          ctx.beginPath();
          ctx.moveTo(tr2[0][0], tr2[0][1]);
          ctx.lineTo(tr2[1][0], tr2[1][1]);
          ctx.lineTo(tr2[2][0], tr2[2][1]);
          ctx.closePath();
          ctx.stroke();
        }

        // Highlighted crimson von Mises stress hotspot cell
        var ct = sg.center.pts;
        var stressPulse = 0.44 + 0.10 * Math.sin(t * 1.4) + 0.18 * st.pulse;
        ctx.beginPath();
        ctx.moveTo(ct[0][0], ct[0][1]);
        ctx.lineTo(ct[1][0], ct[1][1]);
        ctx.lineTo(ct[2][0], ct[2][1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(156, 30, 46, ' + stressPulse.toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        // Crisp dashed circular subgraph sampling window
        ctx.save();
        ctx.setLineDash([4.0, 3.2]);
        ctx.beginPath();
        ctx.arc(sx, sy, SPOT_R, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(42, 60, 78, 0.78)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        // Haloed 1-hop GNN message-passing star (cleanly separated from Voronoi mesh)
        var msgPhase = ((t * 0.42) + st.pulse * 0.8) % 1;
        for (var ni = 0; ni < sg.neighbors.length; ni++) {
          var nb = sg.neighbors[ni];
          // Parchment halo prevents GNN edges from visually merging into grain seams
          ctx.beginPath();
          ctx.moveTo(nb.cx, nb.cy);
          ctx.lineTo(sx, sy);
          ctx.strokeStyle = 'rgba(248, 244, 236, 0.76)';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(nb.cx, nb.cy);
          ctx.lineTo(sx, sy);
          ctx.strokeStyle = ni < 3 ? '#8C1515' : '#25394d';
          ctx.lineWidth = 1.85;
          ctx.stroke();

          if (ni < 3) {
            var mp = (msgPhase + ni * 0.33) % 1;
            var ease = smoothstep(0.08, 0.92, mp);
            var dx = lerp(nb.cx, sx, ease);
            var dy = lerp(nb.cy, sy, ease);
            drawSphereSprite(ctx, 'pearl', dx, dy, 2.7, 0);
          }
          drawSphereSprite(ctx, 'steel', nb.cx, nb.cy, 4.4, 0);
        }

        drawSphereSprite(ctx, 'cardinal', sx, sy, 5.9 + st.pulse * 0.8, 0);
        ctx.restore();
      }
    };
  }

  /* ========================================================================
     SCENE 4: Materials Discovery Benchmark — Topographic Race + Crystal Triad
     Round 2 Polish: guaranteed non-eclipsing upright 3-atom MEGNet crystal
     triad, dashed crimson summit target ring (zero double-bead clash),
     bright haloed stalling steel tracks, balanced centered summit.
     ======================================================================== */
  function createMatdesBench() {
    var NX = 18, NZ = 13;
    var XMIN = -1.62, XMAX = 1.62, ZMIN = -1.04, ZMAX = 1.04;

    function surfH(x, z) {
      var hGlobal = 0.98 * Math.exp(-((x - 0.50) * (x - 0.50) / 0.36 + (z + 0.14) * (z + 0.14) / 0.30));
      var hLoc1 = 0.56 * Math.exp(-((x + 0.90) * (x + 0.90) / 0.34 + (z - 0.22) * (z - 0.22) / 0.32));
      var hLoc2 = 0.46 * Math.exp(-((x - 0.08) * (x - 0.08) / 0.28 + (z - 0.56) * (z - 0.56) / 0.24));
      return hGlobal + hLoc1 + hLoc2 - 0.14;
    }

    function buildPath(pts) {
      var out = [];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        for (var s = 0; s < 6; s++) {
          var f = s / 6;
          var px = lerp(a[0], b[0], f);
          var pz = lerp(a[1], b[1], f);
          out.push([px, surfH(px, pz) + 0.038, pz]);
        }
      }
      var last = pts[pts.length - 1];
      out.push([last[0], surfH(last[0], last[1]) + 0.038, last[1]]);
      return out;
    }

    var pathWin = buildPath([[-1.34, 0.70], [-0.66, 0.40], [-0.18, 0.04], [0.18, -0.10], [0.50, -0.14]]);
    var pathStall1 = buildPath([[-1.38, -0.44], [-1.14, -0.02], [-0.96, 0.16], [-0.90, 0.22]]);
    var pathStall2 = buildPath([[ 0.86, 0.84], [ 0.46, 0.72], [ 0.18, 0.62], [ 0.08, 0.56]]);

    var ISO_LEVELS = [0.14, 0.32, 0.50, 0.68, 0.80];
    var gridP = [];
    var quads = [];

    return {
      initState: function () { return { raceT: 1.0 }; },
      onAction: function (st) { st.raceT = 0.0; },
      update: function (dt, st) {
        if (st.raceT < 1.0) st.raceT = Math.min(1.0, st.raceT + dt * 0.52);
      },
      isActive: function (st) { return st.raceT < 0.995; },
      render: function (ctx, t, view, st) {
        var cam = makeCamera(144, 117, 61.0, 11.5, 0.42 + view.ptrX * 0.14, 0.55 - view.ptrY * 0.08);
        drawContactShadow(ctx, 144, 171, 106, 11, 0.10);

        gridP.length = 0;
        for (var ix = 0; ix <= NX; ix++) {
          var row = [];
          var x = lerp(XMIN, XMAX, ix / NX);
          for (var iz = 0; iz <= NZ; iz++) {
            var z = lerp(ZMIN, ZMAX, iz / NZ);
            var h = surfH(x, z);
            var pr = project3D(x, h, z, cam);
            pr.h = h;
            row.push(pr);
          }
          gridP.push(row);
        }

        quads.length = 0;
        for (var i = 0; i < NX; i++) {
          for (var j = 0; j < NZ; j++) {
            var p00 = gridP[i][j], p10 = gridP[i + 1][j];
            var p11 = gridP[i + 1][j + 1], p01 = gridP[i][j + 1];
            quads.push({
              zc: 0.25 * (p00.zc + p10.zc + p11.zc + p01.zc),
              pts: [p00, p10, p11, p01],
              h: 0.25 * (p00.h + p10.h + p11.h + p01.h)
            });
          }
        }
        quads.sort(function (a, b) { return a.zc - b.zc; });

        for (var qi = 0; qi < quads.length; qi++) {
          var q = quads[qi];
          var u = clamp((q.h + 0.14) / 0.98, 0, 1);
          var base = mixRGB([214, 223, 232], [148, 166, 184], u * 0.72);
          if (u > 0.76) {
            base = mixRGB(base, [178, 86, 98], (u - 0.76) / 0.24 * 0.52);
          }
          var shaded = shadeFacetRGB(q.pts[0], q.pts[1], q.pts[2], base, true, 14);
          drawQuad(ctx, q.pts, rgbStr(shaded), 'rgba(60, 78, 96, 0.12)', 0.45);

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
                ctx.strokeStyle = li >= 3 ? 'rgba(148, 30, 46, 0.58)' : 'rgba(54, 72, 92, 0.34)';
                ctx.lineWidth = li >= 3 ? 0.95 : 0.75;
                ctx.stroke();
              }
            }
          }
        }

        // Summit target ring (zero double-bead overlap when racing bead nears peak!)
        var peak3 = [0.50, surfH(0.50, -0.14) + 0.04, -0.14];
        var peakP = project3D(peak3[0], peak3[1], peak3[2], cam);
        ctx.save();
        ctx.setLineDash([2.6, 2.2]);
        ctx.beginPath();
        ctx.arc(peakP.sx, peakP.sy, 7.6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.70)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();

        var prog = st.raceT < 1.0
          ? smoothstep(0, 1, st.raceT)
          : clamp(0.72 + 0.28 * (0.5 + 0.5 * Math.sin((Math.PI * 2 / 14.0) * t + 0.8)), 0.70, 1.0);

        function drawTrack(pts3, frac, halo, color, width, beadMat, beadR) {
          var endIdx = Math.max(1, Math.floor((pts3.length - 1) * frac));
          var projected = [];
          for (var i = 0; i <= endIdx; i++) {
            projected.push(project3D(pts3[i][0], pts3[i][1], pts3[i][2], cam));
          }
          if (halo) {
            ctx.beginPath();
            for (var h1 = 0; h1 < projected.length; h1++) {
              if (h1 === 0) ctx.moveTo(projected[h1].sx, projected[h1].sy);
              else ctx.lineTo(projected[h1].sx, projected[h1].sy);
            }
            ctx.strokeStyle = halo;
            ctx.lineWidth = width + 1.5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
          ctx.beginPath();
          for (var k = 0; k < projected.length; k++) {
            if (k === 0) ctx.moveTo(projected[k].sx, projected[k].sy);
            else ctx.lineTo(projected[k].sx, projected[k].sy);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          var head = projected[projected.length - 1];
          if (head) drawSphereSprite(ctx, beadMat, head.sx, head.sy, beadR * head.p, 0);
        }

        // 2 bright-haloed competing steel/pewter tracks stalling on secondary local hills
        drawTrack(pathStall1, Math.min(1, prog * 1.15), 'rgba(244, 247, 250, 0.72)', '#2f4358', 1.85, 'steel', 4.3);
        drawTrack(pathStall2, Math.min(1, prog * 1.10), 'rgba(244, 247, 250, 0.72)', '#486078', 1.80, 'pewter', 4.1);
        // 1 decisive crimson champion trajectory plunging cleanly into the summit ring
        drawTrack(pathWin, prog, 'rgba(250, 244, 238, 0.55)', '#8C1515', 2.4, 'cardinal', 5.0);

        // Short vertical dashed crimson tether to upright non-eclipsing 3-atom MEGNet crystal triad
        var motifCx = peakP.sx;
        var motifCy = 35 + 1.8 * Math.sin(t * 0.9);
        ctx.save();
        ctx.setLineDash([2.8, 2.8]);
        ctx.beginPath();
        ctx.moveTo(peakP.sx, peakP.sy - 8);
        ctx.lineTo(motifCx, motifCy + 12);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.66)';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();

        // Upright tilted equilateral 3-atom crystal triad (minimum pairwise spacing >= 26px — zero eclipse!)
        var tilt = 0.14 * Math.sin(t * 0.55) + view.ptrX * 0.22;
        var ct = Math.cos(tilt), st2 = Math.sin(tilt);
        var rawTri = [
          { x:   0, y: -14, mat: 'cardinal', r: 5.5 },
          { x: -15, y:   9, mat: 'steel',    r: 5.1 },
          { x:  15, y:   7, mat: 'pearl',    r: 4.9 }
        ];
        var triPts = rawTri.map(function (pt) {
          return {
            sx: motifCx + pt.x * ct - pt.y * st2,
            sy: motifCy + pt.x * st2 + pt.y * ct,
            mat: pt.mat,
            r: pt.r
          };
        });
        for (var e1 = 0; e1 < 3; e1++) {
          drawShadedRod(ctx, triPts[e1], triPts[(e1 + 1) % 3], 2.0, '#4a6076', 'rgba(242, 247, 252, 0.55)');
        }
        for (var mi = 0; mi < 3; mi++) {
          drawSphereSprite(ctx, triPts[mi].mat, triPts[mi].sx, triPts[mi].sy, triPts[mi].r, 0);
        }
      }
    };
  }

  /* ========================================================================
     SCENE 5: PyLAMDO — Pinched 1D GP Surrogate (L) <-> 4 Active Pillars (R)
     Round 2 Polish: tangent-aligned hemispherical pillar caps + axis-centered
     cylindrical gradients (zero seam kinks), clean vertical GP axis, balanced
     GP vertical range, wider 44px loop gutter, single organic lift streamline.
     ======================================================================== */
  function createPyLAMDO() {
    var BO_STAGES = [
      { obs: [0.12, 0.42, 0.88], nextX: 0.66, pillarH: 64, activeIdx: 2 },
      { obs: [0.12, 0.42, 0.66, 0.88], nextX: 0.27, pillarH: 72, activeIdx: 1 },
      { obs: [0.12, 0.27, 0.42, 0.66, 0.88], nextX: 0.78, pillarH: 76, activeIdx: 3 }
    ];

    function gpMean(u) {
      return 0.48 + 0.21 * Math.sin(u * Math.PI * 1.9 - 0.35) + 0.11 * Math.cos(u * Math.PI * 3.2 + 0.45);
    }

    function gpSigma(u, obs) {
      var minD2 = 1;
      for (var i = 0; i < obs.length; i++) {
        var d = u - obs[i];
        if (d * d < minD2) minD2 = d * d;
      }
      return 0.025 + 0.22 * (1 - Math.exp(-minD2 / 0.015));
    }

    return {
      initState: function () { return { step: 0, pulse: 0 }; },
      onAction: function (st) {
        st.step = (st.step + 1) % BO_STAGES.length;
        st.pulse = 1.0;
      },
      update: function (dt, st) {
        if (st.pulse > 0) st.pulse = Math.max(0, st.pulse - dt * 0.85);
      },
      isActive: function (st) { return st.pulse > 0.008; },
      render: function (ctx, t, view, st) {
        var cfg = BO_STAGES[st.step];

        // --- LEFT ZONE: Airy 1D Gaussian Process Surrogate (x = 14..122) ---
        var gx0 = 14, gxW = 108, gyBase = 156, gySpan = 114;
        ctx.strokeStyle = 'rgba(58, 76, 94, 0.42)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(gx0, gyBase - gySpan - 4);
        ctx.lineTo(gx0, gyBase);
        ctx.lineTo(gx0 + gxW, gyBase);
        ctx.stroke();

        var upper = [], lower = [], meanPts = [];
        var N = 40;
        for (var i = 0; i <= N; i++) {
          var u = i / N;
          var x = gx0 + u * gxW;
          var m = gpMean(u);
          var s = gpSigma(u, cfg.obs) * (1 + 0.05 * Math.sin(t * 0.8));
          meanPts.push([x, gyBase - m * gySpan]);
          upper.push([x, gyBase - clamp(m + s, 0.08, 1.02) * gySpan]);
          lower.push([x, gyBase - clamp(m - s, 0.06, 0.96) * gySpan]);
        }

        ctx.beginPath();
        ctx.moveTo(upper[0][0], upper[0][1]);
        for (var i1 = 1; i1 <= N; i1++) ctx.lineTo(upper[i1][0], upper[i1][1]);
        for (var i2 = N; i2 >= 0; i2--) ctx.lineTo(lower[i2][0], lower[i2][1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(104, 126, 150, 0.22)';
        ctx.fill();

        ctx.save();
        ctx.setLineDash([3.0, 2.8]);
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.46)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(upper[0][0], upper[0][1]);
        for (var u1 = 1; u1 <= N; u1++) ctx.lineTo(upper[u1][0], upper[u1][1]);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(lower[0][0], lower[0][1]);
        for (var l1 = 1; l1 <= N; l1++) ctx.lineTo(lower[l1][0], lower[l1][1]);
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.moveTo(meanPts[0][0], meanPts[0][1]);
        for (var m1 = 1; m1 <= N; m1++) ctx.lineTo(meanPts[m1][0], meanPts[m1][1]);
        ctx.strokeStyle = '#304458';
        ctx.lineWidth = 2.05;
        ctx.stroke();

        for (var oi = 0; oi < cfg.obs.length; oi++) {
          var ou = cfg.obs[oi];
          drawSphereSprite(ctx, 'steel', gx0 + ou * gxW, gyBase - gpMean(ou) * gySpan, 4.3, 0);
        }

        // Crimson UCB next-query crest
        var qx = gx0 + cfg.nextX * gxW;
        var qm = gpMean(cfg.nextX);
        var qs = gpSigma(cfg.nextX, cfg.obs);
        var qy = gyBase - clamp(qm + qs, 0.12, 1.00) * gySpan;
        ctx.save();
        ctx.setLineDash([2.4, 2.4]);
        ctx.beginPath();
        ctx.moveTo(qx, qy + 5);
        ctx.lineTo(qx, gyBase);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.50)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();
        drawSphereSprite(ctx, 'cardinal', qx, qy, 5.2 + st.pulse * 0.7, 0);

        // --- WIDE 44px CENTER LOOP GUTTER (x = 124..164) ---
        ctx.beginPath();
        ctx.moveTo(128, 78);
        ctx.quadraticCurveTo(145, 65, 160, 78);
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 1.65;
        ctx.stroke();
        drawArrowHead(ctx, 148, 68, 162, 79, 5.4, 0.44, '#8C1515');

        ctx.beginPath();
        ctx.moveTo(160, 118);
        ctx.quadraticCurveTo(145, 131, 128, 118);
        ctx.strokeStyle = 'rgba(62, 82, 104, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        drawArrowHead(ctx, 142, 128, 126, 117, 5.2, 0.44, 'rgba(62, 82, 104, 0.78)');

        // --- RIGHT ZONE: 4 Chunky Tangent-Capped Active Micro-Pillars ---
        drawContactShadow(ctx, 220, 171, 54, 9, 0.095);
        var subX = 168, subW = 104, subY = 148, subH = 12;

        var subGrad = ctx.createLinearGradient(subX, subY, subX, subY + subH);
        subGrad.addColorStop(0, '#c8d4e0');
        subGrad.addColorStop(0.35, '#8fa3b8');
        subGrad.addColorStop(1, '#4c6074');
        ctx.fillStyle = subGrad;
        ctx.fillRect(subX, subY, subW, subH);
        ctx.strokeStyle = '#314458';
        ctx.lineWidth = 0.95;
        ctx.strokeRect(subX, subY, subW, subH);

        var flexGain = 1.0 + (view.hovering ? 0.45 : 0) + st.pulse * 0.45;
        for (var pIdx = 0; pIdx < 4; pIdx++) {
          var bx = 181 + pIdx * 26;
          var pH = cfg.pillarH + (pIdx === 1 || pIdx === 2 ? 6 : 0);
          var rBase = 5.6, rTip = 4.6;
          var sway = (4.6 * flexGain) * Math.sin((Math.PI * 2 / 7.5) * t - pIdx * 0.85 + view.ptrX * 0.8);
          var tipX = bx + sway;
          var tipY = subY - pH;

          // Exact Bezier end tangent so hemispherical cap joins flexing sides with ZERO kink
          var ctrlX = bx;
          var ctrlY = subY - pH * 0.52;
          var tanAng = Math.atan2(tipY - ctrlY, tipX - ctrlX);
          var normAng = tanAng + Math.PI * 0.5;
          var nx = Math.cos(normAng), ny = Math.sin(normAng);

          var midX = 0.5 * (bx + tipX);
          var midY = subY - pH * 0.5;
          var isTarget = pIdx === cfg.activeIdx;
          var pGrad = ctx.createLinearGradient(midX - nx * rBase, midY - ny * rBase, midX + nx * rBase, midY + ny * rBase);
          if (isTarget) {
            pGrad.addColorStop(0.0, '#ebcdd2');
            pGrad.addColorStop(0.28, '#be4656');
            pGrad.addColorStop(0.70, '#8C1515');
            pGrad.addColorStop(1.0, '#4f101a');
          } else {
            pGrad.addColorStop(0.0, '#e8eff5');
            pGrad.addColorStop(0.28, '#9eb3c8');
            pGrad.addColorStop(0.70, '#5a7086');
            pGrad.addColorStop(1.0, '#334558');
          }

          ctx.beginPath();
          ctx.moveTo(bx - rBase, subY);
          ctx.quadraticCurveTo(ctrlX - rBase * 0.92, ctrlY, tipX - nx * rTip, tipY - ny * rTip);
          ctx.arc(tipX, tipY, rTip, normAng + Math.PI, normAng, false);
          ctx.quadraticCurveTo(ctrlX + rBase * 0.92, ctrlY, bx + rBase, subY);
          ctx.closePath();
          ctx.fillStyle = pGrad;
          ctx.fill();
          ctx.strokeStyle = isTarget ? '#62101a' : 'rgba(42, 58, 74, 0.52)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }

        // Single graceful curved shear-lift streamline + subtle trailing curl
        var liftY = subY - cfg.pillarH - 20;
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.52)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(166, liftY + 12);
        ctx.bezierCurveTo(196, liftY + 10, 224, liftY - 12, 268, liftY - 18);
        ctx.stroke();
        drawArrowHead(ctx, 250, liftY - 15, 270, liftY - 18, 5.2, 0.42, 'rgba(66, 86, 108, 0.65)');

        ctx.save();
        ctx.setLineDash([2.8, 2.8]);
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.34)';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(188, liftY - 4);
        ctx.bezierCurveTo(214, liftY - 12, 238, liftY - 22, 260, liftY - 26);
        ctx.stroke();
        ctx.restore();

        // 4 crisp pearl/pewter biofilm microbe droplets lifting off the crests
        var bioSpecs = [
          { x: 186, y: liftY + 3,  r: 4.5, mat: 'pearl',  ph: 0.0 },
          { x: 212, y: liftY - 6,  r: 5.0, mat: 'pewter', ph: 1.4 },
          { x: 238, y: liftY - 14, r: 4.6, mat: 'pearl',  ph: 2.7 },
          { x: 256, y: liftY - 22, r: 4.1, mat: 'pewter', ph: 4.0 }
        ];
        for (var bi = 0; bi < bioSpecs.length; bi++) {
          var b = bioSpecs[bi];
          drawSphereSprite(ctx, b.mat, b.x + 2.0 * Math.cos(t * 0.8 + b.ph), b.y + 2.4 * Math.sin(t * 1.1 + b.ph), b.r, 0);
        }
      }
    };
  }

  /* ========================================================================
     SCENE 6: BubbleNet — Confined Microchannel + Left->Right 3-Track Semi-PINN
     Round 2 Polish: tighter Taylor-cap confinement, parallel bypass streamlines
     with directional chevrons + upward buoyancy rise cue, elongated teardrop
     wake loops (zero googly eyes!), and clean Left->Right Semi-PINN reading
     flow converging to one right-side PDE conservation node.
     ======================================================================== */
  function createBubbleNet() {
    function drawDimpledBubblePath(ctx, cx, cy, rx, ry, dimple) {
      ctx.beginPath();
      ctx.moveTo(cx - rx, cy + ry * 0.28);
      ctx.bezierCurveTo(
        cx - rx * 1.04, cy - ry * 0.72,
        cx - rx * 0.56, cy - ry * 1.06,
        cx,             cy - ry * 1.06
      );
      ctx.bezierCurveTo(
        cx + rx * 0.56, cy - ry * 1.06,
        cx + rx * 1.04, cy - ry * 0.72,
        cx + rx,        cy + ry * 0.28
      );
      ctx.bezierCurveTo(
        cx + rx * 0.88, cy + ry * 0.76,
        cx + rx * 0.42, cy + ry * (0.64 - dimple * 0.85),
        cx,             cy + ry * (0.48 - dimple)
      );
      ctx.bezierCurveTo(
        cx - rx * 0.42, cy + ry * (0.64 - dimple * 0.85),
        cx - rx * 0.88, cy + ry * 0.76,
        cx - rx,        cy + ry * 0.28
      );
      ctx.closePath();
    }

    return {
      initState: function () { return { replay: 1.0 }; },
      onAction: function (st) { st.replay = 0.0; },
      update: function (dt, st) {
        if (st.replay < 1.0) st.replay = Math.min(1.0, st.replay + dt * 0.55);
      },
      isActive: function (st) { return st.replay < 0.995; },
      render: function (ctx, t, view, st) {
        var wl = 26, wr = 152, yTop = 18, yBot = 172;
        var midX = 0.5 * (wl + wr);

        // Translucent vertical fluid column wash
        var colGrad = ctx.createLinearGradient(wl, yTop, wl, yBot);
        colGrad.addColorStop(0.0, 'rgba(198, 214, 228, 0.04)');
        colGrad.addColorStop(0.2, 'rgba(198, 214, 228, 0.22)');
        colGrad.addColorStop(0.8, 'rgba(198, 214, 228, 0.22)');
        colGrad.addColorStop(1.0, 'rgba(198, 214, 228, 0.04)');
        ctx.fillStyle = colGrad;
        ctx.fillRect(wl, yTop, wr - wl, yBot - yTop);

        // Parallel vertical metallic microchannel walls + exterior architectural hatches
        [wl, wr].forEach(function (wx, side) {
          var barX = side === 0 ? wx - 4 : wx;
          var wg = ctx.createLinearGradient(barX, 0, barX + 4, 0);
          wg.addColorStop(0, side === 0 ? '#687d92' : '#d2dde7');
          wg.addColorStop(1, side === 0 ? '#d2dde7' : '#586d82');
          ctx.fillStyle = wg;
          ctx.fillRect(barX, yTop, 4, yBot - yTop);
          ctx.strokeStyle = '#34485c';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(wx, yTop);
          ctx.lineTo(wx, yBot);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(66, 86, 108, 0.28)';
          ctx.lineWidth = 0.8;
          for (var hy = yTop + 10; hy <= yBot - 10; hy += 12) {
            ctx.beginPath();
            if (side === 0) {
              ctx.moveTo(wx - 4, hy);
              ctx.lineTo(wx - 9, hy + 5);
            } else {
              ctx.moveTo(wx + 4, hy);
              ctx.lineTo(wx + 9, hy - 5);
            }
            ctx.stroke();
          }
        });

        var phase = st.replay < 1.0 ? smoothstep(0, 1, st.replay) : 1.0;
        var bob = 3.2 * Math.sin((Math.PI * 2 / 9.0) * t) + view.ptrY * -3.5;
        var bY = lerp(130, 86, phase) + bob;
        var bX = midX + view.ptrX * 3.5;
        var rx = lerp(16, 28, phase) + 0.9 * Math.sin(t * 1.4);
        var ry = lerp(16, 20, phase) - 0.5 * Math.sin(t * 1.4);
        var dimple = lerp(0.02, 0.66, phase);

        // 2 concentric pressure iso-arcs (p) + sleek upward buoyancy cue above cap
        ctx.save();
        ctx.setLineDash([3.5, 3.0]);
        for (var pi = 0; pi < 2; pi++) {
          var pr = rx + 8 + pi * 8.5;
          ctx.beginPath();
          ctx.arc(bX, bY + 2, pr, Math.PI * 1.20, Math.PI * 1.80);
          ctx.strokeStyle = 'rgba(72, 92, 114, ' + (0.44 - pi * 0.14).toFixed(2) + ')';
          ctx.lineWidth = 1.05;
          ctx.stroke();
        }
        ctx.restore();

        // Subtle upward buoyancy arrow above stagnation dome
        var upY0 = Math.max(yTop + 20, bY - ry - 12);
        var upY1 = Math.max(yTop + 6, upY0 - 15);
        ctx.beginPath();
        ctx.moveTo(bX, upY0);
        ctx.lineTo(bX, upY1);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.58)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        drawArrowHead(ctx, bX, upY0, bX, upY1 - 2, 4.6, 0.44, 'rgba(140, 21, 21, 0.72)');

        // Authentic parallel-entry bypass streamlines + elongated teardrop wake vortices
        [-1, 1].forEach(function (sgn) {
          // Outer & inner parallel bypass streamlines deflecting cleanly around bubble shoulder
          [24, 44].forEach(function (off, idx) {
            var xEntry = midX + sgn * off;
            var xBulge = bX + sgn * Math.min(54, rx + (idx === 0 ? 11 : 22));
            ctx.beginPath();
            ctx.moveTo(xEntry, yTop + 6);
            ctx.bezierCurveTo(xEntry, bY - ry * 1.5, xBulge, bY - ry * 0.45, xBulge, bY + ry * 0.2);
            ctx.bezierCurveTo(xBulge, bY + ry * 1.1, xEntry, bY + ry * 1.9, xEntry, yBot - 6);
            ctx.strokeStyle = idx === 0 ? 'rgba(62, 82, 104, 0.48)' : 'rgba(62, 82, 104, 0.28)';
            ctx.lineWidth = idx === 0 ? 1.15 : 0.9;
            ctx.stroke();
            if (idx === 0) {
              drawArrowHead(ctx, xBulge, bY - 4, xBulge, bY + 6, 4.2, 0.42, 'rgba(62, 82, 104, 0.62)');
            }
          });

          // Vertically elongated teardrop recirculation wake loop tucked beneath dimpled base
          var vx = bX + sgn * (rx * 0.42);
          var vy = bY + ry * 1.24;
          var vrX = 8.2 * (0.45 + 0.55 * phase);
          var vrY = 14.5 * (0.45 + 0.55 * phase);
          ctx.beginPath();
          ctx.moveTo(vx, vy - vrY * 0.92);
          ctx.bezierCurveTo(
            vx + sgn * vrX * 1.45, vy - vrY * 0.55,
            vx + sgn * vrX * 1.35, vy + vrY * 0.75,
            vx,                    vy + vrY * 0.95
          );
          ctx.bezierCurveTo(
            vx - sgn * vrX * 0.95, vy + vrY * 0.65,
            vx - sgn * vrX * 0.85, vy - vrY * 0.45,
            vx,                    vy - vrY * 0.92
          );
          ctx.strokeStyle = 'rgba(54, 74, 94, ' + (0.34 + 0.34 * phase).toFixed(2) + ')';
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // Sleek directional shear arrowhead on outer teardrop limb (zero cartoon pupils!)
          var arrX = vx + sgn * vrX * 0.98;
          drawArrowHead(ctx, arrX, vy - 5, arrX, vy + 4, 4.0, 0.44, 'rgba(54, 74, 94, 0.68)');
        });

        // Sculpted 3D-shaded pearl-ivory dimpled cap-bubble + crimson phase-field rim
        drawDimpledBubblePath(ctx, bX, bY, rx, ry, dimple);
        var bGrad = ctx.createRadialGradient(bX - rx * 0.34, bY - ry * 0.44, 2, bX, bY, rx * 1.15);
        bGrad.addColorStop(0.00, '#ffffff');
        bGrad.addColorStop(0.38, '#f6f2ea');
        bGrad.addColorStop(0.78, '#dfd3d1');
        bGrad.addColorStop(1.00, '#c89ca2');
        ctx.fillStyle = bGrad;
        ctx.fill();

        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bX - rx * 0.24, bY - ry * 0.26, rx * 0.44, Math.PI * 1.12, Math.PI * 1.56);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.stroke();

        // --- RIGHT ZONE: Clean Left->Right 3-Track Semi-PINN Manifold (x = 166..270) ---
        var ys = [54, 96, 138];
        var mats = ['pewter', 'steel', 'cardinal'];
        var xIn = 186, xMid = 222, xOut = 264;
        var sigPulse = (t * 0.45) % 1;

        for (var si2 = 0; si2 < 3; si2++) {
          var ty = ys[si2];
          var isPhi = si2 === 2;

          // Subtle dotted field-probe tap from microchannel -> left entry of each sub-net track
          ctx.save();
          ctx.setLineDash([2.4, 2.4]);
          ctx.beginPath();
          ctx.moveTo(wr + 6, ty);
          ctx.lineTo(xIn - 6, ty);
          ctx.strokeStyle = isPhi ? 'rgba(140, 21, 21, 0.60)' : 'rgba(66, 86, 108, 0.45)';
          ctx.lineWidth = isPhi ? 1.25 : 1.0;
          ctx.stroke();
          ctx.restore();
          drawArrowHead(ctx, wr + 8, ty, xIn - 6, ty, 4.2, 0.42, isPhi ? 'rgba(140, 21, 21, 0.68)' : 'rgba(66, 86, 108, 0.56)');

          // Parallel sub-net track flowing Left -> Right into unified right PDE loss node
          ctx.beginPath();
          ctx.moveTo(xIn, ty);
          ctx.lineTo(xMid, ty);
          ctx.quadraticCurveTo(244, ty, xOut, 96);
          ctx.strokeStyle = isPhi ? 'rgba(140, 21, 21, 0.76)' : 'rgba(62, 82, 104, 0.56)';
          ctx.lineWidth = isPhi ? 1.7 : 1.25;
          ctx.stroke();

          var bp = (sigPulse + si2 * 0.25) % 1;
          var px = lerp(xIn + 4, xMid - 4, smoothstep(0.1, 0.9, bp));
          ctx.beginPath();
          ctx.arc(px, ty, 2.0, 0, Math.PI * 2);
          ctx.fillStyle = isPhi ? '#8C1515' : '#4a6076';
          ctx.fill();

          drawSphereSprite(ctx, mats[si2], xIn, ty, isPhi ? 4.9 : 4.3, 0);
          drawSphereSprite(ctx, mats[si2], xMid, ty, isPhi ? 5.2 : 4.6, 0);
        }

        // Unified right-side PDE conservation/loss output node
        drawSphereSprite(ctx, 'steel', xOut, 96, 5.2, 0);
      }
    };
  }

  /* ========================================================================
     SCENE 7: Bloch Plane-Wave DFT — Non-Eclipsing 5-Atom Tetrahedron + Bloch Wave
     Round 2 Polish: upright 5-atom tetrahedral geometry (min pairwise distance
     >= 35px, ZERO atom eclipse!), 140-step smooth full-width periodic Bloch
     wave inside crisp dashed plane-wave envelope, soft radial sp3 bond charge
     clouds with delicate dashed iso-contours, grounded above caption.
     ======================================================================== */
  function createDftQe() {
    // Upright exact tetrahedron oriented so NO back leg crosses center at rest
    var baseY = -0.345;
    var baseR = 0.96;
    var angs = [82 * Math.PI / 180, 202 * Math.PI / 180, 322 * Math.PI / 180];
    var atoms = [
      { pos: [0, 0, 0], mat: 'pearl', r: 0.23 },
      { pos: [0, 1.02, 0], mat: 'steel', r: 0.19 },
      { pos: [baseR * Math.cos(angs[0]), baseY, baseR * Math.sin(angs[0])], mat: 'pewter', r: 0.19 },
      { pos: [baseR * Math.cos(angs[1]), baseY, baseR * Math.sin(angs[1])], mat: 'steel',  r: 0.19 },
      { pos: [baseR * Math.cos(angs[2]), baseY, baseR * Math.sin(angs[2])], mat: 'pewter', r: 0.19 }
    ];

    return {
      initState: function () { return { scfPulse: 0 }; },
      onAction: function (st) { st.scfPulse = 1.0; },
      update: function (dt, st) {
        if (st.scfPulse > 0) st.scfPulse = Math.max(0, st.scfPulse - dt * 0.72);
      },
      isActive: function (st) { return st.scfPulse > 0.008; },
      render: function (ctx, t, view, st) {
        var psi = view.orbitYaw + view.ptrX * 0.18 + 0.04 * Math.sin(t * 0.35);
        var phi = 0.28 + view.orbitPitch - view.ptrY * 0.10;
        var midY = 104;
        var cam = makeCamera(144, midY, 55.0, 13.0, psi, phi);

        drawContactShadow(ctx, 144, 173, 76, 11, 0.09);

        // Smooth 140-step full-width periodic Bloch wave psi_k(x) = e^(ikx) u_k(x)
        var phase = t * 0.72 + st.scfPulse * 2.2;
        var waveSteps = 140;
        var envPts = [];
        var blochPts = [];
        for (var wi = 0; wi <= waveSteps; wi++) {
          var f = wi / waveSteps;
          var x = lerp(16, 272, f);
          var dx = (x - 144) / 128;
          var fade = Math.pow(Math.sin(Math.PI * f), 0.65);
          var carrier = Math.cos(dx * Math.PI * 1.65 - phase);
          var uk = 0.64 + 0.36 * Math.cos(dx * Math.PI * 5.6);
          envPts.push([x, midY - 29 * fade * carrier]);
          blochPts.push([x, midY - 29 * fade * carrier * uk]);
        }

        // Crisp dashed dark-slate plane-wave carrier envelope
        ctx.save();
        ctx.setLineDash([5.0, 4.0]);
        ctx.beginPath();
        ctx.moveTo(envPts[0][0], envPts[0][1]);
        for (var e1 = 1; e1 <= waveSteps; e1++) ctx.lineTo(envPts[e1][0], envPts[e1][1]);
        ctx.strokeStyle = 'rgba(54, 72, 92, 0.52)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        var prj = atoms.map(function (a) {
          var p = project3D(a.pos[0], a.pos[1], a.pos[2], cam);
          p.mat = a.mat;
          p.r = a.r * cam.k;
          return p;
        });

        var scfTighten = 1.0 + 0.22 * Math.sin(st.scfPulse * Math.PI) + 0.04 * Math.sin(t * 0.9);
        var drawList = [];

        for (var bi = 1; bi < 5; bi++) {
          var p0 = prj[0], p1 = prj[bi];
          var zMid = 0.5 * (p0.zc + p1.zc);
          drawList.push({ type: 'bond', zc: zMid - 0.02, p0: p0, p1: p1 });
          drawList.push({ type: 'lobe', zc: zMid + 0.01, p0: p0, p1: p1, scale: scfTighten });
        }
        for (var ai = 0; ai < 5; ai++) {
          drawList.push({ type: 'atom', zc: prj[ai].zc, p: prj[ai] });
        }
        drawList.sort(function (a, b) { return a.zc - b.zc; });

        var waveDrawn = false;
        function renderBlochWave() {
          ctx.beginPath();
          ctx.moveTo(blochPts[0][0], blochPts[0][1]);
          for (var b1 = 1; b1 <= waveSteps; b1++) ctx.lineTo(blochPts[b1][0], blochPts[b1][1]);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = 2.35;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(blochPts[0][0], blochPts[0][1] - 0.55);
          for (var b2 = 1; b2 <= waveSteps; b2++) ctx.lineTo(blochPts[b2][0], blochPts[b2][1] - 0.55);
          ctx.strokeStyle = 'rgba(253, 214, 218, 0.52)';
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }

        for (var di = 0; di < drawList.length; di++) {
          var item = drawList[di];
          if (!waveDrawn && item.zc > 0.02) {
            renderBlochWave();
            waveDrawn = true;
          }
          if (item.type === 'bond') {
            drawShadedRod(ctx, item.p0, item.p1, 2.7, '#546b82', 'rgba(240, 246, 252, 0.58)');
          } else if (item.type === 'lobe') {
            // Soft translucent sp3 bond charge-density glow + delicate inner dashed iso-contour
            var mx = lerp(item.p0.sx, item.p1.sx, 0.48);
            var my = lerp(item.p0.sy, item.p1.sy, 0.48);
            var ang = Math.atan2(item.p1.sy - item.p0.sy, item.p1.sx - item.p0.sx);
            var len = Math.hypot(item.p1.sx - item.p0.sx, item.p1.sy - item.p0.sy);
            var rx = Math.max(9, len * 0.34 * item.scale);
            var ry = Math.max(6, len * 0.21 * item.scale);
            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(ang);
            ctx.scale(1, ry / rx);
            var lg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
            lg.addColorStop(0.0, 'rgba(164, 34, 51, 0.22)');
            lg.addColorStop(0.58, 'rgba(164, 34, 51, 0.08)');
            lg.addColorStop(1.0, 'rgba(164, 34, 51, 0)');
            ctx.beginPath();
            ctx.arc(0, 0, rx, 0, Math.PI * 2);
            ctx.fillStyle = lg;
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(ang);
            ctx.setLineDash([2.2, 2.4]);
            ctx.beginPath();
            ctx.ellipse(0, 0, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(140, 21, 21, 0.34)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.restore();
          } else {
            var dim = item.p.zc < -0.35 ? 0.10 : 0;
            drawSphereSprite(ctx, item.p.mat, item.p.sx, item.p.sy, item.p.r * item.p.p, dim);
          }
        }
        if (!waveDrawn) renderBlochWave();
      }
    };
  }

  /* ========================================================================
     DECLARATIVE SCENE REGISTRY (Zero scene-name conditionals in coordinator)
     ======================================================================== */
  var SCENE_REGISTRY = {
    'opendis': {
      heroTime: 1.8,
      orbitDesktop: true,
      yawMax: 0.28,
      pitchMax: 0.14,
      create: createOpenDiS
    },
    'dislocation-links': {
      heroTime: 2.4,
      orbitDesktop: false,
      create: createDislocationLinks
    },
    'gnn-polyplas': {
      heroTime: 1.6,
      orbitDesktop: false,
      create: createGnnPolyplas
    },
    'matdes-bench': {
      heroTime: 2.2,
      orbitDesktop: false,
      create: createMatdesBench
    },
    'pylamdo': {
      heroTime: 2.0,
      orbitDesktop: false,
      create: createPyLAMDO
    },
    'bubblenet': {
      heroTime: 2.1,
      orbitDesktop: false,
      create: createBubbleNet
    },
    'dft-qe': {
      heroTime: 1.9,
      orbitDesktop: true,
      yawMax: 0.62,
      pitchMax: 0.28,
      create: createDftQe
    }
  };

  /* ========================================================================
     UNIFIED LIFECYCLE, POINTER/TOUCH & CALM-MOTION COORDINATOR
     ======================================================================== */
  function initCodeSchematics() {
    var figures = document.querySelectorAll('.cs-figure[data-cs-scene]');
    if (!figures.length) return;

    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var reduceMotionMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reduceMotion = reduceMotionMQ ? reduceMotionMQ.matches : false;
    var instances = [];
    var rafId = null;
    var lastNow = 0;

    function Instance(fig) {
      this.fig = fig;
      this.sceneId = fig.getAttribute('data-cs-scene');
      this.desc = SCENE_REGISTRY[this.sceneId];
      if (!this.desc) return;
      this.wrap = fig.querySelector('.cs-canvas-wrap');
      this.canvas = fig.querySelector('.cs-canvas');
      this.captionBtn = fig.querySelector('.cs-caption');
      if (!this.wrap || !this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      if (!this.ctx) return;

      this.scene = this.desc.create();
      this.sceneState = this.scene.initState();
      this.visible = true;
      this.cssW = W_REF;
      this.cssH = H_REF;
      this.dpr = 1;
      this.simTime = this.desc.heroTime;
      this.lastDrawNow = 0;
      this.dirty = true;
      this.canOrbit = Boolean(this.desc.orbitDesktop && finePointer);
      this.view = {
        hovering: false,
        dragging: false,
        ptrX: 0, ptrY: 0,
        tgtPtrX: 0, tgtPtrY: 0,
        vx: W_REF * 0.5, vy: H_REF * 0.5,
        orbitYaw: 0, orbitPitch: 0,
        tgtOrbitYaw: 0, tgtOrbitPitch: 0,
        orbitHold: 0
      };
      this.dragStart = null;
      this.wrap.style.cursor = this.canOrbit ? 'grab' : 'pointer';

      this.bindEvents();
      this.resize();
    }

    Instance.prototype.resize = function () {
      var rect = this.wrap.getBoundingClientRect();
      if (!rect.width || rect.width < 20) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var w = Math.round(rect.width * dpr);
      var h = Math.round(rect.height * dpr);
      this.cssW = rect.width;
      this.cssH = rect.height;
      this.dpr = dpr;
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.dirty = true;
      this.draw();
    };

    Instance.prototype.setCaptionActive = function (on) {
      if (this.captionBtn) this.captionBtn.classList.toggle('is-active', Boolean(on));
    };

    Instance.prototype.triggerAction = function () {
      this.scene.onAction(this.sceneState);
      this.dirty = true;
      ensureLoop();
    };

    Instance.prototype.bindEvents = function () {
      var self = this;
      var wrap = this.wrap;

      wrap.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        self.view.hovering = true;
        self.setCaptionActive(true);
        ensureLoop();
      });

      wrap.addEventListener('pointermove', function (e) {
        var rect = wrap.getBoundingClientRect();
        if (!rect.width) return;
        var sx = (e.clientX - rect.left) / rect.width;
        var sy = (e.clientY - rect.top) / rect.height;
        self.view.vx = sx * W_REF;
        self.view.vy = sy * H_REF;

        if (self.view.dragging && self.canOrbit && self.dragStart) {
          var dx = e.clientX - self.dragStart.x;
          var dy = e.clientY - self.dragStart.y;
          self.view.tgtOrbitYaw = clamp(self.dragStart.yaw + dx * 0.0085, -self.desc.yawMax, self.desc.yawMax);
          self.view.tgtOrbitPitch = clamp(self.dragStart.pitch + dy * 0.0055, -self.desc.pitchMax, self.desc.pitchMax);
          self.view.orbitHold = 2.0;
          self.dirty = true;
          ensureLoop();
          return;
        }
        if (e.pointerType !== 'touch') {
          self.view.hovering = true;
          self.view.tgtPtrX = clamp((sx - 0.5) * 2, -1, 1);
          self.view.tgtPtrY = clamp((sy - 0.5) * 2, -1, 1);
          ensureLoop();
        }
      });

      wrap.addEventListener('pointerleave', function () {
        self.view.hovering = false;
        self.view.dragging = false;
        self.view.tgtPtrX = 0;
        self.view.tgtPtrY = 0;
        self.setCaptionActive(false);
        wrap.style.cursor = self.canOrbit ? 'grab' : 'pointer';
      });

      wrap.addEventListener('pointerdown', function (e) {
        self.dragStart = {
          x: e.clientX,
          y: e.clientY,
          yaw: self.view.tgtOrbitYaw,
          pitch: self.view.tgtOrbitPitch,
          isTouch: e.pointerType === 'touch'
        };
        if (self.canOrbit && e.pointerType !== 'touch') {
          self.view.dragging = true;
          wrap.style.cursor = 'grabbing';
          if (typeof wrap.setPointerCapture === 'function') {
            try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
          }
        }
      });

      wrap.addEventListener('pointerup', function (e) {
        if (!self.dragStart) return;
        var moved = Math.hypot(e.clientX - self.dragStart.x, e.clientY - self.dragStart.y);
        var wasTouch = self.dragStart.isTouch;
        self.view.dragging = false;
        self.dragStart = null;
        wrap.style.cursor = self.canOrbit ? 'grab' : 'pointer';
        if (moved < 7) {
          self.triggerAction();
          if (wasTouch) {
            self.setCaptionActive(true);
            setTimeout(function () { self.setCaptionActive(false); }, 1100);
          }
        }
        if (document.activeElement === wrap && typeof wrap.blur === 'function') {
          wrap.blur();
        }
      });

      wrap.addEventListener('click', function (e) {
        if (e.detail > 0 && document.activeElement === wrap && typeof wrap.blur === 'function') {
          wrap.blur();
        }
      });

      wrap.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          self.triggerAction();
        } else if (self.canOrbit && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          var dir = e.key === 'ArrowRight' ? 1 : -1;
          self.view.tgtOrbitYaw = clamp(self.view.tgtOrbitYaw + dir * 0.16, -self.desc.yawMax, self.desc.yawMax);
          self.view.orbitHold = 2.4;
          self.dirty = true;
          ensureLoop();
        }
      });

      if (this.captionBtn) {
        this.captionBtn.addEventListener('mouseenter', function () {
          self.view.hovering = true;
          self.setCaptionActive(true);
          ensureLoop();
        });
        this.captionBtn.addEventListener('mouseleave', function () {
          self.view.hovering = false;
          self.setCaptionActive(false);
        });
        this.captionBtn.addEventListener('click', function () {
          self.triggerAction();
        });
      }
    };

    Instance.prototype.isSelfActive = function () {
      var v = this.view;
      if (v.hovering || v.dragging) return true;
      if (this.scene.isActive(this.sceneState)) return true;
      if (Math.abs(v.ptrX - v.tgtPtrX) > 0.004 || Math.abs(v.ptrY - v.tgtPtrY) > 0.004) return true;
      if (Math.abs(v.orbitYaw - v.tgtOrbitYaw) > 0.004 || Math.abs(v.orbitPitch - v.tgtOrbitPitch) > 0.004) return true;
      if (v.orbitHold > 0) return true;
      return false;
    };

    Instance.prototype.step = function (dt, someoneHovered) {
      var v = this.view;
      var damp = 1 - Math.exp(-dt * 9.0);
      v.ptrX += (v.tgtPtrX - v.ptrX) * damp;
      v.ptrY += (v.tgtPtrY - v.ptrY) * damp;

      if (!v.dragging) {
        if (v.orbitHold > 0) {
          v.orbitHold = Math.max(0, v.orbitHold - dt);
        } else {
          v.tgtOrbitYaw = 0;
          v.tgtOrbitPitch = 0;
        }
      }
      var oDamp = 1 - Math.exp(-dt * 6.5);
      v.orbitYaw += (v.tgtOrbitYaw - v.orbitYaw) * oDamp;
      v.orbitPitch += (v.tgtOrbitPitch - v.orbitPitch) * oDamp;

      this.scene.update(dt, this.sceneState);

      if (!reduceMotion) {
        var speed = (someoneHovered && !v.hovering && !v.dragging) ? 0.22 : 1.0;
        this.simTime += dt * speed;
      }
    };

    Instance.prototype.draw = function () {
      var ctx = this.ctx;
      var w = this.canvas.width;
      var h = this.canvas.height;
      if (!w || !h) return;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var s = Math.min(this.cssW / W_REF, this.cssH / H_REF);
      var ox = (this.cssW - W_REF * s) * 0.5;
      var oy = (this.cssH - H_REF * s) * 0.5;
      ctx.setTransform(s * this.dpr, 0, 0, s * this.dpr, ox * this.dpr, oy * this.dpr);

      this.scene.render(ctx, reduceMotion ? this.desc.heroTime : this.simTime, this.view, this.sceneState);
      this.dirty = false;
    };

    for (var fi = 0; fi < figures.length; fi++) {
      var inst = new Instance(figures[fi]);
      if (inst.ctx) instances.push(inst);
    }
    if (!instances.length) return;

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function (entries) {
        entries.forEach(function (entry) {
          for (var i = 0; i < instances.length; i++) {
            if (instances[i].wrap === entry.target) instances[i].resize();
          }
        });
      });
      instances.forEach(function (inst) { ro.observe(inst.wrap); });
    } else {
      window.addEventListener('resize', function () {
        instances.forEach(function (inst) { inst.resize(); });
      });
    }

    if (typeof IntersectionObserver === 'function') {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          for (var i = 0; i < instances.length; i++) {
            if (instances[i].fig === entry.target) {
              instances[i].visible = entry.isIntersecting;
              if (entry.isIntersecting) {
                instances[i].dirty = true;
                ensureLoop();
              }
            }
          }
        });
      }, { rootMargin: '80px 0px', threshold: 0.04 });
      instances.forEach(function (inst) { io.observe(inst.fig); });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      } else {
        lastNow = 0;
        ensureLoop();
      }
    });

    if (reduceMotionMQ && typeof reduceMotionMQ.addEventListener === 'function') {
      reduceMotionMQ.addEventListener('change', function (e) {
        reduceMotion = e.matches;
        instances.forEach(function (inst) { inst.dirty = true; inst.draw(); });
        if (!reduceMotion) ensureLoop();
      });
    }

    var IDLE_MS = 1000 / 14;

    function tick(now) {
      rafId = null;
      if (document.hidden) return;
      var dt = lastNow ? Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001)) : 0.016;
      lastNow = now;

      var anyVisible = false;
      var anyActive = false;
      var someoneHovered = false;
      for (var i = 0; i < instances.length; i++) {
        if (instances[i].visible) {
          anyVisible = true;
          if (instances[i].view.hovering || instances[i].view.dragging) someoneHovered = true;
        }
      }

      for (var j = 0; j < instances.length; j++) {
        var ins = instances[j];
        if (!ins.visible) continue;
        var active = ins.isSelfActive();
        if (active) anyActive = true;
        if (!reduceMotion || active || ins.dirty) {
          ins.step(dt, someoneHovered);
          if (active || ins.dirty || (now - ins.lastDrawNow >= IDLE_MS)) {
            ins.draw();
            ins.lastDrawNow = now;
          }
        }
      }

      if (anyVisible && (!reduceMotion || anyActive)) {
        rafId = requestAnimationFrame(tick);
      } else {
        lastNow = 0;
      }
    }

    function ensureLoop() {
      if (rafId || document.hidden) return;
      rafId = requestAnimationFrame(tick);
    }

    instances.forEach(function (inst) { inst.draw(); });
    if (!reduceMotion) ensureLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCodeSchematics);
  } else {
    initCodeSchematics();
  }
})();

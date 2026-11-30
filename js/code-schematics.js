/* ==========================================================================
   Code Page: Unified Interactive 3D Canvas2D Schematics Engine
   Zero dependencies · HiDPI Retina · Shared Blinn-Phong Metallic Sprites
   Virtual space: 288 x 192 (exact 3:2) · Seamless #f5f0e4 archival parchment
   Scenes (declarative registry — zero ad-hoc per-figure scripts):
     1. opendis           -> Open steel box + emerging crimson H-junction
     2. dislocation-links -> Tilted {111} crimson bow | Convex semi-log tail
     3. gnn-polyplas      -> 7-grain Voronoi FEM slab + circular subgraph star
     4. matdes-bench      -> 2.5D topographic contour race + 3-atom crystal motif
     5. pylamdo           -> Pinched 1D GP ribbon <-> 4 active antibiofilm pillars
     6. bubblenet         -> Vertical microchannel cap-bubble + 3-track semi-PINN
     7. dft-qe            -> Open 5-atom tetrahedral basis + sweeping Bloch wave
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
     SCENE 1: OpenDiS — Open Machined Chamber + Emerging Crimson H-Junction
     Sole box silhouette on /code. 4-layer analytical y = hRim occlusion split:
     lower arms anchor authentically INSIDE the periodic box cavity, erupting
     above the open mouth into a Burgers-conserving crimson binary junction.
     ======================================================================== */
  function createOpenDiS() {
    var H_BOT = -0.72;
    var H_RIM = 0.22;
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
        var psi = 0.72 + view.orbitYaw + view.ptrX * 0.14;
        var phi = 0.54 + view.orbitPitch - view.ptrY * 0.08;
        var cam = makeCamera(144, 104, 46.5, 13.0, psi, phi);

        drawContactShadow(ctx, 144, 169, 80, 12, 0.105);

        // Box corners (top rim y = H_RIM, floor y = H_BOT)
        var b00 = project3D(-S, H_BOT, -S, cam);
        var b10 = project3D( S, H_BOT, -S, cam);
        var b11 = project3D( S, H_BOT,  S, cam);
        var b01 = project3D(-S, H_BOT,  S, cam);
        var t00 = project3D(-S, H_RIM, -S, cam);
        var t10 = project3D( S, H_RIM, -S, cam);
        var t11 = project3D( S, H_RIM,  S, cam);
        var t01 = project3D(-S, H_RIM,  S, cam);

        // 4 splayed machined flaps (back two angled gracefully up, front two splayed open)
        var flapBackL = [
          t00, t10,
          project3D( S, H_RIM + 0.34, -S - 0.44, cam),
          project3D(-S, H_RIM + 0.34, -S - 0.44, cam)
        ];
        var flapBackR = [
          t10, t11,
          project3D( S + 0.44, H_RIM + 0.32,  S, cam),
          project3D( S + 0.44, H_RIM + 0.32, -S, cam)
        ];
        var flapFrontL = [
          t00, t01,
          project3D(-S - 0.50, H_RIM - 0.10,  S, cam),
          project3D(-S - 0.50, H_RIM - 0.10, -S, cam)
        ];
        var flapFrontR = [
          t01, t11,
          project3D( S, H_RIM - 0.10, S + 0.50, cam),
          project3D(-S, H_RIM - 0.10, S + 0.50, cam)
        ];

        var edgeCol = 'rgba(42, 58, 74, 0.48)';

        // LAYER 1: Back flaps + recessed dark interior cavity + periodic floor grid
        drawQuad(ctx, flapBackL, rgbStr(shadeFacetRGB(flapBackL[0], flapBackL[1], flapBackL[2], [218, 228, 238], true, 24)), edgeCol, 0.9);
        drawQuad(ctx, flapBackR, rgbStr(shadeFacetRGB(flapBackR[0], flapBackR[1], flapBackR[2], [198, 211, 224], true, 20)), edgeCol, 0.9);
        drawQuad(ctx, [b00, b10, b11, b01], '#46596c', 'rgba(30, 42, 54, 0.42)', 0.8);
        drawQuad(ctx, [b00, b10, t10, t00], '#60768b', edgeCol, 0.85);
        drawQuad(ctx, [b10, b11, t11, t10], '#51657a', edgeCol, 0.85);

        // Subtle periodic floor grid lines inside cavity
        ctx.strokeStyle = 'rgba(218, 228, 238, 0.16)';
        ctx.lineWidth = 0.7;
        for (var g = -1; g <= 1; g += 2) {
          var gx = g * 0.36;
          var ga = project3D(gx, H_BOT + 0.01, -S, cam), gb = project3D(gx, H_BOT + 0.01, S, cam);
          ctx.beginPath(); ctx.moveTo(ga.sx, ga.sy); ctx.lineTo(gb.sx, gb.sy); ctx.stroke();
          var gc = project3D(-S, H_BOT + 0.01, gx, cam), gd = project3D(S, H_BOT + 0.01, gx, cam);
          ctx.beginPath(); ctx.moveTo(gc.sx, gc.sy); ctx.lineTo(gd.sx, gd.sy); ctx.stroke();
        }

        // Dynamic junction zipping/unzipping kinematics (Burgers-conserving H-junction)
        var idleBreath = Math.sin((Math.PI * 2 / 11.0) * t) * (view.hovering ? 0.16 : 0.08);
        var reactionDip = st.pulse > 0 ? Math.sin(st.pulse * Math.PI) * 0.56 : 0;
        var halfLen = clamp(0.42 + idleBreath - reactionDip * 0.34, 0.12, 0.58);
        var jCenter = [-0.04, 0.46, 0.06];
        var jDir = [0.64, -0.14, 0.75];
        var j1 = [jCenter[0] - jDir[0] * halfLen, jCenter[1] - jDir[1] * halfLen, jCenter[2] - jDir[2] * halfLen];
        var j2 = [jCenter[0] + jDir[0] * halfLen, jCenter[1] + jDir[1] * halfLen, jCenter[2] + jDir[2] * halfLen];

        // 4 dislocation arms: 2 anchor deep inside periodic box walls/floor; 2 rise gracefully out
        var aIn1 = [-0.62, -0.34, -0.84]; // anchored on back-left inner wall
        var aIn2 = [ 0.78, -0.28, -0.26]; // anchored on back-right inner wall
        var aOut1 = [-0.94, 0.88, -0.32]; // upper left emerging arm
        var aOut2 = [ 0.44, 0.62,  0.96]; // front-right emerging arm

        var bowAmp = 0.14 + 0.06 * Math.sin(t * 0.7) + 0.08 * reactionDip;
        var arm1 = sampleArm(aIn1, [-0.52, 0.12, -0.60], j1, 18, cam);
        var arm2 = sampleArm(aIn2, [ 0.54, 0.08, -0.02], j2, 18, cam);
        var arm3 = sampleArm(aOut1, [-0.68, 0.76 + bowAmp, -0.26], j1, 14, cam);
        var arm4 = sampleArm(aOut2, [ 0.42, 0.48 + bowAmp * 0.7, 0.74], j2, 14, cam);

        // LAYER 2: Interior dislocation segments strictly below H_RIM + wall anchor rings
        drawSplitCurve(ctx, arm1, true, 2.2, '#8fa6bd', 'rgba(242,247,252,0.45)');
        drawSplitCurve(ctx, arm2, true, 2.2, '#738ba3', 'rgba(232,240,248,0.40)');
        [arm1[0], arm2[0]].forEach(function (anc) {
          ctx.beginPath();
          ctx.arc(anc.sx, anc.sy, 3.0 * anc.p, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(232, 240, 248, 0.65)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        });

        // LAYER 3: Front-left & front-right outer walls + wide open front flaps
        drawQuad(ctx, [b00, b01, t01, t00], rgbStr(shadeFacetRGB(b00, b01, t01, [186, 200, 214], true, 16)), edgeCol, 0.9);
        drawQuad(ctx, [b01, b11, t11, t01], rgbStr(shadeFacetRGB(b01, b11, t11, [120, 140, 160], true, 14)), edgeCol, 0.9);
        drawQuad(ctx, flapFrontL, rgbStr(shadeFacetRGB(flapFrontL[0], flapFrontL[1], flapFrontL[2], [220, 230, 240], true, 26)), edgeCol, 0.9);
        drawQuad(ctx, flapFrontR, rgbStr(shadeFacetRGB(flapFrontR[0], flapFrontR[1], flapFrontR[2], [164, 182, 198], true, 18)), edgeCol, 0.9);

        // LAYER 4: Emerging upper dislocation arms (y > H_RIM) + bold crimson zipped junction
        drawSplitCurve(ctx, arm1, false, 2.3, '#52687e', 'rgba(240,246,252,0.52)');
        drawSplitCurve(ctx, arm2, false, 2.3, '#72889e', 'rgba(245,250,255,0.55)');
        drawSplitCurve(ctx, arm3, false, 2.3, '#72889e', 'rgba(245,250,255,0.55)');
        drawSplitCurve(ctx, arm4, false, 2.3, '#52687e', 'rgba(240,246,252,0.52)');

        var pj1 = project3D(j1[0], j1[1], j1[2], cam);
        var pj2 = project3D(j2[0], j2[1], j2[2], cam);
        // Active Stanford crimson zipped junction rod
        drawShadedRod(ctx, pj1, pj2, 3.2, '#8C1515', 'rgba(253, 214, 218, 0.65)');

        // Depth-sorted metallic nodes (2 outer arm caps + 2 crimson triple-junction beads)
        var nodes = [
          { p: arm3[0], r: 4.5, mat: 'pewter' },
          { p: arm4[0], r: 4.5, mat: 'steel' },
          { p: pj1, r: 5.5, mat: 'cardinal' },
          { p: pj2, r: 5.5, mat: 'cardinal' }
        ];
        nodes.sort(function (a, b) { return a.p.zc - b.p.zc; });
        for (var ni = 0; ni < nodes.length; ni++) {
          drawSphereSprite(ctx, nodes[ni].mat, nodes[ni].p.sx, nodes[ni].p.sy, nodes[ni].r * nodes[ni].p.p, 0);
        }
      }
    };
  }

  /* ========================================================================
     SCENE 2: Dislocation Link Analysis — Tilted {111} Bow | Semi-Log Tail
     Zero bounding cube. Left: unboxed tilted {111} slip hexagon showing a
     short taut slate link vs long actively bowing crimson link under shear.
     Right: Tufte L-axes with authentic log minor ticks, straight dashed
     single-exponential baseline, strictly convex crimson double-exponential
     tail, and 1 synchronized crimson tracker bead.
     ======================================================================== */
  function createDislocationLinks() {
    // Regular hexagon on the (-1,1,1) slip plane: -x + y + z = 0
    var e1 = [1 / Math.SQRT2, 1 / Math.SQRT2, 0];
    var e2 = [1 / Math.sqrt(6), -1 / Math.sqrt(6), 2 / Math.sqrt(6)];
    function planePt(u, v) {
      return [u * e1[0] + v * e2[0], u * e1[1] + v * e2[1], u * e1[2] + v * e2[2]];
    }

    var hexPts = [];
    for (var hi = 0; hi < 6; hi++) {
      var ang = (Math.PI / 3) * hi + Math.PI / 6;
      hexPts.push(planePt(1.22 * Math.cos(ang), 1.22 * Math.sin(ang)));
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
        // Synchronized shear-stress parameter tau in [0.15, 1.0]
        var baseTau = st.hardened ? 0.78 : 0.24;
        var idleWave = 0.14 * Math.sin((Math.PI * 2 / 12.0) * t);
        var scrub = (view.hovering && view.vx > 154)
          ? clamp((view.vx - 166) / 104, 0.06, 0.98)
          : null;
        var tau = scrub !== null
          ? clamp(0.22 + 0.76 * scrub, 0.15, 1.0)
          : clamp(baseTau + idleWave + 0.16 * st.pulse, 0.15, 1.0);

        // --- LEFT ZONE: Unboxed Tilted {111} Slip Plane + Bowed Active Link ---
        var cam = makeCamera(78, 96, 40.0, 12.5, 0.56 + view.ptrX * 0.12, 0.44 - view.ptrY * 0.08);
        drawContactShadow(ctx, 80, 168, 56, 10, 0.085);

        var hexPrj = hexPts.map(function (p) { return project3D(p[0], p[1], p[2], cam); });
        drawQuad(ctx, hexPrj, 'rgba(216, 226, 236, 0.46)', 'rgba(72, 92, 112, 0.42)', 1.0);

        // Subtle internal {111} glide direction hairline guides
        ctx.strokeStyle = 'rgba(78, 98, 118, 0.16)';
        ctx.lineWidth = 0.75;
        for (var gi = -1; gi <= 1; gi++) {
          var gA = project3D.apply(null, planePt(-0.92, gi * 0.46).concat([cam]));
          var gB = project3D.apply(null, planePt( 0.92, gi * 0.46).concat([cam]));
          ctx.beginPath(); ctx.moveTo(gA.sx, gA.sy); ctx.lineTo(gB.sx, gB.sy); ctx.stroke();
        }

        // Short taut inactive-like slate link on left side of slip plane
        var sA3 = planePt(-0.66, 0.44), sB3 = planePt(-0.46, -0.34);
        var sA = project3D(sA3[0], sA3[1], sA3[2], cam);
        var sB = project3D(sB3[0], sB3[1], sB3[2], cam);
        var sMid3 = planePt(-0.56 + 0.06, 0.05);
        var sMid = project3D(sMid3[0], sMid3[1], sMid3[2], cam);
        ctx.beginPath();
        ctx.moveTo(sA.sx, sA.sy);
        ctx.quadraticCurveTo(sMid.sx, sMid.sy, sB.sx, sB.sy);
        ctx.strokeStyle = '#52687e';
        ctx.lineWidth = 1.75;
        ctx.stroke();

        // Short fading outer stub arms at pinning nodes (implies 3D network embedding)
        var pA3 = planePt(-0.08, 0.64), pB3 = planePt(-0.14, -0.62);
        var stubs = [
          [pA3, planePt(-0.34, 1.02)],
          [pA3, planePt( 0.28, 0.98)],
          [pB3, planePt(-0.42, -0.96)],
          [pB3, planePt( 0.24, -0.96)]
        ];
        stubs.forEach(function (pair) {
          var q0 = project3D(pair[0][0], pair[0][1], pair[0][2], cam);
          var q1 = project3D(pair[1][0], pair[1][1], pair[1][2], cam);
          var grd = ctx.createLinearGradient(q0.sx, q0.sy, q1.sx, q1.sy);
          grd.addColorStop(0, 'rgba(72, 92, 112, 0.58)');
          grd.addColorStop(1, 'rgba(72, 92, 112, 0)');
          ctx.beginPath();
          ctx.moveTo(q0.sx, q0.sy);
          ctx.lineTo(q1.sx, q1.sy);
          ctx.strokeStyle = grd;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        });

        // Active long crimson bowing dislocation arc on {111}
        var pA = project3D(pA3[0], pA3[1], pA3[2], cam);
        var pB = project3D(pB3[0], pB3[1], pB3[2], cam);
        var bowAmp = 0.22 + 0.68 * tau;
        var arcPts = [];
        for (var ai = 0; ai <= 22; ai++) {
          var af = ai / 22;
          var uVal = lerp(-0.08, -0.14, af) + bowAmp * Math.sin(Math.PI * af);
          var vVal = lerp(0.64, -0.62, af);
          var ap = planePt(uVal, vVal);
          arcPts.push(project3D(ap[0], ap[1], ap[2], cam));
        }

        // Faint dashed original unbowed chord + swept-area crimson wash
        ctx.save();
        ctx.setLineDash([2.8, 2.8]);
        ctx.beginPath();
        ctx.moveTo(pA.sx, pA.sy);
        ctx.lineTo(pB.sx, pB.sy);
        ctx.strokeStyle = 'rgba(78, 98, 118, 0.36)';
        ctx.lineWidth = 0.95;
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.moveTo(arcPts[0].sx, arcPts[0].sy);
        for (var wi = 1; wi < arcPts.length; wi++) ctx.lineTo(arcPts[wi].sx, arcPts[wi].sy);
        ctx.closePath();
        ctx.fillStyle = 'rgba(140, 21, 21, ' + (0.06 + 0.08 * tau).toFixed(3) + ')';
        ctx.fill();

        // Sleek in-plane shear driving arrow inside bow
        var sh0 = project3D.apply(null, planePt(0.02, 0.0).concat([cam]));
        var sh1 = project3D.apply(null, planePt(0.02 + Math.max(0.18, bowAmp * 0.52), 0.0).concat([cam]));
        ctx.beginPath(); ctx.moveTo(sh0.sx, sh0.sy); ctx.lineTo(sh1.sx, sh1.sy);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.52)'; ctx.lineWidth = 1.2; ctx.stroke();
        drawArrowHead(ctx, sh0.sx, sh0.sy, sh1.sx, sh1.sy, 5.2, 0.44, 'rgba(140, 21, 21, 0.65)');

        // Bold Stanford crimson active bowed link + subtle specular ridge
        ctx.beginPath();
        ctx.moveTo(arcPts[0].sx, arcPts[0].sy);
        for (var ci = 1; ci < arcPts.length; ci++) ctx.lineTo(arcPts[ci].sx, arcPts[ci].sy);
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(arcPts[0].sx - 0.3, arcPts[0].sy - 0.5);
        for (var ci2 = 1; ci2 < arcPts.length; ci2++) ctx.lineTo(arcPts[ci2].sx - 0.3, arcPts[ci2].sy - 0.5);
        ctx.strokeStyle = 'rgba(253, 216, 220, 0.55)';
        ctx.lineWidth = 0.75;
        ctx.stroke();

        // Pinning nodes (2 steel for taut link, 2 cardinal for bowing link)
        drawSphereSprite(ctx, 'steel', sA.sx, sA.sy, 3.8 * sA.p, 0);
        drawSphereSprite(ctx, 'steel', sB.sx, sB.sy, 3.8 * sB.p, 0);
        drawSphereSprite(ctx, 'cardinal', pA.sx, pA.sy, 4.9 * pA.p, 0);
        drawSphereSprite(ctx, 'cardinal', pB.sx, pB.sy, 4.9 * pB.p, 0);

        // --- RIGHT ZONE: Crisp Tufte Semi-Log Single vs Double-Exponential Plot ---
        var ox = 166, oy = 158, axW = 104, axH = 122;
        ctx.strokeStyle = '#3c4f63';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(ox, oy - axH);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox + axW, oy);
        ctx.stroke();
        drawArrowHead(ctx, ox, oy, ox, oy - axH - 3, 5.2, 0.42, '#3c4f63');
        drawArrowHead(ctx, ox, oy, ox + axW + 3, oy, 5.2, 0.42, '#3c4f63');

        // Authentic logarithmic minor ticks along y-axis (2 decades -> instant semi-log cue)
        ctx.strokeStyle = 'rgba(60, 79, 99, 0.46)';
        ctx.lineWidth = 0.85;
        var decadeH = 52;
        for (var dec = 0; dec < 2; dec++) {
          var yBase = oy - dec * decadeH;
          [1, 2, 3, 5, 7].forEach(function (m) {
            var yT = yBase - decadeH * Math.log10(m);
            if (yT < oy - axH + 6) return;
            var tickL = m === 1 ? 4.5 : 2.5;
            ctx.beginPath(); ctx.moveTo(ox, yT); ctx.lineTo(ox + tickL, yT); ctx.stroke();
          });
        }

        // Exact semi-log physics: single-exp = straight line (-lam1 * u),
        // double-exp = strictly convex curve lifting above straight line into heavy tail
        var lam1 = 4.6;
        var lam2 = lerp(2.6, 1.12, tau);
        var w2 = lerp(0.012, 0.14, tau);
        var w1 = 1 - w2;
        var yTop = oy - axH + 14;
        var ySpan = axH - 20;
        var logFloor = -4.6;

        function mapY(logVal) {
          var frac = clamp(logVal / logFloor, 0, 1);
          return yTop + frac * ySpan;
        }

        // Translucent wedge showing active long-link tail excess over single-exp baseline
        var nPlot = 36;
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
        ctx.fillStyle = 'rgba(140, 21, 21, 0.09)';
        ctx.fill();

        // Straight dashed single-exponential inactive baseline
        ctx.save();
        ctx.setLineDash([3.6, 3.2]);
        ctx.beginPath();
        ctx.moveTo(sglPts[0].x, sglPts[0].y);
        ctx.lineTo(sglPts[nPlot].x, sglPts[nPlot].y);
        ctx.strokeStyle = 'rgba(72, 92, 112, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();

        // Bold strictly convex crimson double-exponential curve
        ctx.beginPath();
        ctx.moveTo(dblPts[0].x, dblPts[0].y);
        for (var k3 = 1; k3 <= nPlot; k3++) ctx.lineTo(dblPts[k3].x, dblPts[k3].y);
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.stroke();

        // 1 synchronized crimson tracker bead sliding along the long-link tail
        var trackU = scrub !== null ? scrub : clamp(0.28 + 0.56 * tau, 0.16, 0.90);
        var txP = ox + 4 + trackU * (axW - 8);
        var tyP = mapY(Math.log(w1 * Math.exp(-lam1 * trackU) + w2 * Math.exp(-lam2 * trackU)));

        ctx.save();
        ctx.setLineDash([2.2, 2.6]);
        ctx.beginPath();
        ctx.moveTo(txP, tyP + 4);
        ctx.lineTo(txP, oy);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.42)';
        ctx.lineWidth = 0.95;
        ctx.stroke();
        ctx.restore();

        drawSphereSprite(ctx, 'cardinal', txP, tyP, 4.8, 0);
      }
    };
  }

  /* ========================================================================
     SCENE 3: GNN FEM Polycrystal Plasticity — Voronoi FEM Slab + Subgraph Star
     Wide 2.5D beveled 7-grain Voronoi polycrystal subdivided into coarse FEM
     triangles, with a crisp circular subgraph sampling spotlight illuminating
     cell-centroid message passing onto a crimson triple-junction stress cell.
     ======================================================================== */
  function createGnnPolyplas() {
    var X0 = 22, X1 = 266, Y0 = 24, Y1 = 160;
    var boxPoly = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]];
    var seeds = [
      { x: 64,  y: 56,  tone: '#dce4ec' },
      { x: 142, y: 48,  tone: '#c9d5e1' },
      { x: 224, y: 58,  tone: '#d5dfe8' },
      { x: 56,  y: 124, tone: '#c2cfdc' },
      { x: 132, y: 118, tone: '#d7e0e9' },
      { x: 204, y: 126, tone: '#bdcad8' },
      { x: 248, y: 112, tone: '#cfdbe6' }
    ];

    // Precompute exact Voronoi cells & coarse FEM triangles once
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

      // Coarse FEM triangulation (centroid fan)
      for (var k2 = 0; k2 < poly.length; k2++) {
        var v0 = poly[k2], v1 = poly[(k2 + 1) % poly.length];
        var tcx = (cx + v0[0] + v1[0]) / 3;
        var tcy = (cy + v0[1] + v1[1]) / 3;
        allTris.push({
          pts: [[cx, cy], v0, v1],
          cx: tcx, cy: tcy,
          grain: i
        });
      }
    }

    // 3 curated triple-junction subgraph centers to cycle on click
    var spots = [
      { x: 142, y: 88 },
      { x: 96,  y: 88 },
      { x: 192, y: 92 }
    ];

    function buildSubgraph(spot) {
      var ranked = allTris.map(function (tr, idx) {
        return { idx: idx, tr: tr, d: Math.hypot(tr.cx - spot.x, tr.cy - spot.y) };
      }).sort(function (a, b) { return a.d - b.d; });
      return {
        spot: spot,
        center: ranked[0].tr,
        neighbors: ranked.slice(1, 7).map(function (r) { return r.tr; })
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
        var ox = view.ptrX * 2.5;
        var oy = view.ptrY * 1.8;

        drawContactShadow(ctx, 144 + ox * 0.5, 173, 114, 11, 0.095);

        ctx.save();
        ctx.translate(ox, oy);

        // 2.5D beveled lower metallic slab edge (gives crisp architectural plate thickness)
        ctx.beginPath();
        ctx.moveTo(X0, Y1);
        ctx.lineTo(X1, Y1);
        ctx.lineTo(X1 - 4, Y1 + 7);
        ctx.lineTo(X0 + 4, Y1 + 7);
        ctx.closePath();
        ctx.fillStyle = '#6c8094';
        ctx.fill();
        ctx.strokeStyle = 'rgba(42, 58, 74, 0.5)';
        ctx.lineWidth = 0.85;
        ctx.stroke();

        // Draw 7 metallic Voronoi grains
        for (var ci = 0; ci < cells.length; ci++) {
          var cell = cells[ci];
          ctx.beginPath();
          ctx.moveTo(cell.poly[0][0], cell.poly[0][1]);
          for (var pi = 1; pi < cell.poly.length; pi++) ctx.lineTo(cell.poly[pi][0], cell.poly[pi][1]);
          ctx.closePath();
          ctx.fillStyle = cell.tone;
          ctx.fill();
        }

        // Quiet global FEM triangle mesh across the entire polycrystal
        ctx.strokeStyle = 'rgba(54, 74, 94, 0.22)';
        ctx.lineWidth = 0.75;
        for (var ti = 0; ti < allTris.length; ti++) {
          var tr = allTris[ti].pts;
          ctx.beginPath();
          ctx.moveTo(tr[0][0], tr[0][1]);
          ctx.lineTo(tr[1][0], tr[1][1]);
          ctx.lineTo(tr[2][0], tr[2][1]);
          ctx.closePath();
          ctx.stroke();
        }

        // Bold Voronoi grain boundaries
        ctx.strokeStyle = '#32465a';
        ctx.lineWidth = 1.35;
        for (var ci2 = 0; ci2 < cells.length; ci2++) {
          var poly2 = cells[ci2].poly;
          ctx.beginPath();
          ctx.moveTo(poly2[0][0], poly2[0][1]);
          for (var pi2 = 1; pi2 < poly2.length; pi2++) ctx.lineTo(poly2[pi2][0], poly2[pi2][1]);
          ctx.closePath();
          ctx.stroke();
        }

        // Outer crisp RVE slab border
        ctx.strokeStyle = '#2d4054';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);

        // Circular Subgraph Sampling Spotlight centered on active triple junction
        var sx = sg.center.cx, sy = sg.center.cy, sr = 54;
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.clip();

        // Warm subtle spotlight + sharpened FEM edges inside sampled subgraph
        var gSpot = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr);
        gSpot.addColorStop(0, 'rgba(156, 32, 48, 0.20)');
        gSpot.addColorStop(0.52, 'rgba(250, 246, 236, 0.18)');
        gSpot.addColorStop(1, 'rgba(250, 246, 236, 0.04)');
        ctx.fillStyle = gSpot;
        ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);

        ctx.strokeStyle = 'rgba(42, 60, 78, 0.44)';
        ctx.lineWidth = 0.9;
        for (var ti2 = 0; ti2 < allTris.length; ti2++) {
          var tr2 = allTris[ti2].pts;
          ctx.beginPath();
          ctx.moveTo(tr2[0][0], tr2[0][1]);
          ctx.lineTo(tr2[1][0], tr2[1][1]);
          ctx.lineTo(tr2[2][0], tr2[2][1]);
          ctx.closePath();
          ctx.stroke();
        }

        // Highlighted crimson von Mises stress hotspot cell at target centroid
        var ct = sg.center.pts;
        var stressPulse = 0.44 + 0.12 * Math.sin(t * 1.4) + 0.18 * st.pulse;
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

        // Crisp dashed circular subgraph boundary ring
        ctx.save();
        ctx.setLineDash([4.0, 3.2]);
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(44, 62, 80, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        // Dual FEM-cell-centroid 1-hop GNN message-passing star
        var msgPhase = ((t * 0.42) + st.pulse * 0.8) % 1;
        for (var ni = 0; ni < sg.neighbors.length; ni++) {
          var nb = sg.neighbors[ni];
          ctx.beginPath();
          ctx.moveTo(nb.cx, nb.cy);
          ctx.lineTo(sx, sy);
          ctx.strokeStyle = ni < 3 ? 'rgba(140, 21, 21, 0.72)' : 'rgba(44, 62, 80, 0.68)';
          ctx.lineWidth = 1.65;
          ctx.stroke();

          // 3 calm inward-gliding message droplets
          if (ni % 2 === 0) {
            var mp = (msgPhase + ni * 0.16) % 1;
            var ease = smoothstep(0.05, 0.95, mp);
            var dx = lerp(nb.cx, sx, ease);
            var dy = lerp(nb.cy, sy, ease);
            drawSphereSprite(ctx, 'pearl', dx, dy, 2.2, 0);
          }
          drawSphereSprite(ctx, 'steel', nb.cx, nb.cy, 4.3, 0);
        }

        // Center target von Mises stress node
        drawSphereSprite(ctx, 'cardinal', sx, sy, 5.8 + st.pulse * 0.8, 0);
        ctx.restore();
      }
    };
  }

  /* ========================================================================
     SCENE 4: Materials Discovery Benchmark — Topographic Race + Crystal Motif
     Full-width sculpted 2.5D multimodal property landscape with smooth shaded
     facets + crisp topographic iso-contours, 3 competing optimizer paths
     (2 steel stalling in local hills vs 1 crimson champion reaching global
     summit), and a jewel-like 3-atom multi-element MEGNet crystal motif.
     ======================================================================== */
  function createMatdesBench() {
    var NX = 18, NZ = 13;
    var XMIN = -1.62, XMAX = 1.62, ZMIN = -1.04, ZMAX = 1.04;

    function surfH(x, z) {
      var hGlobal = 0.96 * Math.exp(-((x - 0.68) * (x - 0.68) / 0.36 + (z + 0.16) * (z + 0.16) / 0.30));
      var hLoc1 = 0.56 * Math.exp(-((x + 0.88) * (x + 0.88) / 0.34 + (z - 0.24) * (z - 0.24) / 0.32));
      var hLoc2 = 0.44 * Math.exp(-((x - 0.04) * (x - 0.04) / 0.28 + (z - 0.56) * (z - 0.56) / 0.24));
      return hGlobal + hLoc1 + hLoc2 - 0.14;
    }

    // Pre-build 3 competing benchmark optimizer paths on the landscape
    function buildPath(pts) {
      var out = [];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        for (var s = 0; s < 6; s++) {
          var f = s / 6;
          var px = lerp(a[0], b[0], f);
          var pz = lerp(a[1], b[1], f);
          out.push([px, surfH(px, pz) + 0.035, pz]);
        }
      }
      var last = pts[pts.length - 1];
      out.push([last[0], surfH(last[0], last[1]) + 0.035, last[1]]);
      return out;
    }

    var pathWin = buildPath([[-1.34, 0.72], [-0.62, 0.42], [-0.14, 0.04], [0.30, -0.14], [0.68, -0.16]]);
    var pathStall1 = buildPath([[-1.38, -0.44], [-1.14, -0.02], [-0.94, 0.18], [-0.88, 0.24]]);
    var pathStall2 = buildPath([[ 0.82, 0.86], [ 0.44, 0.74], [ 0.14, 0.62], [-0.04, 0.56]]);

    var ISO_LEVELS = [0.14, 0.32, 0.50, 0.68, 0.78];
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
        var cam = makeCamera(144, 119, 59.0, 11.5, 0.44 + view.ptrX * 0.14, 0.58 - view.ptrY * 0.08);
        drawContactShadow(ctx, 144, 169, 104, 11, 0.10);

        // Project height grid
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

        // Painter-sorted sculpted topographic surface quads
        quads.length = 0;
        for (var i = 0; i < NX; i++) {
          for (var j = 0; j < NZ; j++) {
            var p00 = gridP[i][j], p10 = gridP[i + 1][j];
            var p11 = gridP[i + 1][j + 1], p01 = gridP[i][j + 1];
            var hAvg = 0.25 * (p00.h + p10.h + p11.h + p01.h);
            quads.push({
              zc: 0.25 * (p00.zc + p10.zc + p11.zc + p01.zc),
              pts: [p00, p10, p11, p01],
              h: hAvg
            });
          }
        }
        quads.sort(function (a, b) { return a.zc - b.zc; });

        for (var qi = 0; qi < quads.length; qi++) {
          var q = quads[qi];
          var u = clamp((q.h + 0.14) / 0.96, 0, 1);
          var base = mixRGB([214, 223, 232], [148, 166, 184], u * 0.72);
          if (u > 0.76) {
            base = mixRGB(base, [178, 86, 98], (u - 0.76) / 0.24 * 0.52);
          }
          var shaded = shadeFacetRGB(q.pts[0], q.pts[1], q.pts[2], base, true, 14);
          drawQuad(ctx, q.pts, rgbStr(shaded), 'rgba(60, 78, 96, 0.12)', 0.45);

          // Marching-triangles topographic iso-contours on this quad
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
                ctx.strokeStyle = li >= 3 ? 'rgba(148, 30, 46, 0.56)' : 'rgba(54, 72, 92, 0.34)';
                ctx.lineWidth = li >= 3 ? 0.95 : 0.75;
                ctx.stroke();
              }
            }
          }
        }

        // Race progress: serene continuous replay pulse + full click-triggered race
        var prog = st.raceT < 1.0
          ? smoothstep(0, 1, st.raceT)
          : clamp(0.68 + 0.32 * (0.5 + 0.5 * Math.sin((Math.PI * 2 / 14.0) * t + 0.8)), 0.65, 1.0);

        function drawTrack(pts3, frac, color, width, beadMat, beadR) {
          var endIdx = Math.max(1, Math.floor((pts3.length - 1) * frac));
          var head = null;
          ctx.beginPath();
          for (var i = 0; i <= endIdx; i++) {
            var p = project3D(pts3[i][0], pts3[i][1], pts3[i][2], cam);
            if (i === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
            head = p;
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          if (head) drawSphereSprite(ctx, beadMat, head.sx, head.sy, beadR * head.p, 0);
          return head;
        }

        // 2 competing muted steel trajectories stalling in secondary local hills
        drawTrack(pathStall1, Math.min(1, prog * 1.15), 'rgba(62, 80, 98, 0.68)', 1.5, 'steel', 3.7);
        drawTrack(pathStall2, Math.min(1, prog * 1.10), 'rgba(92, 108, 126, 0.68)', 1.5, 'pewter', 3.5);
        // 1 decisive crimson champion trajectory reaching the global summit
        drawTrack(pathWin, prog, '#8C1515', 2.35, 'cardinal', 5.0);

        // Persistent global optimum marker + vertical dashed crimson tether to 3-atom MEGNet crystal triad
        var peak3 = [0.68, surfH(0.68, -0.16) + 0.04, -0.16];
        var peakP = project3D(peak3[0], peak3[1], peak3[2], cam);
        if (prog < 0.96) {
          drawSphereSprite(ctx, 'cardinal', peakP.sx, peakP.sy, 4.2 * peakP.p, 0.15);
        }

        var motifCx = peakP.sx;
        var motifCy = 35 + 2.2 * Math.sin(t * 0.9);
        ctx.save();
        ctx.setLineDash([2.8, 2.8]);
        ctx.beginPath();
        ctx.moveTo(peakP.sx, peakP.sy - 5);
        ctx.lineTo(motifCx, motifCy + 14);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.62)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();

        // Jewel-like 3-atom multi-element MEGNet crystal composition triad (zero wireframe cube!)
        var rot = t * 0.32 + view.ptrX * 0.5;
        var triNodes = [
          { x: 16 * Math.cos(rot),                 y: -8 + 4 * Math.sin(rot),       z: Math.sin(rot),       mat: 'steel',    r: 5.2 },
          { x: 16 * Math.cos(rot + 2.094),         y: -8 + 4 * Math.sin(rot + 2.1), z: Math.sin(rot + 2.1), mat: 'pearl',    r: 4.8 },
          { x: 16 * Math.cos(rot + 4.189),         y: -8 + 4 * Math.sin(rot + 4.2), z: Math.sin(rot + 4.2), mat: 'cardinal', r: 5.5 }
        ];
        // Clean triangular crystal graph bonds
        ctx.strokeStyle = 'rgba(54, 72, 92, 0.62)';
        ctx.lineWidth = 1.35;
        for (var e1 = 0; e1 < 3; e1++) {
          var na = triNodes[e1], nb = triNodes[(e1 + 1) % 3];
          ctx.beginPath();
          ctx.moveTo(motifCx + na.x, motifCy + na.y);
          ctx.lineTo(motifCx + nb.x, motifCy + nb.y);
          ctx.stroke();
        }
        triNodes.sort(function (a, b) { return a.z - b.z; });
        for (var mi = 0; mi < 3; mi++) {
          var tn = triNodes[mi];
          drawSphereSprite(ctx, tn.mat, motifCx + tn.x, motifCy + tn.y, tn.r, 0);
        }
      }
    };
  }

  /* ========================================================================
     SCENE 5: PyLAMDO — Pinched 1D GP Surrogate (L) <-> 4 Active Pillars (R)
     Full-height horizontal closed-loop architecture mirroring dislocation-links.
     Click executes a live Bayesian Optimization iteration collapsing the GP
     uncertainty balloon and updating the micro-pillar geometry & biofilm lift.
     ======================================================================== */
  function createPyLAMDO() {
    var BO_STAGES = [
      { obs: [0.12, 0.42, 0.88], nextX: 0.66, pillarH: 64, activeIdx: 2 },
      { obs: [0.12, 0.42, 0.66, 0.88], nextX: 0.27, pillarH: 72, activeIdx: 1 },
      { obs: [0.12, 0.27, 0.42, 0.66, 0.88], nextX: 0.78, pillarH: 78, activeIdx: 3 }
    ];

    function gpMean(u) {
      return 0.44 + 0.24 * Math.sin(u * Math.PI * 2.0 - 0.5) + 0.14 * Math.cos(u * Math.PI * 3.1 + 0.4);
    }

    function gpSigma(u, obs) {
      var minD2 = 1;
      for (var i = 0; i < obs.length; i++) {
        var d = u - obs[i];
        if (d * d < minD2) minD2 = d * d;
      }
      return 0.025 + 0.24 * (1 - Math.exp(-minD2 / 0.015));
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

        // --- LEFT ZONE: Airy 1D Gaussian Process Surrogate (x = 14..128) ---
        var gx0 = 14, gxW = 114, gyBase = 154, gySpan = 112;
        ctx.strokeStyle = 'rgba(58, 76, 94, 0.36)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(gx0, gyBase);
        ctx.lineTo(gx0 + gxW, gyBase);
        ctx.stroke();

        var upper = [], lower = [], meanPts = [];
        var N = 40;
        for (var i = 0; i <= N; i++) {
          var u = i / N;
          var x = gx0 + u * gxW;
          var m = gpMean(u);
          var s = gpSigma(u, cfg.obs) * (1 + 0.06 * Math.sin(t * 0.8));
          meanPts.push([x, gyBase - m * gySpan]);
          upper.push([x, gyBase - clamp(m + s, 0.06, 1.04) * gySpan]);
          lower.push([x, gyBase - clamp(m - s, 0.04, 0.98) * gySpan]);
        }

        // Translucent pinched +-2sigma uncertainty ribbon
        ctx.beginPath();
        ctx.moveTo(upper[0][0], upper[0][1]);
        for (var i1 = 1; i1 <= N; i1++) ctx.lineTo(upper[i1][0], upper[i1][1]);
        for (var i2 = N; i2 >= 0; i2--) ctx.lineTo(lower[i2][0], lower[i2][1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(104, 126, 150, 0.22)';
        ctx.fill();

        // Crisp hairline dashed confidence bounds
        ctx.save();
        ctx.setLineDash([3.0, 2.8]);
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.44)';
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

        // Posterior mean spline
        ctx.beginPath();
        ctx.moveTo(meanPts[0][0], meanPts[0][1]);
        for (var m1 = 1; m1 <= N; m1++) ctx.lineTo(meanPts[m1][0], meanPts[m1][1]);
        ctx.strokeStyle = '#304458';
        ctx.lineWidth = 2.05;
        ctx.stroke();

        // Evaluated LAMMPS observation nodes (pinching ribbon to zero)
        for (var oi = 0; oi < cfg.obs.length; oi++) {
          var ou = cfg.obs[oi];
          drawSphereSprite(ctx, 'steel', gx0 + ou * gxW, gyBase - gpMean(ou) * gySpan, 4.3, 0);
        }

        // Crimson next-query acquisition peak (UCB crest) + vertical hairline drop
        var qx = gx0 + cfg.nextX * gxW;
        var qm = gpMean(cfg.nextX);
        var qs = gpSigma(cfg.nextX, cfg.obs);
        var qy = gyBase - clamp(qm + qs, 0.1, 1.02) * gySpan;
        ctx.save();
        ctx.setLineDash([2.4, 2.4]);
        ctx.beginPath();
        ctx.moveTo(qx, qy + 5);
        ctx.lineTo(qx, gyBase);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.48)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();
        drawSphereSprite(ctx, 'cardinal', qx, qy, 5.2 + st.pulse * 0.7, 0);

        // --- CENTER GUTTER: Compact Closed-Loop Query / Feedback Arrows ---
        ctx.beginPath();
        ctx.moveTo(134, 80);
        ctx.quadraticCurveTo(146, 70, 158, 80);
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        drawArrowHead(ctx, 146, 72, 160, 81, 5.4, 0.44, '#8C1515');

        ctx.beginPath();
        ctx.moveTo(158, 114);
        ctx.quadraticCurveTo(146, 124, 134, 114);
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.68)';
        ctx.lineWidth = 1.35;
        ctx.stroke();
        drawArrowHead(ctx, 146, 122, 132, 113, 5.0, 0.44, 'rgba(66, 86, 108, 0.72)');

        // --- RIGHT ZONE: 4 Chunky Sculptural Active Micro-Pillars + Detaching Biofilm ---
        drawContactShadow(ctx, 220, 171, 54, 9, 0.095);
        var subX = 168, subW = 104, subY = 148, subH = 12;

        // Beveled metallic substrate wafer bar
        var subGrad = ctx.createLinearGradient(subX, subY, subX, subY + subH);
        subGrad.addColorStop(0, '#c8d4e0');
        subGrad.addColorStop(0.35, '#8fa3b8');
        subGrad.addColorStop(1, '#4c6074');
        ctx.fillStyle = subGrad;
        ctx.fillRect(subX, subY, subW, subH);
        ctx.strokeStyle = '#314458';
        ctx.lineWidth = 0.95;
        ctx.strokeRect(subX, subY, subW, subH);

        // 4 chunky, widely spaced flexing micro-pillars (zero comb clutter)
        var flexGain = 1.0 + (view.hovering ? 0.45 : 0) + st.pulse * 0.5;
        var tipXs = [];
        var tipYs = [];
        for (var pIdx = 0; pIdx < 4; pIdx++) {
          var bx = 181 + pIdx * 26;
          var pH = cfg.pillarH + (pIdx === 1 || pIdx === 2 ? 6 : 0);
          var pW = 11.5;
          var sway = (4.8 * flexGain) * Math.sin((Math.PI * 2 / 7.5) * t - pIdx * 0.85 + view.ptrX * 0.8);
          var tipX = bx + sway;
          var tipY = subY - pH;
          tipXs.push(tipX);
          tipYs.push(tipY);

          var isTarget = pIdx === cfg.activeIdx;
          var pGrad = ctx.createLinearGradient(bx - pW * 0.5, tipY, bx + pW * 0.5, tipY);
          if (isTarget) {
            pGrad.addColorStop(0.0, '#ebcdd2');
            pGrad.addColorStop(0.28, '#be4656');
            pGrad.addColorStop(0.68, '#8C1515');
            pGrad.addColorStop(1.0, '#4f101a');
          } else {
            pGrad.addColorStop(0.0, '#e8eff5');
            pGrad.addColorStop(0.28, '#9eb3c8');
            pGrad.addColorStop(0.68, '#5a7086');
            pGrad.addColorStop(1.0, '#334558');
          }

          ctx.beginPath();
          ctx.moveTo(bx - pW * 0.5, subY);
          ctx.quadraticCurveTo(bx - pW * 0.48, subY - pH * 0.52, tipX - pW * 0.42, tipY);
          ctx.arc(tipX, tipY, pW * 0.42, Math.PI, 0, false);
          ctx.quadraticCurveTo(bx + pW * 0.48, subY - pH * 0.52, bx + pW * 0.5, subY);
          ctx.closePath();
          ctx.fillStyle = pGrad;
          ctx.fill();
          ctx.strokeStyle = isTarget ? '#62101a' : 'rgba(42, 58, 74, 0.52)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }

        // 2 sleek curved shear/detachment streamlines peeling biofilm away above crests
        var liftY = subY - cfg.pillarH - 22;
        ctx.strokeStyle = 'rgba(66, 86, 108, 0.46)';
        ctx.lineWidth = 1.15;
        [0, 1].forEach(function (si) {
          var y0 = liftY - si * 15;
          ctx.beginPath();
          ctx.moveTo(166, y0 + 10);
          ctx.bezierCurveTo(198, y0 + 8, 224, y0 - 8, 266, y0 - 14);
          ctx.stroke();
          drawArrowHead(ctx, 248, y0 - 11, 268, y0 - 14, 4.8, 0.42, 'rgba(66, 86, 108, 0.58)');
        });

        // 4 crisp pearl/pewter biofilm beads lifting cleanly off the active crests
        var bioSpecs = [
          { x: 186, y: liftY + 2,  r: 4.5, mat: 'pearl',  ph: 0.0 },
          { x: 212, y: liftY - 6,  r: 5.0, mat: 'pewter', ph: 1.4 },
          { x: 238, y: liftY - 14, r: 4.6, mat: 'pearl',  ph: 2.7 },
          { x: 256, y: liftY - 22, r: 4.1, mat: 'pewter', ph: 4.0 }
        ];
        for (var bi = 0; bi < bioSpecs.length; bi++) {
          var b = bioSpecs[bi];
          var bobY = 2.6 * Math.sin(t * 1.1 + b.ph);
          var driftX = 2.2 * Math.cos(t * 0.8 + b.ph);
          drawSphereSprite(ctx, b.mat, b.x + driftX, b.y + bobY, b.r, 0);
        }
      }
    };
  }

  /* ========================================================================
     SCENE 6: BubbleNet — Vertical Microchannel Cap-Bubble + 3-Track Semi-PINN
     Planar vertical microchannel with sculpted dimpled spherical-cap bubble
     outlined in crimson phase contour, symmetric twin dipole wake vortices,
     subtle pressure arcs, and a clean geometric 3-branch semi-PINN manifold.
     ======================================================================== */
  function createBubbleNet() {
    function drawDimpledBubblePath(ctx, cx, cy, rx, ry, dimple) {
      // Smooth dimpled spherical-cap contour (arched dome + concave base cavity)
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
        var wl = 36, wr = 172, yTop = 18, yBot = 172;
        var midX = 0.5 * (wl + wr);

        // Subtle translucent vertical fluid column wash
        var colGrad = ctx.createLinearGradient(wl, yTop, wl, yBot);
        colGrad.addColorStop(0.0, 'rgba(198, 214, 228, 0.04)');
        colGrad.addColorStop(0.2, 'rgba(198, 214, 228, 0.22)');
        colGrad.addColorStop(0.8, 'rgba(198, 214, 228, 0.22)');
        colGrad.addColorStop(1.0, 'rgba(198, 214, 228, 0.04)');
        ctx.fillStyle = colGrad;
        ctx.fillRect(wl, yTop, wr - wl, yBot - yTop);

        // Machined parallel vertical microchannel walls + crisp exterior architectural hatches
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

        // Bubble ascent kinematics (click replays sphere -> oblate -> dimpled cap)
        var phase = st.replay < 1.0 ? smoothstep(0, 1, st.replay) : 1.0;
        var bob = 3.5 * Math.sin((Math.PI * 2 / 9.0) * t) + view.ptrY * -4;
        var bY = lerp(132, 84, phase) + bob;
        var bX = midX + view.ptrX * 4;
        var rx = lerp(17, 30, phase) + 1.0 * Math.sin(t * 1.4);
        var ry = lerp(17, 21, phase) - 0.6 * Math.sin(t * 1.4);
        var dimple = lerp(0.02, 0.66, phase);

        // 2 delicate concentric pressure iso-arcs (p) above stagnation dome
        ctx.save();
        ctx.setLineDash([3.5, 3.0]);
        for (var pi = 0; pi < 2; pi++) {
          var pr = rx + 9 + pi * 9;
          ctx.beginPath();
          ctx.arc(bX, bY + 2, pr, Math.PI * 1.18, Math.PI * 1.82);
          ctx.strokeStyle = 'rgba(72, 92, 114, ' + (0.42 - pi * 0.14).toFixed(2) + ')';
          ctx.lineWidth = 1.05;
          ctx.stroke();
        }
        ctx.restore();

        // Symmetric counter-rotating dipole streamlines (psi) + twin wake vortex curls
        [-1, 1].forEach(function (sgn) {
          // Outer passing streamline curving down around bubble skirt
          ctx.beginPath();
          ctx.moveTo(bX + sgn * 10, yTop + 12);
          ctx.bezierCurveTo(
            bX + sgn * (rx + 18), bY - ry * 0.9,
            bX + sgn * (rx + 22), bY + ry * 0.85,
            bX + sgn * 16,        yBot - 12
          );
          ctx.strokeStyle = 'rgba(66, 86, 108, 0.44)';
          ctx.lineWidth = 1.15;
          ctx.stroke();

          // Inner wake recirculation vortex curl tucked beneath dimpled base
          var vx = bX + sgn * (rx * 0.52);
          var vy = bY + ry * 1.15;
          var vr = 12.5 * (0.45 + 0.55 * phase);
          ctx.beginPath();
          for (var a = 0; a <= 24; a++) {
            var frac = a / 24;
            var theta = sgn * (-Math.PI * 0.35 + frac * Math.PI * 1.85);
            var rad = vr * (1.0 - 0.55 * frac);
            var px = vx + Math.cos(theta) * rad;
            var py = vy + Math.sin(theta) * rad * 1.15;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = 'rgba(54, 74, 94, ' + (0.35 + 0.32 * phase).toFixed(2) + ')';
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Subtle gliding wake tracer dot
          var trAng = sgn * ((t * 0.85) % (Math.PI * 2));
          var tx = vx + Math.cos(trAng) * (vr * 0.72);
          var ty = vy + Math.sin(trAng) * (vr * 0.82);
          ctx.beginPath();
          ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(54, 74, 94, 0.65)';
          ctx.fill();
        });

        // Sculpted 3D-shaded translucent pearl-ivory dimpled cap-bubble + crimson phase rim
        drawDimpledBubblePath(ctx, bX, bY, rx, ry, dimple);
        var bGrad = ctx.createRadialGradient(bX - rx * 0.34, bY - ry * 0.44, 2, bX, bY, rx * 1.15);
        bGrad.addColorStop(0.00, '#ffffff');
        bGrad.addColorStop(0.38, '#f6f2ea');
        bGrad.addColorStop(0.78, '#dfd3d1');
        bGrad.addColorStop(1.00, '#c89ca2');
        ctx.fillStyle = bGrad;
        ctx.fill();

        // Razor-sharp Stanford crimson phase-field contour (phi = 0.5)
        ctx.strokeStyle = '#8C1515';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Crisp wet top-left specular crescent on bubble dome
        ctx.beginPath();
        ctx.arc(bX - rx * 0.24, bY - ry * 0.26, rx * 0.44, Math.PI * 1.12, Math.PI * 1.56);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.stroke();

        // --- RIGHT ZONE: Compact 3-Branch Semi-PINN Manifold (x = 194..272) ---
        var barX2 = 198, inX = 264;
        var ys = [56, 96, 136];
        var mats = ['pewter', 'steel', 'cardinal'];

        // Vertical PDE conservation bracket linking the 3 channels back to channel
        ctx.strokeStyle = 'rgba(54, 74, 94, 0.62)';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(barX2, 46);
        ctx.lineTo(barX2, 146);
        ctx.stroke();

        // Coupling ticks from PDE conservation bar toward microchannel
        ys.forEach(function (yy, idx) {
          ctx.save();
          ctx.setLineDash([2.4, 2.4]);
          ctx.beginPath();
          ctx.moveTo(barX2 - 2, yy);
          ctx.lineTo(wr + 6, yy);
          ctx.strokeStyle = idx === 2 ? 'rgba(140, 21, 21, 0.56)' : 'rgba(66, 86, 108, 0.42)';
          ctx.lineWidth = idx === 2 ? 1.25 : 1.0;
          ctx.stroke();
          ctx.restore();
        });

        // 3 clean parallel sub-net tracks fanning from right input node
        var sigPulse = (t * 0.45) % 1;
        for (var si2 = 0; si2 < 3; si2++) {
          var ty = ys[si2];
          var isPhi = si2 === 2;
          ctx.beginPath();
          ctx.moveTo(inX, 96);
          ctx.quadraticCurveTo(246, ty, 234, ty);
          ctx.lineTo(barX2, ty);
          ctx.strokeStyle = isPhi ? 'rgba(140, 21, 21, 0.72)' : 'rgba(66, 86, 108, 0.54)';
          ctx.lineWidth = isPhi ? 1.65 : 1.2;
          ctx.stroke();

          // Calm propagating inference bead along each branch
          var bp = (sigPulse + si2 * 0.25) % 1;
          var px = lerp(234, barX2 + 4, smoothstep(0.1, 0.9, bp));
          ctx.beginPath();
          ctx.arc(px, ty, 1.9, 0, Math.PI * 2);
          ctx.fillStyle = isPhi ? '#8C1515' : '#4a6076';
          ctx.fill();

          drawSphereSprite(ctx, mats[si2], 234, ty, isPhi ? 4.8 : 4.2, 0);
          drawSphereSprite(ctx, mats[si2], 212, ty, isPhi ? 5.2 : 4.5, 0);
        }
        drawSphereSprite(ctx, 'steel', inX, 96, 4.6, 0);
      }
    };
  }

  /* ========================================================================
     SCENE 7: Bloch Plane-Wave DFT — Open 5-Atom Tetrahedral Basis + Bloch Wave
     ZERO wireframe cube! Sculptural open 5-atom zincblende/diamond covalent
     cluster (BAs / Si) wrapped in airy translucent sp3 bond charge-density
     lobes, threaded across the full 3:2 width by a dashed plane-wave envelope
     modulating a sweeping crimson Bloch wavefunction.
     ======================================================================== */
  function createDftQe() {
    var d = 0.64;
    var atoms = [
      { pos: [ 0,  0,  0], mat: 'pearl',  r: 0.24 },
      { pos: [ d,  d,  d], mat: 'steel',  r: 0.195 },
      { pos: [-d, -d,  d], mat: 'pewter', r: 0.195 },
      { pos: [-d,  d, -d], mat: 'steel',  r: 0.195 },
      { pos: [ d, -d, -d], mat: 'pewter', r: 0.195 }
    ];

    return {
      initState: function () { return { scfPulse: 0 }; },
      onAction: function (st) { st.scfPulse = 1.0; },
      update: function (dt, st) {
        if (st.scfPulse > 0) st.scfPulse = Math.max(0, st.scfPulse - dt * 0.72);
      },
      isActive: function (st) { return st.scfPulse > 0.008; },
      render: function (ctx, t, view, st) {
        var psi = 0.58 + view.orbitYaw + view.ptrX * 0.18 + 0.04 * Math.sin(t * 0.35);
        var phi = 0.34 + view.orbitPitch - view.ptrY * 0.10;
        var cam = makeCamera(144, 92, 56.5, 13.0, psi, phi);

        drawContactShadow(ctx, 144, 169, 76, 11, 0.09);

        // Full-width plane-wave envelope e^(ikx) behind cluster (smooth fade into parchment)
        var phase = t * 0.72 + st.scfPulse * 2.2;
        var waveSteps = 64;
        var envPts = [];
        var blochPts = [];
        for (var wi = 0; wi <= waveSteps; wi++) {
          var f = wi / waveSteps;
          var x = lerp(16, 272, f);
          var dx = (x - 144) / 128;
          var fade = Math.pow(Math.sin(Math.PI * f), 0.75);
          var envVal = Math.sin(dx * Math.PI * 2.2 - phase);
          var envY = 96 - 30 * fade * envVal;
          // Periodic lattice Bloch modulation u_k(r) peaking sharply at atomic core
          var uk = 1.0 + 0.46 * Math.cos(dx * Math.PI * 8.0) * Math.exp(-dx * dx * 2.4);
          var blochY = 96 - 30 * fade * envVal * uk;
          envPts.push([x, envY, fade]);
          blochPts.push([x, blochY, fade]);
        }

        // Dashed dark-slate plane-wave envelope
        ctx.save();
        ctx.setLineDash([4.2, 3.6]);
        ctx.beginPath();
        ctx.moveTo(envPts[0][0], envPts[0][1]);
        for (var e1 = 1; e1 <= waveSteps; e1++) ctx.lineTo(envPts[e1][0], envPts[e1][1]);
        ctx.strokeStyle = 'rgba(54, 72, 92, 0.44)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        // Project 5 atoms + 4 covalent bond midpoints for exact 3D painter's order
        var prj = atoms.map(function (a) {
          var p = project3D(a.pos[0], a.pos[1], a.pos[2], cam);
          p.mat = a.mat;
          p.r = a.r * cam.k;
          return p;
        });

        var scfTighten = 1.0 + 0.24 * Math.sin(st.scfPulse * Math.PI) + 0.05 * Math.sin(t * 0.9);
        var drawList = [];

        // 4 covalent bond cylinders + translucent sp3 bond charge-density iso-lobes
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

        // Draw back-half of cluster, sweep crimson Bloch wave through core, draw front-half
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
          ctx.moveTo(blochPts[0][0], blochPts[0][1] - 0.6);
          for (var b2 = 1; b2 <= waveSteps; b2++) ctx.lineTo(blochPts[b2][0], blochPts[b2][1] - 0.6);
          ctx.strokeStyle = 'rgba(253, 214, 218, 0.50)';
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }

        for (var di = 0; di < drawList.length; di++) {
          var item = drawList[di];
          if (!waveDrawn && item.zc > 0.04) {
            renderBlochWave();
            waveDrawn = true;
          }
          if (item.type === 'bond') {
            drawShadedRod(ctx, item.p0, item.p1, 2.7, '#586e84', 'rgba(240, 246, 252, 0.56)');
          } else if (item.type === 'lobe') {
            // Smooth elliptical sp3 bond charge-density iso-contour lobe centered on covalent bond
            var mx = lerp(item.p0.sx, item.p1.sx, 0.48);
            var my = lerp(item.p0.sy, item.p1.sy, 0.48);
            var ang = Math.atan2(item.p1.sy - item.p0.sy, item.p1.sx - item.p0.sx);
            var len = Math.hypot(item.p1.sx - item.p0.sx, item.p1.sy - item.p0.sy);
            var rx = Math.max(8, len * 0.34 * item.scale);
            var ry = Math.max(5.5, len * 0.21 * item.scale);
            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(ang);
            var lg = ctx.createRadialGradient(-rx * 0.2, -ry * 0.2, 1, 0, 0, rx);
            lg.addColorStop(0.0, 'rgba(242, 198, 204, 0.34)');
            lg.addColorStop(0.6, 'rgba(164, 34, 51, 0.18)');
            lg.addColorStop(1.0, 'rgba(140, 21, 21, 0.05)');
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.fillStyle = lg;
            ctx.fill();
            ctx.strokeStyle = 'rgba(140, 21, 21, 0.44)';
            ctx.lineWidth = 0.85;
            ctx.stroke();
            ctx.restore();
          } else {
            var dim = item.p.zc < -0.25 ? 0.12 : 0;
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
     - 14 fps serene idle (slowed to 0.2x on neighbors while one card hovered)
     - 60 fps fluid motion on active hovered/dragged/tapped card
     - Desktop-only orbit on opendis & dft-qe; touch-safe tap-to-pulse on all 7
     - IntersectionObserver + visibilitychange + prefers-reduced-motion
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

    // ResizeObserver for crisp HiDPI scaling on layout changes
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

    // IntersectionObserver pauses offscreen canvases completely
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

    var IDLE_MS = 1000 / 14; // Serene 14 fps idle across visible desktop cards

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

    // Immediate first frame paint + start calm loop
    instances.forEach(function (inst) { inst.draw(); });
    if (!reduceMotion) ensureLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCodeSchematics);
  } else {
    initCodeSchematics();
  }
})();

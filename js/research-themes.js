/* ==========================================================================
   Research Themes: Interactive 3D Canvas2D Schematics Engine (Round 4 Polish)
   Zero dependencies · HiDPI Retina · Offscreen Blinn-Phong Metallic Sprites
   Virtual space: 450 x 158 (locked shared horizon at y = 78 across all 8 icons)
   Scenes:
     1. multiscale   -> Atoms (3x3x3 open steel) | Defects (3 bowed curves) | Continuum (6x6 V-wedge)
     2. sciml        -> Domain (Delaunay pebble) | Model (V^T -> Sigma -> U operator) | Field (broad dome + contours)
     3. optimization -> Search (1.9:1 twin-hill + plane) --- Design (3x3x3 alloy bookend)
   ========================================================================== */
(function () {
  'use strict';

  var W_REF = 450;
  var H_REF = 158;
  var ISO_PSI = 0.768; // ~44 deg subtle off-isometric for crisp open crystal depth
  var ISO_PHI = 0.595; // ~34 deg classic engineering elevation

  // Shared declarative stage geometry (drives BOTH 3D centers & hit zones)
  var SCENE_SPECS = {
    multiscale: {
      stages: [
        { id: 'atoms', cx: 74, cy: 76, xMin: 0, xMax: 150, cursor: 'pointer' },
        { id: 'defects', cx: 225, cy: 76, xMin: 150, xMax: 300, cursor: 'pointer' },
        { id: 'continuum', cx: 376, cy: 76, xMin: 300, xMax: 450, cursor: 'pointer' }
      ]
    },
    sciml: {
      stages: [
        { id: 'domain', cx: 74, cy: 84, xMin: 0, xMax: 150, cursor: 'pointer' },
        { id: 'model', cx: 225, cy: 76, xMin: 150, xMax: 300, cursor: 'pointer' },
        { id: 'field', cx: 376, cy: 90, xMin: 300, xMax: 450, cursor: 'pointer' }
      ]
    },
    optimization: {
      stages: [
        { id: 'search', cx: 118, cy: 82, xMin: 0, xMax: 245, cursor: 'pointer' },
        { id: 'design', cx: 352, cy: 76, xMin: 245, xMax: 450, cursor: 'grab' }
      ]
    }
  };

  // Luminous parchment-calibrated metallic sphere shaders (coreShadow floor #2F4052)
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
    burgundy: {
      stops: ['#f9e2e6', '#c87382', '#923546', '#4c1824', '#7e2f40'],
      rim: 'rgba(68, 20, 32, 0.44)',
      glint: 0.76
    },
    cardinal: {
      stops: ['#fde8ea', '#dc5e6c', '#a42233', '#54121c', '#88202f'],
      rim: 'rgba(78, 16, 26, 0.46)',
      glint: 0.82
    }
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    var x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function project3D(x, y, z, cx, cy, k, D, psi, phi) {
    var cp = Math.cos(psi);
    var sp = Math.sin(psi);
    var ct = Math.cos(phi);
    var st = Math.sin(phi);
    var x1 = x * cp + z * sp;
    var z1 = -x * sp + z * cp;
    var xc = x1;
    var yc = y * ct - z1 * st;
    var zc = y * st + z1 * ct;
    var p = D / (D - zc);
    return {
      sx: cx + xc * k * p,
      sy: cy - yc * k * p,
      p: p,
      xc: xc,
      yc: yc,
      zc: zc
    };
  }

  // Studio key light (top-left-front)
  var LIGHT_LEN = Math.hypot(-0.48, 0.68, 0.56);
  var LX = -0.48 / LIGHT_LEN;
  var LY = 0.68 / LIGHT_LEN;
  var LZ = 0.56 / LIGHT_LEN;
  var HX_R = LX, HY_R = LY, HZ_R = LZ + 1;
  var H_LEN = Math.hypot(HX_R, HY_R, HZ_R);
  var HX = HX_R / H_LEN, HY = HY_R / H_LEN, HZ = HZ_R / H_LEN;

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
    var spec = (specStrength || 22) * Math.pow(ndh, 22);
    var lit = 0.54 + 0.46 * diff;
    return [
      clamp(Math.round(baseRGB[0] * lit + spec), 0, 255),
      clamp(Math.round(baseRGB[1] * lit + spec), 0, 255),
      clamp(Math.round(baseRGB[2] * lit + spec), 0, 255)
    ];
  }

  function rgbStr(rgb, alpha) {
    if (alpha === undefined || alpha >= 0.999) {
      return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
    }
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha.toFixed(3) + ')';
  }

  function mixRGB(a, b, t) {
    var u = clamp(t, 0, 1);
    return [
      Math.round(a[0] + (b[0] - a[0]) * u),
      Math.round(a[1] + (b[1] - a[1]) * u),
      Math.round(a[2] + (b[2] - a[2]) * u)
    ];
  }

  // Pre-rendered high-DPI Blinn-Phong metallic sphere sprite cache
  var SPRITE_SIZE = 96;
  var sphereSprites = null;

  function buildSphereSprites() {
    if (sphereSprites) return sphereSprites;
    sphereSprites = {};
    var half = SPRITE_SIZE * 0.5;
    var r = half - 3;

    Object.keys(SPHERE_PALETTES).forEach(function (name) {
      var pal = SPHERE_PALETTES[name];
      var cv = document.createElement('canvas');
      cv.width = SPRITE_SIZE;
      cv.height = SPRITE_SIZE;
      var g = cv.getContext('2d');

      var gx = half - 0.34 * r;
      var gy = half - 0.36 * r;
      var grad = g.createRadialGradient(gx, gy, r * 0.05, half, half, r);
      grad.addColorStop(0.00, pal.stops[0]);
      grad.addColorStop(0.20, pal.stops[1]);
      grad.addColorStop(0.52, pal.stops[2]);
      grad.addColorStop(0.84, pal.stops[3]);
      grad.addColorStop(1.00, pal.stops[4]);

      g.beginPath();
      g.arc(half, half, r, 0, Math.PI * 2);
      g.fillStyle = grad;
      g.fill();

      // Studio specular highlight
      var glint = g.createRadialGradient(gx, gy, 0, gx, gy, r * 0.30);
      glint.addColorStop(0, 'rgba(255,255,255,' + pal.glint + ')');
      glint.addColorStop(0.55, 'rgba(255,255,255,' + (pal.glint * 0.25).toFixed(2) + ')');
      glint.addColorStop(1, 'rgba(255,255,255,0)');
      g.beginPath();
      g.arc(half, half, r, 0, Math.PI * 2);
      g.fillStyle = glint;
      g.fill();

      // Crisp containment micro-rim
      g.beginPath();
      g.arc(half, half, r - 0.5, 0, Math.PI * 2);
      g.strokeStyle = pal.rim;
      g.lineWidth = 1.4;
      g.stroke();

      sphereSprites[name] = cv;
    });
    return sphereSprites;
  }

  function drawSphereSprite(ctx, material, sx, sy, radius, dimAlpha) {
    if (radius < 0.8) return;
    var sprites = buildSphereSprites();
    var sprite = sprites[material] || sprites.steel;
    var half = SPRITE_SIZE * 0.5;
    var rNorm = (half - 3) / half;
    var drawR = radius / rNorm;
    ctx.drawImage(sprite, sx - drawR, sy - drawR, drawR * 2, drawR * 2);
    if (dimAlpha && dimAlpha > 0.015) {
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(42, 56, 72,' + dimAlpha.toFixed(3) + ')';
      ctx.fill();
    }
  }

  // Warm parchment-harmonious taupe ground shadow
  function drawContactShadow(ctx, cx, cy, rx, ry, peakAlpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    var grad = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
    var a0 = peakAlpha || 0.095;
    grad.addColorStop(0.0, 'rgba(68, 58, 46,' + a0.toFixed(3) + ')');
    grad.addColorStop(0.55, 'rgba(68, 58, 46,' + (a0 * 0.42).toFixed(3) + ')');
    grad.addColorStop(1.0, 'rgba(68, 58, 46, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Smooth organic irregular pebble boundary shared identically by Domain & Field
  function domainRadius(theta) {
    return 1.0 + 0.16 * Math.cos(2 * theta - 0.35) + 0.08 * Math.sin(3 * theta + 0.52) - 0.07 * Math.cos(theta + 0.42);
  }

  function buildOrganicDelaunayMesh() {
    var rand = mulberry32(20260417);
    var pts = [];
    var isBnd = [];

    pts.push({ x: 0, z: 0 });
    isBnd.push(false);
    var rings = [
      { rFrac: 0.25, n: 6, jR: 0.04, jA: 0.18, bnd: false },
      { rFrac: 0.50, n: 12, jR: 0.045, jA: 0.16, bnd: false },
      { rFrac: 0.76, n: 18, jR: 0.04, jA: 0.12, bnd: false },
      { rFrac: 1.00, n: 24, jR: 0.0, jA: 0.0, bnd: true }
    ];
    rings.forEach(function (rg, rIdx) {
      for (var i = 0; i < rg.n; i++) {
        var ang = (i / rg.n) * Math.PI * 2 + (rIdx * 0.27) + (rand() - 0.5) * rg.jA;
        var rad = domainRadius(ang) * clamp(rg.rFrac + (rand() - 0.5) * rg.jR, 0.1, 1.0);
        pts.push({ x: rad * Math.cos(ang), z: rad * Math.sin(ang) });
        isBnd.push(rg.bnd);
      }
    });

    var nBase = pts.length;
    pts.push({ x: -12, z: -12 }, { x: 14, z: -12 }, { x: 0, z: 16 });
    var tris = [[nBase, nBase + 1, nBase + 2]];

    function inCircumcircle(p, a, b, c) {
      var ax = a.x - p.x, az = a.z - p.z;
      var bx = b.x - p.x, bz = b.z - p.z;
      var cx = c.x - p.x, cz = c.z - p.z;
      var det = (ax * ax + az * az) * (bx * cz - cx * bz)
              - (bx * bx + bz * bz) * (ax * cz - cx * az)
              + (cx * cx + cz * cz) * (ax * bz - bx * az);
      var orient = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
      return orient > 0 ? det > 1e-10 : det < -1e-10;
    }

    for (var pi = 0; pi < nBase; pi++) {
      var p = pts[pi];
      var bad = [];
      var keep = [];
      for (var ti = 0; ti < tris.length; ti++) {
        var tr = tris[ti];
        if (inCircumcircle(p, pts[tr[0]], pts[tr[1]], pts[tr[2]])) bad.push(tr);
        else keep.push(tr);
      }
      var edgeCount = {};
      var edgeList = [];
      for (var bi = 0; bi < bad.length; bi++) {
        var bt = bad[bi];
        var es = [[bt[0], bt[1]], [bt[1], bt[2]], [bt[2], bt[0]]];
        for (var ei = 0; ei < 3; ei++) {
          var u = es[ei][0], v = es[ei][1];
          var key = u < v ? (u + '_' + v) : (v + '_' + u);
          edgeCount[key] = (edgeCount[key] || 0) + 1;
          edgeList.push([u, v, key]);
        }
      }
      for (var j = 0; j < edgeList.length; j++) {
        if (edgeCount[edgeList[j][2]] === 1) {
          keep.push([edgeList[j][0], edgeList[j][1], pi]);
        }
      }
      tris = keep;
    }

    var cleanTris = [];
    for (var k = 0; k < tris.length; k++) {
      var t = tris[k];
      if (t[0] >= nBase || t[1] >= nBase || t[2] >= nBase) continue;
      var mx = (pts[t[0]].x + pts[t[1]].x + pts[t[2]].x) / 3;
      var mz = (pts[t[0]].z + pts[t[1]].z + pts[t[2]].z) / 3;
      var mr = Math.hypot(mx, mz);
      var ma = Math.atan2(mz, mx);
      if (mr <= domainRadius(ma) * 1.005) cleanTris.push(t);
    }
    pts.length = nBase;

    var adj = [];
    for (var vi = 0; vi < nBase; vi++) adj.push([]);
    cleanTris.forEach(function (t) {
      for (var q = 0; q < 3; q++) {
        var a = t[q], b = t[(q + 1) % 3];
        if (adj[a].indexOf(b) === -1) adj[a].push(b);
        if (adj[b].indexOf(a) === -1) adj[b].push(a);
      }
    });
    for (var pass = 0; pass < 2; pass++) {
      var nextX = new Array(nBase);
      var nextZ = new Array(nBase);
      for (var idx = 0; idx < nBase; idx++) {
        if (isBnd[idx] || !adj[idx].length) {
          nextX[idx] = pts[idx].x;
          nextZ[idx] = pts[idx].z;
        } else {
          var sx = 0, sz = 0;
          for (var nb = 0; nb < adj[idx].length; nb++) {
            sx += pts[adj[idx][nb]].x;
            sz += pts[adj[idx][nb]].z;
          }
          nextX[idx] = lerp(pts[idx].x, sx / adj[idx].length, 0.45);
          nextZ[idx] = lerp(pts[idx].z, sz / adj[idx].length, 0.45);
        }
      }
      for (var u2 = 0; u2 < nBase; u2++) {
        pts[u2].x = nextX[u2];
        pts[u2].z = nextZ[u2];
      }
    }

    var bndIndices = [];
    var wallMask = new Array(nBase);
    for (var wi = 0; wi < nBase; wi++) {
      var angW = Math.atan2(pts[wi].z, pts[wi].x);
      var rNorm = Math.hypot(pts[wi].x, pts[wi].z) / domainRadius(angW);
      wallMask[wi] = isBnd[wi] ? 0 : Math.pow(Math.max(0, 1 - rNorm * rNorm), 0.95);
      if (isBnd[wi]) bndIndices.push({ idx: wi, ang: angW });
    }
    bndIndices.sort(function (a, b) { return a.ang - b.ang; });

    return {
      pts: pts,
      tris: cleanTris,
      wallMask: wallMask,
      bndLoop: bndIndices.map(function (o) { return o.idx; })
    };
  }

  // Shared 3x3x3 cubic lattice generator (27 atoms + 54 nearest-neighbor bonds)
  function buildLattice3x3x3() {
    var nodes = [];
    var grid = {};
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        for (var k = 0; k < 3; k++) {
          var idx = nodes.length;
          var x = i - 1, y = j - 1, z = k - 1;
          nodes.push({ idx: idx, i: i, j: j, k: k, x: x, y: y, z: z, phase: x * 1.15 + y * 0.92 - z * 0.84 });
          grid[i + '_' + j + '_' + k] = idx;
        }
      }
    }
    var bonds = [];
    for (var n = 0; n < nodes.length; n++) {
      var a = nodes[n];
      if (a.i < 2) bonds.push([n, grid[(a.i + 1) + '_' + a.j + '_' + a.k]]);
      if (a.j < 2) bonds.push([n, grid[a.i + '_' + (a.j + 1) + '_' + a.k]]);
      if (a.k < 2) bonds.push([n, grid[a.i + '_' + a.j + '_' + (a.k + 1)]]);
    }
    return { nodes: nodes, bonds: bonds };
  }

  // Smooth Catmull-Rom 3D spline evaluator for gliding dislocation curves
  function evalCatmullRom3D(ctrl, u) {
    var n = ctrl.length - 1;
    var scaled = clamp(u, 0, 1) * n;
    var i = Math.min(n - 1, Math.floor(scaled));
    var t = scaled - i;
    var p0 = ctrl[Math.max(0, i - 1)];
    var p1 = ctrl[i];
    var p2 = ctrl[Math.min(n, i + 1)];
    var p3 = ctrl[Math.min(n, i + 2)];
    var t2 = t * t, t3 = t2 * t;
    var res = [0, 0, 0];
    for (var d = 0; d < 3; d++) {
      res[d] = 0.5 * (
        (2 * p1[d]) +
        (-p0[d] + p2[d]) * t +
        (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 +
        (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3
      );
    }
    return res;
  }

  /* ========================================================================
     SCENE 1: Multiscale Simulation (Atoms | Defects | Continuum)
     ======================================================================== */
  function createMultiscaleScene() {
    var lat = buildLattice3x3x3();
    var atomProj = new Array(27);
    var atomItems = [];

    // 16 clean silver-slate precipitate obstacles spanning ~85% of Atoms' height
    var precipitates = [
      [-1.18,  0.86,  0.14], [-0.46,  1.06, -0.18], [ 0.42,  0.96,  0.22], [ 1.14,  0.74, -0.16],
      [-1.02,  0.34,  0.52], [-0.26,  0.44, -0.52], [ 0.34,  0.38,  0.46], [ 1.06,  0.20,  0.38],
      [-1.12, -0.22, -0.32], [-0.36, -0.18,  0.36], [ 0.42, -0.26, -0.40], [ 1.08, -0.34,  0.14],
      [-0.86, -0.82,  0.22], [-0.12, -0.78, -0.24], [ 0.62, -0.86,  0.28], [ 0.04,  0.02, -0.06]
    ];

    // 3 silky-smooth sweeping dislocation loops (zero jagged node-to-node spokes!)
    var glideLoops = [
      {
        hero: true,
        color: '#9e2434',
        width: 2.35,
        phase: 0.0,
        bowAxis: [0.05, 0.34, 0.22],
        ctrl: [
          [-1.18,  0.52,  0.24],
          [-0.56,  0.84,  0.10],
          [ 0.06,  0.78,  0.26],
          [ 0.68,  0.92,  0.04],
          [ 1.14,  0.64, -0.12]
        ]
      },
      {
        hero: false,
        color: '#4e6278',
        width: 1.45,
        phase: 1.6,
        bowAxis: [0.04, 0.22, 0.24],
        ctrl: [
          [-1.14, -0.12,  0.36],
          [-0.48,  0.18,  0.14],
          [ 0.12, -0.06,  0.26],
          [ 0.68,  0.14,  0.08],
          [ 1.16, -0.18,  0.16]
        ]
      },
      {
        hero: false,
        color: '#677c91',
        width: 1.25,
        phase: 3.1,
        bowAxis: [-0.03, -0.20, 0.22],
        ctrl: [
          [-1.02, -0.72,  0.18],
          [-0.38, -0.52, -0.08],
          [ 0.24, -0.68,  0.22],
          [ 0.96, -0.56,  0.06]
        ]
      }
    ];

    var defectItems = [];
    var continuumQuads = [];

    function drawAtoms(ctx, t, psi, phi, focusBoost, sweepAmt) {
      var cx = 74, cy = 74, k = 26.8, D = 14.0, rWorld = 0.385;
      drawContactShadow(ctx, cx, 141, 48, 10, 0.095);

      var w = (Math.PI * 2) / 12.0;
      var shear = (0.025 + 0.022 * focusBoost + 0.045 * sweepAmt) * Math.sin(w * t);
      var phononA = 0.024 + 0.015 * focusBoost + 0.03 * sweepAmt;

      for (var i = 0; i < 27; i++) {
        var a = lat.nodes[i];
        var ph = phononA * Math.sin(a.phase - w * t * 2.0);
        var x = a.x + shear * (a.y + 1.0) * 0.48 + ph * 0.7;
        var y = a.y + ph * 0.5;
        var z = a.z - ph * 0.4;
        atomProj[i] = project3D(x, y, z, cx, cy, k, D, psi, phi);
      }

      atomItems.length = 0;
      for (var bi = 0; bi < lat.bonds.length; bi++) {
        var b0 = atomProj[lat.bonds[bi][0]], b1 = atomProj[lat.bonds[bi][1]];
        atomItems.push({ kind: 'bond', zc: (b0.zc + b1.zc) * 0.5 - 0.10, p0: b0, p1: b1 });
      }
      for (var si = 0; si < 27; si++) {
        atomItems.push({ kind: 'atom', zc: atomProj[si].zc, p: atomProj[si] });
      }
      atomItems.sort(function (a, b) { return a.zc - b.zc; });

      for (var m = 0; m < atomItems.length; m++) {
        var it = atomItems[m];
        if (it.kind === 'bond') {
          ctx.beginPath();
          ctx.moveTo(it.p0.sx, it.p0.sy);
          ctx.lineTo(it.p1.sx, it.p1.sy);
          ctx.strokeStyle = 'rgba(116, 134, 152, 0.34)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        } else {
          var zNorm = clamp((it.zc + 1.8) / 3.6, 0, 1);
          var dim = Math.max(0, (1 - zNorm) * 0.14);
          drawSphereSprite(ctx, 'steel', it.p.sx, it.p.sy, rWorld * k * it.p.p, dim);
        }
      }
    }

    function drawDefects(ctx, t, psi, phi, focusBoost, sweepAmt) {
      var cx = 225, cy = 75, k = 39.0, D = 11.5, rWorld = 0.102;
      drawContactShadow(ctx, cx, 141, 50, 10, 0.085);

      defectItems.length = 0;
      var w = (Math.PI * 2) / 12.0;

      for (var i = 0; i < precipitates.length; i++) {
        var o = precipitates[i];
        var pr = project3D(o[0], o[1], o[2], cx, cy, k, D, psi, phi);
        defectItems.push({ kind: 'obs', zc: pr.zc, p: pr });
      }

      // 3 silky-smooth Catmull-Rom dislocation curves (44 segments each)
      for (var li = 0; li < glideLoops.length; li++) {
        var gl = glideLoops[li];
        var bow = (0.55 + (0.35 + 0.25 * focusBoost + 0.45 * sweepAmt) * Math.sin(w * t - gl.phase));
        var SUBS = 44;
        var prev = null;
        for (var s = 0; s <= SUBS; s++) {
          var u = s / SUBS;
          var base = evalCatmullRom3D(gl.ctrl, u);
          var env = Math.sin(u * Math.PI); // smoothly pinned at ends, bowed through interior
          var px = base[0] + gl.bowAxis[0] * bow * env;
          var py = base[1] + gl.bowAxis[1] * bow * env;
          var pz = base[2] + gl.bowAxis[2] * bow * env;
          var cur = project3D(px, py, pz, cx, cy, k, D, psi, phi);
          if (prev) {
            defectItems.push({
              kind: 'seg',
              hero: gl.hero,
              color: gl.color,
              width: gl.width,
              zc: (prev.zc + cur.zc) * 0.5,
              p0: prev,
              p1: cur
            });
          }
          prev = cur;
        }
      }

      defectItems.sort(function (a, b) { return a.zc - b.zc; });
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (var m = 0; m < defectItems.length; m++) {
        var it = defectItems[m];
        if (it.kind === 'obs') {
          var zN = clamp((it.zc + 1.4) / 2.8, 0, 1);
          drawSphereSprite(ctx, 'pewter', it.p.sx, it.p.sy, rWorld * k * it.p.p, (1 - zN) * 0.14);
        } else if (it.hero) {
          ctx.beginPath();
          ctx.moveTo(it.p0.sx, it.p0.sy);
          ctx.lineTo(it.p1.sx, it.p1.sy);
          ctx.strokeStyle = it.color;
          ctx.lineWidth = it.width * it.p0.p;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(it.p0.sx - 0.3, it.p0.sy - 0.5);
          ctx.lineTo(it.p1.sx - 0.3, it.p1.sy - 0.5);
          ctx.strokeStyle = 'rgba(248, 200, 204, 0.45)';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        } else {
          var zS = clamp((it.zc + 1.4) / 2.8, 0, 1);
          ctx.beginPath();
          ctx.moveTo(it.p0.sx, it.p0.sy);
          ctx.lineTo(it.p1.sx, it.p1.sy);
          ctx.strokeStyle = it.color;
          ctx.globalAlpha = 0.48 + 0.42 * zS;
          ctx.lineWidth = it.width * it.p0.p;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    function drawContinuum(ctx, t, psi, phi, focusBoost, sweepAmt) {
      var cx = 376, cy = 75, k = 39.0, D = 15.0;
      drawContactShadow(ctx, cx, 141, 50, 11, 0.105);

      var w = (Math.PI * 2) / 12.0;
      var N = 6; // Crisp 6x6 technical FEM subdivision

      var faces = [
        { name: 'top',   fill: '#eaeff3', grid: 'rgba(54, 70, 88, 0.34)' },
        { name: 'left',  fill: '#b8c6d3', grid: 'rgba(46, 62, 80, 0.36)' },
        { name: 'right', fill: '#5e7286', grid: 'rgba(32, 46, 62, 0.40)' }
      ];

      continuumQuads.length = 0;
      for (var fi = 0; fi < 3; fi++) {
        var f = faces[fi];
        for (var a = 0; a < N; a++) {
          for (var b = 0; b < N; b++) {
            var u0 = -1 + (2 * a) / N, u1 = -1 + (2 * (a + 1)) / N;
            var v0 = -1 + (2 * b) / N, v1 = -1 + (2 * (b + 1)) / N;
            var pts3;
            if (f.name === 'top') {
              pts3 = [[u0, 1, v0], [u1, 1, v0], [u1, 1, v1], [u0, 1, v1]];
            } else if (f.name === 'left') {
              pts3 = [[-1, v0, u0], [-1, v0, u1], [-1, v1, u1], [-1, v1, u0]];
            } else {
              pts3 = [[u0, v0, 1], [u1, v0, 1], [u1, v1, 1], [u0, v1, 1]];
            }
            var prj = [];
            for (var q = 0; q < 4; q++) {
              var c = pts3[q];
              prj.push(project3D(c[0], c[1], c[2], cx, cy, k, D, psi, phi));
            }
            continuumQuads.push({
              zc: (prj[0].zc + prj[1].zc + prj[2].zc + prj[3].zc) * 0.25,
              prj: prj,
              fill: f.fill,
              grid: f.grid
            });
          }
        }
      }
      continuumQuads.sort(function (a, b) { return a.zc - b.zc; });

      for (var qi = 0; qi < continuumQuads.length; qi++) {
        var qd = continuumQuads[qi];
        ctx.beginPath();
        ctx.moveTo(qd.prj[0].sx, qd.prj[0].sy);
        ctx.lineTo(qd.prj[1].sx, qd.prj[1].sy);
        ctx.lineTo(qd.prj[2].sx, qd.prj[2].sy);
        ctx.lineTo(qd.prj[3].sx, qd.prj[3].sy);
        ctx.closePath();
        ctx.fillStyle = qd.fill;
        ctx.fill();
        ctx.strokeStyle = qd.grid;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      // Outer cube silhouette for smooth clipped stress gradient + crisp edges
      var corners = {
        tlb: project3D(-1,  1, -1, cx, cy, k, D, psi, phi),
        trb: project3D( 1,  1, -1, cx, cy, k, D, psi, phi),
        trf: project3D( 1,  1,  1, cx, cy, k, D, psi, phi),
        tlf: project3D(-1,  1,  1, cx, cy, k, D, psi, phi),
        blb: project3D(-1, -1, -1, cx, cy, k, D, psi, phi),
        blf: project3D(-1, -1,  1, cx, cy, k, D, psi, phi),
        brf: project3D( 1, -1,  1, cx, cy, k, D, psi, phi)
      };

      // Slender 3D Mode-I slit crack slicing across the top face and down into the front-right body
      var openAmt = 0.92 + (0.08 + 0.14 * focusBoost + 0.18 * sweepAmt) * (0.5 + 0.5 * Math.sin(w * t - 0.8));
      var tipAdvance = (0.06 * focusBoost + 0.09 * sweepAmt) * (0.5 + 0.5 * Math.sin(w * t - 0.8));
      var maxHalfW = 0.027 * openAmt;

      // Top-face centerline (y = +1): interior tip -> front-right top edge (off vertical ridge)
      var topCenter3 = [
        [-0.22, 1.004, -0.06],
        [-0.36, 1.004,  0.17],
        [-0.51, 1.004,  0.41],
        [-0.65, 1.004,  0.66],
        [-0.76, 1.004,  0.84],
        [-0.84, 1.004,  1.00]
      ];
      // Front-right body centerline (z = +1): top edge -> interior body tip
      var frontCenter3 = [
        [-0.84, 1.00,              1.004],
        [-0.79, 0.80 - tipAdvance * 0.35, 1.004],
        [-0.74, 0.59 - tipAdvance * 0.65, 1.004],
        [-0.68, 0.38 - tipAdvance * 0.85, 1.004],
        [-0.63, 0.18 - tipAdvance,        1.004]
      ];

      var tipTop = project3D(topCenter3[0][0], topCenter3[0][1], topCenter3[0][2], cx, cy, k, D, psi, phi);
      var tipFront = project3D(frontCenter3[4][0], frontCenter3[4][1], frontCenter3[4][2], cx, cy, k, D, psi, phi);

      // Subtle clipped crack-tip stress concentration glow (strictly inside cube silhouette)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(corners.tlb.sx, corners.tlb.sy);
      ctx.lineTo(corners.trb.sx, corners.trb.sy);
      ctx.lineTo(corners.trf.sx, corners.trf.sy);
      ctx.lineTo(corners.brf.sx, corners.brf.sy);
      ctx.lineTo(corners.blf.sx, corners.blf.sy);
      ctx.lineTo(corners.blb.sx, corners.blb.sy);
      ctx.closePath();
      ctx.clip();

      var gTip = ctx.createRadialGradient(tipFront.sx, tipFront.sy, 0.5, tipFront.sx, tipFront.sy, 9);
      gTip.addColorStop(0, 'rgba(140, 21, 21,' + (0.14 * openAmt).toFixed(3) + ')');
      gTip.addColorStop(1, 'rgba(140, 21, 21, 0)');
      ctx.fillStyle = gTip;
      ctx.beginPath();
      ctx.arc(tipFront.sx, tipFront.sy, 9, 0, Math.PI * 2);
      ctx.fill();

      var gTop = ctx.createRadialGradient(tipTop.sx, tipTop.sy, 0.5, tipTop.sx, tipTop.sy, 7);
      gTop.addColorStop(0, 'rgba(140, 21, 21,' + (0.09 * openAmt).toFixed(3) + ')');
      gTop.addColorStop(1, 'rgba(140, 21, 21, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(tipTop.sx, tipTop.sy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp silhouette outline + intact front vertical ridge
      ctx.strokeStyle = '#314458';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(corners.tlb.sx, corners.tlb.sy);
      ctx.lineTo(corners.trb.sx, corners.trb.sy);
      ctx.lineTo(corners.trf.sx, corners.trf.sy);
      ctx.lineTo(corners.brf.sx, corners.brf.sy);
      ctx.lineTo(corners.blf.sx, corners.blf.sy);
      ctx.lineTo(corners.blb.sx, corners.blb.sy);
      ctx.closePath();
      ctx.stroke();

      // Build razor-thin slit lips + internal depth wall in 3D
      var topL = [], topR = [], topMid = [];
      for (var ti = 0; ti < topCenter3.length; ti++) {
        var tf = ti / (topCenter3.length - 1); // 0 at interior tip -> 1 at front edge
        var hwT = maxHalfW * Math.pow(tf, 0.78);
        var ptT = topCenter3[ti];
        var isSeam = ti === topCenter3.length - 1;
        var nxT = isSeam ? 0.96 : 0.86;
        var nzT = isSeam ? 0.0 : 0.51;
        var zL = isSeam ? 1.004 : ptT[2] - nzT * hwT;
        var zR = isSeam ? 1.004 : ptT[2] + nzT * hwT;
        var xL = ptT[0] - nxT * hwT;
        var xR = ptT[0] + nxT * hwT;
        topL.push(project3D(xL, 1.004, zL, cx, cy, k, D, psi, phi));
        topR.push(project3D(xR, 1.004, zR, cx, cy, k, D, psi, phi));
        topMid.push(project3D(lerp(xL, xR, 0.42), 1.004, lerp(zL, zR, 0.42), cx, cy, k, D, psi, phi));
      }

      var frL = [], frR = [], frMid = [];
      for (var fi2 = 0; fi2 < frontCenter3.length; fi2++) {
        var ff = 1 - fi2 / (frontCenter3.length - 1); // 1 at top edge -> 0 at lower tip
        var hwF = maxHalfW * Math.pow(ff, 0.78);
        var ptF = frontCenter3[fi2];
        var xFL = ptF[0] - hwF * 0.96;
        var xFR = ptF[0] + hwF * 0.96;
        frL.push(project3D(xFL, ptF[1], 1.004, cx, cy, k, D, psi, phi));
        frR.push(project3D(xFR, ptF[1], 1.004, cx, cy, k, D, psi, phi));
        frMid.push(project3D(lerp(xFL, xFR, 0.42), ptF[1], 1.004, cx, cy, k, D, psi, phi));
      }

      // Deep dark shadowed slit cavity cut into the solid body
      ctx.beginPath();
      ctx.moveTo(tipTop.sx, tipTop.sy);
      for (var i1 = 1; i1 < topL.length; i1++) ctx.lineTo(topL[i1].sx, topL[i1].sy);
      for (var i2 = 1; i2 < frL.length; i2++) ctx.lineTo(frL[i2].sx, frL[i2].sy);
      for (var i3 = frR.length - 2; i3 >= 0; i3--) ctx.lineTo(frR[i3].sx, frR[i3].sy);
      for (var i4 = topR.length - 2; i4 >= 1; i4--) ctx.lineTo(topR[i4].sx, topR[i4].sy);
      ctx.closePath();
      ctx.fillStyle = '#1b0d12';
      ctx.fill();

      // Subtle illuminated crimson-burgundy inner fracture wall along the right recess
      ctx.beginPath();
      ctx.moveTo(tipTop.sx, tipTop.sy);
      for (var i5 = 1; i5 < topMid.length; i5++) ctx.lineTo(topMid[i5].sx, topMid[i5].sy);
      for (var i6 = 1; i6 < frMid.length; i6++) ctx.lineTo(frMid[i6].sx, frMid[i6].sy);
      for (var i7 = frR.length - 2; i7 >= 0; i7--) ctx.lineTo(frR[i7].sx, frR[i7].sy);
      for (var i8 = topR.length - 2; i8 >= 1; i8--) ctx.lineTo(topR[i8].sx, topR[i8].sy);
      ctx.closePath();
      ctx.fillStyle = 'rgba(148, 28, 44, 0.86)';
      ctx.fill();

      // Knife-sharp slit outline + subtle bright bevel on top-face cut edge
      ctx.beginPath();
      ctx.moveTo(tipTop.sx, tipTop.sy);
      for (var j1 = 1; j1 < topL.length; j1++) ctx.lineTo(topL[j1].sx, topL[j1].sy);
      for (var j2 = 1; j2 < frL.length; j2++) ctx.lineTo(frL[j2].sx, frL[j2].sy);
      ctx.strokeStyle = '#3c121a';
      ctx.lineWidth = 0.75;
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tipTop.sx, tipTop.sy);
      for (var j3 = 1; j3 < topR.length; j3++) ctx.lineTo(topR[j3].sx, topR[j3].sy);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 0.65;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(frR[0].sx, frR[0].sy);
      for (var j4 = 1; j4 < frR.length; j4++) ctx.lineTo(frR[j4].sx, frR[j4].sy);
      ctx.strokeStyle = 'rgba(164, 38, 56, 0.72)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    return {
      heroTime: 2.1,
      render: function (ctx, t, state) {
        var dPsi = state.ptrX * 0.14;
        var dPhi = -state.ptrY * 0.08;
        var sw = state.sweep;
        drawAtoms(ctx, t, ISO_PSI + dPsi * (state.hoverStage === 0 ? 1.3 : 0.7), ISO_PHI + dPhi * 0.7, state.hoverStage === 0 ? 1 : 0, sw);
        drawDefects(ctx, t, 0.56 + dPsi * (state.hoverStage === 1 ? 1.3 : 0.7), 0.42 + dPhi * 0.7, state.hoverStage === 1 ? 1 : 0, sw);
        drawContinuum(ctx, t, Math.PI / 4 + dPsi * (state.hoverStage === 2 ? 1.3 : 0.7), 0.6155 + dPhi * 0.7, state.hoverStage === 2 ? 1 : 0, sw);
      }
    };
  }

  /* ========================================================================
     SCENE 2: Computing + AI (Domain | Model | Field)
     ======================================================================== */
  function createSciMLScene() {
    var mesh = buildOrganicDelaunayMesh();
    var projPts = new Array(mesh.pts.length);
    var triOrder = new Array(mesh.tris.length);

    // Low-rank operator surrogate contraction modes (V^T -> Sigma_0..2 -> U)
    var MODES = [
      { w: 34, h: 15, d: 22, yMid:  17, zBase: -2, peak: [-0.14, -0.18] },
      { w: 26, h: 13, d: 18, yMid:   0, zBase:  2, peak: [ 0.04, -0.02] },
      { w: 18, h: 11, d: 14, yMid: -16, zBase:  6, peak: [ 0.14,  0.16] }
    ];

    // Luminous slate-to-muted-burgundy dome ramp (never dark blackish-maroon!)
    var FIELD_RAMP = [
      { t: 0.00, rgb: [222, 232, 240] },
      { t: 0.34, rgb: [162, 182, 198] },
      { t: 0.62, rgb: [112, 128, 146] },
      { t: 0.80, rgb: [142,  76,  88] },
      { t: 1.00, rgb: [154,  52,  66] }
    ];

    function sampleFieldRamp(hNorm) {
      var u = clamp(hNorm, 0, 1);
      for (var i = 0; i < FIELD_RAMP.length - 1; i++) {
        var a = FIELD_RAMP[i], b = FIELD_RAMP[i + 1];
        if (u <= b.t) return mixRGB(a.rgb, b.rgb, (u - a.t) / (b.t - a.t));
      }
      return FIELD_RAMP[FIELD_RAMP.length - 1].rgb;
    }

    function drawDomain(ctx, t, psi, phi, sweepAmt) {
      var cx = 74, cy = 88, k = 50.5, D = 8.8;
      drawContactShadow(ctx, cx, 134, 56, 12, 0.09);

      var w = (Math.PI * 2) / 14.0;
      for (var i = 0; i < mesh.pts.length; i++) {
        var pt = mesh.pts[i];
        var y = (0.016 + 0.02 * sweepAmt) * Math.sin(1.9 * pt.x + 1.4 * pt.z - w * t * 2);
        projPts[i] = project3D(pt.x, y, pt.z, cx, cy, k, D, psi, phi);
      }

      for (var ti = 0; ti < mesh.tris.length; ti++) {
        var tr = mesh.tris[ti];
        triOrder[ti] = {
          idx: ti,
          zc: (projPts[tr[0]].zc + projPts[tr[1]].zc + projPts[tr[2]].zc) / 3
        };
      }
      triOrder.sort(function (a, b) { return a.zc - b.zc; });

      for (var j = 0; j < triOrder.length; j++) {
        var tr2 = mesh.tris[triOrder[j].idx];
        var p0 = projPts[tr2[0]], p1 = projPts[tr2[1]], p2 = projPts[tr2[2]];
        // Gentle directional light sweep across the organic pebble domain
        var dirU = clamp(((mesh.pts[tr2[0]].x + mesh.pts[tr2[1]].x + mesh.pts[tr2[2]].x) / 3 + 1.1) / 2.2, 0, 1);
        var baseRGB = mixRGB([228, 236, 242], [182, 196, 210], dirU);
        var shaded = shadeFacetRGB(p0, p1, p2, baseRGB, true, 12);
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.closePath();
        ctx.fillStyle = rgbStr(shaded, 0.94);
        ctx.fill();
        ctx.strokeStyle = 'rgba(54, 72, 92, 0.56)';
        ctx.lineWidth = 0.62;
        ctx.stroke();
      }

      ctx.beginPath();
      for (var b = 0; b < mesh.bndLoop.length; b++) {
        var bp = projPts[mesh.bndLoop[b]];
        if (b === 0) ctx.moveTo(bp.sx, bp.sy); else ctx.lineTo(bp.sx, bp.sy);
      }
      ctx.closePath();
      ctx.strokeStyle = '#32455a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    var BOX_FACES = [
      [4, 5, 6, 7], // +z front
      [1, 0, 3, 2], // -z back
      [3, 7, 6, 2], // +y top
      [0, 1, 5, 4], // -y bottom
      [5, 1, 2, 6], // +x right
      [0, 4, 7, 3]  // -x left
    ];

    function drawOperatorBox(ctx, box, cx, cy, k, D, psi, phi) {
      var x0 = box.x0, x1 = box.x1, y0 = box.y0, y1 = box.y1, z0 = box.z0, z1 = box.z1;
      var corners = [
        project3D(x0, y0, z0, cx, cy, k, D, psi, phi),
        project3D(x1, y0, z0, cx, cy, k, D, psi, phi),
        project3D(x1, y1, z0, cx, cy, k, D, psi, phi),
        project3D(x0, y1, z0, cx, cy, k, D, psi, phi),
        project3D(x0, y0, z1, cx, cy, k, D, psi, phi),
        project3D(x1, y0, z1, cx, cy, k, D, psi, phi),
        project3D(x1, y1, z1, cx, cy, k, D, psi, phi),
        project3D(x0, y1, z1, cx, cy, k, D, psi, phi)
      ];

      var visible = [];
      for (var fi = 0; fi < BOX_FACES.length; fi++) {
        var f = BOX_FACES[fi];
        var p0 = corners[f[0]], p1 = corners[f[1]], p2 = corners[f[2]], p3 = corners[f[3]];
        // Screen-space CCW check (y points down in Canvas2D, so outward front face has area < 0)
        var area = (p1.sx - p0.sx) * (p2.sy - p0.sy) - (p1.sy - p0.sy) * (p2.sx - p0.sx);
        if (area < -0.5) {
          visible.push({
            idx: fi,
            pts: [p0, p1, p2, p3],
            zc: (p0.zc + p1.zc + p2.zc + p3.zc) * 0.25
          });
        }
      }
      visible.sort(function (a, b) { return a.zc - b.zc; });

      for (var vi = 0; vi < visible.length; vi++) {
        var face = visible[vi];
        var q = face.pts;
        var shaded = shadeFacetRGB(q[0], q[1], q[2], box.rgb, false, box.spec || 16);
        ctx.beginPath();
        ctx.moveTo(q[0].sx, q[0].sy);
        ctx.lineTo(q[1].sx, q[1].sy);
        ctx.lineTo(q[2].sx, q[2].sy);
        ctx.lineTo(q[3].sx, q[3].sy);
        ctx.closePath();
        ctx.fillStyle = rgbStr(shaded, box.alpha || 0.96);
        ctx.fill();
        ctx.strokeStyle = box.edge;
        ctx.lineWidth = box.edgeW || 0.78;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      // Subtle 3x3 matrix grid etched onto outer slab faces
      if (box.etchSide) {
        var ex = box.etchSide < 0 ? x0 - 0.15 : x1 + 0.15;
        ctx.strokeStyle = 'rgba(43, 54, 64, 0.22)';
        ctx.lineWidth = 0.55;
        for (var g = 1; g <= 2; g++) {
          var yf = lerp(y0, y1, g / 3);
          var zf = lerp(z0, z1, g / 3);
          var hA = project3D(ex, yf, z0 + 2, cx, cy, k, D, psi, phi);
          var hB = project3D(ex, yf, z1 - 2, cx, cy, k, D, psi, phi);
          ctx.beginPath();
          ctx.moveTo(hA.sx, hA.sy);
          ctx.lineTo(hB.sx, hB.sy);
          ctx.stroke();
          var vA = project3D(ex, y0 + 2, zf, cx, cy, k, D, psi, phi);
          var vB = project3D(ex, y1 - 2, zf, cx, cy, k, D, psi, phi);
          ctx.beginPath();
          ctx.moveTo(vA.sx, vA.sy);
          ctx.lineTo(vB.sx, vB.sy);
          ctx.stroke();
        }
      }
    }

    function drawModel(ctx, t, psi, phi, modeIdx, sweepAmt) {
      var cx = 225, cy = 76, k = 1.0, D = 320;
      drawContactShadow(ctx, cx, 134, 52, 10, 0.085);

      var w = (Math.PI * 2) / 14.0;
      var wave = 0.5 + 0.5 * Math.sin(w * t * 2 - 0.6);

      var slateRGB = [176, 192, 208];
      var slateEdge = 'rgba(43, 54, 64, 0.58)';
      var activeRGB = mixRGB([164, 42, 56], [190, 56, 68], 0.35 * wave + 0.45 * sweepAmt);
      var activeEdge = 'rgba(84, 14, 22, 0.78)';

      var solids = [
        {
          kind: 'slabL',
          x0: -43, x1: -37, y0: -25, y1: 25, z0: -20, z1: 20,
          rgb: slateRGB, edge: slateEdge, edgeW: 0.8, spec: 14, etchSide: 1
        },
        {
          kind: 'slabR',
          x0: 37, x1: 43, y0: -25, y1: 25, z0: -20, z1: 20,
          rgb: slateRGB, edge: slateEdge, edgeW: 0.8, spec: 14, etchSide: 1
        }
      ];

      var modeCenters = new Array(MODES.length);
      for (var mi = 0; mi < MODES.length; mi++) {
        var md = MODES[mi];
        var isAct = mi === modeIdx;
        var dyFloat = Math.sin(t * 1.4 + mi * 0.9) * 0.85;
        var dzPop = isAct ? 4.8 * (0.45 + 0.55 * sweepAmt) : 0;
        var yMid = md.yMid + dyFloat;
        var zMid = md.zBase + dzPop;
        var hw = md.w * 0.5, hh = md.h * 0.5, hd = md.d * 0.5;
        modeCenters[mi] = { hw: hw, yMid: yMid, zMid: zMid };
        solids.push({
          kind: 'mode',
          modeIdx: mi,
          active: isAct,
          x0: -hw, x1: hw,
          y0: yMid - hh, y1: yMid + hh,
          z0: zMid - hd, z1: zMid + hd,
          rgb: isAct ? activeRGB : mixRGB([154, 172, 190], [182, 196, 210], (2 - mi) * 0.35),
          edge: isAct ? activeEdge : slateEdge,
          edgeW: isAct ? 0.95 : 0.78,
          spec: isAct ? 22 : 14
        });
      }

      // Compute rotated centroid zc for Painter's sort
      for (var si = 0; si < solids.length; si++) {
        var s = solids[si];
        var pc = project3D((s.x0 + s.x1) * 0.5, (s.y0 + s.y1) * 0.5, (s.z0 + s.z1) * 0.5, cx, cy, k, D, psi, phi);
        s.zc = pc.zc;
      }
      solids.sort(function (a, b) { return a.zc - b.zc; });

      function drawRays(activeOnly) {
        ctx.lineCap = 'round';
        for (var r = 0; r < MODES.length; r++) {
          var isA = r === modeIdx;
          if (activeOnly && !isA) continue;
          if (!activeOnly && isA) continue;
          var mc = modeCenters[r];
          var lTop = project3D(-37, mc.yMid, -7, cx, cy, k, D, psi, phi);
          var lBot = project3D(-37, mc.yMid,  7, cx, cy, k, D, psi, phi);
          var mL1  = project3D(-mc.hw, mc.yMid, mc.zMid - 3.5, cx, cy, k, D, psi, phi);
          var mL2  = project3D(-mc.hw, mc.yMid, mc.zMid + 3.5, cx, cy, k, D, psi, phi);
          var mR1  = project3D( mc.hw, mc.yMid, mc.zMid - 3.5, cx, cy, k, D, psi, phi);
          var mR2  = project3D( mc.hw, mc.yMid, mc.zMid + 3.5, cx, cy, k, D, psi, phi);
          var rTop = project3D( 37, mc.yMid, -7, cx, cy, k, D, psi, phi);
          var rBot = project3D( 37, mc.yMid,  7, cx, cy, k, D, psi, phi);

          ctx.strokeStyle = isA
            ? 'rgba(156, 36, 52, ' + (0.62 + 0.28 * sweepAmt).toFixed(2) + ')'
            : 'rgba(58, 74, 90, 0.22)';
          ctx.lineWidth = isA ? 1.25 : 0.72;

          ctx.beginPath();
          ctx.moveTo(lTop.sx, lTop.sy); ctx.lineTo(mL1.sx, mL1.sy);
          ctx.moveTo(lBot.sx, lBot.sy); ctx.lineTo(mL2.sx, mL2.sy);
          ctx.moveTo(mR1.sx, mR1.sy);  ctx.lineTo(rTop.sx, rTop.sy);
          ctx.moveTo(mR2.sx, mR2.sy);  ctx.lineTo(rBot.sx, rBot.sy);
          ctx.stroke();

          if (isA) {
            var u = (t * 0.26) % 1;
            var px, py, pz;
            if (u < 0.34) {
              var a1 = u / 0.34;
              px = lerp(-37, -mc.hw, a1); pz = lerp(0, mc.zMid, a1);
            } else if (u < 0.66) {
              var a2 = (u - 0.34) / 0.32;
              px = lerp(-mc.hw, mc.hw, a2); pz = mc.zMid;
            } else {
              var a3 = (u - 0.66) / 0.34;
              px = lerp(mc.hw, 37, a3); pz = lerp(mc.zMid, 0, a3);
            }
            py = mc.yMid;
            var sp = project3D(px, py, pz, cx, cy, k, D, psi, phi);
            var sg = ctx.createRadialGradient(sp.sx, sp.sy, 0, sp.sx, sp.sy, 7.5);
            sg.addColorStop(0, 'rgba(210, 72, 88, 0.55)');
            sg.addColorStop(1, 'rgba(210, 72, 88, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(sp.sx, sp.sy, 7.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw back slab, inactive rays, central mode prisms, active rays, front slab
      drawRays(false);
      var drewActiveRays = false;
      for (var di = 0; di < solids.length; di++) {
        var solid = solids[di];
        if (!drewActiveRays && di === solids.length - 1) {
          drawRays(true);
          drewActiveRays = true;
        }
        drawOperatorBox(ctx, solid, cx, cy, k, D, psi, phi);
      }
    }

    function drawField(ctx, t, psi, phi, peakX, peakZ, sweepAmt) {
      var cx = 376, cy = 94, k = 52.0, D = 8.8;
      drawContactShadow(ctx, cx, 134, 58, 12, 0.10);

      var w = (Math.PI * 2) / 14.0;
      // Broad smooth sculpted PDE dome (never a narrow pointy cone)
      var amp = 0.86 + 0.06 * Math.sin(w * t * 2 - 1.1) + 0.12 * sweepAmt;
      var heights = new Array(mesh.pts.length);
      var maxH = 0.01;

      for (var i = 0; i < mesh.pts.length; i++) {
        var pt = mesh.pts[i];
        var dx = pt.x - peakX;
        var dz = pt.z - peakZ;
        // Broad smooth asymmetric dome (sigma * 1.45 wider than Round 3)
        var dome = amp * Math.exp(-(dx * dx / 0.62 + dz * dz / 0.56));
        var ridge = 0.24 * Math.exp(-((pt.x + 0.34) * (pt.x + 0.34) / 0.48 + (pt.z - 0.18) * (pt.z - 0.18) / 0.44));
        var h = (dome + ridge) * mesh.wallMask[i];
        heights[i] = h;
        if (h > maxH) maxH = h;
        projPts[i] = project3D(pt.x, h, pt.z, cx, cy, k, D, psi, phi);
      }

      for (var ti = 0; ti < mesh.tris.length; ti++) {
        var tr = mesh.tris[ti];
        triOrder[ti] = {
          idx: ti,
          zc: (projPts[tr[0]].zc + projPts[tr[1]].zc + projPts[tr[2]].zc) / 3
        };
      }
      triOrder.sort(function (a, b) { return a.zc - b.zc; });

      var isoFracs = [0.60, 0.77, 0.90];
      var isoLevels = isoFracs.map(function (f) { return f * maxH; });

      for (var j = 0; j < triOrder.length; j++) {
        var tr2 = mesh.tris[triOrder[j].idx];
        var i0 = tr2[0], i1 = tr2[1], i2 = tr2[2];
        var p0 = projPts[i0], p1 = projPts[i1], p2 = projPts[i2];
        var h0 = heights[i0], h1 = heights[i1], h2 = heights[i2];
        var hAvg = (h0 + h1 + h2) / 3;

        var baseRGB = sampleFieldRamp(hAvg / maxH);
        var shaded = shadeFacetRGB(p0, p1, p2, baseRGB, true, 16);
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.closePath();
        ctx.fillStyle = rgbStr(shaded, 0.95);
        ctx.fill();

        // Crisp readable mesh edges right over the dome crest
        ctx.strokeStyle = 'rgba(42, 56, 72, 0.36)';
        ctx.lineWidth = 0.68;
        ctx.stroke();

        // Unmistakable crimson topographic contour rings drawn in exact painter's order
        var hMin = Math.min(h0, h1, h2);
        var hMax = Math.max(h0, h1, h2);
        for (var lv = 0; lv < isoLevels.length; lv++) {
          var iso = isoLevels[lv];
          if (iso <= hMin || iso >= hMax) continue;
          var crossings = [];
          var pairs = [[i0, i1, h0, h1], [i1, i2, h1, h2], [i2, i0, h2, h0]];
          for (var e = 0; e < 3; e++) {
            var aIdx = pairs[e][0], bIdx = pairs[e][1], ha = pairs[e][2], hb = pairs[e][3];
            if ((ha < iso && hb >= iso) || (hb < iso && ha >= iso)) {
              var frac = (iso - ha) / (hb - ha);
              var va = mesh.pts[aIdx], vb = mesh.pts[bIdx];
              crossings.push(project3D(
                lerp(va.x, vb.x, frac),
                iso + 0.018,
                lerp(va.z, vb.z, frac),
                cx, cy, k, D, psi, phi
              ));
            }
          }
          if (crossings.length === 2) {
            ctx.beginPath();
            ctx.moveTo(crossings[0].sx, crossings[0].sy);
            ctx.lineTo(crossings[1].sx, crossings[1].sy);
            ctx.strokeStyle = lv === 2 ? '#b82538' : '#9e2032';
            ctx.lineWidth = 1.25;
            ctx.stroke();
          }
        }
      }
    }

    var curPeakX = MODES[1].peak[0];
    var curPeakZ = MODES[1].peak[1];

    return {
      heroTime: 1.8,
      render: function (ctx, t, state) {
        var modeIdx = state.selectedSpine;
        if (state.hovering && state.hoverStage >= 1) {
          modeIdx = state.ptrY < -0.30 ? 0 : (state.ptrY > 0.30 ? 2 : 1);
        }
        var targetPeak = MODES[modeIdx].peak;
        var tgtX = targetPeak[0] + (state.hovering ? state.ptrX * 0.14 : 0);
        var tgtZ = targetPeak[1] + (state.hovering ? state.ptrY * 0.14 : 0);
        curPeakX = lerp(curPeakX, tgtX, 0.09);
        curPeakZ = lerp(curPeakZ, tgtZ, 0.09);

        var dPsi = state.ptrX * 0.14;
        var dPhi = -state.ptrY * 0.08;
        var sw = state.sweep;

        drawDomain(ctx, t, -0.18 + dPsi * 0.8, 0.52 + dPhi * 0.6, sw);
        drawModel(ctx, t, -0.56 + dPsi * 0.6, 0.36 + dPhi * 0.6, modeIdx, sw);
        drawField(ctx, t, -0.18 + dPsi * 0.9, 0.50 + dPhi * 0.7, curPeakX, curPeakZ, sw);
      }
    };
  }

  /* ========================================================================
     SCENE 3: Computational Optimization (Search --- Design)
     ======================================================================== */
  function createOptimizationScene() {
    var GRID_N = 18;
    var OPT_U = 0.44;
    var OPT_V = 0.54;

    // Higher relief (+35%) bimodal twin-hill landscape sloping cleanly into front-right basin
    function surfaceHeight(u, v) {
      var peak1 = 0.68 * Math.exp(-((u + 0.32) * (u + 0.32) + (v + 0.22) * (v + 0.22)) / 0.22);
      var peak2 = 0.44 * Math.exp(-((u - 0.38) * (u - 0.38) + (v + 0.24) * (v + 0.24)) / 0.18);
      var basin = -0.34 * Math.exp(-((u - OPT_U) * (u - OPT_U) + (v - OPT_V) * (v - OPT_V)) / 0.18);
      var subBasin = -0.16 * Math.exp(-((u + 0.26) * (u + 0.26) + (v - 0.36) * (v - 0.36)) / 0.16);
      return peak1 + peak2 + basin + subBasin + 0.04;
    }

    var surfPts = [];
    for (var iu = 0; iu <= GRID_N; iu++) {
      var row = [];
      var u = -1 + (2 * iu) / GRID_N;
      for (var iv = 0; iv <= GRID_N; iv++) {
        var v = -1 + (2 * iv) / GRID_N;
        row.push({ u: u, y: surfaceHeight(u, v), v: v });
      }
      surfPts.push(row);
    }

    var samples = [
      [-0.64, 0.02], [-0.26, 0.36], [0.16, 0.12], [-0.06, -0.36]
    ];

    var TRAJS = [
      [[-0.78, 0.14], [-0.34, -0.14], [0.06, 0.08], [OPT_U, OPT_V]],
      [[-0.58, -0.62], [-0.14, -0.20], [0.18, 0.24], [OPT_U, OPT_V]],
      [[ 0.08, -0.66], [ 0.40, -0.16], [0.56, 0.20], [OPT_U, OPT_V]]
    ];

    function evalTraj(traj, s) {
      var u0 = traj[0][0], v0 = traj[0][1];
      var u1 = traj[1][0], v1 = traj[1][1];
      var u2 = traj[2][0], v2 = traj[2][1];
      var u3 = traj[3][0], v3 = traj[3][1];
      var oms = 1 - s;
      var u = oms * oms * oms * u0 + 3 * oms * oms * s * u1 + 3 * oms * s * s * u2 + s * s * s * u3;
      var v = oms * oms * oms * v0 + 3 * oms * oms * s * v1 + 3 * oms * s * s * v2 + s * s * s * v3;
      return { u: u, y: surfaceHeight(u, v) + 0.026, v: v };
    }

    // Exact 3x3x3 (27 spheres) open bookend crystal matching Atoms!
    var lat = buildLattice3x3x3();
    // ~45% steel (12), ~35% pearl (9), ~20% crimson (6) across 3 curated optimal variants
    var PEARL_SITES = [1, 3, 7, 10, 12, 16, 19, 23, 25];
    var CARDINAL_VARIANTS = [
      [4, 8, 13, 15, 20, 22],
      [2, 9, 13, 17, 21, 24],
      [5, 6, 13, 14, 18, 26]
    ];

    function getDesignMaterial(idx, variantIdx) {
      var reds = CARDINAL_VARIANTS[variantIdx % CARDINAL_VARIANTS.length];
      if (reds.indexOf(idx) !== -1) return 'cardinal';
      if (PEARL_SITES.indexOf(idx) !== -1) return 'pearl';
      return 'steel';
    }

    var surfProj = [];
    var surfQuads = [];
    var designProj = new Array(27);
    var designItems = [];
    for (var r0 = 0; r0 <= GRID_N; r0++) surfProj.push(new Array(GRID_N + 1));

    return {
      heroTime: 6.2,
      render: function (ctx, t, state) {
        var w = (Math.PI * 2) / 15.0;
        var dPsiHover = state.ptrX * 0.14;
        var dPhiHover = -state.ptrY * 0.07;

        // 1. SEARCH: Sleek wide ~1.9:1 isometric diamond landscape over readable shadow plane
        var sCx = 118, sCy = 86, sK = 62.0, sD = 8.2;
        var sPsi = 0.785 + dPsiHover * 0.65 + state.orbitYaw * 0.30; // exact 45-deg diamond!
        var sPhi = 0.44 + dPhiHover * 0.45 + state.orbitPitch * 0.28; // sleek wide ~1.9:1 elevation

        drawContactShadow(ctx, sCx, 140, 78, 13, 0.09);

        // Floating translucent square shadow plane below
        var plY = -0.40;
        var plC = [
          project3D(-1.02, plY, -1.02, sCx, sCy, sK, sD, sPsi, sPhi),
          project3D( 1.02, plY, -1.02, sCx, sCy, sK, sD, sPsi, sPhi),
          project3D( 1.02, plY,  1.02, sCx, sCy, sK, sD, sPsi, sPhi),
          project3D(-1.02, plY,  1.02, sCx, sCy, sK, sD, sPsi, sPhi)
        ];
        ctx.beginPath();
        ctx.moveTo(plC[0].sx, plC[0].sy);
        ctx.lineTo(plC[1].sx, plC[1].sy);
        ctx.lineTo(plC[2].sx, plC[2].sy);
        ctx.lineTo(plC[3].sx, plC[3].sy);
        ctx.closePath();
        ctx.fillStyle = 'rgba(130, 148, 168, 0.15)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(104, 122, 142, 0.30)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Visible projected hill shadows + faint contour ring on the lower shadow plane
        var sh1 = project3D(-0.30, plY, -0.20, sCx, sCy, sK, sD, sPsi, sPhi);
        drawContactShadow(ctx, sh1.sx, sh1.sy, 26, 11, 0.18);
        var sh2 = project3D(0.36, plY, -0.22, sCx, sCy, sK, sD, sPsi, sPhi);
        drawContactShadow(ctx, sh2.sx, sh2.sy, 19, 8.5, 0.15);
        var shOpt = project3D(OPT_U, plY, OPT_V, sCx, sCy, sK, sD, sPsi, sPhi);
        ctx.save();
        ctx.translate(shOpt.sx, shOpt.sy);
        ctx.scale(1, 0.46);
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(140, 21, 21, 0.22)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();

        for (var iu = 0; iu <= GRID_N; iu++) {
          for (var iv = 0; iv <= GRID_N; iv++) {
            var sp = surfPts[iu][iv];
            surfProj[iu][iv] = project3D(sp.u, sp.y, sp.v, sCx, sCy, sK, sD, sPsi, sPhi);
          }
        }

        surfQuads.length = 0;
        var baseHi = [232, 237, 242];   // luminous silver-alabaster
        var baseLo = [132, 148, 166];   // cool slate valley
        var roseCrest = [168, 76, 90];  // delicate warm rose-crimson peak blush

        for (var qi = 0; qi < GRID_N; qi++) {
          for (var qj = 0; qj < GRID_N; qj++) {
            var p00 = surfProj[qi][qj];
            var p10 = surfProj[qi + 1][qj];
            var p11 = surfProj[qi + 1][qj + 1];
            var p01 = surfProj[qi][qj + 1];
            var yAvg = (surfPts[qi][qj].y + surfPts[qi + 1][qj].y + surfPts[qi + 1][qj + 1].y + surfPts[qi][qj + 1].y) * 0.25;
            var uAvg = (surfPts[qi][qj].u + surfPts[qi + 1][qj + 1].u) * 0.5;
            var vAvg = (surfPts[qi][qj].v + surfPts[qi + 1][qj + 1].v) * 0.5;

            var tH = clamp((yAvg + 0.34) / 1.02, 0, 1);
            var col = mixRGB(baseLo, baseHi, tH);
            var blushW = 0.36 * Math.exp(-((uAvg + 0.32) * (uAvg + 0.32) + (vAvg + 0.22) * (vAvg + 0.22)) / 0.16);
            if (blushW > 0.02) col = mixRGB(col, roseCrest, blushW);
            var lit = shadeFacetRGB(p00, p10, p01, col, true, 16);

            surfQuads.push({
              zc: (p00.zc + p10.zc + p11.zc + p01.zc) * 0.25,
              p00: p00, p10: p10, p11: p11, p01: p01,
              fill: rgbStr(lit, 0.88)
            });
          }
        }
        surfQuads.sort(function (a, b) { return a.zc - b.zc; });

        for (var k = 0; k < surfQuads.length; k++) {
          var q = surfQuads[k];
          ctx.beginPath();
          ctx.moveTo(q.p00.sx, q.p00.sy);
          ctx.lineTo(q.p10.sx, q.p10.sy);
          ctx.lineTo(q.p11.sx, q.p11.sy);
          ctx.lineTo(q.p01.sx, q.p01.sy);
          ctx.closePath();
          ctx.fillStyle = q.fill;
          ctx.fill();
          ctx.strokeStyle = 'rgba(56, 74, 94, 0.12)';
          ctx.lineWidth = 0.45;
          ctx.stroke();
        }

        // Crisp diamond perimeter border
        ctx.beginPath();
        for (var e1 = 0; e1 <= GRID_N; e1++) {
          var pt1 = surfProj[e1][0];
          if (e1 === 0) ctx.moveTo(pt1.sx, pt1.sy); else ctx.lineTo(pt1.sx, pt1.sy);
        }
        for (var e2 = 1; e2 <= GRID_N; e2++) ctx.lineTo(surfProj[GRID_N][e2].sx, surfProj[GRID_N][e2].sy);
        for (var e3 = GRID_N - 1; e3 >= 0; e3--) ctx.lineTo(surfProj[e3][GRID_N].sx, surfProj[e3][GRID_N].sy);
        for (var e4 = GRID_N - 1; e4 >= 0; e4--) ctx.lineTo(surfProj[0][e4].sx, surfProj[0][e4].sy);
        ctx.strokeStyle = 'rgba(64, 82, 102, 0.44)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Historical sample spheres on surface
        for (var si = 0; si < samples.length; si++) {
          var su = samples[si][0], sv = samples[si][1];
          var syVal = surfaceHeight(su, sv);
          var pTop = project3D(su, syVal + 0.032, sv, sCx, sCy, sK, sD, sPsi, sPhi);
          drawSphereSprite(ctx, 'steel', pTop.sx, pTop.sy, 3.2 * pTop.p, 0);
        }

        // Full optimization path softly visible (alpha 0.36) + active bright descent curve
        var traj = TRAJS[state.trajIdx % TRAJS.length];
        var prog = state.descentProg < 1 ? smoothstep(state.descentProg) : 1.0;
        var N_PATH = 34;

        ctx.beginPath();
        var startPt = null;
        for (var pi0 = 0; pi0 <= N_PATH; pi0++) {
          var pos0 = evalTraj(traj, pi0 / N_PATH);
          var pp0 = project3D(pos0.u, pos0.y, pos0.v, sCx, sCy, sK, sD, sPsi, sPhi);
          if (pi0 === 0) { startPt = pp0; ctx.moveTo(pp0.sx, pp0.sy); }
          else ctx.lineTo(pp0.sx, pp0.sy);
        }
        ctx.strokeStyle = 'rgba(158, 36, 52, 0.36)';
        ctx.lineWidth = 1.45;
        ctx.lineCap = 'round';
        ctx.stroke();

        var maxIdx = Math.max(2, Math.round(N_PATH * prog));
        ctx.beginPath();
        var headPt = null;
        for (var pi = 0; pi <= maxIdx; pi++) {
          var frac = Math.min(prog, pi / N_PATH);
          var pos = evalTraj(traj, frac);
          var pp = project3D(pos.u, pos.y, pos.v, sCx, sCy, sK, sD, sPsi, sPhi);
          if (pi === 0) ctx.moveTo(pp.sx, pp.sy); else ctx.lineTo(pp.sx, pp.sy);
          headPt = pp;
        }
        ctx.strokeStyle = '#9e2434';
        ctx.lineWidth = 1.9;
        ctx.stroke();

        // Small crimson start seed on left flank
        if (startPt) {
          drawSphereSprite(ctx, 'cardinal', startPt.sx, startPt.sy, 3.3 * startPt.p, 0);
        }

        // Traveling bead ONLY while actively descending
        if (prog < 0.96 && headPt) {
          drawSphereSprite(ctx, 'cardinal', headPt.sx, headPt.sy, 4.0 * headPt.p, 0);
        }

        // Persistent prominent glossy crimson global optimum sphere in front-right basin (ALWAYS visible!)
        var optFixed = project3D(OPT_U, surfaceHeight(OPT_U, OPT_V) + 0.08, OPT_V, sCx, sCy, sK, sD, sPsi, sPhi);
        var optPulse = prog >= 0.96 ? (1 + 0.04 * Math.sin(w * t * 2)) : 0.92;
        var optR = 7.4 * optFixed.p * optPulse;
        drawContactShadow(ctx, optFixed.sx, optFixed.sy + optR * 0.72, optR * 1.15, optR * 0.42, 0.24);
        drawSphereSprite(ctx, 'cardinal', optFixed.sx, optFixed.sy, optR, 0);

        // 2. DESIGN: Open luminous 3x3x3 bookend crystal (exact twin scale/spacing of Atoms!)
        var dCx = 352, dCy = 74, dK = 26.8, dD = 14.0, dR = 0.385;
        var swayPsi = 0.08 * Math.sin(w * t);
        var swayPhi = 0.022 * Math.cos(w * t * 0.8);
        var dPsi = ISO_PSI + swayPsi + dPsiHover * 0.85 + state.orbitYaw;
        var dPhi = ISO_PHI + swayPhi + dPhiHover * 0.65 + state.orbitPitch;

        drawContactShadow(ctx, dCx, 141, 48, 10, 0.095);

        for (var ai = 0; ai < 27; ai++) {
          var da = lat.nodes[ai];
          designProj[ai] = project3D(da.x, da.y, da.z, dCx, dCy, dK, dD, dPsi, dPhi);
        }
        var anchorPt = designProj[13]; // center core cardinal atom

        designItems.length = 0;
        for (var bi2 = 0; bi2 < lat.bonds.length; bi2++) {
          var db0 = designProj[lat.bonds[bi2][0]], db1 = designProj[lat.bonds[bi2][1]];
          designItems.push({ kind: 'bond', zc: (db0.zc + db1.zc) * 0.5 - 0.10, p0: db0, p1: db1 });
        }
        for (var sj = 0; sj < 27; sj++) {
          designItems.push({
            kind: 'atom',
            zc: designProj[sj].zc,
            p: designProj[sj],
            mat: getDesignMaterial(sj, state.designVariant)
          });
        }
        designItems.sort(function (a, b) { return a.zc - b.zc; });

        for (var dm = 0; dm < designItems.length; dm++) {
          var dit = designItems[dm];
          if (dit.kind === 'bond') {
            ctx.beginPath();
            ctx.moveTo(dit.p0.sx, dit.p0.sy);
            ctx.lineTo(dit.p1.sx, dit.p1.sy);
            ctx.strokeStyle = 'rgba(116, 134, 152, 0.34)';
            ctx.lineWidth = 0.9;
            ctx.stroke();
          } else {
            var zNorm = clamp((dit.zc + 1.8) / 3.6, 0, 1);
            var dim = Math.max(0, (1 - zNorm) * 0.14);
            drawSphereSprite(ctx, dit.mat, dit.p.sx, dit.p.sy, dR * dK * dit.p.p, dim);
          }
        }

        // 3. Persistent dashed crimson causal bridge (ALWAYS visible across every frame!)
        if (anchorPt) {
          var dx = anchorPt.sx - optFixed.sx;
          var dy = anchorPt.sy - optFixed.sy;
          var dist = Math.hypot(dx, dy) || 1;
          var ux = dx / dist, uy = dy / dist;
          var bx0 = optFixed.sx + ux * (optR + 2);
          var by0 = optFixed.sy + uy * (optR + 2);
          var bx1 = anchorPt.sx - ux * 11;
          var by1 = anchorPt.sy - uy * 11;
          var bridgeAlpha = prog >= 0.95 ? 0.84 : 0.52;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(bx0, by0);
          ctx.lineTo(bx1, by1);
          ctx.strokeStyle = 'rgba(158, 42, 59,' + bridgeAlpha.toFixed(2) + ')';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3.5, 3.5]);
          ctx.stroke();
          ctx.restore();
        }
      }
    };
  }

  /* ========================================================================
     SHARED COORDINATOR: Calm Lifecycle, Pointer/Touch, Cite-Card Pause, a11y
     ======================================================================== */
  function initResearchThemes() {
    var figures = document.querySelectorAll('.rt-figure[data-rt-scene]');
    if (!figures.length) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var instances = [];
    var rafId = null;
    var lastNow = 0;
    var idleAccum = 0;
    var anyCiteOpen = false;
    var greetDone = false;

    function refreshCitePause() {
      anyCiteOpen = Boolean(document.querySelector('.paper-cite-note:not([hidden])'));
    }

    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest('.paper-cite-btn')) {
        setTimeout(refreshCitePause, 0);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setTimeout(refreshCitePause, 0);
    });

    function buildScene(kind) {
      if (kind === 'multiscale') return createMultiscaleScene();
      if (kind === 'sciml') return createSciMLScene();
      return createOptimizationScene();
    }

    figures.forEach(function (fig, figIndex) {
      var kind = fig.getAttribute('data-rt-scene');
      var spec = SCENE_SPECS[kind];
      var wrap = fig.querySelector('.rt-canvas-wrap');
      var canvas = fig.querySelector('.rt-canvas');
      var captions = Array.prototype.slice.call(fig.querySelectorAll('.rt-caption'));
      if (!spec || !wrap || !canvas) return;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;

      var inst = {
        fig: fig,
        wrap: wrap,
        canvas: canvas,
        ctx: ctx,
        kind: kind,
        spec: spec,
        captions: captions,
        scene: buildScene(kind),
        visible: false,
        cssW: W_REF,
        cssH: H_REF,
        dpr: 1,
        t: 0,
        needsDraw: true,
        state: {
          hovering: false,
          hoverStage: -1,
          ptrX: 0,
          ptrY: 0,
          tgtPtrX: 0,
          tgtPtrY: 0,
          sweep: 0,
          selectedSpine: 1,
          trajIdx: 0,
          designVariant: 0,
          descentProg: 1,
          orbitYaw: 0,
          orbitPitch: 0,
          tgtOrbitYaw: 0,
          tgtOrbitPitch: 0,
          orbitReturnTimer: 0
        }
      };
      inst.t = inst.scene.heroTime;

      function setActiveCaption(stageIdx) {
        inst.captions.forEach(function (cap, idx) {
          cap.classList.toggle('is-active', idx === stageIdx);
        });
      }

      function hitStage(virtX) {
        for (var i = 0; i < spec.stages.length; i++) {
          if (virtX >= spec.stages[i].xMin && virtX <= spec.stages[i].xMax) return i;
        }
        return -1;
      }

      function toVirtual(clientX, clientY) {
        var r = canvas.getBoundingClientRect();
        var s = Math.min(r.width / W_REF, r.height / H_REF) || 1;
        var ox = (r.width - W_REF * s) * 0.5;
        var oy = (r.height - H_REF * s) * 0.5;
        return {
          x: (clientX - r.left - ox) / s,
          y: (clientY - r.top - oy) / s
        };
      }

      function triggerAction(stageIdx) {
        inst.state.sweep = 1.0;
        if (kind === 'sciml') {
          inst.state.selectedSpine = (inst.state.selectedSpine + 1) % 3;
        } else if (kind === 'optimization') {
          if (stageIdx === 0 || stageIdx === -1) {
            inst.state.trajIdx = (inst.state.trajIdx + 1) % 3;
            inst.state.descentProg = 0.02;
          } else {
            inst.state.tgtOrbitYaw = inst.state.tgtOrbitYaw > 0.2 ? -0.45 : 0.45;
            inst.state.orbitReturnTimer = 2.0;
          }
        }
        inst.needsDraw = true;
        ensureRunning();
      }

      function resize() {
        var r = wrap.getBoundingClientRect();
        if (r.width < 20 || r.height < 20) return;
        inst.cssW = r.width;
        inst.cssH = r.height;
        inst.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.width = Math.round(r.width * inst.dpr);
        canvas.height = Math.round(r.height * inst.dpr);
        inst.needsDraw = true;
        renderInstance(inst);
      }

      var dragging = false;
      var touchDragDecided = false;
      var touchDragAllowed = false;
      var downX = 0, downY = 0, startYaw = 0, startPitch = 0, downStage = -1;

      canvas.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        inst.state.hovering = true;
        ensureRunning();
      });

      canvas.addEventListener('pointerleave', function () {
        inst.state.hovering = false;
        inst.state.hoverStage = -1;
        inst.state.tgtPtrX = 0;
        inst.state.tgtPtrY = 0;
        canvas.style.cursor = 'default';
        setActiveCaption(-1);
        dragging = false;
      });

      canvas.addEventListener('pointerdown', function (e) {
        var v = toVirtual(e.clientX, e.clientY);
        downStage = hitStage(v.x);
        downX = e.clientX;
        downY = e.clientY;
        startYaw = inst.state.tgtOrbitYaw;
        startPitch = inst.state.tgtOrbitPitch;
        touchDragDecided = false;
        touchDragAllowed = false;

        if (kind === 'optimization' && downStage === 1) {
          dragging = true;
          if (e.pointerType !== 'touch') {
            canvas.style.cursor = 'grabbing';
            try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
          }
          inst.state.orbitReturnTimer = 0;
          ensureRunning();
        }
      });

      canvas.addEventListener('pointermove', function (e) {
        var v = toVirtual(e.clientX, e.clientY);
        var st = hitStage(v.x);

        if (dragging && kind === 'optimization') {
          var dx = e.clientX - downX;
          var dy = e.clientY - downY;
          if (e.pointerType === 'touch') {
            if (!touchDragDecided && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
              touchDragDecided = true;
              touchDragAllowed = Math.abs(dx) > 1.4 * Math.abs(dy);
            }
            if (!touchDragAllowed) return;
          }
          inst.state.tgtOrbitYaw = clamp(startYaw + dx * 0.008, -0.58, 0.58);
          if (e.pointerType !== 'touch') {
            inst.state.tgtOrbitPitch = clamp(startPitch + dy * 0.005, -0.26, 0.26);
          }
          inst.needsDraw = true;
          ensureRunning();
          return;
        }

        if (e.pointerType === 'touch') return;
        inst.state.hovering = true;
        inst.state.hoverStage = st;
        inst.state.tgtPtrX = clamp((v.x / W_REF) * 2 - 1, -1, 1);
        inst.state.tgtPtrY = clamp((v.y / H_REF) * 2 - 1, -1, 1);
        canvas.style.cursor = st >= 0 ? spec.stages[st].cursor : 'default';
        setActiveCaption(st);
        ensureRunning();
      });

      function endPointer(e) {
        var dist = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (dragging) {
          dragging = false;
          if (e.pointerType !== 'touch') {
            canvas.style.cursor = downStage === 1 ? 'grab' : 'default';
            try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
          }
          inst.state.orbitReturnTimer = 1.6;
        }
        if (dist < 6 && downStage >= 0) {
          setActiveCaption(downStage);
          triggerAction(downStage);
          if (e.pointerType === 'touch') {
            setTimeout(function () { setActiveCaption(-1); }, 1400);
          }
        }
        downStage = -1;
      }

      canvas.addEventListener('pointerup', endPointer);
      canvas.addEventListener('pointercancel', function () {
        dragging = false;
        inst.state.orbitReturnTimer = 1.2;
      });

      inst.captions.forEach(function (cap, idx) {
        cap.addEventListener('mouseenter', function () {
          inst.state.hovering = true;
          inst.state.hoverStage = idx;
          setActiveCaption(idx);
          ensureRunning();
        });
        cap.addEventListener('mouseleave', function () {
          inst.state.hovering = false;
          inst.state.hoverStage = -1;
          setActiveCaption(-1);
        });
        cap.addEventListener('click', function () {
          setActiveCaption(idx);
          triggerAction(idx);
        });
      });

      wrap.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerAction(0);
        } else if (kind === 'optimization' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          inst.state.tgtOrbitYaw = clamp(inst.state.tgtOrbitYaw + (e.key === 'ArrowRight' ? 0.24 : -0.24), -0.58, 0.58);
          inst.state.orbitReturnTimer = 2.4;
          inst.needsDraw = true;
          ensureRunning();
        }
      });

      if (typeof ResizeObserver === 'function') {
        var ro = new ResizeObserver(resize);
        ro.observe(wrap);
      } else {
        window.addEventListener('resize', resize);
      }

      instances.push(inst);
      resize();
      inst.greetDelay = figIndex * 260;
    });

    function renderInstance(inst) {
      var ctx = inst.ctx;
      var dpr = inst.dpr;
      var s = Math.min(inst.cssW / W_REF, inst.cssH / H_REF) || 1;
      var ox = (inst.cssW - W_REF * s) * 0.5;
      var oy = (inst.cssH - H_REF * s) * 0.5;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, inst.cssW, inst.cssH);
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      inst.scene.render(ctx, inst.t, inst.state);
      inst.needsDraw = false;
    }

    function step(now) {
      rafId = null;
      if (document.hidden) return;

      var dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0.016;
      lastNow = now;

      var anyVisible = false;
      var anyActive = false;
      for (var i = 0; i < instances.length; i++) {
        var ins = instances[i];
        if (!ins.visible) continue;
        anyVisible = true;
        if (ins.state.hovering || ins.state.sweep > 0.01 || ins.state.descentProg < 0.999 ||
            Math.abs(ins.state.orbitYaw) > 0.005 || Math.abs(ins.state.tgtOrbitYaw) > 0.005 || ins.needsDraw) {
          anyActive = true;
        }
      }
      if (!anyVisible) return;

      idleAccum += dt;
      var shouldDrawIdle = !reduceMotion && !anyCiteOpen && idleAccum >= 0.038;
      if (shouldDrawIdle) idleAccum = 0;

      var someoneHovered = instances.some(function (x) { return x.state.hovering; });

      for (var j = 0; j < instances.length; j++) {
        var inst = instances[j];
        if (!inst.visible) continue;
        var st = inst.state;

        st.ptrX = lerp(st.ptrX, st.tgtPtrX, 0.10);
        st.ptrY = lerp(st.ptrY, st.tgtPtrY, 0.10);
        if (st.orbitReturnTimer > 0) {
          st.orbitReturnTimer -= dt;
          if (st.orbitReturnTimer <= 0) {
            st.tgtOrbitYaw = 0;
            st.tgtOrbitPitch = 0;
          }
        }
        st.orbitYaw = lerp(st.orbitYaw, st.tgtOrbitYaw, 0.11);
        st.orbitPitch = lerp(st.orbitPitch, st.tgtOrbitPitch, 0.11);

        if (st.sweep > 0) st.sweep = Math.max(0, st.sweep - dt * 0.72);
        if (st.descentProg < 1) {
          st.descentProg = Math.min(1, st.descentProg + dt * 0.52);
          if (st.descentProg >= 1) st.designVariant = (st.designVariant + 1) % 3;
        }

        var isSelfActive = st.hovering || st.sweep > 0.01 || st.descentProg < 0.999 ||
          Math.abs(st.orbitYaw - st.tgtOrbitYaw) > 0.003 || Math.abs(st.ptrX - st.tgtPtrX) > 0.003;

        if (!reduceMotion && !anyCiteOpen) {
          var speedMult = isSelfActive ? 1.0 : (someoneHovered ? 0.25 : 1.0);
          inst.t += dt * speedMult;
        }

        if (isSelfActive || shouldDrawIdle || inst.needsDraw) {
          renderInstance(inst);
        }
      }

      if (!reduceMotion && !anyCiteOpen) {
        rafId = window.requestAnimationFrame(step);
      } else if (anyActive) {
        rafId = window.requestAnimationFrame(step);
      }
    }

    function ensureRunning() {
      if (rafId !== null || document.hidden) return;
      lastNow = 0;
      rafId = window.requestAnimationFrame(step);
    }

    if (typeof IntersectionObserver === 'function') {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          for (var i = 0; i < instances.length; i++) {
            if (instances[i].fig === en.target) {
              instances[i].visible = en.isIntersecting;
              if (en.isIntersecting) {
                instances[i].needsDraw = true;
                if (!greetDone && !reduceMotion) {
                  greetDone = true;
                  instances.forEach(function (gInst) {
                    setTimeout(function () {
                      gInst.state.sweep = 0.65;
                      gInst.needsDraw = true;
                      ensureRunning();
                    }, gInst.greetDelay);
                  });
                }
                ensureRunning();
              }
            }
          }
        });
      }, { rootMargin: '80px 0px', threshold: 0.05 });

      instances.forEach(function (ins) { io.observe(ins.fig); });
    } else {
      instances.forEach(function (ins) { ins.visible = true; });
      ensureRunning();
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) ensureRunning();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResearchThemes);
  } else {
    initResearchThemes();
  }
})();

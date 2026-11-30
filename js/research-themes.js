/* ==========================================================================
   Research Themes: Interactive 3D Canvas2D Schematics Engine
   Zero dependencies · HiDPI Retina · Offscreen Blinn-Phong Metallic Sprites
   Scenes:
     1. multiscale   -> Atoms (4x4x4) | Defects (pinned Orowan) | Continuum (5x5x5 Mode-I)
     2. sciml        -> Domain (Delaunay) | Model (3-4-3 focal) | Field (peak + contours)
     3. optimization -> Search (twin-hill + plane) -- Design (4x4x4 alloy bookend)
   ========================================================================== */
(function () {
  'use strict';

  var W_REF = 450;
  var H_REF = 200;
  var ISO_PSI = Math.PI / 4;
  var ISO_PHI = Math.atan(1 / Math.SQRT2); // 35.264 deg exact [111] isometric

  // Shared declarative stage geometry (drives BOTH 3D centers & hit zones)
  var SCENE_SPECS = {
    multiscale: {
      stages: [
        { id: 'atoms', cx: 74, cy: 96, xMin: 0, xMax: 150, cursor: 'pointer' },
        { id: 'defects', cx: 225, cy: 96, xMin: 150, xMax: 300, cursor: 'pointer' },
        { id: 'continuum', cx: 376, cy: 96, xMin: 300, xMax: 450, cursor: 'pointer' }
      ]
    },
    sciml: {
      stages: [
        { id: 'domain', cx: 74, cy: 106, xMin: 0, xMax: 150, cursor: 'pointer' },
        { id: 'model', cx: 225, cy: 96, xMin: 150, xMax: 300, cursor: 'pointer' },
        { id: 'field', cx: 376, cy: 112, xMin: 300, xMax: 450, cursor: 'pointer' }
      ]
    },
    optimization: {
      stages: [
        { id: 'search', cx: 118, cy: 104, xMin: 0, xMax: 245, cursor: 'pointer' },
        { id: 'design', cx: 352, cy: 96, xMin: 245, xMax: 450, cursor: 'grab' }
      ]
    }
  };

  // Parchment-calibrated metallic sphere palettes (#f5f0e4 safe, deep Prussian shadows)
  var SPHERE_PALETTES = {
    steel: {
      stops: ['#f4f8fc', '#93abc2', '#4c657e', '#1b2838', '#3c5268'],
      rim: 'rgba(22, 34, 48, 0.44)',
      glint: 0.72
    },
    pewter: {
      stops: ['#ffffff', '#c5d2de', '#7c91a6', '#2e4054', '#647b91'],
      rim: 'rgba(34, 48, 64, 0.48)',
      glint: 0.76
    },
    pearl: {
      stops: ['#ffffff', '#eceff2', '#c0c9d3', '#576778', '#98a6b4'],
      rim: 'rgba(42, 54, 68, 0.50)',
      glint: 0.80
    },
    plum: {
      stops: ['#f6e9ec', '#aa8d9a', '#664c5b', '#2b1e28', '#523b49'],
      rim: 'rgba(42, 26, 36, 0.46)',
      glint: 0.68
    },
    burgundy: {
      stops: ['#f8e0e3', '#c06d79', '#7d2e3d', '#38101a', '#64212f'],
      rim: 'rgba(54, 14, 24, 0.48)',
      glint: 0.72
    },
    cardinal: {
      stops: ['#fde6e6', '#d8555c', '#96161c', '#47080d', '#751820'],
      rim: 'rgba(68, 10, 14, 0.50)',
      glint: 0.78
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

  // Deterministic PRNG for zero-flicker organic point clouds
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

  // Right-handed 3D rotation (yaw psi, pitch phi > 0 looks from above) + perspective projection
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

  // Studio key light in camera space (top-left-front)
  var LIGHT_LEN = Math.hypot(-0.46, 0.66, 0.59);
  var LX = -0.46 / LIGHT_LEN;
  var LY = 0.66 / LIGHT_LEN;
  var LZ = 0.59 / LIGHT_LEN;
  var HX_R = LX;
  var HY_R = LY;
  var HZ_R = LZ + 1;
  var H_LEN = Math.hypot(HX_R, HY_R, HZ_R);
  var HX = HX_R / H_LEN;
  var HY = HY_R / H_LEN;
  var HZ = HZ_R / H_LEN;

  function shadeFacetRGB(p0, p1, p2, baseRGB, flipBack, specStrength) {
    var ax = p1.xc - p0.xc;
    var ay = p1.yc - p0.yc;
    var az = p1.zc - p0.zc;
    var bx = p2.xc - p0.xc;
    var by = p2.yc - p0.yc;
    var bz = p2.zc - p0.zc;
    var nx = ay * bz - az * by;
    var ny = az * bx - ax * bz;
    var nz = ax * by - ay * bx;
    var nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    if (flipBack && nz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    var diff = Math.max(0, nx * LX + ny * LY + nz * LZ);
    var ndh = Math.max(0, nx * HX + ny * HY + nz * HZ);
    var spec = (specStrength || 26) * Math.pow(ndh, 24);
    var lit = 0.48 + 0.52 * diff;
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
      grad.addColorStop(0.19, pal.stops[1]);
      grad.addColorStop(0.50, pal.stops[2]);
      grad.addColorStop(0.84, pal.stops[3]);
      grad.addColorStop(1.00, pal.stops[4]);

      g.beginPath();
      g.arc(half, half, r, 0, Math.PI * 2);
      g.fillStyle = grad;
      g.fill();

      // Tight studio specular glint
      var glint = g.createRadialGradient(gx, gy, 0, gx, gy, r * 0.30);
      glint.addColorStop(0, 'rgba(255,255,255,' + pal.glint + ')');
      glint.addColorStop(0.55, 'rgba(255,255,255,' + (pal.glint * 0.24).toFixed(2) + ')');
      glint.addColorStop(1, 'rgba(255,255,255,0)');
      g.beginPath();
      g.arc(half, half, r, 0, Math.PI * 2);
      g.fillStyle = glint;
      g.fill();

      // Subtle dark containment rim so specular highlights stay crisp on warm parchment
      g.beginPath();
      g.arc(half, half, r - 0.5, 0, Math.PI * 2);
      g.strokeStyle = pal.rim;
      g.lineWidth = 1.6;
      g.stroke();

      sphereSprites[name] = cv;
    });
    return sphereSprites;
  }

  function drawSphereSprite(ctx, material, sx, sy, radius, dimAlpha, extraAlpha) {
    if (radius < 0.8) return;
    var sprites = buildSphereSprites();
    var sprite = sprites[material] || sprites.steel;
    var half = SPRITE_SIZE * 0.5;
    var rNorm = (half - 3) / half;
    var drawR = radius / rNorm;
    if (extraAlpha !== undefined && extraAlpha < 0.999) {
      ctx.save();
      ctx.globalAlpha = extraAlpha;
      ctx.drawImage(sprite, sx - drawR, sy - drawR, drawR * 2, drawR * 2);
      ctx.restore();
    } else {
      ctx.drawImage(sprite, sx - drawR, sy - drawR, drawR * 2, drawR * 2);
    }
    if (dimAlpha && dimAlpha > 0.015) {
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(24, 34, 46,' + dimAlpha.toFixed(3) + ')';
      ctx.fill();
    }
  }

  // Warm archival taupe ground contact shadow (blends naturally into #f5f0e4)
  function drawContactShadow(ctx, cx, cy, rx, ry, peakAlpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    var grad = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
    var a0 = peakAlpha || 0.11;
    grad.addColorStop(0.0, 'rgba(58, 48, 36,' + a0.toFixed(3) + ')');
    grad.addColorStop(0.55, 'rgba(58, 48, 36,' + (a0 * 0.42).toFixed(3) + ')');
    grad.addColorStop(1.0, 'rgba(58, 48, 36, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Organic closed boundary radius for Domain & Field PDE mesh
  function domainRadius(theta) {
    return 1.0 + 0.14 * Math.cos(2 * theta - 0.38) + 0.075 * Math.sin(3 * theta + 0.55) - 0.055 * Math.cos(theta + 0.35);
  }

  // Deterministic Bowyer-Watson 2D Delaunay triangulation + concave pruning + Laplacian smoothing
  function buildOrganicDelaunayMesh() {
    var rand = mulberry32(20260417);
    var pts = [];
    var isBnd = [];

    // Center + 4 concentric rings (total 61 vertices)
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

    // Super-triangle enclosing [-10, 10]^2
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
      // Boundary polygon of bad cavity (edges appearing exactly once)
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

    // Remove super-triangle links & prune any concave exterior bridge triangles
    var cleanTris = [];
    for (var k = 0; k < tris.length; k++) {
      var t = tris[k];
      if (t[0] >= nBase || t[1] >= nBase || t[2] >= nBase) continue;
      var mx = (pts[t[0]].x + pts[t[1]].x + pts[t[2]].x) / 3;
      var mz = (pts[t[0]].z + pts[t[1]].z + pts[t[2]].z) / 3;
      var mr = Math.hypot(mx, mz);
      var ma = Math.atan2(mz, mx);
      if (mr <= domainRadius(ma) * 1.005) {
        cleanTris.push(t);
      }
    }
    pts.length = nBase;

    // 2 passes of Laplacian smoothing for interior vertices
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

    // Collect boundary contour loop in angular order + precompute Dirichlet wall mask
    var bndIndices = [];
    var wallMask = new Array(nBase);
    for (var wi = 0; wi < nBase; wi++) {
      var angW = Math.atan2(pts[wi].z, pts[wi].x);
      var rNorm = Math.hypot(pts[wi].x, pts[wi].z) / domainRadius(angW);
      wallMask[wi] = isBnd[wi] ? 0 : Math.pow(Math.max(0, 1 - rNorm * rNorm), 1.15);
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

  /* ========================================================================
     SCENE 1: Multiscale Simulation (Atoms | Defects | Continuum)
     ======================================================================== */
  function createMultiscaleScene() {
    // 4x4x4 cubic crystal lattice (64 spheres, exact [111] hexagon)
    var atoms = [];
    for (var i = 0; i < 4; i++) {
      for (var j = 0; j < 4; j++) {
        for (var k = 0; k < 4; k++) {
          var x = i - 1.5;
          var y = j - 1.5;
          var z = k - 1.5;
          atoms.push({
            x: x, y: y, z: z,
            phase: x * 1.15 + y * 0.92 - z * 0.83
          });
        }
      }
    }

    // 18 metallic pewter pinning obstacles for Defects
    var obstacles = [
      [-1.12,  0.64,  0.18], [-0.46,  0.88, -0.22], [ 0.34,  0.82,  0.24], [ 1.08,  0.56, -0.14],
      [-0.96,  0.18,  0.58], [-0.30,  0.28, -0.56], [ 0.24,  0.34,  0.48], [ 0.94,  0.14,  0.44],
      [-1.08, -0.26, -0.34], [-0.42, -0.16,  0.38], [ 0.36, -0.22, -0.44], [ 1.04, -0.30,  0.16],
      [-0.78, -0.78,  0.26], [-0.10, -0.68, -0.26], [ 0.58, -0.74,  0.32], [ 0.10,  0.04, -0.08],
      [-0.68,  0.56, -0.52], [ 0.68, -0.44, -0.54]
    ];

    // 5 obstacle-pinned dislocation lines: 1 hero Stanford-cardinal + 4 dark-slate lines
    var dislocDefs = [
      // Hero upper cardinal dislocation pinned cleanly across obstacles 0 -> 1 -> 2 -> 3
      { hero: true,  pins: [0, 1, 2, 3], bowDir: [0.06, 0.42, 0.28], phase: 0.0 },
      { hero: false, pins: [4, 15, 6, 7], bowDir: [0.04, 0.22, 0.20], phase: 1.2 },
      { hero: false, pins: [8, 9, 10, 11], bowDir: [-0.05, -0.20, 0.18], phase: 2.3 },
      { hero: false, pins: [12, 13, 14], bowDir: [0.04, -0.18, 0.22], phase: 3.6 },
      { hero: false, pins: [16, 15, 17], bowDir: [-0.04, 0.16, -0.18], phase: 4.8 }
    ];

    // Pre-allocated sort arrays
    var atomDraw = new Array(64);
    var defectItems = [];
    var continuumQuads = [];

    function drawAtoms(ctx, t, psi, phi, focusBoost, sweepAmt) {
      var cx = 74, cy = 96, k = 18.8, D = 14.5, rWorld = 0.455;
      drawContactShadow(ctx, cx, 165, 50, 11, 0.11);

      var w = (Math.PI * 2) / 12.0;
      var shear = (0.024 + 0.022 * focusBoost + 0.045 * sweepAmt) * Math.sin(w * t);
      var phononA = 0.022 + 0.015 * focusBoost + 0.03 * sweepAmt;

      for (var i = 0; i < 64; i++) {
        var a = atoms[i];
        var ph = phononA * Math.sin(a.phase - w * t * 2.0);
        var x = a.x + shear * (a.y + 1.5) * 0.45 + ph * 0.7;
        var y = a.y + ph * 0.5;
        var z = a.z - ph * 0.4;
        var pr = project3D(x, y, z, cx, cy, k, D, psi, phi);
        atomDraw[i] = pr;
      }
      atomDraw.sort(function (a, b) { return a.zc - b.zc; });

      for (var j = 0; j < 64; j++) {
        var p = atomDraw[j];
        var zNorm = clamp((p.zc + 2.6) / 5.2, 0, 1);
        var dim = Math.max(0, (1 - zNorm) * 0.22);
        drawSphereSprite(ctx, 'steel', p.sx, p.sy, rWorld * k * p.p, dim);
      }
    }

    function drawDefects(ctx, t, psi, phi, focusBoost, sweepAmt) {
      var cx = 225, cy = 96, k = 38.0, D = 11.0, rWorld = 0.125;
      drawContactShadow(ctx, cx, 165, 52, 11, 0.095);

      defectItems.length = 0;
      var w = (Math.PI * 2) / 12.0;

      // Project 18 obstacles
      var projObs = new Array(obstacles.length);
      for (var i = 0; i < obstacles.length; i++) {
        var o = obstacles[i];
        var pr = project3D(o[0], o[1], o[2], cx, cy, k, D, psi, phi);
        projObs[i] = pr;
        defectItems.push({ kind: 'obs', zc: pr.zc, p: pr });
      }

      // Build Friedel/Orowan obstacle-pinned bowed segments
      for (var d = 0; d < dislocDefs.length; d++) {
        var dl = dislocDefs[d];
        var tau = 0.72 + (0.28 + 0.22 * focusBoost + 0.42 * sweepAmt) * Math.sin(w * t - dl.phase);
        var subN = dl.hero ? 10 : 7;

        for (var seg = 0; seg < dl.pins.length - 1; seg++) {
          var a = obstacles[dl.pins[seg]];
          var b = obstacles[dl.pins[seg + 1]];
          var L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
          // Constant line-tension Orowan bowing scales with L^2 * tau
          var bowAmp = (dl.hero ? 0.56 : 0.34) * Math.min(1.4, L * L) * tau;

          var prev = null;
          for (var s = 0; s <= subN; s++) {
            var u = s / subN;
            var arc = 4 * u * (1 - u); // parabolic constant-curvature arc pinned cleanly at u=0,1
            var px = lerp(a[0], b[0], u) + dl.bowDir[0] * bowAmp * arc;
            var py = lerp(a[1], b[1], u) + dl.bowDir[1] * bowAmp * arc;
            var pz = lerp(a[2], b[2], u) + dl.bowDir[2] * bowAmp * arc;
            var cur = project3D(px, py, pz, cx, cy, k, D, psi, phi);
            if (prev) {
              defectItems.push({
                kind: 'seg',
                hero: dl.hero,
                zc: (prev.zc + cur.zc) * 0.5,
                p0: prev,
                p1: cur
              });
            }
            prev = cur;
          }
        }
      }

      // Unified depth sort so dislocations weave truthfully behind/in-front of obstacles
      defectItems.sort(function (a, b) { return a.zc - b.zc; });

      ctx.lineCap = 'round';
      for (var m = 0; m < defectItems.length; m++) {
        var it = defectItems[m];
        if (it.kind === 'obs') {
          var zN = clamp((it.zc + 1.4) / 2.8, 0, 1);
          drawSphereSprite(ctx, 'pewter', it.p.sx, it.p.sy, rWorld * k * it.p.p, (1 - zN) * 0.16);
        } else if (it.hero) {
          var lw = 2.15 * it.p0.p;
          ctx.beginPath();
          ctx.moveTo(it.p0.sx, it.p0.sy);
          ctx.lineTo(it.p1.sx, it.p1.sy);
          ctx.strokeStyle = '#8C1515';
          ctx.lineWidth = lw;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(it.p0.sx - 0.35, it.p0.sy - 0.55);
          ctx.lineTo(it.p1.sx - 0.35, it.p1.sy - 0.55);
          ctx.strokeStyle = 'rgba(244, 186, 188, 0.45)';
          ctx.lineWidth = 0.65;
          ctx.stroke();
        } else {
          var zS = clamp((it.zc + 1.4) / 2.8, 0, 1);
          ctx.beginPath();
          ctx.moveTo(it.p0.sx, it.p0.sy);
          ctx.lineTo(it.p1.sx, it.p1.sy);
          ctx.strokeStyle = 'rgba(42, 60, 79,' + (0.36 + 0.44 * zS).toFixed(2) + ')';
          ctx.lineWidth = 1.15 * it.p0.p;
          ctx.stroke();
        }
      }
    }

    function drawContinuum(ctx, t, psi, phi, focusBoost, sweepAmt) {
      var cx = 376, cy = 96, k = 42.0, D = 15.0;
      drawContactShadow(ctx, cx, 165, 54, 12, 0.12);

      var w = (Math.PI * 2) / 12.0;
      var breath = 0.88 + (0.14 + 0.12 * focusBoost + 0.25 * sweepAmt) * Math.sin(w * t - 0.8);
      var N = 5;
      var topRGB = [218, 226, 234];
      var leftRGB = [152, 169, 185];
      var rightRGB = [88, 111, 134];
      var stressRGB = [148, 30, 36];

      // Mode-I front-top-ridge wedge crack:
      // Cuts backward from front-top corner (-1, +1, +1) into top face to (-0.08, +1, +0.08)
      // and downward along front vertical ridge (-1, +1 -> +0.08, +1)
      function crackStressWeight(face, x, y, z) {
        var dx, dy, dz, r, theta;
        if (face === 'top') {
          dx = x - (-0.08);
          dz = z - 0.08;
          r = Math.hypot(dx, dz);
          theta = Math.atan2(dz - dx, dx + dz);
        } else {
          dy = y - 0.08;
          var distCorner = Math.hypot(x + 1, z - 1);
          r = Math.hypot(distCorner, dy);
          theta = Math.atan2(distCorner, -dy);
        }
        if (r > 0.72) return 0;
        // Analytic Mode-I von Mises angular distribution (bi-lobed concentration near crack tip)
        var cHalf = Math.cos(theta * 0.5);
        var sHalf = Math.sin(theta * 0.5);
        var angular = Math.abs(cHalf) * Math.sqrt(1 + 3 * sHalf * sHalf);
        var radial = Math.exp(-(r * r) / 0.14);
        return clamp(0.46 * breath * angular * radial, 0, 0.52);
      }

      // 3 visible faces of 5x5x5 cube, drawn back-to-front via exact face normals
      var faces = [
        { name: 'top',   rgb: topRGB,   grid: 'rgba(42, 60, 78, 0.44)', outline: '#2a3c4f' },
        { name: 'left',  rgb: leftRGB,  grid: 'rgba(34, 50, 68, 0.46)', outline: '#243547' },
        { name: 'right', rgb: rightRGB, grid: 'rgba(24, 38, 52, 0.48)', outline: '#1d2d3d' }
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
            var mx = 0, my = 0, mz = 0;
            var prj = [];
            for (var q = 0; q < 4; q++) {
              var c = pts3[q];
              mx += c[0]; my += c[1]; mz += c[2];
              prj.push(project3D(c[0], c[1], c[2], cx, cy, k, D, psi, phi));
            }
            mx *= 0.25; my *= 0.25; mz *= 0.25;
            var sw = crackStressWeight(f.name, mx, my, mz);
            var col = sw > 0.01 ? mixRGB(f.rgb, stressRGB, sw) : f.rgb;
            continuumQuads.push({
              zc: (prj[0].zc + prj[1].zc + prj[2].zc + prj[3].zc) * 0.25,
              prj: prj,
              fill: rgbStr(col),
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

      // Crisp silhouette outlines of the 3 visible faces
      var corners = {
        tlb: project3D(-1,  1, -1, cx, cy, k, D, psi, phi),
        trb: project3D( 1,  1, -1, cx, cy, k, D, psi, phi),
        trf: project3D( 1,  1,  1, cx, cy, k, D, psi, phi),
        tlf: project3D(-1,  1,  1, cx, cy, k, D, psi, phi),
        blb: project3D(-1, -1, -1, cx, cy, k, D, psi, phi),
        blf: project3D(-1, -1,  1, cx, cy, k, D, psi, phi),
        brf: project3D( 1, -1,  1, cx, cy, k, D, psi, phi)
      };
      ctx.strokeStyle = '#253648';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(corners.tlb.sx, corners.tlb.sy);
      ctx.lineTo(corners.trb.sx, corners.trb.sy);
      ctx.lineTo(corners.trf.sx, corners.trf.sy);
      ctx.lineTo(corners.brf.sx, corners.brf.sy);
      ctx.lineTo(corners.blf.sx, corners.blf.sy);
      ctx.lineTo(corners.blb.sx, corners.blb.sy);
      ctx.closePath();
      ctx.stroke();

      // Mode-I Parabolic Wedge Crack cutting from front-top corner (-1, 1, 1)
      var openAmt = 0.068 * breath;
      var root = project3D(-0.56, 0.54, 0.56, cx, cy, k, D, psi, phi);
      var tipTop = project3D(-0.08, 1.005, 0.08, cx, cy, k, D, psi, phi);
      var tipFront = project3D(-1.005, 0.08, 1.005, cx, cy, k, D, psi, phi);

      // Build curved parabolic LEFM flanks on top & front faces
      var topL = [], topR = [], frL = [], frR = [];
      for (var cs = 0; cs <= 6; cs++) {
        var frac = cs / 6; // 0 at tip, 1 at corner mouth
        var wProf = openAmt * Math.sqrt(frac);
        var tx = lerp(-0.08, -1.0, frac);
        var tz = lerp(0.08, 1.0, frac);
        topL.push(project3D(tx - wProf * 0.72, 1.005, tz - wProf * 0.72, cx, cy, k, D, psi, phi));
        topR.push(project3D(tx + wProf * 0.72, 1.005, tz + wProf * 0.72, cx, cy, k, D, psi, phi));

        var fy = lerp(0.08, 1.0, frac);
        frL.push(project3D(-1.005, fy, 1.0 - wProf * 1.08, cx, cy, k, D, psi, phi));
        frR.push(project3D(-1.0 + wProf * 1.08, fy, 1.005, cx, cy, k, D, psi, phi));
      }

      // Dark obsidian inner fracture cavity
      ctx.beginPath();
      ctx.moveTo(tipTop.sx, tipTop.sy);
      for (var i1 = 1; i1 <= 6; i1++) ctx.lineTo(topL[i1].sx, topL[i1].sy);
      ctx.lineTo(frL[6].sx, frL[6].sy);
      for (var i2 = 5; i2 >= 0; i2--) ctx.lineTo(frL[i2].sx, frL[i2].sy);
      for (var i3 = 1; i3 <= 6; i3++) ctx.lineTo(frR[i3].sx, frR[i3].sy);
      for (var i4 = 6; i4 >= 0; i4--) ctx.lineTo(topR[i4].sx, topR[i4].sy);
      ctx.closePath();
      ctx.fillStyle = '#1d1316';
      ctx.fill();

      // Subtle lit cardinal right fracture wall inside the open wedge
      ctx.beginPath();
      ctx.moveTo(tipTop.sx, tipTop.sy);
      for (var i5 = 1; i5 <= 6; i5++) ctx.lineTo(topR[i5].sx, topR[i5].sy);
      ctx.lineTo(frR[6].sx, frR[6].sy);
      for (var i6 = 5; i6 >= 0; i6--) ctx.lineTo(frR[i6].sx, frR[i6].sy);
      ctx.lineTo(root.sx, root.sy);
      ctx.closePath();
      ctx.fillStyle = 'rgba(140, 21, 21, 0.78)';
      ctx.fill();

      // Razor-sharp Stanford-cardinal crack lip outline
      ctx.beginPath();
      ctx.moveTo(tipTop.sx, tipTop.sy);
      for (var j1 = 1; j1 <= 6; j1++) ctx.lineTo(topL[j1].sx, topL[j1].sy);
      for (var j2 = 6; j2 >= 0; j2--) ctx.lineTo(frL[j2].sx, frL[j2].sy);
      for (var j3 = 1; j3 <= 6; j3++) ctx.lineTo(frR[j3].sx, frR[j3].sy);
      for (var j4 = 6; j4 >= 0; j4--) ctx.lineTo(topR[j4].sx, topR[j4].sy);
      ctx.strokeStyle = '#9c191f';
      ctx.lineWidth = 1.15;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    return {
      heroTime: 2.1,
      render: function (ctx, t, state) {
        var dPsi = state.ptrX * 0.14;
        var dPhi = -state.ptrY * 0.09;
        var sw = state.sweep;
        drawAtoms(ctx, t, ISO_PSI + dPsi * (state.hoverStage === 0 ? 1.3 : 0.7), ISO_PHI + dPhi * 0.7, state.hoverStage === 0 ? 1 : 0, sw);
        drawDefects(ctx, t, 0.58 + dPsi * (state.hoverStage === 1 ? 1.3 : 0.7), 0.44 + dPhi * 0.7, state.hoverStage === 1 ? 1 : 0, sw);
        drawContinuum(ctx, t, ISO_PSI + dPsi * (state.hoverStage === 2 ? 1.3 : 0.7), ISO_PHI + dPhi * 0.7, state.hoverStage === 2 ? 1 : 0, sw);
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

    // 3-4-3 neural network nodes matching Hanfeng's blue slide
    var netNodes = [
      // Layer 0 (Input: 3)
      { layer: 0, idx: 0, x: -1.30, y:  0.86, z: -0.10 },
      { layer: 0, idx: 1, x: -1.30, y:  0.00, z:  0.14 },
      { layer: 0, idx: 2, x: -1.30, y: -0.86, z: -0.10 },
      // Layer 1 (Hidden: 4)
      { layer: 1, idx: 0, x:  0.00, y:  1.16, z: -0.14 },
      { layer: 1, idx: 1, x:  0.00, y:  0.39, z:  0.18 },
      { layer: 1, idx: 2, x:  0.00, y: -0.39, z:  0.18 },
      { layer: 1, idx: 3, x:  0.00, y: -1.16, z: -0.14 },
      // Layer 2 (Output: 3)
      { layer: 2, idx: 0, x:  1.30, y:  0.86, z: -0.10 },
      { layer: 2, idx: 1, x:  1.30, y:  0.00, z:  0.14 },
      { layer: 2, idx: 2, x:  1.30, y: -0.86, z: -0.10 }
    ];

    // All 24 bipartite edges
    var netEdges = [];
    for (var i = 0; i < 3; i++) {
      for (var h = 3; h < 7; h++) netEdges.push([i, h]);
    }
    for (var h2 = 3; h2 < 7; h2++) {
      for (var o = 7; o < 10; o++) netEdges.push([h2, o]);
    }

    // 3 selectable focal spines (default index 1 matches blue slide hero)
    var SPINES = [
      { nodes: [0, 3, 7], peak: [-0.14, -0.22] },
      { nodes: [1, 4, 8], peak: [ 0.04, -0.02] },
      { nodes: [2, 5, 9], peak: [ 0.14,  0.18] }
    ];

    // Field height-to-RGB ramp (cool ice-slate -> steel -> burgundy -> Stanford cardinal summit)
    var FIELD_RAMP = [
      { t: 0.00, rgb: [208, 220, 231] },
      { t: 0.34, rgb: [128, 154, 178] },
      { t: 0.62, rgb: [ 78,  98, 120] },
      { t: 0.78, rgb: [128,  42,  52] },
      { t: 1.00, rgb: [158,  24,  30] }
    ];

    function sampleFieldRamp(hNorm) {
      var u = clamp(hNorm, 0, 1);
      for (var i = 0; i < FIELD_RAMP.length - 1; i++) {
        var a = FIELD_RAMP[i], b = FIELD_RAMP[i + 1];
        if (u <= b.t) {
          return mixRGB(a.rgb, b.rgb, (u - a.t) / (b.t - a.t));
        }
      }
      return FIELD_RAMP[FIELD_RAMP.length - 1].rgb;
    }

    function drawDomain(ctx, t, psi, phi, sweepAmt) {
      var cx = 74, cy = 108, k = 45.0, D = 8.4;
      drawContactShadow(ctx, cx, 152, 52, 12, 0.10);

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

      var baseRGB = [207, 217, 227];
      for (var j = 0; j < triOrder.length; j++) {
        var tr2 = mesh.tris[triOrder[j].idx];
        var p0 = projPts[tr2[0]], p1 = projPts[tr2[1]], p2 = projPts[tr2[2]];
        var shaded = shadeFacetRGB(p0, p1, p2, baseRGB, true, 16);
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.closePath();
        ctx.fillStyle = rgbStr(shaded, 0.94);
        ctx.fill();
        ctx.strokeStyle = 'rgba(42, 62, 82, 0.68)';
        ctx.lineWidth = 0.62;
        ctx.stroke();
      }

      // Crisp organic perimeter outline
      ctx.beginPath();
      for (var b = 0; b < mesh.bndLoop.length; b++) {
        var bp = projPts[mesh.bndLoop[b]];
        if (b === 0) ctx.moveTo(bp.sx, bp.sy);
        else ctx.lineTo(bp.sx, bp.sy);
      }
      ctx.closePath();
      ctx.strokeStyle = '#243547';
      ctx.lineWidth = 0.95;
      ctx.stroke();
    }

    function drawModel(ctx, t, psi, phi, spineIdx, sweepAmt) {
      var cx = 225, cy = 96, k = 28.5, D = 10.2;
      drawContactShadow(ctx, cx, 162, 48, 10, 0.085);

      var spine = SPINES[spineIdx] || SPINES[1];
      var s0 = spine.nodes[0], s1 = spine.nodes[1], s2 = spine.nodes[2];
      var w = (Math.PI * 2) / 14.0;
      var wave = 0.5 + 0.5 * Math.sin(w * t * 2 - 0.6); // calm luminance breath

      var proj = new Array(netNodes.length);
      for (var i = 0; i < netNodes.length; i++) {
        var nd = netNodes[i];
        proj[i] = {
          idx: i,
          p: project3D(nd.x, nd.y, nd.z, cx, cy, k, D, psi, phi)
        };
      }

      // 1. Whisper-thin steel background edges
      ctx.lineCap = 'round';
      for (var e = 0; e < netEdges.length; e++) {
        var a = netEdges[e][0], b = netEdges[e][1];
        if ((a === s0 && b === s1) || (a === s1 && b === s2)) continue;
        var pa = proj[a].p, pb = proj[b].p;
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
        ctx.strokeStyle = 'rgba(48, 66, 86, 0.34)';
        ctx.lineWidth = 0.68;
        ctx.stroke();
      }

      // 2. Active 2-edge focal Stanford-cardinal spine (calm sheen, zero neon comets)
      var pA = proj[s0].p, pB = proj[s1].p, pC = proj[s2].p;
      var spineW = 1.85 + 0.35 * wave + 0.5 * sweepAmt;
      var spineAlpha = 0.78 + 0.22 * wave;
      ctx.beginPath();
      ctx.moveTo(pA.sx, pA.sy);
      ctx.lineTo(pB.sx, pB.sy);
      ctx.lineTo(pC.sx, pC.sy);
      ctx.strokeStyle = 'rgba(140, 21, 21,' + spineAlpha.toFixed(2) + ')';
      ctx.lineWidth = spineW;
      ctx.stroke();

      // Subtle traveling light sheen along the 2-edge spine
      var phase = ((t / 4.2) % 1);
      var sheenX, sheenY;
      if (phase < 0.5) {
        var u1 = phase * 2;
        sheenX = lerp(pA.sx, pB.sx, u1);
        sheenY = lerp(pA.sy, pB.sy, u1);
      } else {
        var u2 = (phase - 0.5) * 2;
        sheenX = lerp(pB.sx, pC.sx, u2);
        sheenY = lerp(pB.sy, pC.sy, u2);
      }
      var sg = ctx.createRadialGradient(sheenX, sheenY, 0, sheenX, sheenY, 10);
      sg.addColorStop(0, 'rgba(216, 85, 92, 0.42)');
      sg.addColorStop(1, 'rgba(216, 85, 92, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sheenX, sheenY, 10, 0, Math.PI * 2);
      ctx.fill();

      // 3. Depth-sorted metallic spheres with graduated focal amplification (L3 enlarged 1.35x!)
      proj.sort(function (u, v) { return u.p.zc - v.p.zc; });
      for (var n = 0; n < proj.length; n++) {
        var item = proj[n];
        var mat = 'steel';
        var rW = 0.295;
        if (item.idx === s0) {
          mat = 'plum';
          rW = 0.31;
        } else if (item.idx === s1) {
          mat = 'burgundy';
          rW = 0.33;
        } else if (item.idx === s2) {
          mat = 'cardinal';
          rW = 0.405 * (1 + 0.03 * wave + 0.05 * sweepAmt); // 1.35x enlarged glossy cardinal output!
        }
        drawSphereSprite(ctx, mat, item.p.sx, item.p.sy, rW * k * item.p.p, 0);
      }
    }

    function drawField(ctx, t, psi, phi, peakX, peakZ, sweepAmt) {
      var cx = 376, cy = 114, k = 45.0, D = 8.4;
      drawContactShadow(ctx, cx, 152, 52, 12, 0.11);

      var w = (Math.PI * 2) / 14.0;
      var amp = 1.06 + 0.08 * Math.sin(w * t * 2 - 1.1) + 0.14 * sweepAmt;
      var heights = new Array(mesh.pts.length);

      for (var i = 0; i < mesh.pts.length; i++) {
        var pt = mesh.pts[i];
        var d2 = (pt.x - peakX) * (pt.x - peakX) / 0.30 + (pt.z - peakZ) * (pt.z - peakZ) / 0.28;
        var shoulder = 0.18 * Math.exp(-((pt.x + 0.36) * (pt.x + 0.36) + (pt.z - 0.22) * (pt.z - 0.22)) / 0.32);
        var h = (amp * Math.exp(-d2) + shoulder) * mesh.wallMask[i];
        heights[i] = h;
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

      var isoLevels = [0.52, 0.70, 0.86];

      for (var j = 0; j < triOrder.length; j++) {
        var tr2 = mesh.tris[triOrder[j].idx];
        var i0 = tr2[0], i1 = tr2[1], i2 = tr2[2];
        var p0 = projPts[i0], p1 = projPts[i1], p2 = projPts[i2];
        var h0 = heights[i0], h1 = heights[i1], h2 = heights[i2];
        var hAvg = (h0 + h1 + h2) / 3;

        var baseRGB = sampleFieldRamp(hAvg / 1.02);
        var shaded = shadeFacetRGB(p0, p1, p2, baseRGB, true, 24);
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.closePath();
        ctx.fillStyle = rgbStr(shaded, 0.96);
        ctx.fill();

        var edgeRGB = [Math.round(shaded[0] * 0.68), Math.round(shaded[1] * 0.68), Math.round(shaded[2] * 0.68)];
        ctx.strokeStyle = rgbStr(edgeRGB, 0.74);
        ctx.lineWidth = 0.62;
        ctx.stroke();

        // Exact marching-triangles iso-contours drawn INSIDE each triangle's painter slot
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
                iso + 0.014,
                lerp(va.z, vb.z, frac),
                cx, cy, k, D, psi, phi
              ));
            }
          }
          if (crossings.length === 2) {
            ctx.beginPath();
            ctx.moveTo(crossings[0].sx, crossings[0].sy);
            ctx.lineTo(crossings[1].sx, crossings[1].sy);
            ctx.strokeStyle = 'rgba(140, 21, 21, 0.86)';
            ctx.lineWidth = 1.05;
            ctx.stroke();
          }
        }
      }
    }

    var curPeakX = SPINES[1].peak[0];
    var curPeakZ = SPINES[1].peak[1];

    return {
      heroTime: 1.8,
      render: function (ctx, t, state) {
        var spineIdx = state.selectedSpine;
        if (state.hovering && state.hoverStage >= 1) {
          spineIdx = state.ptrY < -0.30 ? 0 : (state.ptrY > 0.30 ? 2 : 1);
        }
        var targetPeak = SPINES[spineIdx].peak;
        var tgtX = targetPeak[0] + (state.hovering ? state.ptrX * 0.14 : 0);
        var tgtZ = targetPeak[1] + (state.hovering ? state.ptrY * 0.14 : 0);
        curPeakX = lerp(curPeakX, tgtX, 0.09);
        curPeakZ = lerp(curPeakZ, tgtZ, 0.09);

        var dPsi = state.ptrX * 0.15;
        var dPhi = -state.ptrY * 0.09;
        var sw = state.sweep;

        drawDomain(ctx, t, -0.18 + dPsi * 0.8, 0.56 + dPhi * 0.7, sw);
        drawModel(ctx, t, 0.06 + dPsi * 0.6, 0.06 + dPhi * 0.6, spineIdx, sw);
        drawField(ctx, t, -0.18 + dPsi * 0.9, 0.54 + dPhi * 0.8, curPeakX, curPeakZ, sw);
      }
    };
  }

  /* ========================================================================
     SCENE 3: Computational Optimization (Search --- Design)
     ======================================================================== */
  function createOptimizationScene() {
    var GRID_N = 18;
    var OPT_U = 0.44;
    var OPT_V = 0.52;

    // Stationary bimodal twin-hill landscape sloping into front-right global basin
    function surfaceHeight(u, v) {
      var peak1 = 0.50 * Math.exp(-((u + 0.34) * (u + 0.34) + (v + 0.24) * (v + 0.24)) / 0.23);
      var peak2 = 0.32 * Math.exp(-((u - 0.38) * (u - 0.38) + (v + 0.26) * (v + 0.26)) / 0.18);
      var basin = -0.34 * Math.exp(-((u - OPT_U) * (u - OPT_U) + (v - OPT_V) * (v - OPT_V)) / 0.17);
      var subBasin = -0.13 * Math.exp(-((u + 0.22) * (u + 0.22) + (v - 0.38) * (v - 0.38)) / 0.16);
      return peak1 + peak2 + basin + subBasin + 0.03;
    }

    // Precompute surface grid vertices (stationary, zero ocean ripples)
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

    // 5 historical Bayesian evaluation samples
    var samples = [
      [-0.64, -0.02], [-0.26, 0.36], [0.16, 0.12], [-0.08, -0.36], [0.58, -0.10]
    ];

    // 3 curated cubic-Bezier optimization descent paths converging strictly on surface to (OPT_U, OPT_V)
    var TRAJS = [
      [[-0.78, 0.14], [-0.36, -0.14], [0.06, 0.08], [OPT_U, OPT_V]],
      [[-0.58, -0.62], [-0.14, -0.22], [0.18, 0.24], [OPT_U, OPT_V]],
      [[ 0.10, -0.68], [ 0.42, -0.18], [0.56, 0.20], [OPT_U, OPT_V]]
    ];

    function evalTraj(traj, s) {
      var u0 = traj[0][0], v0 = traj[0][1];
      var u1 = traj[1][0], v1 = traj[1][1];
      var u2 = traj[2][0], v2 = traj[2][1];
      var u3 = traj[3][0], v3 = traj[3][1];
      var oms = 1 - s;
      var u = oms * oms * oms * u0 + 3 * oms * oms * s * u1 + 3 * oms * s * s * u2 + s * s * s * u3;
      var v = oms * oms * oms * v0 + 3 * oms * oms * s * v1 + 3 * oms * s * s * v2 + s * s * s * v3;
      return { u: u, y: surfaceHeight(u, v) + 0.024, v: v };
    }

    // Exact 4x4x4 (64 spheres) bookend crystal matching Atoms!
    // ~38 steel, ~15 pearl, ~11 cardinal dopants across 3 curated optimal alloy variants
    var designAtoms = [];
    var rand = mulberry32(88421);
    for (var i = 0; i < 4; i++) {
      for (var j = 0; j < 4; j++) {
        for (var k = 0; k < 4; k++) {
          var idx = designAtoms.length;
          designAtoms.push({
            idx: idx,
            x: i - 1.5,
            y: j - 1.5,
            z: k - 1.5,
            rScore: rand()
          });
        }
      }
    }

    // Assign 3 clean multi-species configurations (always keeping front-center cardinal anchor #38)
    var PEARL_SITES = [2, 6, 11, 14, 17, 22, 27, 30, 35, 41, 46, 50, 54, 58, 61];
    var CARDINAL_VARIANTS = [
      [5, 13, 19, 25, 34, 38, 42, 47, 51, 55, 60],
      [7, 15, 21, 26, 33, 38, 43, 45, 52, 57, 62],
      [4, 12, 20, 29, 36, 38, 40, 49, 53, 56, 59]
    ];

    function getDesignMaterial(idx, variantIdx) {
      var reds = CARDINAL_VARIANTS[variantIdx % CARDINAL_VARIANTS.length];
      if (reds.indexOf(idx) !== -1) return 'cardinal';
      if (PEARL_SITES.indexOf(idx) !== -1) return 'pearl';
      return 'steel';
    }

    var surfProj = [];
    var surfQuads = [];
    var designDraw = new Array(64);
    for (var r0 = 0; r0 <= GRID_N; r0++) surfProj.push(new Array(GRID_N + 1));

    return {
      heroTime: 6.2,
      render: function (ctx, t, state) {
        var w = (Math.PI * 2) / 15.0;
        var dPsiHover = state.ptrX * 0.14;
        var dPhiHover = -state.ptrY * 0.08;

        // 1. SEARCH: Stationary twin-hill surface over translucent parameter-space shadow plane
        var sCx = 118, sCy = 102, sK = 56.0, sD = 7.4;
        var sPsi = 0.60 + dPsiHover * 0.75 + state.orbitYaw * 0.35;
        var sPhi = 0.56 + dPhiHover * 0.6 + state.orbitPitch * 0.35;

        drawContactShadow(ctx, sCx, 166, 70, 14, 0.10);

        // Lower parallel parameter-space shadow plane (y = -0.36)
        var plY = -0.36;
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
        ctx.fillStyle = 'rgba(78, 100, 124, 0.15)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(54, 74, 96, 0.38)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Soft projected hill shadow blobs on the lower plane
        var sh1 = project3D(-0.32, plY, -0.22, sCx, sCy, sK, sD, sPsi, sPhi);
        drawContactShadow(ctx, sh1.sx, sh1.sy, 22, 10, 0.15);
        var sh2 = project3D(0.36, plY, -0.24, sCx, sCy, sK, sD, sPsi, sPhi);
        drawContactShadow(ctx, sh2.sx, sh2.sy, 17, 8, 0.13);

        // Project stationary surface mesh
        for (var iu = 0; iu <= GRID_N; iu++) {
          for (var iv = 0; iv <= GRID_N; iv++) {
            var sp = surfPts[iu][iv];
            surfProj[iu][iv] = project3D(sp.u, sp.y, sp.v, sCx, sCy, sK, sD, sPsi, sPhi);
          }
        }

        surfQuads.length = 0;
        var basePlain = [212, 220, 228];
        var baseBasin = [110, 128, 148];
        var peakBlush = [166, 134, 140]; // subtle warm-plum peak tint from blue slide

        for (var qi = 0; qi < GRID_N; qi++) {
          for (var qj = 0; qj < GRID_N; qj++) {
            var p00 = surfProj[qi][qj];
            var p10 = surfProj[qi + 1][qj];
            var p11 = surfProj[qi + 1][qj + 1];
            var p01 = surfProj[qi][qj + 1];
            var yAvg = (surfPts[qi][qj].y + surfPts[qi + 1][qj].y + surfPts[qi + 1][qj + 1].y + surfPts[qi][qj + 1].y) * 0.25;
            var uAvg = (surfPts[qi][qj].u + surfPts[qi + 1][qj + 1].u) * 0.5;
            var vAvg = (surfPts[qi][qj].v + surfPts[qi + 1][qj + 1].v) * 0.5;

            var tH = clamp((yAvg + 0.34) / 0.84, 0, 1);
            var col = mixRGB(baseBasin, basePlain, tH);
            // Subtle warm dusty-plum blush on the rear-left primary hill
            var blushW = 0.28 * Math.exp(-((uAvg + 0.34) * (uAvg + 0.34) + (vAvg + 0.24) * (vAvg + 0.24)) / 0.20);
            if (blushW > 0.02) col = mixRGB(col, peakBlush, blushW);
            var lit = shadeFacetRGB(p00, p10, p01, col, true, 16);

            surfQuads.push({
              zc: (p00.zc + p10.zc + p11.zc + p01.zc) * 0.25,
              p00: p00, p10: p10, p11: p11, p01: p01,
              fill: rgbStr(lit, 0.87)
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
          ctx.strokeStyle = 'rgba(42, 60, 78, 0.13)';
          ctx.lineWidth = 0.45;
          ctx.stroke();
        }

        // Crisp upper surface perimeter border
        ctx.beginPath();
        for (var e1 = 0; e1 <= GRID_N; e1++) {
          var pt1 = surfProj[e1][0];
          if (e1 === 0) ctx.moveTo(pt1.sx, pt1.sy); else ctx.lineTo(pt1.sx, pt1.sy);
        }
        for (var e2 = 1; e2 <= GRID_N; e2++) ctx.lineTo(surfProj[GRID_N][e2].sx, surfProj[GRID_N][e2].sy);
        for (var e3 = GRID_N - 1; e3 >= 0; e3--) ctx.lineTo(surfProj[e3][GRID_N].sx, surfProj[e3][GRID_N].sy);
        for (var e4 = GRID_N - 1; e4 >= 0; e4--) ctx.lineTo(surfProj[0][e4].sx, surfProj[0][e4].sy);
        ctx.strokeStyle = 'rgba(48, 66, 86, 0.48)';
        ctx.lineWidth = 0.85;
        ctx.stroke();

        // Historical sample spheres on surface with delicate vertical stems
        for (var si = 0; si < samples.length; si++) {
          var su = samples[si][0], sv = samples[si][1];
          var syVal = surfaceHeight(su, sv);
          var pTop = project3D(su, syVal + 0.035, sv, sCx, sCy, sK, sD, sPsi, sPhi);
          var pBot = project3D(su, plY, sv, sCx, sCy, sK, sD, sPsi, sPhi);
          ctx.beginPath();
          ctx.moveTo(pBot.sx, pBot.sy);
          ctx.lineTo(pTop.sx, pTop.sy);
          ctx.strokeStyle = 'rgba(64, 84, 106, 0.24)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          drawSphereSprite(ctx, 'steel', pTop.sx, pTop.sy, 3.2 * pTop.p, 0);
        }

        // Optimization descent trajectory (strictly on surface y = f(u,v) + 0.024)
        var traj = TRAJS[state.trajIdx % TRAJS.length];
        var prog = state.descentProg < 1 ? smoothstep(state.descentProg) : 1.0;
        var N_PATH = 34;
        var maxIdx = Math.max(2, Math.round(N_PATH * prog));

        ctx.beginPath();
        var startPt = null;
        for (var pi = 0; pi <= maxIdx; pi++) {
          var frac = (pi / N_PATH);
          if (frac > prog) frac = prog;
          var pos = evalTraj(traj, frac);
          var pp = project3D(pos.u, pos.y, pos.v, sCx, sCy, sK, sD, sPsi, sPhi);
          if (pi === 0) {
            startPt = pp;
            ctx.moveTo(pp.sx, pp.sy);
          } else {
            ctx.lineTo(pp.sx, pp.sy);
          }
        }
        ctx.strokeStyle = '#96161c';
        ctx.lineWidth = 1.75;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Small cardinal start dot on left flank
        if (startPt) {
          drawSphereSprite(ctx, 'cardinal', startPt.sx, startPt.sy, 3.6 * startPt.p, 0);
        }

        // Calm traveling luminance sheen along trajectory during idle
        if (prog >= 0.99) {
          var sheenS = (t / 7.5) % 1;
          var spPos = evalTraj(traj, sheenS);
          var spP = project3D(spPos.u, spPos.y, spPos.v, sCx, sCy, sK, sD, sPsi, sPhi);
          var trg = ctx.createRadialGradient(spP.sx, spP.sy, 0, spP.sx, spP.sy, 8);
          trg.addColorStop(0, 'rgba(220, 92, 98, 0.45)');
          trg.addColorStop(1, 'rgba(220, 92, 98, 0)');
          ctx.fillStyle = trg;
          ctx.beginPath();
          ctx.arc(spP.sx, spP.sy, 8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Enlarged glossy Stanford-cardinal optimum sphere in front-right valley
        var optPos = evalTraj(traj, prog);
        var optP = project3D(optPos.u, optPos.y + 0.055, optPos.v, sCx, sCy, sK, sD, sPsi, sPhi);
        var optRadius = (prog >= 0.98 ? 7.6 : 5.4) * optP.p;
        drawSphereSprite(ctx, 'cardinal', optP.sx, optP.sy, optRadius, 0);

        // 2. DESIGN: 4x4x4 (64 spheres) bookend crystal matching Atoms!
        var dCx = 352, dCy = 96, dK = 18.8, dD = 14.5, dR = 0.455;
        // Restrained +/-5 deg serene pendulum sway + optional pointer drag orbit
        var swayPsi = 0.085 * Math.sin(w * t);
        var swayPhi = 0.025 * Math.cos(w * t * 0.8);
        var dPsi = ISO_PSI + swayPsi + dPsiHover * 0.85 + state.orbitYaw;
        var dPhi = ISO_PHI + swayPhi + dPhiHover * 0.65 + state.orbitPitch;

        drawContactShadow(ctx, dCx, 165, 50, 11, 0.11);

        var anchorPt = null;
        for (var ai = 0; ai < 64; ai++) {
          var da = designAtoms[ai];
          var dp = project3D(da.x, da.y, da.z, dCx, dCy, dK, dD, dPsi, dPhi);
          dp.mat = getDesignMaterial(da.idx, state.designVariant);
          if (da.idx === 38) anchorPt = dp;
          designDraw[ai] = dp;
        }
        designDraw.sort(function (a, b) { return a.zc - b.zc; });

        for (var aj = 0; aj < 64; aj++) {
          var p2 = designDraw[aj];
          var zNorm = clamp((p2.zc + 2.6) / 5.2, 0, 1);
          var dim = Math.max(0, (1 - zNorm) * 0.22);
          drawSphereSprite(ctx, p2.mat, p2.sx, p2.sy, dR * dK * p2.p, dim);
        }

        // 3. Static razor-thin crimson dashed bridge connecting Optimum -> Design
        if (anchorPt && prog >= 0.92) {
          var dx = anchorPt.sx - optP.sx;
          var dy = anchorPt.sy - optP.sy;
          var dist = Math.hypot(dx, dy) || 1;
          var ux = dx / dist, uy = dy / dist;
          var bx0 = optP.sx + ux * (optRadius + 2);
          var by0 = optP.sy + uy * (optRadius + 2);
          var bx1 = anchorPt.sx - ux * 10;
          var by1 = anchorPt.sy - uy * 10;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(bx0, by0);
          ctx.lineTo(bx1, by1);
          ctx.strokeStyle = 'rgba(140, 21, 21, 0.72)';
          ctx.lineWidth = 1.0;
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
        cssW: 450,
        cssH: 200,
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

      // Pointer & touch handling (never traps mobile vertical scroll)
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

      // Bidirectional caption hover & click interactivity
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

      // Keyboard accessibility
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

      // Staggered one-shot greeting delay index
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

      // In serene idle, frame-cap smoothly to ~26fps to preserve laptop battery & visual calm
      idleAccum += dt;
      var shouldDrawIdle = !reduceMotion && !anyCiteOpen && idleAccum >= 0.038;
      if (shouldDrawIdle) idleAccum = 0;

      var someoneHovered = instances.some(function (x) { return x.state.hovering; });

      for (var j = 0; j < instances.length; j++) {
        var inst = instances[j];
        if (!inst.visible) continue;
        var st = inst.state;

        // Smooth damped pointer & orbit springs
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

        if (st.sweep > 0) {
          st.sweep = Math.max(0, st.sweep - dt * 0.72);
        }

        if (st.descentProg < 1) {
          st.descentProg = Math.min(1, st.descentProg + dt * 0.52);
          if (st.descentProg >= 1) {
            st.designVariant = (st.designVariant + 1) % 3;
          }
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

    // IntersectionObserver pauses off-screen canvases & fires one-shot staggered greeting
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

(function (root, factory) {
  'use strict';
  const M = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = M;
  }
  if (typeof window !== 'undefined') {
    const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
    TPUGPU.models = M;
    window.HwModels = M;
  } else if (root && typeof root === 'object') {
    root.HwModels = M;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function () {
  'use strict';

  /* =========================================================================
   * Internal Numeric Safety Helpers
   * ========================================================================= */

  function clamp(v, lo, hi) {
    if (!Number.isFinite(v)) return lo;
    return v < lo ? lo : v > hi ? hi : v;
  }

  function safePos(v, fallback, lo, hi) {
    const num = Number(v);
    const val = Number.isFinite(num) ? num : fallback;
    return clamp(val, lo, hi);
  }

  function safeInt(v, fallback, lo, hi) {
    return Math.round(safePos(v, fallback, lo, hi));
  }

  function roundHalfToEven(x) {
    const fl = Math.floor(x);
    const diff = x - fl;
    if (diff > 0.5) return fl + 1;
    if (diff < 0.5) return fl;
    return (fl % 2 === 0) ? fl : fl + 1;
  }

  function intToBits(val, width) {
    const bits = new Array(width);
    for (let i = width - 1; i >= 0; i--) {
      bits[width - 1 - i] = (val >>> i) & 1;
    }
    return bits;
  }

  /* =========================================================================
   * 1. Declarative Hardware Specification Registry & Die Area Budgets
   *    All TFLOP/s figures are published dense (non-sparse) datasheet peaks.
   *    All interconnect figures are bidirectional GB/s (e.g. 4800 Gbps = 600 GB/s).
   * ========================================================================= */

  const PRECISION_BYTES = {
    fp64: 8,
    fp32: 4,
    tf32: 4,
    bf16: 2,
    fp16: 2,
    fp8: 1
  };

  const HARDWARE_SPECS = {
    server_cpu: {
      id: 'server_cpu',
      name: '64-Core Server CPU',
      shortName: 'Server CPU',
      vendor: 'x86 / ARM',
      archClass: 'cpu',
      arch: '64 Out-of-Order Cores',
      year: 2024,
      peakTflops: {
        fp64: 4.5,
        fp32: 9,
        tf32: 9,
        bf16: 18,
        fp16: 18,
        fp8: 18
      },
      nativePrecisions: {
        fp64: true,
        fp32: true,
        tf32: false,
        bf16: true,
        fp16: true,
        fp8: false
      },
      hbmGB: 512,
      hbmTBps: 0.46,
      sramMB: 256,
      l2CacheMB: 256,
      smemPerSmKB: 0,
      numSms: 64,
      interconnectGBps: 64,
      interconnectUnidirGBps: 32,
      interconnectName: 'PCIe 5 / UPI',
      tileDims: { m: 4, n: 4, k: 4 },
      waveTile: { m: 16, n: 16, k: 16 },
      sustainedBaseEff: 0.72,
      irregularitySensitivity: 0.10,
      fp64EmulationFactor: 1.0,
      tdpWatts: 350
    },
    a100: {
      id: 'a100',
      name: 'NVIDIA A100 80GB SXM',
      shortName: 'A100',
      vendor: 'NVIDIA',
      archClass: 'gpu',
      arch: 'Ampere (108 SMs)',
      year: 2020,
      peakTflops: {
        fp64: 19.5,
        fp32: 19.5,
        tf32: 156,
        bf16: 312,
        fp16: 312,
        fp8: 312
      },
      nativePrecisions: {
        fp64: true,
        fp32: true,
        tf32: true,
        bf16: true,
        fp16: true,
        fp8: false
      },
      hbmGB: 80,
      hbmTBps: 2.039,
      sramMB: 40,
      l2CacheMB: 40,
      smemPerSmKB: 164,
      numSms: 108,
      interconnectGBps: 600,
      interconnectUnidirGBps: 300,
      interconnectName: 'NVLink 3',
      tileDims: { m: 16, n: 8, k: 16 },
      waveTile: { m: 64, n: 64, k: 32 },
      sustainedBaseEff: 0.80,
      irregularitySensitivity: 0.35,
      fp64EmulationFactor: 1.0,
      tdpWatts: 400,
      smProfile: {
        maxWarps: 64,
        maxBlocks: 32,
        maxThreads: 2048,
        regFile32: 65536,
        maxRegsPerThread: 255,
        regAllocGranularity: 256,
        maxSmemKB: 164,
        warpSize: 32
      }
    },
    h100: {
      id: 'h100',
      name: 'NVIDIA H100 80GB SXM',
      shortName: 'H100',
      vendor: 'NVIDIA',
      archClass: 'gpu',
      arch: 'Hopper (132 SMs)',
      year: 2022,
      peakTflops: {
        fp64: 67,
        fp32: 67,
        tf32: 495,
        bf16: 989,
        fp16: 989,
        fp8: 1979
      },
      nativePrecisions: {
        fp64: true,
        fp32: true,
        tf32: true,
        bf16: true,
        fp16: true,
        fp8: true
      },
      hbmGB: 80,
      hbmTBps: 3.35,
      sramMB: 50,
      l2CacheMB: 50,
      smemPerSmKB: 228,
      numSms: 132,
      interconnectGBps: 900,
      interconnectUnidirGBps: 450,
      interconnectName: 'NVLink 4',
      tileDims: { m: 16, n: 8, k: 16 },
      waveTile: { m: 64, n: 64, k: 32 },
      sustainedBaseEff: 0.82,
      irregularitySensitivity: 0.35,
      fp64EmulationFactor: 1.0,
      tdpWatts: 700,
      smProfile: {
        maxWarps: 64,
        maxBlocks: 32,
        maxThreads: 2048,
        regFile32: 65536,
        maxRegsPerThread: 255,
        regAllocGranularity: 256,
        maxSmemKB: 228,
        warpSize: 32
      }
    },
    b200: {
      id: 'b200',
      name: 'NVIDIA B200 192GB SXM',
      shortName: 'B200',
      vendor: 'NVIDIA',
      archClass: 'gpu',
      arch: 'Blackwell (148 SMs)',
      year: 2024,
      peakTflops: {
        fp64: 40,
        fp32: 80,
        tf32: 1125,
        bf16: 2250,
        fp16: 2250,
        fp8: 4500
      },
      nativePrecisions: {
        fp64: true,
        fp32: true,
        tf32: true,
        bf16: true,
        fp16: true,
        fp8: true
      },
      hbmGB: 192,
      hbmTBps: 8.0,
      sramMB: 126,
      l2CacheMB: 126,
      smemPerSmKB: 228,
      numSms: 148,
      interconnectGBps: 1800,
      interconnectUnidirGBps: 900,
      interconnectName: 'NVLink 5',
      tileDims: { m: 16, n: 8, k: 16 },
      waveTile: { m: 64, n: 64, k: 32 },
      sustainedBaseEff: 0.84,
      irregularitySensitivity: 0.35,
      fp64EmulationFactor: 1.0,
      tdpWatts: 1000,
      smProfile: {
        maxWarps: 64,
        maxBlocks: 32,
        maxThreads: 2048,
        regFile32: 65536,
        maxRegsPerThread: 255,
        regAllocGranularity: 256,
        maxSmemKB: 228,
        warpSize: 32
      }
    },
    tpu_v5e: {
      id: 'tpu_v5e',
      name: 'Google TPU v5e',
      shortName: 'TPU v5e',
      vendor: 'Google',
      archClass: 'tpu',
      arch: 'v5e (1 TensorCore, 4 MXU)',
      year: 2023,
      peakTflops: {
        fp64: 1.5,
        fp32: 49.2,
        tf32: 98.5,
        bf16: 197,
        fp16: 197,
        fp8: 393
      },
      nativePrecisions: {
        fp64: false,
        fp32: true,
        tf32: false,
        bf16: true,
        fp16: false,
        fp8: true
      },
      hbmGB: 16,
      hbmTBps: 0.819,
      sramMB: 128,
      l2CacheMB: 128,
      smemPerSmKB: 0,
      numSms: 0,
      mxuCount: 4,
      interconnectGBps: 400,
      interconnectUnidirGBps: 200,
      interconnectName: 'ICI 2D Torus',
      tileDims: { m: 128, n: 128, k: 128 },
      waveTile: { m: 128, n: 128, k: 128 },
      sustainedBaseEff: 0.90,
      irregularitySensitivity: 0.78,
      fp64EmulationFactor: 0.65,
      tdpWatts: 200
    },
    tpu_v5p: {
      id: 'tpu_v5p',
      name: 'Google TPU v5p',
      shortName: 'TPU v5p',
      vendor: 'Google',
      archClass: 'tpu',
      arch: 'v5p (2 TensorCores, 8 MXU)',
      year: 2023,
      peakTflops: {
        fp64: 3.5,
        fp32: 114.8,
        tf32: 229.5,
        bf16: 459,
        fp16: 459,
        fp8: 918
      },
      nativePrecisions: {
        fp64: false,
        fp32: true,
        tf32: false,
        bf16: true,
        fp16: false,
        fp8: true
      },
      hbmGB: 95,
      hbmTBps: 2.765,
      sramMB: 256,
      l2CacheMB: 256,
      smemPerSmKB: 0,
      numSms: 0,
      mxuCount: 8,
      interconnectGBps: 600,
      interconnectUnidirGBps: 300,
      interconnectName: 'ICI 3D Torus',
      tileDims: { m: 128, n: 128, k: 128 },
      waveTile: { m: 128, n: 128, k: 128 },
      sustainedBaseEff: 0.90,
      irregularitySensitivity: 0.78,
      fp64EmulationFactor: 0.65,
      tdpWatts: 450
    }
  };

  const DIE_BUDGET_CATEGORIES = [
    { key: 'control', label: 'Control & Scheduling' },
    { key: 'sram', label: 'Cache / On-Chip SRAM' },
    { key: 'vector', label: 'Scalar / Vector ALU' },
    { key: 'matrix', label: 'Matrix / Systolic Units' },
    { key: 'io', label: 'HBM & Interconnect I/O' }
  ];

  const DIE_BUDGETS = {
    cpu: {
      id: 'cpu',
      label: 'Server CPU',
      control: 0.28,
      sram: 0.42,
      vector: 0.14,
      matrix: 0.02,
      io: 0.14
    },
    gpu: {
      id: 'gpu',
      label: 'Datacenter GPU',
      control: 0.12,
      sram: 0.24,
      vector: 0.24,
      matrix: 0.24,
      io: 0.16
    },
    tpu: {
      id: 'tpu',
      label: 'Google TPU',
      control: 0.04,
      sram: 0.30,
      vector: 0.10,
      matrix: 0.40,
      io: 0.16
    }
  };

  function resolveHw(hwKey, fallbackKey) {
    const key = typeof hwKey === 'string' ? hwKey.toLowerCase() : '';
    if (HARDWARE_SPECS[key]) return HARDWARE_SPECS[key];
    return HARDWARE_SPECS[fallbackKey || 'h100'];
  }

  function resolvePrecision(precision) {
    const key = typeof precision === 'string' ? precision.toLowerCase() : 'bf16';
    return PRECISION_BYTES[key] ? key : 'bf16';
  }

  /* =========================================================================
   * 2. SIMT Warp Execution, Branch Divergence & Latency Hiding
   * ========================================================================= */

  function simulateWarpExecution(opts) {
    const o = opts || {};
    const warpSize = 32;
    const branchProb = safePos(o.branchProb, 0.25, 0, 1);
    const residentWarps = safeInt(o.residentWarps, 8, 1, 64);
    const memLatencyCycles = safeInt(o.memLatencyCycles, 24, 1, 1000);
    const numCycles = safeInt(o.numCycles, 40, 8, 128);

    const activeLanesB = Math.round(branchProb * warpSize);
    const activeLanesA = warpSize - activeLanesB;
    const divergent = activeLanesA > 0 && activeLanesB > 0;
    const serializationFactor = divergent ? 2 : 1;

    // Probability that 32 independent Bernoulli(p) lanes hit both branch targets
    const divergentWarpProb = clamp(
      1 - Math.pow(branchProb, warpSize) - Math.pow(1 - branchProb, warpSize),
      0,
      1
    );
    const expectedSerialization = 1 + divergentWarpProb;

    const laneMaskA = new Array(warpSize);
    const laneMaskB = new Array(warpSize);
    for (let i = 0; i < warpSize; i++) {
      laneMaskA[i] = i < activeLanesA ? 1 : 0;
      laneMaskB[i] = i < activeLanesA ? 0 : 1;
    }

    // Per-warp repeating instruction program before each long-latency memory stall:
    // Uniform: [active(32), active(32), issue(32)] -> 3 cycles work + L cycles stall
    // Divergent: [active(32), maskedA(nA), maskedB(nB), issue(32)] -> 4 cycles work + L cycles stall
    const program = divergent
      ? [
          { state: 'active', lanes: warpSize },
          { state: 'masked', lanes: activeLanesA },
          { state: 'masked', lanes: activeLanesB },
          { state: 'issue', lanes: warpSize }
        ]
      : [
          { state: 'active', lanes: warpSize },
          { state: 'active', lanes: warpSize },
          { state: 'issue', lanes: warpSize }
        ];
    const workCyclesPerRound = program.length;

    const warps = new Array(residentWarps);
    const timeline = new Array(residentWarps);
    for (let w = 0; w < residentWarps; w++) {
      warps[w] = { pc: 0, stallRem: 0 };
      timeline[w] = new Array(numCycles);
    }

    const smIssueTimeline = new Array(numCycles);
    let nextWarp = 0;
    let issuedCycles = 0;
    let usefulLaneCycles = 0;
    let totalActiveIssuedLanes = 0;

    for (let cyc = 0; cyc < numCycles; cyc++) {
      // Advance memory stall timers from previous cycle
      for (let w = 0; w < residentWarps; w++) {
        if (warps[w].stallRem > 0) {
          warps[w].stallRem -= 1;
        }
      }

      // Round-robin pick one ready warp to issue this cycle
      let chosen = -1;
      for (let offset = 0; offset < residentWarps; offset++) {
        const w = (nextWarp + offset) % residentWarps;
        if (warps[w].stallRem === 0) {
          chosen = w;
          nextWarp = (w + 1) % residentWarps;
          break;
        }
      }

      let cycleState = 'stalled';
      let cycleLanes = 0;

      for (let w = 0; w < residentWarps; w++) {
        if (w === chosen) {
          const instr = program[warps[w].pc];
          timeline[w][cyc] = instr.state;
          cycleState = instr.state;
          cycleLanes = instr.lanes;
          issuedCycles += 1;
          usefulLaneCycles += instr.lanes;
          totalActiveIssuedLanes += instr.lanes;

          warps[w].pc = (warps[w].pc + 1) % workCyclesPerRound;
          if (instr.state === 'issue') {
            // Latency counts cycles after the issue cycle
            warps[w].stallRem = memLatencyCycles + 1;
          }
        } else if (warps[w].stallRem > 0) {
          timeline[w][cyc] = 'stalled';
        } else {
          timeline[w][cyc] = 'ready';
        }
      }

      smIssueTimeline[cyc] = {
        cycle: cyc,
        warpId: chosen,
        state: cycleState,
        activeLanes: cycleLanes
      };
    }

    const issueUtilization = issuedCycles / numCycles;
    const simdLaneEfficiency = issuedCycles > 0
      ? totalActiveIssuedLanes / (issuedCycles * warpSize)
      : 0;
    const branchLaneEfficiency = divergent ? 0.5 : 1.0;
    const effectiveEfficiency = usefulLaneCycles / (numCycles * warpSize);

    // Little's Law: to hide memLatencyCycles of stall per workCyclesPerRound issued,
    // residentWarps * workCyclesPerRound >= workCyclesPerRound + memLatencyCycles
    const warpsNeededToHideLatency = Math.ceil(memLatencyCycles / workCyclesPerRound) + 1;
    const littlesLawUtilization = clamp(
      (residentWarps * workCyclesPerRound) / (workCyclesPerRound + memLatencyCycles),
      0,
      1
    );

    return {
      warpSize: warpSize,
      branchProb: branchProb,
      residentWarps: residentWarps,
      memLatencyCycles: memLatencyCycles,
      numCycles: numCycles,
      activeLanesA: activeLanesA,
      activeLanesB: activeLanesB,
      laneMaskA: laneMaskA,
      laneMaskB: laneMaskB,
      divergent: divergent,
      divergentWarpProb: divergentWarpProb,
      serializationFactor: serializationFactor,
      expectedSerialization: expectedSerialization,
      workCyclesPerRound: workCyclesPerRound,
      timeline: timeline,
      smIssueTimeline: smIssueTimeline,
      issuedCycles: issuedCycles,
      issueUtilization: issueUtilization,
      simdLaneEfficiency: simdLaneEfficiency,
      branchLaneEfficiency: branchLaneEfficiency,
      effectiveEfficiency: effectiveEfficiency,
      littlesLawUtilization: littlesLawUtilization,
      warpsNeededToHideLatency: warpsNeededToHideLatency
    };
  }

  /* =========================================================================
   * 3. GPU SM Occupancy Calculator (Ampere / Hopper Resource Limits)
   * ========================================================================= */

  function computeOccupancy(opts) {
    const o = opts || {};
    let baseProfile = HARDWARE_SPECS.h100.smProfile;
    if (typeof o.smProfile === 'string' && HARDWARE_SPECS[o.smProfile.toLowerCase()] && HARDWARE_SPECS[o.smProfile.toLowerCase()].smProfile) {
      baseProfile = HARDWARE_SPECS[o.smProfile.toLowerCase()].smProfile;
    } else if (o.smProfile && typeof o.smProfile === 'object') {
      baseProfile = Object.assign({}, baseProfile, o.smProfile);
    }

    const warpSize = safeInt(baseProfile.warpSize, 32, 1, 64);
    const maxWarps = safeInt(baseProfile.maxWarps, 64, 1, 256);
    const maxBlocks = safeInt(baseProfile.maxBlocks, 32, 1, 128);
    const maxThreads = safeInt(baseProfile.maxThreads, maxWarps * warpSize, 32, 8192);
    const regFile32 = safeInt(baseProfile.regFile32, 65536, 1024, 524288);
    const maxRegsPerThread = safeInt(baseProfile.maxRegsPerThread, 255, 16, 512);
    const regAllocGranularity = safeInt(baseProfile.regAllocGranularity, 256, 32, 1024);
    const maxSmemKB = safePos(baseProfile.maxSmemKB, 228, 16, 1024);

    const threadsPerBlock = safeInt(o.threadsPerBlock, 256, 1, Math.min(1024, maxThreads));
    const regsPerThread = safeInt(o.regsPerThread, 32, 0, maxRegsPerThread);
    const smemKB = safePos(o.smemKB, 0, 0, 1024);

    const warpsPerBlock = Math.ceil(threadsPerBlock / warpSize);
    const blocksByThreads = Math.min(
      Math.floor(maxWarps / warpsPerBlock),
      Math.floor(maxThreads / threadsPerBlock)
    );

    const regsPerWarp = regsPerThread === 0
      ? 0
      : Math.ceil((regsPerThread * warpSize) / regAllocGranularity) * regAllocGranularity;
    const regsPerBlock = regsPerWarp * warpsPerBlock;
    const blocksByRegs = regsPerBlock > 0 ? Math.floor(regFile32 / regsPerBlock) : maxBlocks;

    const blocksBySmem = smemKB > 0 ? Math.floor(maxSmemKB / smemKB) : maxBlocks;
    const blocksByMax = maxBlocks;

    const activeBlocks = Math.max(0, Math.min(blocksByThreads, blocksByRegs, blocksBySmem, blocksByMax));
    const activeWarps = activeBlocks * warpsPerBlock;
    const activeThreads = activeBlocks * threadsPerBlock;
    const occupancy = clamp(activeWarps / maxWarps, 0, 1);

    const limiters = [];
    if (blocksByRegs === activeBlocks && regsPerBlock > 0 && (blocksByRegs < blocksByThreads || activeBlocks === 0)) {
      limiters.push('Registers');
    }
    if (blocksBySmem === activeBlocks && smemKB > 0 && (blocksBySmem < blocksByThreads || activeBlocks === 0)) {
      limiters.push('Shared Mem');
    }
    if (blocksByMax === activeBlocks && blocksByMax < blocksByThreads) {
      limiters.push('Block Limit');
    }
    if (blocksByThreads === activeBlocks && limiters.length === 0) {
      limiters.push('Threads');
    }

    let limiter = 'Threads';
    if (activeBlocks === 0) {
      limiter = blocksBySmem === 0 ? 'Shared Mem' : (blocksByRegs === 0 ? 'Registers' : 'Threads');
    } else if (blocksBySmem === activeBlocks && smemKB > 0 && blocksBySmem < blocksByThreads && blocksBySmem <= blocksByRegs && blocksBySmem <= blocksByMax) {
      limiter = 'Shared Mem';
    } else if (blocksByRegs === activeBlocks && regsPerBlock > 0 && blocksByRegs < blocksByThreads && blocksByRegs <= blocksByMax) {
      limiter = 'Registers';
    } else if (blocksByMax === activeBlocks && blocksByMax < blocksByThreads) {
      limiter = 'Block Limit';
    } else {
      limiter = 'Threads';
    }

    return {
      threadsPerBlock: threadsPerBlock,
      regsPerThread: regsPerThread,
      smemKB: smemKB,
      warpsPerBlock: warpsPerBlock,
      regsPerWarp: regsPerWarp,
      regsPerBlock: regsPerBlock,
      blocksByThreads: blocksByThreads,
      blocksByRegs: blocksByRegs,
      blocksBySmem: blocksBySmem,
      blocksByMax: blocksByMax,
      activeBlocks: activeBlocks,
      activeWarps: activeWarps,
      activeThreads: activeThreads,
      maxWarps: maxWarps,
      occupancy: occupancy,
      occupancyPct: occupancy * 100,
      limiter: limiter,
      limiters: limiters,
      regUtilization: clamp((activeBlocks * regsPerBlock) / regFile32, 0, 1),
      smemUtilization: clamp((activeBlocks * smemKB) / maxSmemKB, 0, 1)
    };
  }

  /* =========================================================================
   * 4. Cycle-Accurate N x N Systolic Array Matmul
   *    Computes exact C (M x N) = A (M x N) * B (N x N)
   *    Supports 'weight-stationary' and 'output-stationary'
   * ========================================================================= */

  function simulateSystolicMatmul(N, M, dataflow, opts) {
    const o = opts || {};
    const n = safeInt(N, 4, 2, 8);
    const m = safeInt(M, 4, 1, 16);
    const mode = dataflow === 'output-stationary' ? 'output-stationary' : 'weight-stationary';
    const bytesPerElem = safePos(o.bytesPerElem, 2, 1, 8);

    // Build deterministic integer test matrices if not supplied
    const A = o.A && o.A.length === m
      ? o.A.map(function (row) { return row.slice(0, n); })
      : Array.from({ length: m }, function (_, i) {
          return Array.from({ length: n }, function (_, k) {
            return ((i * 2 + k + 1) % 3) + 1;
          });
        });

    const B = o.B && o.B.length === n
      ? o.B.map(function (row) { return row.slice(0, n); })
      : Array.from({ length: n }, function (_, k) {
          return Array.from({ length: n }, function (_, j) {
            return ((k + j * 2) % 3) + 1;
          });
        });

    // Exact reference product C_exact = A * B
    const C_exact = Array.from({ length: m }, function (_, i) {
      return Array.from({ length: n }, function (_, j) {
        let s = 0;
        for (let k = 0; k < n; k++) {
          s += A[i][k] * B[k][j];
        }
        return s;
      });
    });

    const totalCycles = 2 * n + m - 1;
    const C = Array.from({ length: m }, function () {
      return new Array(n).fill(0);
    });
    const completed = Array.from({ length: m }, function () {
      return new Array(n).fill(false);
    });

    // Track per-PE running state
    const snapshots = new Array(totalCycles);
    let totalActivePeCycles = 0;

    if (mode === 'weight-stationary') {
      // Stationary B[r][c] in PE(r, c).
      // Activation A[row][r] enters left of row r at t = row + r, reaches PE(r, c) at t = row + r + c.
      // Partial sum for C[row][c] streams top-to-bottom, arriving at PE(r, c) at t = row + r + c.
      const partialGrid = Array.from({ length: m }, function () {
        return new Array(n).fill(0);
      });

      for (let t = 0; t < totalCycles; t++) {
        let activeCount = 0;
        const pes = Array.from({ length: n }, function () {
          return new Array(n);
        });
        const leftInputs = new Array(n).fill(null);
        const topInputs = new Array(n).fill(0);

        for (let r = 0; r < n; r++) {
          const rowAtLeft = t - r;
          if (rowAtLeft >= 0 && rowAtLeft < m) {
            leftInputs[r] = { value: A[rowAtLeft][r], row: rowAtLeft, col: r };
          }
        }

        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            const outRow = t - r - c;
            const active = outRow >= 0 && outRow < m;
            let aVal = null;
            let pSum = null;

            if (active) {
              activeCount += 1;
              aVal = A[outRow][r];
              const bVal = B[r][c];
              partialGrid[outRow][c] += aVal * bVal;
              pSum = partialGrid[outRow][c];
              if (r === n - 1) {
                C[outRow][c] = pSum;
                completed[outRow][c] = true;
              }
            }

            pes[r][c] = {
              r: r,
              c: c,
              active: active,
              aVal: aVal,
              bVal: B[r][c],
              stationaryVal: B[r][c],
              partialSum: pSum,
              outRow: active ? outRow : null,
              outCol: active ? c : null
            };
          }
        }

        totalActivePeCycles += activeCount;
        snapshots[t] = {
          cycle: t,
          activeCount: activeCount,
          pes: pes,
          leftInputs: leftInputs,
          topInputs: topInputs,
          completedOutputs: C.map(function (row, i) {
            return row.map(function (val, j) { return completed[i][j] ? val : null; });
          })
        };
      }
    } else {
      // Output-stationary: PE(r, c) accumulates C[tile * n + r][c] over k = 0..n-1.
      // kGlobal = t - r - c, tile = Math.floor(kGlobal / n), k = kGlobal % n, outRow = tile * n + r.
      const peAcc = Array.from({ length: n }, function () {
        return new Array(n).fill(0);
      });
      const peTile = Array.from({ length: n }, function () {
        return new Array(n).fill(-1);
      });

      for (let t = 0; t < totalCycles; t++) {
        let activeCount = 0;
        const pes = Array.from({ length: n }, function () {
          return new Array(n);
        });
        const leftInputs = new Array(n).fill(null);
        const topInputs = new Array(n).fill(null);

        for (let r = 0; r < n; r++) {
          const kg = t - r;
          if (kg >= 0) {
            const tile = Math.floor(kg / n);
            const k = kg % n;
            const outRow = tile * n + r;
            if (outRow < m) {
              leftInputs[r] = { value: A[outRow][k], row: outRow, col: k };
            }
          }
        }
        for (let c = 0; c < n; c++) {
          const kg = t - c;
          if (kg >= 0 && kg < Math.ceil(m / n) * n) {
            const k = kg % n;
            topInputs[c] = { value: B[k][c], row: k, col: c };
          }
        }

        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            const kg = t - r - c;
            let active = false;
            let aVal = null;
            let bVal = null;
            let outRow = null;

            if (kg >= 0) {
              const tile = Math.floor(kg / n);
              const k = kg % n;
              const candRow = tile * n + r;
              if (candRow < m) {
                active = true;
                outRow = candRow;
                if (peTile[r][c] !== tile) {
                  peTile[r][c] = tile;
                  peAcc[r][c] = 0;
                }
                aVal = A[outRow][k];
                bVal = B[k][c];
                peAcc[r][c] += aVal * bVal;
                if (k === n - 1) {
                  C[outRow][c] = peAcc[r][c];
                  completed[outRow][c] = true;
                }
                activeCount += 1;
              }
            }

            pes[r][c] = {
              r: r,
              c: c,
              active: active,
              aVal: aVal,
              bVal: bVal,
              stationaryVal: peAcc[r][c],
              partialSum: peAcc[r][c],
              outRow: outRow,
              outCol: active ? c : null
            };
          }
        }

        totalActivePeCycles += activeCount;
        snapshots[t] = {
          cycle: t,
          activeCount: activeCount,
          pes: pes,
          leftInputs: leftInputs,
          topInputs: topInputs,
          completedOutputs: C.map(function (row, i) {
            return row.map(function (val, j) { return completed[i][j] ? val : null; });
          })
        };
      }
    }

    let maxAbsError = 0;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        const err = Math.abs(C[i][j] - C_exact[i][j]);
        if (err > maxAbsError) maxAbsError = err;
      }
    }

    const totalMacs = m * n * n;
    const totalFlops = 2 * totalMacs;
    const utilization = m / totalCycles;
    const simulatedUtilization = totalActivePeCycles / (n * n * totalCycles);
    const arithmeticIntensity = n / bytesPerElem;
    const exactArithmeticIntensity = totalFlops / ((2 * m * n + n * n) * bytesPerElem);

    return {
      N: n,
      M: m,
      dataflow: mode,
      bytesPerElem: bytesPerElem,
      A: A,
      B: B,
      C: C,
      C_exact: C_exact,
      maxAbsError: maxAbsError,
      totalCycles: totalCycles,
      totalMacs: totalMacs,
      totalFlops: totalFlops,
      utilization: utilization,
      simulatedUtilization: simulatedUtilization,
      arithmeticIntensity: arithmeticIntensity,
      exactArithmeticIntensity: exactArithmeticIntensity,
      snapshots: snapshots
    };
  }

  /* =========================================================================
   * 5. GPU Tensor Core vs TPU MXU Architectural Efficiency Comparison
   * ========================================================================= */

  function compareArchEfficiency(opts) {
    const o = opts || {};
    const M = safeInt(o.M, 256, 1, 65536);
    const N = safeInt(o.N, 256, 1, 65536);
    const K = safeInt(o.K, 256, 1, 65536);
    const irregularity = safePos(o.sparsityIrregularity, 0, 0, 1);
    const precision = resolvePrecision(o.precision || 'bf16');

    const gpuHw = resolveHw(o.hwGpuKey, 'h100');
    const tpuHw = resolveHw(o.hwTpuKey, 'tpu_v5p');

    function evalOne(hw) {
      const tm = hw.tileDims.m;
      const tn = hw.tileDims.n;
      const tk = hw.tileDims.k;
      const wm = hw.waveTile.m;
      const wn = hw.waveTile.n;

      const paddedM = Math.ceil(M / tm) * tm;
      const paddedN = Math.ceil(N / tn) * tn;
      const paddedK = Math.ceil(K / tk) * tk;

      const coreTileEff = (M * N * K) / (paddedM * paddedN * paddedK);

      let tileEfficiency = coreTileEff;
      if (hw.archClass === 'gpu') {
        const waveM = Math.ceil(M / wm) * wm;
        const waveN = Math.ceil(N / wn) * wn;
        const waveTileEff = (M * N) / (waveM * waveN);
        tileEfficiency = 0.65 * coreTileEff + 0.35 * waveTileEff;
      }

      const paddingWaste = clamp(1 - tileEfficiency, 0, 1);
      const irregularityFactor = clamp(1 - hw.irregularitySensitivity * irregularity, 0.08, 1);
      const effectiveUtilization = clamp(hw.sustainedBaseEff * tileEfficiency * irregularityFactor, 0.01, 1);
      const peakTflops = hw.peakTflops[precision] || hw.peakTflops.bf16;
      const achievedTflops = peakTflops * effectiveUtilization;

      return {
        hwKey: hw.id,
        name: hw.name,
        shortName: hw.shortName,
        archClass: hw.archClass,
        precision: precision,
        peakTflops: peakTflops,
        tileDims: hw.tileDims,
        waveTile: hw.waveTile,
        paddedDims: { m: paddedM, n: paddedN, k: paddedK },
        tileEfficiency: tileEfficiency,
        paddingWaste: paddingWaste,
        paddingWastePct: paddingWaste * 100,
        irregularityFactor: irregularityFactor,
        effectiveUtilization: effectiveUtilization,
        utilizationPct: effectiveUtilization * 100,
        achievedTflops: achievedTflops
      };
    }

    const gpu = evalOne(gpuHw);
    const tpu = evalOne(tpuHw);

    return {
      M: M,
      N: N,
      K: K,
      sparsityIrregularity: irregularity,
      precision: precision,
      gpu: gpu,
      tpu: tpu,
      winnerByUtil: gpu.effectiveUtilization >= tpu.effectiveUtilization ? 'gpu' : 'tpu',
      winnerByTflops: gpu.achievedTflops >= tpu.achievedTflops ? 'gpu' : 'tpu',
      ratioGpuToTpu: tpu.achievedTflops > 0 ? gpu.achievedTflops / tpu.achievedTflops : Infinity
    };
  }

  /* =========================================================================
   * 6. Memory Hierarchy: Global HBM Coalescing & Shared Memory 32-Bank Conflicts
   * ========================================================================= */

  function simulateMemoryAccess(opts) {
    const o = opts || {};
    const stride = (o.stride === undefined || o.stride === null) ? 1 : safeInt(o.stride, 1, 0, 64);
    const offset = safeInt(o.offset, 0, 0, 64);
    const mode = (o.mode === 'shared' || o.mode === 'smem') ? 'shared' : 'global';

    const warpSize = 32;
    const wordBytes = 4;
    const cacheLineBytes = 128;
    const numBanks = 32;

    const threads = new Array(warpSize);
    const lineSet = new Set();
    const sectorSet = new Set();
    const bankCounts = new Array(numBanks).fill(0);
    const bankThreads = Array.from({ length: numBanks }, function () { return []; });
    const bankAddrSets = Array.from({ length: numBanks }, function () { return new Set(); });

    for (let t = 0; t < warpSize; t++) {
      const wordIdx = offset + t * stride;
      const byteAddr = wordIdx * wordBytes;
      const cacheLine = Math.floor(byteAddr / cacheLineBytes);
      const sector32B = Math.floor(byteAddr / 32);
      const bank = ((wordIdx % numBanks) + numBanks) % numBanks;

      lineSet.add(cacheLine);
      sectorSet.add(sector32B);
      bankCounts[bank] += 1;
      bankThreads[bank].push(t);
      bankAddrSets[bank].add(wordIdx);

      threads[t] = {
        thread: t,
        wordIdx: wordIdx,
        byteAddr: byteAddr,
        cacheLine: cacheLine,
        sector32B: sector32B,
        bank: bank
      };
    }

    const uniqueLineIds = Array.from(lineSet).sort(function (a, b) { return a - b; });
    const uniqueLines = uniqueLineIds.length;
    const coalescingEfficiency = 1 / uniqueLines;
    const effectiveBandwidthFraction = coalescingEfficiency;
    const bytesRequested = warpSize * wordBytes;
    const bytesTransferred = uniqueLines * cacheLineBytes;

    const bankDistinctCounts = bankAddrSets.map(function (s) { return s.size; });
    let maxWay = 1;
    let maxBankRawHits = 0;
    for (let b = 0; b < numBanks; b++) {
      if (bankDistinctCounts[b] > maxWay) maxWay = bankDistinctCounts[b];
      if (bankCounts[b] > maxBankRawHits) maxBankRawHits = bankCounts[b];
    }
    const isBroadcast = maxBankRawHits > 1 && maxWay === 1;
    const serializationCycles = maxWay;
    const smemEfficiency = 1 / serializationCycles;

    return {
      mode: mode,
      stride: stride,
      offset: offset,
      warpSize: warpSize,
      wordBytes: wordBytes,
      cacheLineBytes: cacheLineBytes,
      numBanks: numBanks,
      threads: threads,
      uniqueLines: uniqueLines,
      uniqueLineIds: uniqueLineIds,
      uniqueSectors32B: sectorSet.size,
      bytesRequested: bytesRequested,
      bytesTransferred: bytesTransferred,
      coalescingEfficiency: coalescingEfficiency,
      effectiveBandwidthFraction: effectiveBandwidthFraction,
      bankCounts: bankCounts,
      bankDistinctCounts: bankDistinctCounts,
      bankThreads: bankThreads,
      maxWay: maxWay,
      serializationCycles: serializationCycles,
      smemEfficiency: smemEfficiency,
      isBroadcast: isBroadcast
    };
  }

  /* =========================================================================
   * 7. Roofline Performance Model & Live Kernel Coordinates
   *    Unit identity: I [FLOP/Byte] * B [TB/s] = I * B [TFLOP/s]
   * ========================================================================= */

  function evaluateRoofline(opts) {
    const o = opts || {};
    const hw = resolveHw(o.hwKey, 'h100');
    const precision = resolvePrecision(o.precision || 'bf16');
    const arithmeticIntensity = safePos(o.arithmeticIntensity, 32, 1e-6, 1e8);

    const peakTflops = hw.peakTflops[precision] || hw.peakTflops.bf16;
    const hbmTBps = hw.hbmTBps;
    const ridgePoint = peakTflops / hbmTBps;
    const memoryBoundTflops = arithmeticIntensity * hbmTBps;
    const attainedTflops = Math.min(peakTflops, memoryBoundTflops);
    const regime = arithmeticIntensity < ridgePoint ? 'Memory-Bound' : 'Compute-Bound';

    return {
      hwKey: hw.id,
      hwName: hw.name,
      shortName: hw.shortName,
      precision: precision,
      nativePrecision: Boolean(hw.nativePrecisions[precision]),
      peakTflops: peakTflops,
      hbmTBps: hbmTBps,
      ridgePoint: ridgePoint,
      arithmeticIntensity: arithmeticIntensity,
      memoryBoundTflops: memoryBoundTflops,
      attainedTflops: attainedTflops,
      computeUtilization: clamp(attainedTflops / peakTflops, 0, 1),
      bandwidthUtilization: clamp(attainedTflops / Math.max(1e-12, memoryBoundTflops), 0, 1),
      regime: regime
    };
  }

  function getKernelPoints(opts) {
    const o = opts || {};
    const B = safeInt(o.batchSize, 16, 1, 8192);
    const D = safeInt(o.hiddenDim, 4096, 64, 32768);
    const S = safeInt(o.seqLen, 2048, 32, 131072);
    const precision = resolvePrecision(o.precision || 'bf16');
    const bpe = PRECISION_BYTES[precision];
    const hwKey = o.hwKey || null;

    // 1. AXPY: y = a*x + y on N = B * D elements
    const axpyFlops = 2 * B * D;
    const axpyBytes = 3 * B * D * bpe;

    // 2. CSR SpMV: 16 nonzeros/row over D rows, 4-byte column indices
    const spmvNnz = 16 * D;
    const spmvFlops = 2 * spmvNnz;
    const spmvBytes = spmvNnz * (bpe + 4) + D * (4 + 2 * bpe);

    // 3. LayerNorm over [B, D]
    const lnFlops = 5 * B * D;
    const lnBytes = (2 * B * D + 2 * D) * bpe;

    // 4. Decode Attention: single new token attending over KV cache [B, S, D]
    const decFlops = 4 * B * S * D;
    const decBytes = (2 * B * S * D + 2 * B * D) * bpe;

    // 5. Prefill Attention (FlashAttention-2 tiled, Br = 128)
    const br = 128;
    const tr = Math.ceil(S / br);
    const preFlops = 4 * B * S * S * D;
    const preBytes = B * (2 * S * D + 2 * tr * S * D) * bpe;

    // 6. Dense GEMM: (B x D) * (D x D)
    const gemmFlops = 2 * B * D * D;
    const gemmBytes = (2 * B * D + D * D) * bpe;

    const raw = [
      { id: 'axpy', label: 'AXPY', category: 'BLAS-1', flops: axpyFlops, bytes: axpyBytes },
      { id: 'spmv', label: 'CSR SpMV', category: 'Sparse', flops: spmvFlops, bytes: spmvBytes },
      { id: 'layernorm', label: 'LayerNorm', category: 'Elementwise', flops: lnFlops, bytes: lnBytes },
      { id: 'decode_attn', label: 'Decode Attention', category: 'Attention', flops: decFlops, bytes: decBytes },
      { id: 'prefill_attn', label: 'Prefill Attention', category: 'Attention', flops: preFlops, bytes: preBytes },
      { id: 'dense_gemm', label: 'Dense GEMM', category: 'BLAS-3', flops: gemmFlops, bytes: gemmBytes }
    ];

    return raw.map(function (k) {
      const intensity = k.flops / Math.max(1, k.bytes);
      const entry = {
        id: k.id,
        label: k.label,
        category: k.category,
        flops: k.flops,
        bytes: k.bytes,
        arithmeticIntensity: intensity
      };
      if (hwKey) {
        const rf = evaluateRoofline({ hwKey: hwKey, precision: precision, arithmeticIntensity: intensity });
        entry.attainedTflops = rf.attainedTflops;
        entry.regime = rf.regime;
      }
      return entry;
    });
  }

  /* =========================================================================
   * 8. FlashAttention IO-Aware Tiling Model
   * ========================================================================= */

  function evaluateFlashAttention(opts) {
    const o = opts || {};
    const N = safeInt(o.seqLen, 4096, 64, 131072);
    const d = safeInt(o.headDim, 128, 16, 512);
    const sramKB = safePos(o.sramKB, 192, 16, 2048);
    const Br = safeInt(o.tileBr, 64, 16, 512);
    const Bc = safeInt(o.tileBc, 64, 16, 512);
    const bpe = safePos(o.bytesPerElem, 2, 1, 8);

    const Tr = Math.ceil(N / Br);
    const Tc = Math.ceil(N / Bc);

    // Matmul FLOPs per head: Q*K^T (2*N^2*d) + P*V (2*N^2*d)
    const totalFlops = 4 * N * N * d;

    // Standard Attention: read Q,K -> write S -> read S -> write P -> read P,V -> write O
    const standardHbmBytes = (4 * N * d + 4 * N * N) * bpe;
    const standardPeakHbmBytes = (4 * N * d + 2 * N * N) * bpe;

    // FlashAttention-2 outer loop over Q blocks (Tr), inner loop streams K, V (Tc)
    const flashHbmBytes = (2 * N * d + 2 * Tr * N * d) * bpe;
    const flashPeakHbmBytes = 4 * N * d * bpe;

    // Asymptotic bound O(N*d + N^2 * d^2 / M_sram)
    const sramElems = (sramKB * 1024) / bpe;
    const theoreticalFlashBytes = (4 * N * d + (N * N * d * d) / Math.max(1, sramElems)) * bpe;

    // On-chip SRAM footprint: Q_i (Br*d), O_i (Br*d), K_j (Bc*d), V_j (Bc*d), S_ij (Br*Bc) + softmax stats (2*Br FP32)
    const sramRequiredBytes = (2 * Br * d + 2 * Bc * d + Br * Bc) * bpe + 8 * Br;
    const sramRequiredKB = sramRequiredBytes / 1024;
    const fitsSram = sramRequiredKB <= sramKB;
    const sramUtilization = sramRequiredKB / sramKB;

    const hbmTrafficReduction = standardHbmBytes / Math.max(1, flashHbmBytes);
    const peakMemoryReduction = standardPeakHbmBytes / Math.max(1, flashPeakHbmBytes);
    const standardIntensity = totalFlops / Math.max(1, standardHbmBytes);
    const flashIntensity = totalFlops / Math.max(1, flashHbmBytes);

    return {
      seqLen: N,
      headDim: d,
      sramKB: sramKB,
      tileBr: Br,
      tileBc: Bc,
      bytesPerElem: bpe,
      Tr: Tr,
      Tc: Tc,
      totalTilePairs: Tr * Tc,
      totalFlops: totalFlops,
      standardHbmBytes: standardHbmBytes,
      standardHbmMB: standardHbmBytes / 1e6,
      flashHbmBytes: flashHbmBytes,
      flashHbmMB: flashHbmBytes / 1e6,
      theoreticalFlashBytes: theoreticalFlashBytes,
      standardPeakHbmMB: standardPeakHbmBytes / 1e6,
      flashPeakHbmMB: flashPeakHbmBytes / 1e6,
      sramRequiredBytes: sramRequiredBytes,
      sramRequiredKB: sramRequiredKB,
      fitsSram: fitsSram,
      sramUtilization: sramUtilization,
      hbmTrafficReduction: hbmTrafficReduction,
      peakMemoryReduction: peakMemoryReduction,
      standardIntensity: standardIntensity,
      flashIntensity: flashIntensity
    };
  }

  /* =========================================================================
   * 9. IEEE 754 & ML Floating-Point Formats (Exact Bit-Level Encoder/Decoder)
   * ========================================================================= */

  const FLOAT_FORMATS = {
    FP64: {
      key: 'FP64',
      label: 'FP64 (IEEE binary64)',
      totalBits: 64,
      signBits: 1,
      expBits: 11,
      mantBits: 52,
      bias: 1023,
      hasInf: true,
      hasNaN: true,
      maxNormal: Number.MAX_VALUE,
      minNormal: 2.2250738585072014e-308,
      minSubnormal: Number.MIN_VALUE,
      eps: Math.pow(2, -52)
    },
    FP32: {
      key: 'FP32',
      label: 'FP32 (IEEE binary32)',
      totalBits: 32,
      signBits: 1,
      expBits: 8,
      mantBits: 23,
      bias: 127,
      hasInf: true,
      hasNaN: true,
      maxNormal: (2 - Math.pow(2, -23)) * Math.pow(2, 127),
      minNormal: Math.pow(2, -126),
      minSubnormal: Math.pow(2, -149),
      eps: Math.pow(2, -23)
    },
    TF32: {
      key: 'TF32',
      label: 'TF32 (TensorFloat-32)',
      totalBits: 19,
      signBits: 1,
      expBits: 8,
      mantBits: 10,
      bias: 127,
      hasInf: true,
      hasNaN: true,
      maxNormal: (2 - Math.pow(2, -10)) * Math.pow(2, 127),
      minNormal: Math.pow(2, -126),
      minSubnormal: Math.pow(2, -136),
      eps: Math.pow(2, -10)
    },
    BF16: {
      key: 'BF16',
      label: 'BF16 (bfloat16)',
      totalBits: 16,
      signBits: 1,
      expBits: 8,
      mantBits: 7,
      bias: 127,
      hasInf: true,
      hasNaN: true,
      maxNormal: (2 - Math.pow(2, -7)) * Math.pow(2, 127),
      minNormal: Math.pow(2, -126),
      minSubnormal: Math.pow(2, -133),
      eps: Math.pow(2, -7)
    },
    FP16: {
      key: 'FP16',
      label: 'FP16 (IEEE binary16)',
      totalBits: 16,
      signBits: 1,
      expBits: 5,
      mantBits: 10,
      bias: 15,
      hasInf: true,
      hasNaN: true,
      maxNormal: (2 - Math.pow(2, -10)) * Math.pow(2, 15),
      minNormal: Math.pow(2, -14),
      minSubnormal: Math.pow(2, -24),
      eps: Math.pow(2, -10)
    },
    FP8_E4M3: {
      key: 'FP8_E4M3',
      label: 'FP8 (E4M3FN)',
      totalBits: 8,
      signBits: 1,
      expBits: 4,
      mantBits: 3,
      bias: 7,
      hasInf: false,
      hasNaN: true,
      maxNormal: 448,
      minNormal: Math.pow(2, -6),
      minSubnormal: Math.pow(2, -9),
      eps: Math.pow(2, -3)
    },
    FP8_E5M2: {
      key: 'FP8_E5M2',
      label: 'FP8 (E5M2)',
      totalBits: 8,
      signBits: 1,
      expBits: 5,
      mantBits: 2,
      bias: 15,
      hasInf: true,
      hasNaN: true,
      maxNormal: 57344,
      minNormal: Math.pow(2, -14),
      minSubnormal: Math.pow(2, -16),
      eps: Math.pow(2, -2)
    }
  };

  function quantizeFloatFormat(value, formatKey) {
    const key = typeof formatKey === 'string' && FLOAT_FORMATS[formatKey.toUpperCase()]
      ? formatKey.toUpperCase()
      : 'BF16';
    const fmt = FLOAT_FORMATS[key];
    const x = Number(value);

    // Exact native IEEE 754 binary64 extraction via DataView
    if (key === 'FP64') {
      const buf = new ArrayBuffer(8);
      const view = new DataView(buf);
      view.setFloat64(0, x, false);
      const hi = view.getUint32(0, false);
      const lo = view.getUint32(4, false);
      const signBit = (hi >>> 31) & 1;
      const expInt = (hi >>> 20) & 0x7ff;
      const mantHi = hi & 0xfffff;
      const expArr = intToBits(expInt, 11);
      const mantArr = intToBits(mantHi, 20).concat(intToBits(lo, 32));
      const isZero = expInt === 0 && mantHi === 0 && lo === 0;
      const isSubnormal = expInt === 0 && !isZero;
      const isNaNVal = Number.isNaN(x);
      const overflow = !isNaNVal && !Number.isFinite(x);

      return {
        formatKey: key,
        format: fmt,
        input: x,
        quantized: x,
        sign: [signBit],
        exp: expArr,
        mant: mantArr,
        bitString: String(signBit) + ' ' + expArr.join('') + ' ' + mantArr.join(''),
        absError: isNaNVal || overflow ? Infinity : 0,
        relError: isNaNVal || overflow ? Infinity : 0,
        isSubnormal: isSubnormal,
        isNaN: isNaNVal,
        underflow: false,
        overflow: overflow
      };
    }

    const expBits = fmt.expBits;
    const mantBits = fmt.mantBits;
    const bias = fmt.bias;
    const expAllOnes = (1 << expBits) - 1;
    const mantScale = Math.pow(2, mantBits);
    const maxFiniteExp = fmt.hasInf ? expAllOnes - 1 : expAllOnes;
    const maxMantAtMaxExp = fmt.hasInf ? mantScale - 1 : mantScale - 2;

    let signBit = 0;
    let expInt = 0;
    let mantInt = 0;
    let quantized = 0;
    let isSubnormal = false;
    let isNaNVal = false;
    let underflow = false;
    let overflow = false;

    if (Number.isNaN(x)) {
      isNaNVal = true;
      signBit = 0;
      expInt = expAllOnes;
      mantInt = fmt.hasInf ? (1 << (mantBits - 1)) : (mantScale - 1);
      quantized = NaN;
    } else if (x === 0) {
      signBit = Object.is(x, -0) ? 1 : 0;
      expInt = 0;
      mantInt = 0;
      quantized = signBit ? -0 : 0;
    } else {
      signBit = x < 0 ? 1 : 0;
      const av = Math.abs(x);
      const maxUlp = Math.pow(2, (maxFiniteExp - bias) - mantBits);
      const overflowBoundary = fmt.hasInf ? fmt.maxNormal + 0.5 * maxUlp : fmt.maxNormal;

      if (!Number.isFinite(av) || (fmt.hasInf ? av >= overflowBoundary : av > fmt.maxNormal)) {
        overflow = true;
        if (fmt.hasInf) {
          expInt = expAllOnes;
          mantInt = 0;
          quantized = signBit ? -Infinity : Infinity;
        } else {
          // OCP FP8 E4M3FN saturates to max finite normal (+/-448)
          expInt = maxFiniteExp;
          mantInt = maxMantAtMaxExp;
          quantized = signBit ? -fmt.maxNormal : fmt.maxNormal;
        }
      } else if (av < fmt.minNormal) {
        const subUnits = roundHalfToEven(av / fmt.minSubnormal);
        if (subUnits <= 0) {
          underflow = true;
          expInt = 0;
          mantInt = 0;
          quantized = 0;
        } else if (subUnits >= mantScale) {
          // Rounded up from largest subnormal into smallest normal
          expInt = 1;
          mantInt = 0;
          quantized = (signBit ? -1 : 1) * fmt.minNormal;
        } else {
          isSubnormal = true;
          expInt = 0;
          mantInt = subUnits;
          quantized = (signBit ? -1 : 1) * subUnits * fmt.minSubnormal;
        }
      } else {
        let eUnbiased = Math.floor(Math.log2(av));
        let p2 = Math.pow(2, eUnbiased);
        while (av >= p2 * 2) {
          eUnbiased += 1;
          p2 *= 2;
        }
        while (av < p2 && eUnbiased > 1 - bias) {
          eUnbiased -= 1;
          p2 *= 0.5;
        }

        const frac = av / p2 - 1;
        let mInt = roundHalfToEven(frac * mantScale);
        if (mInt >= mantScale) {
          mInt = 0;
          eUnbiased += 1;
        }

        expInt = eUnbiased + bias;
        if (expInt > maxFiniteExp || (expInt === maxFiniteExp && mInt > maxMantAtMaxExp)) {
          overflow = true;
          if (fmt.hasInf) {
            expInt = expAllOnes;
            mantInt = 0;
            quantized = signBit ? -Infinity : Infinity;
          } else {
            expInt = maxFiniteExp;
            mantInt = maxMantAtMaxExp;
            quantized = signBit ? -fmt.maxNormal : fmt.maxNormal;
          }
        } else {
          mantInt = mInt;
          quantized = (signBit ? -1 : 1) * (1 + mantInt / mantScale) * Math.pow(2, eUnbiased);
        }
      }
    }

    const expArr = intToBits(expInt, expBits);
    const mantArr = intToBits(mantInt, mantBits);
    const absError = Number.isFinite(quantized) && Number.isFinite(x)
      ? Math.abs(quantized - x)
      : Infinity;
    const relError = x === 0
      ? (quantized === 0 ? 0 : Infinity)
      : (Number.isFinite(quantized) && Number.isFinite(x)
          ? Math.abs(quantized - x) / Math.abs(x)
          : Infinity);

    return {
      formatKey: key,
      format: fmt,
      input: x,
      quantized: quantized,
      sign: [signBit],
      exp: expArr,
      mant: mantArr,
      bitString: String(signBit) + ' ' + expArr.join('') + ' ' + mantArr.join(''),
      absError: absError,
      relError: relError,
      isSubnormal: isSubnormal,
      isNaN: isNaNVal,
      underflow: underflow,
      overflow: overflow
    };
  }

  /* =========================================================================
   * 10. Scientific Computing Kernels: H100 (Native FP64) vs TPU v5p
   * ========================================================================= */

  const SCI_COMP_KERNELS = {
    stencil3d: {
      id: 'stencil3d',
      label: '3D 7-Point PDE Stencil',
      irregularity: 0.15,
      compute: function (N, bpe) {
        const V = N * N * N;
        const flops = 13 * V;
        const bytes = (2 + 6 / N) * V * bpe;
        return { flops: flops, bytes: bytes };
      }
    },
    spmv_csr: {
      id: 'spmv_csr',
      label: '3D FEM CSR SpMV (27-pt)',
      irregularity: 0.85,
      compute: function (N, bpe) {
        const nRows = N * N * N;
        const nnz = 27 * nRows;
        const flops = 2 * nnz;
        const bytes = nnz * (bpe + 4) + nRows * (4 + 2 * bpe);
        return { flops: flops, bytes: bytes };
      }
    },
    fft3d: {
      id: 'fft3d',
      label: '3D Spectral FFT',
      irregularity: 0.25,
      compute: function (N, bpe) {
        const V = N * N * N;
        const flops = 15 * V * Math.log2(N);
        // 3 pencil sweeps reading & writing complex (2*bpe) arrays
        const bytes = 12 * V * bpe;
        return { flops: flops, bytes: bytes };
      }
    },
    dense_gemm: {
      id: 'dense_gemm',
      label: 'Dense BEM / Factor GEMM',
      irregularity: 0.0,
      compute: function (N, bpe) {
        const M = N * 16;
        const flops = 2 * M * M * M;
        const bytes = 3 * M * M * bpe;
        return { flops: flops, bytes: bytes };
      }
    },
    fno_surrogate: {
      id: 'fno_surrogate',
      label: '3D FNO Neural Surrogate',
      irregularity: 0.10,
      compute: function (N, bpe) {
        const V = N * N * N;
        const B = 8;
        const C = 128;
        const km = Math.min(16, Math.floor(N / 2));
        const km3 = km * km * km;
        const flopsPw = 2 * B * V * C * C;
        const bytesPw = (2 * B * V * C + C * C) * bpe;
        const flopsSpec = 8 * B * km3 * C * C;
        const bytesSpec = 2 * (2 * B * km3 * C + C * C) * bpe;
        const flopsFft = 2 * B * C * 15 * V * Math.log2(N);
        const bytesFft = 8 * B * C * V * bpe;
        return {
          flops: flopsPw + flopsSpec + flopsFft,
          bytes: bytesPw + bytesSpec + bytesFft
        };
      }
    }
  };

  function evaluateSciCompKernel(opts) {
    const o = opts || {};
    const kKey = typeof o.kernelId === 'string' && SCI_COMP_KERNELS[o.kernelId]
      ? o.kernelId
      : 'stencil3d';
    const spec = SCI_COMP_KERNELS[kKey];
    const gridN = safeInt(o.gridN, 128, 16, 1024);
    const precision = resolvePrecision(o.precision || 'fp64');
    const bpe = PRECISION_BYTES[precision];

    const stats = spec.compute(gridN, bpe);
    const intensity = stats.flops / Math.max(1, stats.bytes);

    function evalDevice(hwKey) {
      const hw = resolveHw(hwKey, 'h100');
      const rf = evaluateRoofline({ hwKey: hw.id, precision: precision, arithmeticIntensity: intensity });
      const irrPenalty = clamp(1 - hw.irregularitySensitivity * spec.irregularity, 0.12, 1);
      const emuPenalty = (precision === 'fp64' && !hw.nativePrecisions.fp64) ? hw.fp64EmulationFactor : 1.0;
      const effectiveTflops = rf.attainedTflops * irrPenalty * emuPenalty;
      const computeUtil = clamp(effectiveTflops / rf.peakTflops, 0, 1);
      const hbmUtil = clamp(effectiveTflops / Math.max(1e-12, rf.memoryBoundTflops), 0, 1);
      return {
        hwKey: hw.id,
        name: hw.name,
        shortName: hw.shortName,
        peakTflops: rf.peakTflops,
        ridgePoint: rf.ridgePoint,
        regime: rf.regime,
        nativePrecision: rf.nativePrecision,
        rooflineTflops: rf.attainedTflops,
        effectiveTflops: effectiveTflops,
        computeUtilization: computeUtil,
        hbmUtilization: hbmUtil,
        irregularityFactor: irrPenalty,
        emulationFactor: emuPenalty
      };
    }

    const h100 = evalDevice('h100');
    const tpuV5p = evalDevice('tpu_v5p');

    const maxTflops = Math.max(h100.effectiveTflops, tpuV5p.effectiveTflops, 1e-9);
    const h100Suitability = clamp(Math.round((h100.effectiveTflops / maxTflops) * 100), 5, 100);
    const tpuSuitability = clamp(Math.round((tpuV5p.effectiveTflops / maxTflops) * 100), 5, 100);
    const ratio = h100.effectiveTflops / Math.max(1e-9, tpuV5p.effectiveTflops);
    const recommended = ratio > 1.25 ? 'GPU (H100)' : (ratio < 0.8 ? 'TPU (v5p)' : 'Balanced');

    return {
      kernelId: kKey,
      kernelLabel: spec.label,
      gridN: gridN,
      precision: precision,
      bytesPerElem: bpe,
      flops: stats.flops,
      bytesMoved: stats.bytes,
      arithmeticIntensity: intensity,
      irregularity: spec.irregularity,
      h100: h100,
      tpuV5p: tpuV5p,
      h100Suitability: h100Suitability,
      tpuSuitability: tpuSuitability,
      speedupH100OverTpu: ratio,
      recommended: recommended,
      fp64EmulationWarning: precision === 'fp64' && !tpuV5p.nativePrecision
    };
  }

  /* =========================================================================
   * 11. Interconnect Topologies: Ring, 2D Torus, 3D Torus, Fat-Tree
   * ========================================================================= */

  function runBfsShortestPath(numTotalNodes, adj, src, dst) {
    if (src === dst) return [src];
    const visited = new Array(numTotalNodes).fill(false);
    const parent = new Array(numTotalNodes).fill(-1);
    const queue = [src];
    visited[src] = true;
    let head = 0;

    while (head < queue.length) {
      const u = queue[head++];
      const neighbors = adj[u];
      for (let i = 0; i < neighbors.length; i++) {
        const v = neighbors[i];
        if (!visited[v]) {
          visited[v] = true;
          parent[v] = u;
          if (v === dst) {
            const path = [];
            let cur = dst;
            while (cur !== -1) {
              path.push(cur);
              cur = parent[cur];
            }
            path.reverse();
            return path;
          }
          queue.push(v);
        }
      }
    }
    return [src];
  }

  function evaluateTopology(opts) {
    const o = opts || {};
    const validTopos = { ring: true, torus2d: true, torus3d: true, fattree: true };
    const topoId = (typeof o.topoId === 'string' && validTopos[o.topoId.toLowerCase()])
      ? o.topoId.toLowerCase()
      : 'torus2d';
    const reqChips = safeInt(o.numChips, 16, 4, 64);

    const nodes = [];
    const edges = [];
    const edgeSeen = new Set();
    let actualChips = reqChips;
    let dims = [reqChips];
    let diameter = 1;
    let degree = 2;
    let bisectionLinks = 2;
    let bisectionScaling = 'O(1)';

    function addEdge(u, v, isWrap) {
      if (u === v) return;
      const a = Math.min(u, v);
      const b = Math.max(u, v);
      const key = a + ':' + b;
      if (edgeSeen.has(key)) return;
      edgeSeen.add(key);
      edges.push({ u: u, v: v, isWrap: Boolean(isWrap) });
    }

    if (topoId === 'ring') {
      actualChips = clamp(reqChips, 4, 32);
      dims = [actualChips];
      for (let i = 0; i < actualChips; i++) {
        const ang = (2 * Math.PI * i) / actualChips - Math.PI * 0.5;
        nodes.push({
          id: i,
          label: 'C' + i,
          x: 0.5 + 0.37 * Math.cos(ang),
          y: 0.5 + 0.37 * Math.sin(ang),
          isSwitch: false
        });
      }
      for (let i = 0; i < actualChips; i++) {
        addEdge(i, (i + 1) % actualChips, false);
      }
      degree = 2;
      diameter = Math.floor(actualChips / 2);
      bisectionLinks = 2;
      bisectionScaling = 'O(1)';
    } else if (topoId === 'torus2d') {
      const rows = Math.max(2, Math.floor(Math.sqrt(reqChips)));
      const cols = Math.max(2, Math.min(8, Math.round(reqChips / rows)));
      actualChips = rows * cols;
      dims = [rows, cols];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const id = r * cols + c;
          nodes.push({
            id: id,
            label: 'C' + id,
            row: r,
            col: c,
            x: cols > 1 ? 0.14 + (0.72 * c) / (cols - 1) : 0.5,
            y: rows > 1 ? 0.16 + (0.68 * r) / (rows - 1) : 0.5,
            isSwitch: false
          });
        }
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const u = r * cols + c;
          const vRight = r * cols + ((c + 1) % cols);
          const vDown = ((r + 1) % rows) * cols + c;
          addEdge(u, vRight, c === cols - 1);
          addEdge(u, vDown, r === rows - 1);
        }
      }
      degree = (rows > 2 ? 2 : 1) + (cols > 2 ? 2 : 1);
      diameter = Math.floor(rows / 2) + Math.floor(cols / 2);
      bisectionLinks = 2 * Math.min(rows, cols);
      bisectionScaling = 'O(N^(1/2))';
    } else if (topoId === 'torus3d') {
      let dx = 2;
      let dy = 2;
      let dz = 2;
      if (reqChips >= 56) {
        dx = 4; dy = 4; dz = 4;
      } else if (reqChips >= 40) {
        dx = 4; dy = 4; dz = 3;
      } else if (reqChips >= 24) {
        dx = 3; dy = 3; dz = 3;
      } else if (reqChips >= 12) {
        dx = 4; dy = 2; dz = 2;
      }
      actualChips = dx * dy * dz;
      dims = [dx, dy, dz];

      const rawCoords = [];
      let minPx = Infinity;
      let maxPx = -Infinity;
      let minPy = Infinity;
      let maxPy = -Infinity;

      for (let z = 0; z < dz; z++) {
        for (let y = 0; y < dy; y++) {
          for (let x = 0; x < dx; x++) {
            const px = x + 0.48 * z;
            const py = y - 0.36 * z;
            rawCoords.push({ x: x, y: y, z: z, px: px, py: py });
            if (px < minPx) minPx = px;
            if (px > maxPx) maxPx = px;
            if (py < minPy) minPy = py;
            if (py > maxPy) maxPy = py;
          }
        }
      }

      const spanX = Math.max(1e-6, maxPx - minPx);
      const spanY = Math.max(1e-6, maxPy - minPy);
      for (let i = 0; i < rawCoords.length; i++) {
        const rc = rawCoords[i];
        nodes.push({
          id: i,
          label: 'C' + i,
          gridX: rc.x,
          gridY: rc.y,
          gridZ: rc.z,
          x: 0.14 + 0.72 * ((rc.px - minPx) / spanX),
          y: 0.16 + 0.68 * ((rc.py - minPy) / spanY),
          isSwitch: false
        });
      }

      function idx3(x, y, z) {
        return z * (dx * dy) + y * dx + x;
      }

      for (let z = 0; z < dz; z++) {
        for (let y = 0; y < dy; y++) {
          for (let x = 0; x < dx; x++) {
            const u = idx3(x, y, z);
            addEdge(u, idx3((x + 1) % dx, y, z), x === dx - 1);
            addEdge(u, idx3(x, (y + 1) % dy, z), y === dy - 1);
            addEdge(u, idx3(x, y, (z + 1) % dz), z === dz - 1);
          }
        }
      }

      degree = (dx > 2 ? 2 : 1) + (dy > 2 ? 2 : 1) + (dz > 2 ? 2 : 1);
      diameter = Math.floor(dx / 2) + Math.floor(dy / 2) + Math.floor(dz / 2);
      bisectionLinks = 2 * (actualChips / Math.max(dx, dy, dz));
      bisectionScaling = 'O(N^(2/3))';
    } else {
      // Non-blocking Folded-Clos Fat-Tree (leaf switches + spine switches)
      actualChips = clamp(reqChips, 4, 32);
      const groupSize = actualChips <= 8 ? 2 : 4;
      const numLeafSw = Math.max(2, Math.ceil(actualChips / groupSize));
      const numSpineSw = Math.max(1, Math.min(4, Math.ceil(numLeafSw / 2)));
      dims = [actualChips, numLeafSw, numSpineSw];

      for (let i = 0; i < actualChips; i++) {
        nodes.push({
          id: i,
          label: 'C' + i,
          tier: 0,
          x: actualChips > 1 ? 0.08 + (0.84 * i) / (actualChips - 1) : 0.5,
          y: 0.84,
          isSwitch: false
        });
      }
      for (let l = 0; l < numLeafSw; l++) {
        const id = actualChips + l;
        nodes.push({
          id: id,
          label: 'L' + l,
          tier: 1,
          x: numLeafSw > 1 ? 0.16 + (0.68 * l) / (numLeafSw - 1) : 0.5,
          y: 0.50,
          isSwitch: true
        });
      }
      for (let s = 0; s < numSpineSw; s++) {
        const id = actualChips + numLeafSw + s;
        nodes.push({
          id: id,
          label: 'S' + s,
          tier: 2,
          x: numSpineSw > 1 ? 0.24 + (0.52 * s) / (numSpineSw - 1) : 0.5,
          y: 0.16,
          isSwitch: true
        });
      }

      for (let i = 0; i < actualChips; i++) {
        const leafId = actualChips + Math.min(numLeafSw - 1, Math.floor(i / groupSize));
        addEdge(i, leafId, false);
      }
      for (let l = 0; l < numLeafSw; l++) {
        const leafId = actualChips + l;
        for (let s = 0; s < numSpineSw; s++) {
          const spineId = actualChips + numLeafSw + s;
          addEdge(leafId, spineId, false);
        }
      }

      degree = 1;
      diameter = numLeafSw > 1 ? 4 : 2;
      bisectionLinks = actualChips / 2;
      bisectionScaling = 'O(N) Full Bisection';
    }

    const totalNodes = nodes.length;
    const adj = Array.from({ length: totalNodes }, function () { return []; });
    for (let i = 0; i < edges.length; i++) {
      adj[edges[i].u].push(edges[i].v);
      adj[edges[i].v].push(edges[i].u);
    }

    const src = safeInt(o.srcNode, 0, 0, actualChips - 1);
    const dst = safeInt(o.dstNode, Math.min(actualChips - 1, Math.floor(actualChips / 2)), 0, actualChips - 1);
    const shortestPath = runBfsShortestPath(totalNodes, adj, src, dst);
    const hopCount = Math.max(0, shortestPath.length - 1);
    const pathEdges = [];
    for (let i = 0; i < shortestPath.length - 1; i++) {
      pathEdges.push({ u: shortestPath[i], v: shortestPath[i + 1] });
    }

    // Normalized bisection bandwidth relative to full-bisection (actualChips / 2)
    const normalizedBisection = clamp(bisectionLinks / Math.max(1, actualChips / 2), 0, 1);

    return {
      topoId: topoId,
      numChips: actualChips,
      totalNodes: totalNodes,
      dims: dims,
      nodes: nodes,
      edges: edges,
      srcNode: src,
      dstNode: dst,
      shortestPath: shortestPath,
      pathEdges: pathEdges,
      hopCount: hopCount,
      diameter: diameter,
      degree: degree,
      bisectionLinks: bisectionLinks,
      normalizedBisection: normalizedBisection,
      bisectionScaling: bisectionScaling
    };
  }

  /* =========================================================================
   * 12. Collective Communication Alpha-Beta Performance Model
   *     Unit identity: S [MB] / BW [GB/s] = time [ms]
   * ========================================================================= */

  function collectiveTerms(algoId, opId, P) {
    const log2P = Math.ceil(Math.log2(P));
    const d3 = Math.cbrt(P);
    const frac = (P - 1) / P;

    if (opId === 'allreduce') {
      if (algoId === 'ring') {
        return { steps: 2 * (P - 1), bwFactor: 2 * frac };
      }
      if (algoId === 'tree') {
        return { steps: 2 * log2P, bwFactor: 2 * log2P };
      }
      // 3D Torus decomposed ring across 3 axes
      return { steps: Math.min(2 * (P - 1), 6 * Math.max(1, d3 - 1)), bwFactor: 2 * frac };
    }

    if (opId === 'reducescatter' || opId === 'allgather') {
      if (algoId === 'ring') {
        return { steps: P - 1, bwFactor: frac };
      }
      if (algoId === 'tree') {
        return { steps: log2P, bwFactor: log2P };
      }
      return { steps: Math.min(P - 1, 3 * Math.max(1, d3 - 1)), bwFactor: frac };
    }

    // 'alltoall'
    if (algoId === 'ring') {
      return { steps: P - 1, bwFactor: frac * Math.max(1, P / 4) };
    }
    if (algoId === 'tree') {
      return { steps: log2P, bwFactor: 0.5 * log2P };
    }
    return { steps: Math.min(P - 1, 3 * Math.max(1, d3 - 1)), bwFactor: frac * Math.max(1, d3 / 4) };
  }

  function evaluateCollective(opts) {
    const o = opts || {};
    const validAlgos = { ring: true, tree: true, torus3d: true };
    const validOps = { allreduce: true, reducescatter: true, allgather: true, alltoall: true };

    const algoId = (typeof o.algoId === 'string' && validAlgos[o.algoId.toLowerCase()])
      ? o.algoId.toLowerCase()
      : 'ring';
    const opId = (typeof o.opId === 'string' && validOps[o.opId.toLowerCase()])
      ? o.opId.toLowerCase()
      : 'allreduce';

    const P = safeInt(o.numChips, 16, 2, 4096);
    const msgMB = safePos(o.msgMB, 64, 0.001, 16384);
    const alphaUs = safePos(o.alphaUs, 5, 0.1, 500);
    const bwGBps = safePos(o.bwGBps, 400, 1, 3600);

    const alphaMs = alphaUs / 1000;
    const betaTimeMs = msgMB / bwGBps;

    const terms = collectiveTerms(algoId, opId, P);
    const latencyMs = terms.steps * alphaMs;
    const bandwidthMs = terms.bwFactor * betaTimeMs;
    const totalTimeMs = latencyMs + bandwidthMs;
    const latencySharePct = totalTimeMs > 0 ? (latencyMs / totalTimeMs) * 100 : 0;

    // NCCL standard algbw and busbw definitions
    const algbwGBps = msgMB / Math.max(1e-12, totalTimeMs);
    const busbwFactor = opId === 'allreduce' ? (2 * (P - 1)) / P : (P - 1) / P;
    const busbwGBps = algbwGBps * busbwFactor;

    // Exact Ring vs Tree crossover message size (MB)
    const ringT = collectiveTerms('ring', opId, P);
    const treeT = collectiveTerms('tree', opId, P);
    const dSteps = ringT.steps - treeT.steps;
    const dBw = treeT.bwFactor - ringT.bwFactor;
    const crossoverMB = (dSteps > 0 && dBw > 1e-9)
      ? bwGBps * alphaMs * (dSteps / dBw)
      : null;

    return {
      algoId: algoId,
      opId: opId,
      numChips: P,
      msgMB: msgMB,
      alphaUs: alphaUs,
      bwGBps: bwGBps,
      steps: terms.steps,
      bwFactor: terms.bwFactor,
      latencyMs: latencyMs,
      bandwidthMs: bandwidthMs,
      totalTimeMs: totalTimeMs,
      latencySharePct: latencySharePct,
      bandwidthSharePct: 100 - latencySharePct,
      algbwGBps: algbwGBps,
      busbwGBps: busbwGBps,
      busbwEfficiency: clamp(busbwGBps / bwGBps, 0, 1),
      crossoverMB: crossoverMB
    };
  }

  /* =========================================================================
   * 13. 3D Parallelism (DP + TP + PP + ZeRO) & Exact 1F1B / GPipe Schedules
   * ========================================================================= */

  function build1F1BSchedule(visPP, visM, tF, tB) {
    const events = [];
    const stageQueue = new Array(visPP);
    for (let s = 0; s < visPP; s++) {
      const q = [];
      const warmup = Math.min(visM, visPP - s);
      let nextF = 0;
      let nextB = 0;
      for (let i = 0; i < warmup; i++) {
        q.push({ type: 'F', mb: nextF++ });
      }
      while (nextF < visM) {
        q.push({ type: 'B', mb: nextB++ });
        q.push({ type: 'F', mb: nextF++ });
      }
      while (nextB < visM) {
        q.push({ type: 'B', mb: nextB++ });
      }
      stageQueue[s] = q;
    }

    const qIdx = new Array(visPP).fill(0);
    const stageFree = new Array(visPP).fill(0);
    const fEnd = Array.from({ length: visPP }, function () { return new Array(visM).fill(-1); });
    const bEnd = Array.from({ length: visPP }, function () { return new Array(visM).fill(-1); });

    const totalOps = visPP * visM * 2;
    let scheduled = 0;
    const maxIter = totalOps * 4;

    for (let iter = 0; iter < maxIter && scheduled < totalOps; iter++) {
      let progressed = false;
      for (let s = 0; s < visPP; s++) {
        if (qIdx[s] >= stageQueue[s].length) continue;
        const op = stageQueue[s][qIdx[s]];
        if (op.type === 'F') {
          if (s === 0 || fEnd[s - 1][op.mb] >= 0) {
            const dep = s === 0 ? 0 : fEnd[s - 1][op.mb];
            const start = Math.max(stageFree[s], dep);
            const end = start + tF;
            fEnd[s][op.mb] = end;
            stageFree[s] = end;
            events.push({ stage: s, type: 'F', microbatch: op.mb, start: start, end: end });
            qIdx[s] += 1;
            scheduled += 1;
            progressed = true;
          }
        } else {
          const hasFwd = fEnd[s][op.mb] >= 0;
          const hasNextStageBwd = s === visPP - 1 || bEnd[s + 1][op.mb] >= 0;
          if (hasFwd && hasNextStageBwd) {
            const depB = s === visPP - 1 ? 0 : bEnd[s + 1][op.mb];
            const start = Math.max(stageFree[s], fEnd[s][op.mb], depB);
            const end = start + tB;
            bEnd[s][op.mb] = end;
            stageFree[s] = end;
            events.push({ stage: s, type: 'B', microbatch: op.mb, start: start, end: end });
            qIdx[s] += 1;
            scheduled += 1;
            progressed = true;
          }
        }
      }
      if (!progressed) break;
    }

    let makespan = 0;
    for (let s = 0; s < visPP; s++) {
      if (stageFree[s] > makespan) makespan = stageFree[s];
    }

    return {
      stages: visPP,
      microbatches: visM,
      makespan: makespan,
      events: events
    };
  }

  function buildGPipeSchedule(visPP, visM, tF, tB) {
    const events = [];
    const fEnd = Array.from({ length: visPP }, function () { return new Array(visM).fill(0); });
    const stageFree = new Array(visPP).fill(0);

    for (let m = 0; m < visM; m++) {
      for (let s = 0; s < visPP; s++) {
        const dep = s === 0 ? 0 : fEnd[s - 1][m];
        const start = Math.max(stageFree[s], dep);
        const end = start + tF;
        fEnd[s][m] = end;
        stageFree[s] = end;
        events.push({ stage: s, type: 'F', microbatch: m, start: start, end: end });
      }
    }

    const bEnd = Array.from({ length: visPP }, function () { return new Array(visM).fill(0); });
    for (let m = visM - 1; m >= 0; m--) {
      for (let s = visPP - 1; s >= 0; s--) {
        const depB = s === visPP - 1 ? 0 : bEnd[s + 1][m];
        const start = Math.max(stageFree[s], fEnd[s][m], depB);
        const end = start + tB;
        bEnd[s][m] = end;
        stageFree[s] = end;
        events.push({ stage: s, type: 'B', microbatch: m, start: start, end: end });
      }
    }

    let makespan = 0;
    for (let s = 0; s < visPP; s++) {
      if (stageFree[s] > makespan) makespan = stageFree[s];
    }

    return {
      stages: visPP,
      microbatches: visM,
      makespan: makespan,
      events: events
    };
  }

  function evaluate3DParallelism(opts) {
    const o = opts || {};
    const paramsB = safePos(o.paramsB, 70, 0.5, 2000);
    const dp = safeInt(o.dp, 4, 1, 1024);
    const tp = safeInt(o.tp, 8, 1, 64);
    const pp = safeInt(o.pp, 4, 1, 64);
    const microbatches = safeInt(o.microbatches, 16, 1, 256);
    const zeroStage = safeInt(o.zeroStage, 1, 0, 3);
    const hbmGB = safePos(o.hbmGB, 80, 16, 512);

    const totalChips = dp * tp * pp;
    const modelShard = tp * pp;

    // Mixed-precision AdamW memory (GB): 2B weights + 2B grads + 12B FP32 optimizer states
    const weightsGB = (2 * paramsB) / (modelShard * (zeroStage >= 3 ? dp : 1));
    const gradientsGB = (2 * paramsB) / (modelShard * (zeroStage >= 2 ? dp : 1));
    const optimizerGB = (12 * paramsB) / (modelShard * (zeroStage >= 1 ? dp : 1));

    // Activation memory per stage with selective recomputation
    const actPerMicrobatchGB = (0.9 * paramsB) / modelShard;
    const inFlight1F1B = Math.min(pp, microbatches);
    const inFlightGPipe = microbatches;
    const activations1F1BGB = actPerMicrobatchGB * inFlight1F1B;
    const activationsGPipeGB = actPerMicrobatchGB * inFlightGPipe;
    const activationsGB = activations1F1BGB;

    const totalMemoryGB = weightsGB + gradientsGB + optimizerGB + activationsGB;
    const totalMemoryGPipeGB = weightsGB + gradientsGB + optimizerGB + activationsGPipeGB;
    const oom = totalMemoryGB > hbmGB;
    const oomGPipe = totalMemoryGPipeGB > hbmGB;

    // Exact GPipe / non-interleaved 1F1B bubble fraction
    const bubbleFraction = pp <= 1 ? 0 : (pp - 1) / (microbatches + pp - 1);
    const pipelineEfficiency = 1 - bubbleFraction;

    // Communication efficiency penalties for TP (intra-node vs cross-node) & DP/ZeRO
    const tpEfficiency = 1 / (1 + 0.025 * Math.max(0, tp - 1) + (tp > 8 ? 0.18 : 0));
    const dpEfficiency = 1 / (1 + 0.012 * Math.log2(dp) * (1 + 0.35 * zeroStage));
    const mfu = oom ? 0 : clamp(0.58 * pipelineEfficiency * tpEfficiency * dpEfficiency, 0.02, 0.72);

    const visPP = Math.min(pp, 8);
    const visM = Math.min(microbatches, 16);
    const schedule1F1B = build1F1BSchedule(visPP, visM, 1, 2);
    const scheduleGPipe = buildGPipeSchedule(visPP, visM, 1, 2);

    return {
      paramsB: paramsB,
      dp: dp,
      tp: tp,
      pp: pp,
      totalChips: totalChips,
      microbatches: microbatches,
      zeroStage: zeroStage,
      hbmGB: hbmGB,
      memoryGB: {
        weights: weightsGB,
        gradients: gradientsGB,
        optimizer: optimizerGB,
        activations: activationsGB,
        activationsGPipe: activationsGPipeGB,
        total: totalMemoryGB,
        totalGPipe: totalMemoryGPipeGB
      },
      weightsGB: weightsGB,
      gradientsGB: gradientsGB,
      optimizerGB: optimizerGB,
      activationsGB: activationsGB,
      totalMemoryGB: totalMemoryGB,
      memoryUtilizationPct: (totalMemoryGB / hbmGB) * 100,
      oom: oom,
      oomGPipe: oomGPipe,
      bubbleFraction: bubbleFraction,
      bubblePct: bubbleFraction * 100,
      pipelineEfficiency: pipelineEfficiency,
      tpEfficiency: tpEfficiency,
      dpEfficiency: dpEfficiency,
      mfu: mfu,
      mfuPct: mfu * 100,
      schedule1F1B: schedule1F1B,
      scheduleGPipe: scheduleGPipe
    };
  }

  /* =========================================================================
   * 14. Compiler Kernel Fusion Model (Eager vs XLA / Triton Fused Graph)
   * ========================================================================= */

  function evaluateCompilerFusion(opts) {
    const o = opts || {};
    const opChainLen = safeInt(o.opChainLen, 5, 1, 16);
    const elemCountM = safePos(o.elemCountM, 16, 0.1, 1024);
    const launchUs = safePos(o.launchUs, 8, 1, 100);
    const hbmTBps = safePos(o.hbmTBps, 3.35, 0.2, 16);
    const bytesPerElem = safePos(o.bytesPerElem, 2, 1, 8);
    const fused = Boolean(o.fused);

    const arrayBytes = elemCountM * 1e6 * bytesPerElem;
    // (elemCountM * 1e6 * bytesPerElem) / (hbmTBps * 1e12) * 1e6 us = (elemCountM * bytesPerElem) / hbmTBps
    const oneTransferUs = (elemCountM * bytesPerElem) / hbmTBps;
    const perOpComputeUs = (elemCountM * 2) / 60000;

    const eagerLaunches = opChainLen;
    const eagerHbmTransfers = 2 * opChainLen;
    const eagerLaunchUs = eagerLaunches * launchUs;
    const eagerHbmUs = eagerHbmTransfers * oneTransferUs;
    const eagerComputeUs = opChainLen * perOpComputeUs;
    const eagerTotalUs = eagerLaunchUs + eagerHbmUs + eagerComputeUs;

    const fusedLaunches = 1;
    const fusedHbmTransfers = 2;
    const fusedLaunchUs = launchUs;
    const fusedHbmUs = fusedHbmTransfers * oneTransferUs;
    const fusedComputeUs = eagerComputeUs;
    const fusedTotalUs = fusedLaunchUs + fusedHbmUs + fusedComputeUs;

    const speedup = eagerTotalUs / Math.max(1e-9, fusedTotalUs);
    const hbmReductionFactor = eagerHbmTransfers / fusedHbmTransfers;

    const eagerStages = [];
    let cursor = 0;
    for (let i = 0; i < opChainLen; i++) {
      eagerStages.push({ opIndex: i, phase: 'launch', startUs: cursor, durUs: launchUs });
      cursor += launchUs;
      eagerStages.push({ opIndex: i, phase: 'hbm_read', startUs: cursor, durUs: oneTransferUs });
      cursor += oneTransferUs;
      eagerStages.push({ opIndex: i, phase: 'compute', startUs: cursor, durUs: perOpComputeUs });
      cursor += perOpComputeUs;
      eagerStages.push({ opIndex: i, phase: 'hbm_write', startUs: cursor, durUs: oneTransferUs });
      cursor += oneTransferUs;
    }

    const fusedStages = [
      { opIndex: 0, phase: 'launch', startUs: 0, durUs: launchUs },
      { opIndex: 0, phase: 'hbm_read', startUs: launchUs, durUs: oneTransferUs },
      { opIndex: 0, phase: 'compute', startUs: launchUs + oneTransferUs, durUs: fusedComputeUs },
      { opIndex: 0, phase: 'hbm_write', startUs: launchUs + oneTransferUs + fusedComputeUs, durUs: oneTransferUs }
    ];

    return {
      opChainLen: opChainLen,
      elemCountM: elemCountM,
      bytesPerElem: bytesPerElem,
      launchUs: launchUs,
      hbmTBps: hbmTBps,
      fused: fused,
      arrayMB: arrayBytes / 1e6,
      eager: {
        launches: eagerLaunches,
        hbmTransfers: eagerHbmTransfers,
        hbmMB: (eagerHbmTransfers * arrayBytes) / 1e6,
        launchUs: eagerLaunchUs,
        hbmUs: eagerHbmUs,
        computeUs: eagerComputeUs,
        totalUs: eagerTotalUs,
        stages: eagerStages
      },
      fusedResult: {
        launches: fusedLaunches,
        hbmTransfers: fusedHbmTransfers,
        hbmMB: (fusedHbmTransfers * arrayBytes) / 1e6,
        launchUs: fusedLaunchUs,
        hbmUs: fusedHbmUs,
        computeUs: fusedComputeUs,
        totalUs: fusedTotalUs,
        stages: fusedStages
      },
      activeTotalUs: fused ? fusedTotalUs : eagerTotalUs,
      speedup: speedup,
      hbmReductionFactor: hbmReductionFactor
    };
  }

  /* =========================================================================
   * 15. Workload Architecture Advisor (5 Real Workloads)
   * ========================================================================= */

  const BOTTLENECK_AXES = [
    { key: 'compute', label: 'Dense Compute' },
    { key: 'hbm', label: 'HBM Bandwidth' },
    { key: 'interconnect', label: 'Interconnect Scale' },
    { key: 'precision', label: 'FP64 Precision' },
    { key: 'irregularity', label: 'Irregular / Sparse' }
  ];

  const WORKLOAD_PROFILES = {
    fp64_pde: {
      id: 'fp64_pde',
      label: 'FP64 PDE / FEM / CFD Solver',
      shortLabel: 'FP64 PDE',
      bottlenecks: {
        compute: 65,
        hbm: 90,
        interconnect: 55,
        precision: 100,
        irregularity: 70
      },
      gpuScore: 95,
      tpuScore: 22,
      recommended: 'GPU',
      primaryHardware: 'H100 / A100 SXM',
      summary: 'Native IEEE FP64 ALUs and hardware caches for sparse indirect gathers dominate PDE solvers.',
      whyGpu: 'Native 67 TFLOP/s FP64 Tensor/CUDA cores, 3.35 TB/s HBM3, dynamic warp scheduling for unstructured meshes.',
      whyTpu: 'No native FP64 hardware (emulated on VPU), and static VLIW MXU pipelines stall on CSR indirect indexing.',
      keyMetrics: { precision: 'FP64', arithmeticIntensity: '0.2 - 1.5 FLOP/B', regime: 'HBM & FP64 Bound' }
    },
    llm_pretrain: {
      id: 'llm_pretrain',
      label: 'Frontier LLM Pre-training',
      shortLabel: 'LLM Pretrain',
      bottlenecks: {
        compute: 95,
        hbm: 70,
        interconnect: 95,
        precision: 40,
        irregularity: 10
      },
      gpuScore: 90,
      tpuScore: 94,
      recommended: 'TPU Pod / GPU Cluster',
      primaryHardware: 'TPU v5p Pod / H100-B200',
      summary: 'Large regular BF16/FP8 matmuls saturate systolic MXUs and scale cleanly across 3D Torus ICI pods.',
      whyGpu: 'High per-chip FP8/BF16 Tensor Core peak and flexible PyTorch/CUDA ecosystem with NVLink domains.',
      whyTpu: 'Optical 3D Torus ICI scales to thousands of chips with high MFU and strong performance per watt.',
      keyMetrics: { precision: 'BF16 / FP8', arithmeticIntensity: '200 - 1000+ FLOP/B', regime: 'Compute & ICI Bound' }
    },
    llm_decode: {
      id: 'llm_decode',
      label: 'Low-Latency LLM Token Decode',
      shortLabel: 'LLM Decode',
      bottlenecks: {
        compute: 25,
        hbm: 100,
        interconnect: 60,
        precision: 30,
        irregularity: 35
      },
      gpuScore: 92,
      tpuScore: 80,
      recommended: 'GPU (B200 / H100)',
      primaryHardware: 'B200 192GB / H100 / TPU v5e',
      summary: 'Autoregressive decode streams full weights and KV cache per token, making HBM bandwidth decisive.',
      whyGpu: 'B200 delivers 8.0 TB/s HBM3e and 192 GB capacity plus paged KV attention with FP8/FP4 weights.',
      whyTpu: 'TPU v5e offers strong cost-per-token at steady high-batch serving with XLA static compilation.',
      keyMetrics: { precision: 'FP8 / INT4', arithmeticIntensity: '1 - 16 FLOP/B', regime: 'HBM Bandwidth Bound' }
    },
    moe_sparse: {
      id: 'moe_sparse',
      label: 'Dynamic MoE / Sparse Graph ML',
      shortLabel: 'MoE / Sparse',
      bottlenecks: {
        compute: 60,
        hbm: 75,
        interconnect: 95,
        precision: 35,
        irregularity: 90
      },
      gpuScore: 91,
      tpuScore: 68,
      recommended: 'GPU',
      primaryHardware: 'B200 NVL72 / H100 NVLink',
      summary: 'Dynamic token-to-expert routing requires ragged GEMMs and heavy All-to-All over non-blocking fabrics.',
      whyGpu: 'Dynamic SIMT kernels handle variable token counts without static padding, and NVSwitch provides full bisection All-to-All.',
      whyTpu: 'Static XLA shapes force fixed capacity-factor padding and token dropping when expert loads skew.',
      keyMetrics: { precision: 'BF16 / FP8', arithmeticIntensity: '30 - 250 FLOP/B', regime: 'All-to-All & Irregularity' }
    },
    ml_surrogate: {
      id: 'ml_surrogate',
      label: 'Physics ML Surrogate (FNO / Operator)',
      shortLabel: 'ML Surrogate',
      bottlenecks: {
        compute: 80,
        hbm: 75,
        interconnect: 45,
        precision: 50,
        irregularity: 20
      },
      gpuScore: 88,
      tpuScore: 86,
      recommended: 'Balanced (GPU / TPU)',
      primaryHardware: 'H100 / TPU v5p',
      summary: 'Regular 3D FFTs plus dense spectral mode contractions map cleanly to BF16/FP32 matrix accelerators.',
      whyGpu: 'Strong cuFFT library and direct online coupling with native FP64 PDE solvers on the same node.',
      whyTpu: 'Large on-chip VMEM SRAM and XLA fusion accelerate pure BF16/FP32 operator training at scale.',
      keyMetrics: { precision: 'FP32 / BF16', arithmeticIntensity: '20 - 120 FLOP/B', regime: 'Mixed HBM & Compute' }
    }
  };

  function adviseWorkload(opts) {
    const o = opts || {};
    const id = typeof o.workloadId === 'string' && WORKLOAD_PROFILES[o.workloadId]
      ? o.workloadId
      : 'llm_pretrain';
    const profile = WORKLOAD_PROFILES[id];
    const scoreDelta = profile.gpuScore - profile.tpuScore;

    return {
      workloadId: profile.id,
      label: profile.label,
      shortLabel: profile.shortLabel,
      axes: BOTTLENECK_AXES.slice(),
      bottlenecks: Object.assign({}, profile.bottlenecks),
      gpuScore: profile.gpuScore,
      tpuScore: profile.tpuScore,
      scoreDelta: scoreDelta,
      recommended: profile.recommended,
      primaryHardware: profile.primaryHardware,
      summary: profile.summary,
      whyGpu: profile.whyGpu,
      whyTpu: profile.whyTpu,
      keyMetrics: Object.assign({}, profile.keyMetrics)
    };
  }

  /* =========================================================================
   * 16. CPU Fundamentals: Power Wall, 5-Stage Pipeline, Cache AMAT & Amdahl
   * ========================================================================= */

  function evaluateCpuPowerWall(opts) {
    const o = opts || {};
    const freqGHz = safePos(o.freqGHz, 3.0, 1.0, 6.0);
    const numCores = safeInt(o.numCores, 1, 1, 128);
    const thermalLimitW = safePos(o.thermalLimitW, 160, 50, 500);
    const baseFreqGHz = 2.0;
    const baseCoreW = 9.0;

    function corePowerW(f) {
      if (f <= baseFreqGHz) {
        return baseCoreW * Math.pow(f / baseFreqGHz, 1.4);
      }
      return baseCoreW * Math.pow(f / baseFreqGHz, 3.2);
    }

    const perCorePowerW = corePowerW(freqGHz);
    const totalPowerW = numCores * perCorePowerW;
    const relativePower = totalPowerW / baseCoreW;
    const singleThreadThroughput = freqGHz / baseFreqGHz;
    const multiCoreThroughput = numCores * singleThreadThroughput;
    const thermalLimitExceeded = totalPowerW > thermalLimitW;
    const efficiencyPerWatt = multiCoreThroughput / Math.max(0.01, totalPowerW);

    const powerRatioAtLimit = thermalLimitW / Math.max(1e-6, numCores * baseCoreW);
    const maxSafeFreqGHz = powerRatioAtLimit >= 1
      ? baseFreqGHz * Math.pow(powerRatioAtLimit, 1 / 3.2)
      : baseFreqGHz * Math.pow(powerRatioAtLimit, 1 / 1.4);

    return {
      freqGHz: freqGHz,
      numCores: numCores,
      thermalLimitW: thermalLimitW,
      perCorePowerW: perCorePowerW,
      totalPowerW: totalPowerW,
      relativePower: relativePower,
      singleThreadThroughput: singleThreadThroughput,
      multiCoreThroughput: multiCoreThroughput,
      efficiencyPerWatt: efficiencyPerWatt,
      thermalLimitExceeded: thermalLimitExceeded,
      maxSafeFreqGHz: clamp(maxSafeFreqGHz, 0.5, 8.0),
      efficientParallelRef: {
        numCores: 16,
        freqGHz: 2.0,
        totalPowerW: 16 * baseCoreW,
        multiCoreThroughput: 16.0,
        thermalLimitExceeded: 16 * baseCoreW > thermalLimitW
      }
    };
  }

  function evaluateCpuPipeline(opts) {
    const o = opts || {};
    const mispredictPct = safePos(o.mispredictPct, 0, 0, 100);
    const stages = safeInt(o.stages, 5, 3, 8);
    const stageNamesAll = ['Fetch', 'Decode', 'Exec', 'Mem', 'Write', 'Commit', 'Retire', 'WB'];
    const stageLabels = stageNamesAll.slice(0, stages);

    const mispredictProb = mispredictPct / 100;
    const flushPenalty = Math.max(1, stages - 2);
    const cpi = 1 + mispredictProb * flushPenalty;
    const effectiveIpc = 1 / cpi;
    const wastedBubblePct = (1 - effectiveIpc) * 100;

    // 12-cycle timeline of 6 instructions
    const numCycles = 12;
    const numInstr = 6;
    const hasMispredict = mispredictPct > 0;

    const instructions = [];
    for (let i = 0; i < numInstr; i++) {
      instructions.push({
        id: i,
        label: 'I' + i,
        isBranch: hasMispredict && i === 1,
        isWrongPath: hasMispredict && (i === 2 || i === 3),
        cells: new Array(numCycles).fill(null)
      });
    }

    const conveyorByCycle = Array.from({ length: numCycles }, function (_, c) {
      return {
        cycle: c,
        slots: stageLabels.map(function (lbl) {
          return { stageLabel: lbl, instrLabel: '', status: 'idle' };
        })
      };
    });

    function place(instrIdx, cycle, stageIdx, status) {
      if (cycle < 0 || cycle >= numCycles || stageIdx < 0 || stageIdx >= stages) return;
      instructions[instrIdx].cells[cycle] = {
        stageIdx: stageIdx,
        stageLabel: stageLabels[stageIdx],
        status: status
      };
      conveyorByCycle[cycle].slots[stageIdx] = {
        stageLabel: stageLabels[stageIdx],
        instrLabel: status === 'bubble' ? 'Bubble' : (status === 'flushed' ? 'Flush' : instructions[instrIdx].label),
        status: status
      };
    }

    if (!hasMispredict) {
      for (let i = 0; i < numInstr; i++) {
        for (let s = 0; s < stages; s++) {
          place(i, i + s, s, 'ok');
        }
      }
    } else {
      // I0 and I1 (branch) flow normally; branch mispredict is caught at Exec (cycle 3)
      for (let s = 0; s < stages; s++) {
        place(0, s, s, 'ok');
        place(1, 1 + s, s, s === 2 ? 'branch' : 'ok');
      }
      // Wrong-path speculative instructions I2, I3 enter Fetch/Decode then get flushed on cycle 4
      place(2, 2, 0, 'speculative');
      place(2, 3, 1, 'speculative');
      place(2, 4, 2, 'flushed');
      place(2, 5, 3, 'bubble');
      place(2, 6, 4, 'bubble');

      place(3, 3, 0, 'speculative');
      place(3, 4, 1, 'flushed');
      place(3, 5, 2, 'bubble');
      place(3, 6, 3, 'bubble');
      place(3, 7, 4, 'bubble');

      // Corrected instructions I4, I5 restart Fetch after redirect (cycles 5 and 6)
      for (let s = 0; s < stages; s++) {
        place(4, 5 + s, s, 'ok');
        place(5, 6 + s, s, 'ok');
      }
      // Explicit bubble in Fetch on cycle 4 during branch target redirect
      conveyorByCycle[4].slots[0] = {
        stageLabel: stageLabels[0],
        instrLabel: 'Bubble',
        status: 'bubble'
      };
    }

    return {
      mispredictPct: mispredictPct,
      stages: stages,
      stageLabels: stageLabels,
      flushPenalty: flushPenalty,
      cpi: cpi,
      effectiveIpc: effectiveIpc,
      wastedBubblePct: wastedBubblePct,
      numCycles: numCycles,
      instructions: instructions,
      conveyorByCycle: conveyorByCycle
    };
  }

  function evaluateCpuCache(opts) {
    const o = opts || {};
    const hitRatePct = safePos(o.hitRatePct, 95, 0, 100);
    const l1Cycles = safePos(o.l1Cycles, 4, 1, 50);
    const ramCycles = safePos(o.ramCycles, 200, 10, 2000);

    const hitRate = hitRatePct / 100;
    const missRate = 1 - hitRate;
    const hitTimeCycles = l1Cycles;
    const missPenaltyCycles = missRate * ramCycles;
    const amatCycles = hitTimeCycles + missPenaltyCycles;
    const speedupVsRam = ramCycles / Math.max(1e-6, amatCycles);
    const hitSharePct = (hitTimeCycles / amatCycles) * 100;
    const missSharePct = (missPenaltyCycles / amatCycles) * 100;

    return {
      hitRatePct: hitRatePct,
      missRatePct: missRate * 100,
      l1Cycles: l1Cycles,
      ramCycles: ramCycles,
      hitTimeCycles: hitTimeCycles,
      missPenaltyCycles: missPenaltyCycles,
      amatCycles: amatCycles,
      speedupVsRam: speedupVsRam,
      hitSharePct: hitSharePct,
      missSharePct: missSharePct
    };
  }

  function evaluateAmdahl(opts) {
    const o = opts || {};
    const parallelPct = safePos(o.parallelPct, 90, 0, 99.9);
    const numCores = safeInt(o.numCores, 32, 1, 100000);

    const f = parallelPct / 100;
    const serialFrac = 1 - f;
    const totalTimeFrac = serialFrac + f / numCores;
    const speedup = 1 / totalTimeFrac;
    const maxSpeedup = serialFrac > 1e-9 ? 1 / serialFrac : Infinity;
    const efficiency = speedup / numCores;
    const serialSharePct = (serialFrac / totalTimeFrac) * 100;

    const sampleCores = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024];
    const curve = sampleCores.map(function (p) {
      const sp = 1 / (serialFrac + f / p);
      return { cores: p, speedup: sp, efficiency: sp / p };
    });

    return {
      parallelPct: parallelPct,
      parallelFrac: f,
      serialFrac: serialFrac,
      numCores: numCores,
      speedup: speedup,
      maxSpeedup: maxSpeedup,
      efficiency: efficiency,
      serialSharePct: serialSharePct,
      curve: curve
    };
  }

  /* =========================================================================
   * 17. Quantum Computing Models: Qubit, Gates, Entanglement, Noise, Speedup
   * ========================================================================= */

  function cleanZero(v) {
    return Math.abs(v) < 1e-12 ? 0 : v;
  }

  function evaluateQubitState(opts) {
    const o = opts || {};
    const thetaDeg = safePos(o.thetaDeg, 60, 0, 180);
    const phiDeg = safePos(o.phiDeg, 0, 0, 360);

    const theta = (thetaDeg * Math.PI) / 180;
    const phi = (phiDeg * Math.PI) / 180;

    const alpha = cleanZero(Math.cos(theta * 0.5));
    const sinHalf = Math.sin(theta * 0.5);
    const betaRe = cleanZero(sinHalf * Math.cos(phi));
    const betaIm = cleanZero(sinHalf * Math.sin(phi));

    const x = cleanZero(Math.sin(theta) * Math.cos(phi));
    const y = cleanZero(Math.sin(theta) * Math.sin(phi));
    const z = cleanZero(Math.cos(theta));

    const p0 = clamp(alpha * alpha, 0, 1);
    const p1 = clamp(1 - p0, 0, 1);

    return {
      thetaDeg: thetaDeg,
      phiDeg: phiDeg,
      alpha: alpha,
      betaRe: betaRe,
      betaIm: betaIm,
      x: x,
      y: y,
      z: z,
      p0: p0,
      p1: p1
    };
  }

  function applyQuantumGateSequence(gates) {
    const INV_SQRT2 = Math.SQRT1_2;
    const list = Array.isArray(gates) ? gates : [];

    let aRe = 1;
    let aIm = 0;
    let bRe = 0;
    let bIm = 0;

    const history = [
      {
        step: 0,
        gate: 'Start |0>',
        aRe: 1,
        aIm: 0,
        bRe: 0,
        bIm: 0,
        p0: 1,
        p1: 0
      }
    ];
    const applied = [];

    for (let i = 0; i < list.length; i++) {
      const g = String(list[i] || '').toUpperCase();
      let naRe = aRe;
      let naIm = aIm;
      let nbRe = bRe;
      let nbIm = bIm;

      if (g === 'H') {
        naRe = INV_SQRT2 * (aRe + bRe);
        naIm = INV_SQRT2 * (aIm + bIm);
        nbRe = INV_SQRT2 * (aRe - bRe);
        nbIm = INV_SQRT2 * (aIm - bIm);
      } else if (g === 'X') {
        naRe = bRe;
        naIm = bIm;
        nbRe = aRe;
        nbIm = aIm;
      } else if (g === 'Z') {
        nbRe = -bRe;
        nbIm = -bIm;
      } else if (g === 'T') {
        nbRe = INV_SQRT2 * (bRe - bIm);
        nbIm = INV_SQRT2 * (bRe + bIm);
      } else {
        continue;
      }

      aRe = cleanZero(naRe);
      aIm = cleanZero(naIm);
      bRe = cleanZero(nbRe);
      bIm = cleanZero(nbIm);

      const p0 = clamp(aRe * aRe + aIm * aIm, 0, 1);
      const p1 = clamp(bRe * bRe + bIm * bIm, 0, 1);
      applied.push(g);
      history.push({
        step: applied.length,
        gate: g,
        aRe: aRe,
        aIm: aIm,
        bRe: bRe,
        bIm: bIm,
        p0: p0,
        p1: p1
      });
    }

    const last = history[history.length - 1];
    return {
      gates: applied,
      aRe: last.aRe,
      aIm: last.aIm,
      bRe: last.bRe,
      bIm: last.bIm,
      p0: last.p0,
      p1: last.p1,
      history: history
    };
  }

  function formatLargeCount(val) {
    if (!Number.isFinite(val)) return 'Inf';
    if (val < 1e3) return String(Math.round(val));
    if (val < 1e6) return (val / 1e3).toFixed(1) + 'K';
    if (val < 1e9) return (val / 1e6).toFixed(2) + 'M';
    if (val < 1e12) return (val / 1e9).toFixed(2) + 'B';
    if (val < 1e15) return (val / 1e12).toFixed(2) + 'T';
    return val.toExponential(2);
  }

  function formatBinaryBytes(bytes) {
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
    let v = Math.max(0, bytes);
    let idx = 0;
    while (v >= 1024 && idx < units.length - 1) {
      v /= 1024;
      idx += 1;
    }
    const decimals = v >= 100 || Math.abs(v - Math.round(v)) < 1e-6 ? 0 : 1;
    return v.toFixed(decimals) + ' ' + units[idx];
  }

  function evaluateQuantumStateSpace(input) {
    const rawN = (input && typeof input === 'object') ? input.numQubits : input;
    const n = safeInt(rawN, 30, 1, 60);
    const numStates = Math.pow(2, n);
    const bytesComplex128 = 16 * numStates;
    const log10Bytes = Math.log10(16) + n * Math.log10(2);

    return {
      numQubits: n,
      numStates: numStates,
      formattedStates: formatLargeCount(numStates),
      bytesComplex128: bytesComplex128,
      log10Bytes: log10Bytes,
      formattedMemory: formatBinaryBytes(bytesComplex128),
      bellPair: {
        states: ['00', '11'],
        prob00: 0.5,
        prob11: 0.5,
        prob01: 0,
        prob10: 0,
        correlation: 1.0
      }
    };
  }

  function evaluateQuantumNoise(opts) {
    const o = opts || {};
    const gateErrorPct = safePos(o.gateErrorPct, 0.3, 0.001, 10);
    const circuitDepth = safeInt(o.circuitDepth, 100, 1, 5000);
    const t2Steps = safePos(o.t2Steps, 600, 10, 100000);

    const eps = gateErrorPct / 100;
    const coherenceFactor = Math.exp(-circuitDepth / t2Steps);
    const gateFactor = Math.pow(Math.max(0, 1 - eps), circuitDepth);
    const fidelity = clamp(coherenceFactor * gateFactor, 0, 1);

    const thresholdPct = 1.0;
    const belowThreshold = gateErrorPct < thresholdPct;

    let codeDistance = null;
    let physicalPerLogical = null;
    if (belowThreshold) {
      const ratio = Math.max(1e-4, eps / 0.01);
      const rawD = Math.ceil((2 * Math.log(1e-8)) / Math.log(ratio) - 1);
      let d = clamp(rawD, 3, 55);
      if (d % 2 === 0) d += 1;
      codeDistance = d;
      physicalPerLogical = 2 * d * d;
    }

    const maxPlotDepth = Math.max(400, circuitDepth);
    const curve = [];
    const nSamples = 40;
    for (let i = 0; i <= nSamples; i++) {
      const dVal = (maxPlotDepth * i) / nSamples;
      const fVal = clamp(Math.exp(-dVal / t2Steps) * Math.pow(Math.max(0, 1 - eps), dVal), 0, 1);
      curve.push({ depth: dVal, fidelity: fVal });
    }

    return {
      gateErrorPct: gateErrorPct,
      circuitDepth: circuitDepth,
      t2Steps: t2Steps,
      coherenceFactor: coherenceFactor,
      gateFactor: gateFactor,
      fidelity: fidelity,
      fidelityPct: fidelity * 100,
      usefulSignal: fidelity >= 0.5,
      thresholdPct: thresholdPct,
      belowThreshold: belowThreshold,
      codeDistance: codeDistance,
      physicalPerLogical: physicalPerLogical,
      curve: curve
    };
  }

  function evaluateQuantumSpeedup(opts) {
    const o = opts || {};
    const validIds = { molecule: true, search: true, dense_ai: true };
    const problemId = (typeof o.problemId === 'string' && validIds[o.problemId.toLowerCase()])
      ? o.problemId.toLowerCase()
      : 'molecule';
    const logN = safeInt(o.logN, 36, 4, 60);

    let title = '';
    let sizeLabel = '';
    let classicalLog10 = 1;
    let quantumLog10 = 1;
    let scalingClassical = '';
    let scalingQuantum = '';
    let winner = 'Quantum';
    let takeaway = '';

    if (problemId === 'molecule') {
      title = 'Molecule Energy Simulation';
      sizeLabel = logN + ' electron orbitals';
      classicalLog10 = logN * Math.log10(2);
      quantumLog10 = 3 * Math.log10(Math.max(2, logN));
      scalingClassical = 'O(2^n) exponential';
      scalingQuantum = 'O(n^3) polynomial';
      winner = quantumLog10 < classicalLog10 ? 'Quantum' : 'Classical';
      takeaway = 'Quantum hardware maps quantum physics natively, avoiding exponential classical state growth.';
    } else if (problemId === 'search') {
      title = 'Unsorted Database Search';
      sizeLabel = '2^' + logN + ' items';
      classicalLog10 = logN * Math.log10(2);
      quantumLog10 = 0.5 * logN * Math.log10(2);
      scalingClassical = 'O(N) linear';
      scalingQuantum = 'O(sqrt(N)) quadratic';
      winner = 'Quantum (sqrt)';
      takeaway = 'Grover search gives a quadratic speedup, though slow error-corrected clocks shrink practical gain.';
    } else {
      title = 'Dense AI Matrix Multiply';
      const dim = Math.round(Math.pow(2, 6 + logN * 0.14));
      sizeLabel = dim + ' x ' + dim + ' GEMM';
      // Classical GPU/TPU executes massive parallel BF16 tiles (~1e6 ops/step)
      classicalLog10 = Math.log10(2) + 3 * Math.log10(dim) - 6.0;
      // Quantum pays O(dim^2) data loading + readout tomography + slow gate clock overhead
      quantumLog10 = Math.max(classicalLog10 + 4.5, 2 * Math.log10(dim) + 4.2);
      scalingClassical = 'GPU/TPU Tensor Core';
      scalingQuantum = 'Data I/O + Tomography';
      winner = 'GPU / TPU';
      takeaway = 'Classical GPUs and TPUs win overwhelmingly on dense AI because loading big data into qubits is slow.';
    }

    const classicalSteps = Math.pow(10, Math.min(300, classicalLog10));
    const quantumSteps = Math.pow(10, Math.min(300, quantumLog10));
    const speedupLog10 = classicalLog10 - quantumLog10;

    return {
      problemId: problemId,
      title: title,
      logN: logN,
      sizeLabel: sizeLabel,
      classicalSteps: classicalSteps,
      quantumSteps: quantumSteps,
      classicalLog10: classicalLog10,
      quantumLog10: quantumLog10,
      speedupLog10: speedupLog10,
      scalingClassical: scalingClassical,
      scalingQuantum: scalingQuantum,
      winner: winner,
      takeaway: takeaway
    };
  }

  const FOUR_WAY_PRESETS = {
    web_logic: {
      presetId: 'web_logic',
      title: 'Web Apps, OS & Branchy Logic',
      summary: 'Irregular control flow, small requests, and latency-critical pointer chasing.',
      winner: 'cpu',
      winnerLabel: 'CPU',
      reason: 'Deep caches, branch predictors, and fast single-thread clocks dominate irregular code.',
      scores: [
        { id: 'cpu', label: 'CPU', score: 96, note: 'Best single-thread latency & branching' },
        { id: 'gpu', label: 'GPU', score: 26, note: 'Warp divergence stalls SIMT lanes' },
        { id: 'tpu', label: 'TPU', score: 12, note: 'Rigid systolic arrays lack branch logic' },
        { id: 'quantum', label: 'Quantum', score: 5, note: 'No advantage on classical control logic' }
      ]
    },
    physics_pde: {
      presetId: 'physics_pde',
      title: '3D Physics, CFD & FEM Solvers',
      summary: 'High-precision FP64 math, sparse meshes, and HBM-bandwidth-bound stencils.',
      winner: 'gpu',
      winnerLabel: 'GPU',
      reason: 'Native FP64 ALUs, multi-TB/s HBM, and flexible SIMT kernels excel on sparse scientific code.',
      scores: [
        { id: 'cpu', label: 'CPU', score: 56, note: 'Good FP64, limited memory bandwidth' },
        { id: 'gpu', label: 'GPU', score: 96, note: 'Native FP64 + 3-8 TB/s HBM + sparse' },
        { id: 'tpu', label: 'TPU', score: 24, note: 'No native FP64 and sparse gathers stall MXU' },
        { id: 'quantum', label: 'Quantum', score: 16, note: 'Research-stage with data loading limits on PDEs' }
      ]
    },
    llm_train: {
      presetId: 'llm_train',
      title: 'Large AI Model Pre-Training',
      summary: 'Huge regular BF16/FP8 matrix multiplies scaled across thousands of chips.',
      winner: 'tpu',
      winnerLabel: 'TPU / GPU Pod',
      reason: 'Systolic MXUs with 3D torus pods and NVLink GPU clusters both saturate dense matrix math.',
      scores: [
        { id: 'cpu', label: 'CPU', score: 14, note: 'Far too few matrix FLOP/s per watt' },
        { id: 'gpu', label: 'GPU', score: 92, note: 'Peak FP8/BF16 Tensor Cores + NVLink' },
        { id: 'tpu', label: 'TPU', score: 95, note: 'High MFU systolic pods + 3D Torus ICI' },
        { id: 'quantum', label: 'Quantum', score: 8, note: 'Data-loading wall blocks big datasets' }
      ]
    },
    dense_infer: {
      presetId: 'dense_infer',
      title: 'Low-Latency AI Serving & Decode',
      summary: 'Streaming model weights and KV caches from HBM for every generated token.',
      winner: 'gpu',
      winnerLabel: 'GPU (B200 / H100)',
      reason: 'HBM3e bandwidth, FP8/FP4 quantization, and paged attention keep token latency low.',
      scores: [
        { id: 'cpu', label: 'CPU', score: 34, note: 'Viable for tiny edge models only' },
        { id: 'gpu', label: 'GPU', score: 94, note: '8 TB/s HBM3e + flexible dynamic batching' },
        { id: 'tpu', label: 'TPU', score: 86, note: 'Strong cost/token at steady high batch' },
        { id: 'quantum', label: 'Quantum', score: 6, note: 'Not suited for neural weight streaming' }
      ]
    },
    molecule_sim: {
      presetId: 'molecule_sim',
      title: 'Exact Quantum Chemistry & Materials',
      summary: 'Simulating strongly correlated electron wavefunctions that grow as 2^n.',
      winner: 'quantum',
      winnerLabel: 'Quantum (Fault-Tolerant)',
      reason: 'Qubits represent entangled electron states natively, avoiding exponential classical memory.',
      scores: [
        { id: 'cpu', label: 'CPU', score: 20, note: 'Hits RAM wall near ~30 orbitals' },
        { id: 'gpu', label: 'GPU', score: 44, note: 'Great for DFT/ML approximations, hits 2^n wall' },
        { id: 'tpu', label: 'TPU', score: 22, note: 'Dense BF16 cannot bypass exponential FCI' },
        { id: 'quantum', label: 'Quantum', score: 95, note: 'Native Hamiltonian simulation in O(n^3)' }
      ]
    }
  };

  function recommendFourWayArchitecture(presetId) {
    const key = typeof presetId === 'string' && FOUR_WAY_PRESETS[presetId]
      ? presetId
      : 'llm_train';
    const item = FOUR_WAY_PRESETS[key];
    return {
      presetId: item.presetId,
      title: item.title,
      summary: item.summary,
      winner: item.winner,
      winnerLabel: item.winnerLabel,
      reason: item.reason,
      scores: item.scores.map(function (s) { return Object.assign({}, s); })
    };
  }

  /* =========================================================================
   * Public Module Export
   * ========================================================================= */

  return {
    PRECISION_BYTES: PRECISION_BYTES,
    HARDWARE_SPECS: HARDWARE_SPECS,
    DIE_BUDGET_CATEGORIES: DIE_BUDGET_CATEGORIES,
    DIE_BUDGETS: DIE_BUDGETS,
    FLOAT_FORMATS: FLOAT_FORMATS,
    SCI_COMP_KERNELS: SCI_COMP_KERNELS,
    BOTTLENECK_AXES: BOTTLENECK_AXES,
    WORKLOAD_PROFILES: WORKLOAD_PROFILES,
    FOUR_WAY_PRESETS: FOUR_WAY_PRESETS,
    simulateWarpExecution: simulateWarpExecution,
    computeOccupancy: computeOccupancy,
    simulateSystolicMatmul: simulateSystolicMatmul,
    compareArchEfficiency: compareArchEfficiency,
    simulateMemoryAccess: simulateMemoryAccess,
    evaluateRoofline: evaluateRoofline,
    getKernelPoints: getKernelPoints,
    evaluateFlashAttention: evaluateFlashAttention,
    quantizeFloatFormat: quantizeFloatFormat,
    evaluateSciCompKernel: evaluateSciCompKernel,
    evaluateTopology: evaluateTopology,
    evaluateCollective: evaluateCollective,
    evaluate3DParallelism: evaluate3DParallelism,
    evaluateCompilerFusion: evaluateCompilerFusion,
    adviseWorkload: adviseWorkload,
    evaluateCpuPowerWall: evaluateCpuPowerWall,
    evaluateCpuPipeline: evaluateCpuPipeline,
    evaluateCpuCache: evaluateCpuCache,
    evaluateAmdahl: evaluateAmdahl,
    evaluateQubitState: evaluateQubitState,
    applyQuantumGateSequence: applyQuantumGateSequence,
    evaluateQuantumStateSpace: evaluateQuantumStateSpace,
    evaluateQuantumNoise: evaluateQuantumNoise,
    evaluateQuantumSpeedup: evaluateQuantumSpeedup,
    recommendFourWayArchitecture: recommendFourWayArchitecture
  };
});

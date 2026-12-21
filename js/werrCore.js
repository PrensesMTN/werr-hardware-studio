/**
 * werrCore.js — WERR v0.5.1 System-1 Edge AI Kernel (JavaScript Parametric Parity)
 * Based on WERR / Procedural Boundary Dynamics by Volkan Dagli (@pCwOrM)
 * ORCID: 0009-0000-1587-8703 | Canonical DOI: 10.5281/zenodo.22774934
 * Source component: https://github.com/pCwOrM/WERRobotics (WerrCoreEdge.h v0.5.1, License: BSL-1.1)
 * Direct mathematical port of WerrCoreEdge.h (pCwOrM/WERRobotics & pCwOrM/werr).
 *
 * Implements:
 * - All 8 Canonical Complex Quadratic Boundary Seeds (dM)
 * - All 5 Purpose-Built WerrConfig Profiles
 * - Abramowitz & Stegun 7.1.26 erf(x) + Gaussian CDF Boundary Truncation Correction
 * - 3-Point Multi-Scale Tripod {0.60x, 1.00x, 1.60x}, weights {0.25, 0.50, 0.25}
 * - 4-Tier Gaussian Risk Kernel {-0.85, +0.25, +1.15, +2.80}
 * - Cadence Supercritical Pitchfork Bifurcation (deadlock breaker)
 * - Calibrated Softmax Choice (temp_choice = 1.25)
 * - Homeostatic EMA Dynamic Calibration (alpha = 0.15, clamp [0.25, 0.75])
 * - GAP-0331 Constructive Z/9Z Modular Residue Ring Invariants
 */

export const CANONICAL_SEEDS = {
  universal_cusp: {
    id: 'universal_cusp',
    cppName: 'WERR_SEED_UNIVERSAL_CUSP',
    label: 'Universal Cusp (Genel Refleks)',
    cx: -0.74364389,
    cy: 0.13182590,
    zoom: 50.0,
    default_threshold: 0.50,
    desc: 'Seahorse Valley genel amaçlı karar sınırı'
  },
  iot_safety: {
    id: 'iot_safety',
    cppName: 'WERR_SEED_IOT_SAFETY',
    label: 'IoT Safety (Gaz / Yangın / Koruma)',
    cx: -0.74500000,
    cy: 0.11200000,
    zoom: 85.0,
    default_threshold: 0.50,
    desc: 'Yüksek hassasiyetli IoT yaşam güvenliği ve acil kesici'
  },
  game_combat: {
    id: 'game_combat',
    cppName: 'WERR_SEED_GAME_COMBAT',
    label: 'Tactical Reflex (Engel & Robotik)',
    cx: -0.74450000,
    cy: 0.12500000,
    zoom: 65.0,
    default_threshold: 0.50,
    desc: 'Engelden kaçınma ve otonom robotik refleks tohumu'
  },
  smart_router: {
    id: 'smart_router',
    cppName: 'WERR_SEED_SMART_ROUTER',
    label: 'Smart Router (4-Yönlü Yönlendirme)',
    cx: -0.10109636,
    cy: 0.95628651,
    zoom: 45.0,
    default_threshold: 0.50,
    desc: 'Dengeli 4-kuadrant entropi yönlendiricisi'
  },
  security_guard: {
    id: 'security_guard',
    cppName: 'WERR_SEED_SECURITY_GUARD',
    label: 'Security Guard (Sıkı Eşik)',
    cx: -0.74364389,
    cy: 0.13182590,
    zoom: 120.0,
    default_threshold: 0.50,
    desc: 'Yüksek yakınlaştırmalı hassas sınır bekçisi'
  },
  risk_evaluator: {
    id: 'risk_evaluator',
    cppName: 'WERR_SEED_RISK_EVALUATOR',
    label: 'Risk Evaluator (Yumuşak Gradyan)',
    cx: -0.75000000,
    cy: 0.10000000,
    zoom: 25.0,
    default_threshold: 0.50,
    desc: 'Sürekli PWM / servo kontrolü için yumuşak eğim'
  },
  financial_risk: {
    id: 'financial_risk',
    cppName: 'WERR_SEED_FINANCIAL_RISK',
    label: 'Circuit Breaker (Devre Kesici)',
    cx: -0.74800000,
    cy: 0.06500000,
    zoom: 60.0,
    default_threshold: 0.50,
    desc: 'Akım/gerilim sıçramalarında ani kesici'
  },
  ecommerce_fraud: {
    id: 'ecommerce_fraud',
    cppName: 'WERR_SEED_ECOMMERCE_FRAUD',
    label: 'Anomaly Gate (Anomali Kapısı)',
    cx: -0.74950000,
    cy: 0.08200000,
    zoom: 70.0,
    default_threshold: 0.50,
    desc: 'Titreşim ve beklenmedik sapma tespiti'
  }
};

export const WERR_CONFIG_PROFILES = {
  obstacle_reflex: {
    id: 'obstacle_reflex',
    cppName: 'WERR_CFG_OBSTACLE_REFLEX',
    label: 'Obstacle Reflex (6×6 · 18 iter · ATmega)',
    resolution: 6,
    max_iter: 18,
    tripod: true,
    enable_domain: true,
    enable_lexical: true,
    enable_resonance: true,
    bandwidth: 0.12,
    cusp_cutoff: 0.90,
    cadence_lambda: 0.22,
    cadence_alpha: 0.50,
    cadence_beta: 0.28,
    deadlock_threshold: 0.85,
    temp_choice: 1.25
  },
  bionic_kinematics: {
    id: 'bionic_kinematics',
    cppName: 'WERR_CFG_BIONIC_KINEMATICS',
    label: 'Bionic Kinematics (12×12 · 36 iter · Servo)',
    resolution: 12,
    max_iter: 36,
    tripod: true,
    enable_domain: true,
    enable_lexical: true,
    enable_resonance: true,
    bandwidth: 0.12,
    cusp_cutoff: 0.90,
    cadence_lambda: 0.10,
    cadence_alpha: 0.50,
    cadence_beta: 0.15,
    deadlock_threshold: 0.85,
    temp_choice: 1.25
  },
  market_router: {
    id: 'market_router',
    cppName: 'WERR_CFG_MARKET_ROUTER',
    label: 'Multi-Sensor Router (6×6 · Güçlü Çatallanma)',
    resolution: 6,
    max_iter: 18,
    tripod: true,
    enable_domain: true,
    enable_lexical: true,
    enable_resonance: true,
    bandwidth: 0.12,
    cusp_cutoff: 0.90,
    cadence_lambda: 0.25,
    cadence_alpha: 0.50,
    cadence_beta: 0.30,
    deadlock_threshold: 0.85,
    temp_choice: 1.25
  },
  esp32_canonical: {
    id: 'esp32_canonical',
    cppName: 'WERR_CFG_ESP32_CANONICAL',
    label: 'ESP32 / STM32 / RPi Canonical (36×36 · 36 iter)',
    resolution: 36,
    max_iter: 36,
    tripod: true,
    enable_domain: true,
    enable_lexical: true,
    enable_resonance: true,
    bandwidth: 0.12,
    cusp_cutoff: 0.90,
    cadence_lambda: 0.10,
    cadence_alpha: 0.50,
    cadence_beta: 0.15,
    deadlock_threshold: 0.85,
    temp_choice: 1.25
  },
  biped_humanoid: {
    id: 'biped_humanoid',
    cppName: 'WERR_CFG_BIPED_HUMANOID',
    label: 'Biped / Companion Fusion (6×6 · 18 iter)',
    resolution: 6,
    max_iter: 18,
    tripod: true,
    enable_domain: true,
    enable_lexical: true,
    enable_resonance: true,
    bandwidth: 0.12,
    cusp_cutoff: 0.90,
    cadence_lambda: 0.20,
    cadence_alpha: 0.50,
    cadence_beta: 0.22,
    deadlock_threshold: 0.85,
    temp_choice: 1.25
  }
};

export function werrClamp(val, lo, hi) {
  return val < lo ? lo : (val > hi ? hi : val);
}

export function werrSigmoid(x) {
  const xc = werrClamp(x, -20.0, 20.0);
  return 1.0 / (1.0 + Math.exp(-xc));
}

export function werrErf(x) {
  const sign = x >= 0.0 ? 1.0 : -1.0;
  const xAbs = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1.0 / (1.0 + p * xAbs);
  const poly = ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t;
  const y = 1.0 - poly * Math.exp(-xAbs * xAbs);
  return sign * y;
}

export function werrNormalCdf(z) {
  return 0.5 * (1.0 + werrErf(z * 0.70710678));
}

export function werrBoundaryWeight(u, bandwidth = 0.12) {
  const uc = werrClamp(u, 0.0, 1.0);
  const h = bandwidth > 1e-4 ? bandwidth : 1e-4;
  const phiLeft = werrNormalCdf(uc / h);
  const phiRight = werrNormalCdf((1.0 - uc) / h);
  const omega = werrClamp(phiLeft + phiRight - 1.0, 0.45, 1.0);
  return 1.0 / omega;
}

export function werrComputeSingleScale(
  cx,
  cy,
  zoom,
  resInput,
  maxIterInput,
  bandwidth = 0.12,
  cuspCutoff = 0.90
) {
  let res = resInput < 2 ? 2 : resInput;
  if (res % 2 !== 0) res += 1;
  const maxIter = maxIterInput < 4 ? 4 : maxIterInput;

  const scale = 1.0 / (zoom > 1e-5 ? zoom : 1e-5);
  const mid = res / 2;

  const sw = [0, 0, 0, 0];
  const sc = [0, 0, 0, 0];
  const su = [0, 0, 0, 0];

  let blackPixels = 0;
  let totalEscapeSum = 0;
  const totalPixels = res * res;
  const step = (2.0 * scale) / (res - 1);

  for (let r = 0; r < res; r++) {
    const ci = (cy - scale) + step * r;
    const qRow = r < mid ? 0 : 2;
    for (let c = 0; c < res; c++) {
      const cr = (cx - scale) + step * c;
      const qIdx = qRow + (c < mid ? 0 : 1);

      let zr = 0.0;
      let zi = 0.0;
      let esc = maxIter;

      for (let i = 0; i < maxIter; i++) {
        const zr2 = zr * zr;
        const zi2 = zi * zi;
        if (zr2 + zi2 > 4.0) {
          esc = i;
          break;
        }
        zi = 2.0 * zr * zi + ci;
        zr = zr2 - zi2 + cr;
      }

      if (esc === maxIter) blackPixels++;
      totalEscapeSum += esc;

      const u = esc / maxIter;
      const wCorr = werrBoundaryWeight(u, bandwidth);
      sw[qIdx] += wCorr;
      su[qIdx] += wCorr * u;
      if (u >= cuspCutoff) sc[qIdx] += wCorr;
    }
  }

  const quadRatios = [0, 0, 0, 0];
  for (let q = 0; q < 4; q++) {
    const denom = sw[q] > 1e-6 ? sw[q] : 1.0;
    const boundaryCuspRatio = sc[q] / denom;
    const avgEnergy = su[q] / denom;
    quadRatios[q] = 0.65 * boundaryCuspRatio + 0.35 * avgEnergy;
  }

  return {
    quad_ratios: quadRatios,
    black_ratio: blackPixels / totalPixels,
    avg_escape: totalEscapeSum / (totalPixels * maxIter)
  };
}

export function werrEvaluateWithConfig(
  seed,
  cfg,
  stateX,
  stateY,
  netRisk = 0.0,
  activeThreshold = -1.0
) {
  const baseScale = 1.0 / (seed.zoom > 1e-5 ? seed.zoom : 1.0);
  const projGain = cfg.enable_domain ? 0.45 : 0.40;
  const zoomGain = cfg.enable_domain ? 0.10 : 0.08;

  const primaryX = Math.abs(netRisk) > 1e-5 ? netRisk : stateX;
  const deltaX = Math.tanh(primaryX) * baseScale * projGain;
  const deltaY = Math.tanh(stateY) * baseScale * projGain;

  const eff_cx = seed.cx + deltaX;
  const eff_cy = seed.cy + deltaY;
  const eff_zoom = seed.zoom * (1.0 + zoomGain * Math.sin(stateX + stateY + netRisk));

  const quad_ratios = [0, 0, 0, 0];
  let black_ratio = 0.0;
  let avg_escape = 0.0;

  if (cfg.tripod) {
    const zFactors = [0.60, 1.00, 1.60];
    const zWeights = [0.25, 0.50, 0.25];
    for (let s = 0; s < 3; s++) {
      const res = werrComputeSingleScale(
        eff_cx,
        eff_cy,
        eff_zoom * zFactors[s],
        cfg.resolution,
        cfg.max_iter,
        cfg.bandwidth,
        cfg.cusp_cutoff
      );
      for (let q = 0; q < 4; q++) {
        quad_ratios[q] += zWeights[s] * res.quad_ratios[q];
      }
      black_ratio += zWeights[s] * res.black_ratio;
      avg_escape += zWeights[s] * res.avg_escape;
    }
  } else {
    const res = werrComputeSingleScale(
      eff_cx,
      eff_cy,
      eff_zoom,
      cfg.resolution,
      cfg.max_iter,
      cfg.bandwidth,
      cfg.cusp_cutoff
    );
    for (let q = 0; q < 4; q++) quad_ratios[q] = res.quad_ratios[q];
    black_ratio = res.black_ratio;
    avg_escape = res.avg_escape;
  }

  let bestQ = 0;
  let bestR = quad_ratios[0];
  const quad_weights = [0, 0, 0, 0];
  for (let q = 0; q < 4; q++) {
    quad_weights[q] = (quad_ratios[q] - 0.5) * 6.0;
    if (quad_ratios[q] > bestR) {
      bestR = quad_ratios[q];
      bestQ = q;
    }
  }

  const quadAsymmetry =
    Math.abs(quad_ratios[0] - quad_ratios[3]) +
    Math.abs(quad_ratios[1] - quad_ratios[2]);

  const rawHazard =
    (1.0 - black_ratio) * 1.4 +
    avg_escape * 0.8 +
    quadAsymmetry * 0.8 +
    werrClamp(netRisk * 0.45, -0.8, 1.5);
  const hazard_score = werrClamp(rawHazard, 0.0, 3.0);

  const baseProb = werrSigmoid((netRisk - 0.20) * 2.0);
  const fractalBoost = 0.80 + 0.40 * (1.0 - avg_escape);
  const noul_prob = werrClamp(baseProb * fractalBoost, 0.01, 0.99);

  const thresh = activeThreshold > 0.0 ? activeThreshold : seed.default_threshold;
  const reflex_triggered = noul_prob >= thresh;

  return {
    eff_cx,
    eff_cy,
    eff_zoom,
    black_ratio,
    avg_escape,
    quad_ratios,
    quad_weights,
    hazard_score,
    noul_prob,
    reflex_triggered,
    dominant_quad: bestQ,
    active_threshold: thresh
  };
}

export function werrApplyCadenceBifurcation(
  scores,
  fractalFields,
  lambdaParam = 0.20,
  alpha = 0.50,
  beta = 0.25,
  deadlockThreshold = 0.85
) {
  const K = scores.length;
  if (K <= 1) return { bestIdx: 0, bifurcated: false };

  let max1 = -1e9;
  let max2 = -1e9;
  for (let i = 0; i < K; i++) {
    if (scores[i] > max1) {
      max2 = max1;
      max1 = scores[i];
    } else if (scores[i] > max2) {
      max2 = scores[i];
    }
  }

  const topGap = max1 - max2;
  let bifurcated = false;

  if (topGap < deadlockThreshold) {
    bifurcated = true;
    const effLambda =
      lambdaParam * (1.0 + (deadlockThreshold - topGap) / deadlockThreshold);
    const delta = new Array(K).fill(0);
    for (let i = 0; i < K; i++) {
      let bifForce = 0.0;
      for (let j = 0; j < K; j++) {
        if (i === j) continue;
        const diff = scores[i] - scores[j];
        const sgn = diff > 0 ? 1.0 : (diff < 0 ? -1.0 : 0.0);
        bifForce += sgn * Math.pow(Math.abs(diff) + 1e-5, alpha);
        if (fractalFields) {
          bifForce += beta * (fractalFields[i] - fractalFields[j]);
        }
      }
      delta[i] = effLambda * bifForce;
    }
    for (let i = 0; i < K; i++) {
      scores[i] += delta[i];
    }
  } else if (fractalFields) {
    for (let i = 0; i < K; i++) {
      scores[i] += fractalFields[i] * 0.35;
    }
  }

  let bestIdx = 0;
  let bestScore = scores[0];
  for (let i = 1; i < K; i++) {
    if (scores[i] > bestScore) {
      bestScore = scores[i];
      bestIdx = i;
    }
  }
  return { bestIdx, bifurcated };
}

export function werrEvaluate4TierChoice(metrics, cfg, tierRisk, lateralBias = 0.0) {
  const centers = [-0.85, 0.25, 1.15, 2.80];
  const sharpness =
    cfg.enable_lexical && cfg.enable_resonance
      ? 2.2
      : (cfg.enable_lexical ? 2.0 : 1.6);

  let qSum =
    metrics.quad_ratios[0] +
    metrics.quad_ratios[1] +
    metrics.quad_ratios[2] +
    metrics.quad_ratios[3];
  if (qSum < 1e-6) qSum = 1.0;

  const scores = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const qNorm = metrics.quad_ratios[i] / qSum;
    const baseQScore = qNorm * 2.5 + (1.0 - metrics.avg_escape) * 0.5;
    const diff = tierRisk - centers[i];
    scores[i] = baseQScore + 6.0 * Math.exp(-sharpness * (diff * diff));
  }

  scores[1] += lateralBias;
  scores[2] -= lateralBias;

  const { bifurcated } = werrApplyCadenceBifurcation(
    scores,
    metrics.quad_weights,
    cfg.cadence_lambda,
    cfg.cadence_alpha,
    cfg.cadence_beta,
    cfg.deadlock_threshold
  );

  const temp = cfg.temp_choice > 0.05 ? cfg.temp_choice : 1.25;
  const maxS = Math.max(...scores);
  const probs = [0, 0, 0, 0];
  let sumExp = 0.0;
  for (let i = 0; i < 4; i++) {
    const z = werrClamp((scores[i] - maxS) / temp, -20.0, 20.0);
    probs[i] = Math.exp(z);
    sumExp += probs[i];
  }

  let bestIdx = 0;
  let pMax1 = -1.0;
  let pMax2 = -1.0;
  for (let i = 0; i < 4; i++) {
    probs[i] /= sumExp > 1e-9 ? sumExp : 1.0;
    if (probs[i] > pMax1) {
      pMax2 = pMax1;
      pMax1 = probs[i];
      bestIdx = i;
    } else if (probs[i] > pMax2) {
      pMax2 = probs[i];
    }
  }

  return {
    choice_idx: bestIdx,
    probabilities: probs,
    scores,
    confidence: werrClamp(pMax1 - pMax2, 0.0, 1.0),
    bifurcated
  };
}

export class WerrDynamicCalibration {
  constructor(emaAlpha = 0.15, initThresh = 0.50) {
    this.alpha = emaAlpha;
    this.ema_score = initThresh;
    this.adaptive_threshold = initThresh;
    this.observations = 0;
  }

  reset(initThresh = 0.50) {
    this.ema_score = initThresh;
    this.adaptive_threshold = initThresh;
    this.observations = 0;
  }

  observeAndCalibrate(rawScore) {
    const sc = werrClamp(rawScore, 0.01, 0.99);
    if (this.observations === 0) {
      this.ema_score = sc;
    } else {
      this.ema_score = this.alpha * sc + (1.0 - this.alpha) * this.ema_score;
    }
    this.observations++;
    this.adaptive_threshold = werrClamp(
      0.50 * 0.60 + this.ema_score * 0.40,
      0.25,
      0.75
    );
    return this.adaptive_threshold;
  }
}

// GAP-0331 Constructive Z/9Z Modular Residue Ring Algebra
export function werrMod9(a) {
  return ((Math.round(a) % 9) + 9) % 9;
}

export function werrIsUnitMod9(a) {
  const r = werrMod9(a);
  return r === 1 || r === 2 || r === 4 || r === 5 || r === 7 || r === 8;
}

export function werrIsResonantSubidealI3(a) {
  const r = werrMod9(a);
  return r === 0 || r === 3 || r === 6;
}

export function werrConstructiveInverseMod9(a) {
  const r = werrMod9(a);
  switch (r) {
    case 1: return 1;
    case 2: return 5;
    case 4: return 7;
    case 5: return 2;
    case 7: return 4;
    case 8: return 8;
    default: return -1;
  }
}

/**
 * Serializes a 24-byte WERR seed (3 × Float64 = 24 bytes) into a canonical hex string.
 */
export function seedTo24ByteHex(seed) {
  const buf = new ArrayBuffer(24);
  const view = new DataView(buf);
  view.setFloat64(0, seed.cx, true);
  view.setFloat64(8, seed.cy, true);
  view.setFloat64(16, seed.zoom, true);
  const bytes = new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

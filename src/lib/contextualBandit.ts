import type { WeatherSnapshot } from '../../lib/ruleEngine';
import type { BiomarkerTensor } from '../../lib/visionDiagnostic';

/**
 * ONLINE CONTEXTUAL BANDIT REINFORCEMENT LEARNING ENGINE
 * (Thompson Sampling Beta Posterior + Contextual LinUCB Weight Adaptation)
 *
 * 100% client-side pure TypeScript (<1ms execution, ₹0.00 API cost).
 * Persists live Beta(alpha, beta) posteriors and 5D context weights in localStorage
 * and broadcasts real-time updates to Enterprise Ops telemetry views.
 */

export const BANDIT_STORAGE_KEY = 'pilgrim_contextual_bandit_policy_v1';
export const BANDIT_UPDATED_EVENT = 'pilgrim-bandit-policy-updated';

export type ContextVector5D = [number, number, number, number, number];

export const CONTEXT_DIMENSION_LABELS = [
  'Erythema',
  'Sebum',
  'Pigmentation',
  'TEWL Stress',
  'Humidity',
] as const;

export type BanditArmId =
  | 'barrier_squalane_ha'
  | 'oil_control_niacinamide_bha'
  | 'brightening_vitc_rice'
  | 'anti_aging_retinol_redvine'
  | 'follicle_repair_redensyl';

export interface BanditArmDefinition {
  armId: BanditArmId;
  name: string;
  shortName: string;
  strategyTag: string;
  skuIds: string[];
  color: string;
  rationale: string;
  initialWeights: ContextVector5D;
}

export const BANDIT_ARM_DEFINITIONS: BanditArmDefinition[] = [
  {
    armId: 'barrier_squalane_ha',
    name: 'Barrier Recovery (Squalane + HA)',
    shortName: 'Barrier Recovery',
    strategyTag: 'Squalane + HA + Ceramides',
    skuIds: ['PIL-HA-02', 'PIL-CER-BAR', 'PIL-SQUAL-MOIST', 'PIL-SPF-50'],
    color: '#0A5462',
    rationale:
      'Prioritizes multi-weight Hyaluronic Acid, 5% Ceramides, and Spanish Squalane to calm erythema and curb TEWL water loss.',
    // [erythema, sebum, pigmentation, tewlStress, liveHumidityNorm]
    initialWeights: [0.58, -0.25, 0.08, 0.72, -0.35],
  },
  {
    armId: 'oil_control_niacinamide_bha',
    name: 'Oil-Control (Niacinamide + BHA)',
    shortName: 'Oil-Control BHA',
    strategyTag: 'Niacinamide + Salicylic Gel',
    skuIds: ['PIL-SAL-CLNS', 'PIL-NIA-10', 'PIL-RICE-MOIST', 'PIL-SPF-50'],
    color: '#059669',
    rationale:
      'Targets elevated specular sebum and high coastal humidity with 10% Niacinamide + Zinc, Salicylic cleansing, and matte SPF 50.',
    initialWeights: [0.05, 0.78, 0.14, -0.28, 0.62],
  },
  {
    armId: 'brightening_vitc_rice',
    name: 'Brightening (Vitamin C + Rice Water)',
    shortName: 'Brightening Vit-C',
    strategyTag: '10% Vit-C + Arbutin + Rice',
    skuIds: ['PIL-VITC-10', 'PIL-ARB-02', 'PIL-RICE-MOIST', 'PIL-SPF-50'],
    color: '#D97706',
    rationale:
      'Addresses uneven tone and Sobel melanin contrast via 10% Vitamin C, 2% Alpha Arbutin, and Korean Rice Water hydration.',
    initialWeights: [-0.1, 0.12, 0.84, 0.12, 0.18],
  },
  {
    armId: 'anti_aging_retinol_redvine',
    name: 'Anti-Aging (Retinol + Red Vine)',
    shortName: 'Anti-Aging Retinol',
    strategyTag: '0.5% Retinol + Red Vine',
    skuIds: ['PIL-VINE-CLNS', 'PIL-RET-05', 'PIL-SQUAL-MOIST', 'PIL-SPF-50'],
    color: '#3E7A85',
    rationale:
      'Pairs encapsulated 0.5% Retinol & French Red Vine with Squalane buffering for overnight cellular smoothness and fine-line care.',
    initialWeights: [-0.45, -0.1, 0.34, 0.38, -0.15],
  },
  {
    armId: 'follicle_repair_redensyl',
    name: 'Follicle Repair (Redensyl + BHA Scalp)',
    shortName: 'Follicle Redensyl',
    strategyTag: '3% Redensyl + 2% Scalp BHA',
    skuIds: ['PIL-SCALP-SAL', 'PIL-REDEN-HAIR'],
    color: '#9A4315',
    rationale:
      'Routes scalp & follicular thinning biomarkers to 2% Salicylic Scalp exfoliation followed by nightly 3% Redensyl + 4% Anagain.',
    initialWeights: [0.1, 0.22, -0.32, -0.18, 0.15],
  },
];

export interface BanditArmState {
  armId: BanditArmId;
  alpha: number;
  beta: number;
  pulls: number;
  rewards: number;
  rejections: number;
  weights: ContextVector5D;
}

export interface BanditHistoryPoint {
  step: number;
  timestamp: string;
  armId: BanditArmId;
  armShortName: string;
  reward: 0 | 1;
  selectionMode: 'Exploit Best Policy' | 'Explore Arm';
  cumulativeWinRatePct: number;
  armPosteriorMeans: Record<BanditArmId, number>;
}

export interface BanditPolicyState {
  version: number;
  totalInteractions: number;
  totalAccepts: number;
  totalSwaps: number;
  arms: Record<BanditArmId, BanditArmState>;
  history: BanditHistoryPoint[];
  lastUpdatedAt: string | null;
}

export interface ScoredBanditArm {
  definition: BanditArmDefinition;
  state: BanditArmState;
  posteriorMeanPct: number;
  ciLowerPct: number;
  ciUpperPct: number;
  ciHalfWidthPct: number;
  thompsonSample: number;
  contextAffinity: number;
  ucbBonus: number;
  compositeScore: number;
}

export interface BanditRecommendation {
  selectedArm: ScoredBanditArm;
  rankedArms: ScoredBanditArm[];
  contextVector: ContextVector5D;
  selectionMode: 'Exploit Best Policy' | 'Explore Arm';
  decisionLatencyMs: number;
  apiCostInr: 0;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-clamp(z, -10, 10)));
}

/**
 * Box-Muller standard normal sample N(0, 1).
 */
function sampleStandardNormal(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Marsaglia & Tsang exact Gamma(shape, 1) sampler for authentic Thompson Sampling.
 */
function sampleGamma(shape: number): number {
  if (shape < 1) {
    const u = Math.max(1e-9, Math.random());
    return sampleGamma(shape + 1) * Math.pow(u, 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (let iter = 0; iter < 100; iter++) {
    const x = sampleStandardNormal();
    const vRaw = 1 + c * x;
    if (vRaw <= 0) continue;
    const v = vRaw * vRaw * vRaw;
    const u = Math.random();
    if (u < 1 - 0.0331 * (x * x) * (x * x)) return d * v;
    if (Math.log(Math.max(1e-9, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
      return d * v;
    }
  }
  return shape;
}

/**
 * Exact Beta(alpha, beta) draw via Gamma ratio.
 */
function sampleBeta(alpha: number, beta: number): number {
  const x = sampleGamma(Math.max(0.1, alpha));
  const y = sampleGamma(Math.max(0.1, beta));
  return x / Math.max(1e-9, x + y);
}

/**
 * Builds the 5D normalized context vector x_t = [erythema, sebum, pigmentation, tewlStress, liveHumidityNorm]
 * from live Vision/CV biomarkers, selected concern, and live Open-Meteo weather.
 */
export function buildContextVector(params: {
  biomarkers?: BiomarkerTensor | null;
  weather?: WeatherSnapshot | null;
  concern?: string;
}): ContextVector5D {
  const { biomarkers, weather, concern = '' } = params;
  const humidityNorm = weather ? clamp(weather.humidityPct / 100, 0, 1) : 0.55;
  const heatStress =
    weather && (weather.tempC > 35 || weather.humidityPct < 35)
      ? clamp((weather.tempC - 26) / 20, 0.2, 0.95)
      : 0.35;

  if (biomarkers) {
    return [
      Number(clamp(biomarkers.erythemaRedness / 5, 0, 1).toFixed(3)),
      Number(clamp(biomarkers.sebumCongestion / 5, 0, 1).toFixed(3)),
      Number(clamp(biomarkers.hyperpigmentation / 5, 0, 1).toFixed(3)),
      Number(clamp(biomarkers.tewlBarrierStress / 5, 0, 1).toFixed(3)),
      Number(humidityNorm.toFixed(3)),
    ];
  }

  const lower = concern.toLowerCase();
  const erythema = lower.includes('dry') || lower.includes('barrier') ? 0.62 : 0.28;
  const sebum =
    lower.includes('oil') || lower.includes('pore')
      ? 0.85
      : humidityNorm > 0.72
        ? 0.68
        : 0.32;
  const pigmentation =
    lower.includes('dark') || lower.includes('dull') || lower.includes('spot') ? 0.82 : 0.3;
  const tewl =
    lower.includes('dry') || lower.includes('fine line') || lower.includes('barrier')
      ? Math.max(0.76, heatStress)
      : heatStress;

  return [
    Number(erythema.toFixed(3)),
    Number(sebum.toFixed(3)),
    Number(pigmentation.toFixed(3)),
    Number(tewl.toFixed(3)),
    Number(humidityNorm.toFixed(3)),
  ];
}

/**
 * Creates a clean uniform prior Beta(1, 1) policy with zero pre-fed fake clicks.
 */
export function createInitialBanditPolicy(): BanditPolicyState {
  const arms = {} as Record<BanditArmId, BanditArmState>;
  for (const def of BANDIT_ARM_DEFINITIONS) {
    arms[def.armId] = {
      armId: def.armId,
      alpha: 1,
      beta: 1,
      pulls: 0,
      rewards: 0,
      rejections: 0,
      weights: [...def.initialWeights] as ContextVector5D,
    };
  }

  return {
    version: 1,
    totalInteractions: 0,
    totalAccepts: 0,
    totalSwaps: 0,
    arms,
    history: [],
    lastUpdatedAt: null,
  };
}

export function loadBanditPolicy(): BanditPolicyState {
  if (typeof window === 'undefined') return createInitialBanditPolicy();
  try {
    const raw = window.localStorage.getItem(BANDIT_STORAGE_KEY);
    if (!raw) return createInitialBanditPolicy();
    const parsed = JSON.parse(raw) as BanditPolicyState;
    if (!parsed || !parsed.arms) return createInitialBanditPolicy();
    // Ensure all 5 arms exist
    const fresh = createInitialBanditPolicy();
    for (const def of BANDIT_ARM_DEFINITIONS) {
      if (!parsed.arms[def.armId]) {
        parsed.arms[def.armId] = fresh.arms[def.armId];
      }
    }
    return parsed;
  } catch {
    return createInitialBanditPolicy();
  }
}

function saveAndNotifyPolicy(state: BanditPolicyState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BANDIT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
  window.dispatchEvent(new CustomEvent(BANDIT_UPDATED_EVENT, { detail: state }));
}

export function resetBanditPolicy(): BanditPolicyState {
  const fresh = createInitialBanditPolicy();
  saveAndNotifyPolicy(fresh);
  return fresh;
}

export function computeArmPosteriorStats(arm: BanditArmState): {
  meanPct: number;
  ciLowerPct: number;
  ciUpperPct: number;
  ciHalfWidthPct: number;
} {
  const a = Math.max(0.1, arm.alpha);
  const b = Math.max(0.1, arm.beta);
  const sum = a + b;
  const mean = a / sum;
  const variance = (a * b) / (sum * sum * (sum + 1));
  const halfWidth = 1.96 * Math.sqrt(variance);
  return {
    meanPct: Number((mean * 100).toFixed(1)),
    ciLowerPct: Number((clamp(mean - halfWidth, 0, 1) * 100).toFixed(1)),
    ciUpperPct: Number((clamp(mean + halfWidth, 0, 1) * 100).toFixed(1)),
    ciHalfWidthPct: Number((halfWidth * 100).toFixed(1)),
  };
}

/**
 * Dynamically scores all 5 regimen strategy arms using Thompson Sampling
 * (Beta(alpha, beta)) + Contextual Linear Affinity (w_i · x_t) + LinUCB exploration bonus.
 */
export function selectBanditRegimen(params: {
  policy?: BanditPolicyState;
  contextVector: ContextVector5D;
  excludeArmIds?: BanditArmId[];
  scalpBoost?: number;
  concern?: string;
}): BanditRecommendation {
  const t0 = performance.now();
  const policy = params.policy ?? loadBanditPolicy();
  const x = params.contextVector;
  const excluded = new Set(params.excludeArmIds ?? []);
  const tTotal = policy.totalInteractions;
  const concernLower = (params.concern ?? '').toLowerCase();
  const isScalpContext =
    (params.scalpBoost ?? 0) >= 3.2 ||
    concernLower.includes('hair') ||
    concernLower.includes('scalp');

  const scored: ScoredBanditArm[] = BANDIT_ARM_DEFINITIONS.map((def) => {
    const state = policy.arms[def.armId];
    const stats = computeArmPosteriorStats(state);

    // 1) Stochastic Thompson sample from Beta(alpha, beta)
    const thompsonSample = sampleBeta(state.alpha, state.beta);

    // 2) Contextual dot-product affinity sigma(w · x)
    let dot = 0;
    for (let i = 0; i < 5; i++) {
      dot += state.weights[i] * x[i];
    }
    if (def.armId === 'follicle_repair_redensyl') {
      dot += isScalpContext ? 1.65 : -0.85;
    }
    const contextAffinity = sigmoid(dot * 1.45);

    // 3) LinUCB upper-confidence exploration bonus
    const ucbBonus = 0.16 * Math.sqrt(Math.log(tTotal + 2) / (state.pulls + 1));

    // Blend posterior Thompson sample, contextual fit, and UCB exploration bonus
    // As pulls increase, empirical Beta posterior dominates; at t=0, contextual fit leads cleanly.
    const posteriorWeight = clamp(0.28 + tTotal * 0.05, 0.28, 0.62);
    const contextWeight = 1 - posteriorWeight;

    const compositeScore =
      posteriorWeight * thompsonSample + contextWeight * contextAffinity + ucbBonus;

    return {
      definition: def,
      state,
      posteriorMeanPct: stats.meanPct,
      ciLowerPct: stats.ciLowerPct,
      ciUpperPct: stats.ciUpperPct,
      ciHalfWidthPct: stats.ciHalfWidthPct,
      thompsonSample: Number(thompsonSample.toFixed(3)),
      contextAffinity: Number(contextAffinity.toFixed(3)),
      ucbBonus: Number(ucbBonus.toFixed(3)),
      compositeScore: Number(compositeScore.toFixed(4)),
    };
  });

  // Sort eligible arms descending by composite Thompson+LinUCB score
  const eligible = scored.filter((item) => !excluded.has(item.definition.armId));
  const pool = eligible.length > 0 ? eligible : scored;
  const rankedArms = [...pool].sort((a, b) => b.compositeScore - a.compositeScore);
  const selectedArm = rankedArms[0];

  // Determine whether selection exploited the greedy mean+context policy or explored an uncertain arm
  const greedyBest = [...pool].sort((a, b) => {
    const greedyA = 0.5 * (a.posteriorMeanPct / 100) + 0.5 * a.contextAffinity;
    const greedyB = 0.5 * (b.posteriorMeanPct / 100) + 0.5 * b.contextAffinity;
    return greedyB - greedyA;
  })[0];

  const selectionMode: 'Exploit Best Policy' | 'Explore Arm' =
    selectedArm.definition.armId === greedyBest.definition.armId && excluded.size === 0
      ? 'Exploit Best Policy'
      : 'Explore Arm';

  const decisionLatencyMs = Math.max(0.2, Number((performance.now() - t0).toFixed(2)));

  return {
    selectedArm,
    rankedArms: [...scored].sort((a, b) => b.compositeScore - a.compositeScore),
    contextVector: x,
    selectionMode,
    decisionLatencyMs,
    apiCostInr: 0,
  };
}

/**
 * Online RL posterior update:
 *  - reward === 1 (Accept): alpha += 1, shifts weights w_a toward current context x_t
 *  - reward === 0 (Swap/Reject): beta += 1, penalizes weights w_a along current context x_t
 * Persists to localStorage and emits live update event.
 */
export function recordBanditReward(params: {
  armId: BanditArmId;
  reward: 0 | 1;
  contextVector: ContextVector5D;
  selectionMode: 'Exploit Best Policy' | 'Explore Arm';
}): BanditPolicyState {
  const prev = loadBanditPolicy();
  const prevArm = prev.arms[params.armId];
  const learningRate = 0.24;

  // Compute current contextual prediction before update
  let dot = 0;
  for (let i = 0; i < 5; i++) {
    dot += prevArm.weights[i] * params.contextVector[i];
  }
  const predicted = sigmoid(dot * 1.45);
  const tdError = params.reward - predicted;

  const updatedWeights = prevArm.weights.map((w, idx) =>
    Number(clamp(w + learningRate * tdError * params.contextVector[idx], -1.8, 1.8).toFixed(4))
  ) as ContextVector5D;

  const updatedArm: BanditArmState = {
    ...prevArm,
    alpha: prevArm.alpha + (params.reward === 1 ? 1 : 0),
    beta: prevArm.beta + (params.reward === 0 ? 1 : 0),
    pulls: prevArm.pulls + 1,
    rewards: prevArm.rewards + params.reward,
    rejections: prevArm.rejections + (params.reward === 0 ? 1 : 0),
    weights: updatedWeights,
  };

  const nextArms: Record<BanditArmId, BanditArmState> = {
    ...prev.arms,
    [params.armId]: updatedArm,
  };

  const totalInteractions = prev.totalInteractions + 1;
  const totalAccepts = prev.totalAccepts + params.reward;
  const totalSwaps = prev.totalSwaps + (params.reward === 0 ? 1 : 0);

  const armPosteriorMeans = {} as Record<BanditArmId, number>;
  for (const def of BANDIT_ARM_DEFINITIONS) {
    armPosteriorMeans[def.armId] = computeArmPosteriorStats(nextArms[def.armId]).meanPct;
  }

  const def = BANDIT_ARM_DEFINITIONS.find((d) => d.armId === params.armId)!;
  const nowLabel = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const historyPoint: BanditHistoryPoint = {
    step: totalInteractions,
    timestamp: nowLabel,
    armId: params.armId,
    armShortName: def.shortName,
    reward: params.reward,
    selectionMode: params.selectionMode,
    cumulativeWinRatePct: Number(((totalAccepts / totalInteractions) * 100).toFixed(1)),
    armPosteriorMeans,
  };

  const nextState: BanditPolicyState = {
    version: 1,
    totalInteractions,
    totalAccepts,
    totalSwaps,
    arms: nextArms,
    history: [...prev.history.slice(-24), historyPoint],
    lastUpdatedAt: nowLabel,
  };

  saveAndNotifyPolicy(nextState);
  return nextState;
}

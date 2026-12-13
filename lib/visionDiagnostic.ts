import { PILGRIM_SKUS, type PilgrimSKU } from '../data/skus.ts';
import type { WeatherSnapshot } from './ruleEngine.ts';
import {
  buildBiomarkerRetrievalQuery,
  computeLayeringTensor,
  runHybridVectorGraphSearch,
  type HybridSearchHit,
  type LayeringTensorResult,
} from './vectorGraphEngine.ts';

export interface BiomarkerTensor {
  erythemaRedness: number; // 0.0 - 5.0
  sebumCongestion: number; // 0.0 - 5.0
  hyperpigmentation: number; // 0.0 - 5.0
  tewlBarrierStress: number; // 0.0 - 5.0
  follicleScalpStress: number; // 0.0 - 5.0
}

export interface ShapFeatureAttribution {
  feature: keyof BiomarkerTensor;
  label: string;
  biomarkerScore: number;
  contributionPct: number;
  matchedActive: string;
  explanation: string;
}

export interface VisionRetrievedSku {
  sku: PilgrimSKU;
  cosineScore: number;
  bm25Score: number;
  rrfRank: number;
  primaryMoleculeDaltons: number;
  optimalPhLabel: string;
  shapAttributions: ShapFeatureAttribution[];
}

export interface VisionDiagnosticResult {
  presetId: string | null;
  label: string;
  analysisSource: 'Gemini 2.5 Flash Vision (Live)' | 'Deterministic Biomarker Pipeline';
  biomarkers: BiomarkerTensor;
  baseBiomarkers: BiomarkerTensor;
  weatherAdjustedTewlDelta: number;
  weatherAdjustedSebumDelta: number;
  clinicalSummary: string;
  safetyCautions: string[];
  retrievedSkus: VisionRetrievedSku[];
  recommendedSkuIds: string[];
  molecularLayering: LayeringTensorResult;
  retrievalLatencyMs: number;
  inferenceLatencyMs: number;
}

export interface VisionClinicalPreset {
  id: 'tzone_erythema' | 'heat_barrier' | 'scalp_thinning';
  label: string;
  shortTitle: string;
  clinicalContext: string;
  biomarkers: BiomarkerTensor;
  clinicalSummary: string;
  safetyCautions: string[];
}

export const BIOMARKER_META: Array<{
  key: keyof BiomarkerTensor;
  label: string;
  shortLabel: string;
}> = [
  { key: 'erythemaRedness', label: 'Erythema / Surface Redness', shortLabel: 'Erythema' },
  { key: 'sebumCongestion', label: 'Sebum & Pore Congestion', shortLabel: 'Sebum' },
  { key: 'hyperpigmentation', label: 'Hyperpigmentation / Marks', shortLabel: 'Pigmentation' },
  { key: 'tewlBarrierStress', label: 'TEWL Barrier Dehydration', shortLabel: 'TEWL Stress' },
  { key: 'follicleScalpStress', label: 'Follicle & Scalp Stress', shortLabel: 'Scalp Stress' },
];

export const VISION_CLINICAL_PRESETS: VisionClinicalPreset[] = [
  {
    id: 'tzone_erythema',
    label: 'Preset A: T-Zone Sebum + Post-Acne Erythema',
    shortTitle: 'T-Zone Sebum & Post-Acne Marks',
    clinicalContext:
      'Elevated forehead/nose lipid reflectance with localized post-blemish erythema and uneven tone.',
    biomarkers: {
      erythemaRedness: 3.6,
      sebumCongestion: 4.4,
      hyperpigmentation: 3.2,
      tewlBarrierStress: 1.8,
      follicleScalpStress: 0.4,
    },
    clinicalSummary:
      'High T-zone sebum reflectance paired with residual post-blemish redness. Vector-graph projection prioritizes non-stripping BHA cleansing, 10% Niacinamide sebum regulation, and featherlight Korean Rice Water hydration with daytime SPF 50.',
    safetyCautions: [
      'Avoid stacking 25% AHA/BHA Peel until localized erythema subsides below 2.5/5.0.',
    ],
  },
  {
    id: 'heat_barrier',
    label: 'Preset B: Heat-Induced Barrier Dehydration & Redness',
    shortTitle: 'Heat Barrier Dehydration',
    clinicalContext:
      'Micro-flaking along cheeks, diffuse warmth-triggered erythema, and compromised moisture retention.',
    biomarkers: {
      erythemaRedness: 4.1,
      sebumCongestion: 1.1,
      hyperpigmentation: 2.1,
      tewlBarrierStress: 4.5,
      follicleScalpStress: 0.3,
    },
    clinicalSummary:
      'Severe transepidermal water loss (TEWL) and reactive redness detected. Retrieval locks immediately onto 5% Ceramide Barrier Cream, Spanish Squalane lipid cushioning, and Multi-Weight Hyaluronic Acid while excluding high-strength acids.',
    safetyCautions: [
      'Pause all leave-on AHAs, BHAs, and Retinol for 7 days until TEWL stress stabilizes.',
      'Reapply broad-spectrum SPF 50 PA++++ every 3 hours during peak midday UV.',
    ],
  },
  {
    id: 'scalp_thinning',
    label: 'Preset C: Androgenic Follicle Thinning + Scalp Flaking',
    shortTitle: 'Follicle Thinning & Flaky Scalp',
    clinicalContext:
      'Visible crown part widening with perifollicular oil buildup and dry surface scalp scales.',
    biomarkers: {
      erythemaRedness: 1.8,
      sebumCongestion: 3.3,
      hyperpigmentation: 0.4,
      tewlBarrierStress: 1.5,
      follicleScalpStress: 4.7,
    },
    clinicalSummary:
      'Dominant follicle density and scalp buildup signature. Vector-graph traversal routes directly into the Scalp/Hair subgraph: weekly 2% Salicylic Acid Scalp Prep to clear follicular debris followed by nightly water-based 3% Redensyl + 4% Anagain Hair Growth Serum.',
    safetyCautions: [
      'Apply 3% Redensyl strictly on a clean, dry scalp — avoid occlusive hair oils immediately prior to application.',
    ],
  },
];

function clampBiomarker(val: number): number {
  return Number(Math.max(0, Math.min(5, val)).toFixed(1));
}

export function applyWeatherToBiomarkers(
  base: BiomarkerTensor,
  weather?: WeatherSnapshot | null
): {
  adjusted: BiomarkerTensor;
  tewlDelta: number;
  sebumDelta: number;
} {
  let tewlDelta = 0;
  let sebumDelta = 0;

  if (weather) {
    if (weather.tempC > 35 || weather.humidityPct < 35) {
      tewlDelta = weather.tempC >= 40 || weather.humidityPct <= 20 ? 0.8 : 0.5;
    }
    if (weather.humidityPct > 70) {
      sebumDelta = weather.humidityPct >= 82 ? 0.6 : 0.4;
    }
  }

  return {
    adjusted: {
      erythemaRedness: clampBiomarker(base.erythemaRedness),
      sebumCongestion: clampBiomarker(base.sebumCongestion + sebumDelta),
      hyperpigmentation: clampBiomarker(base.hyperpigmentation),
      tewlBarrierStress: clampBiomarker(base.tewlBarrierStress + tewlDelta),
      follicleScalpStress: clampBiomarker(base.follicleScalpStress),
    },
    tewlDelta,
    sebumDelta,
  };
}

/**
 * Computes SHAP-style normalized feature attribution weights (summing to 100%)
 * explaining mathematically why each Pilgrim SKU was selected for a 5D biomarker vector.
 */
export function computeSkuShapAttributions(
  sku: PilgrimSKU,
  biomarkers: BiomarkerTensor
): ShapFeatureAttribution[] {
  const keys = new Set(sku.actives.map((a) => a.active_key));
  const primaryActive = sku.actives[0]
    ? `${sku.actives[0].concentration} ${sku.actives[0].ingredient}`
    : sku.short_name;

  const rawWeights: Array<{
    feature: keyof BiomarkerTensor;
    label: string;
    score: number;
    affinity: number;
    explanation: string;
  }> = [
    {
      feature: 'follicleScalpStress',
      label: 'Follicle & Scalp Stress',
      score: biomarkers.follicleScalpStress,
      affinity:
        sku.category === 'Hair & Scalp'
          ? 2.2
          : keys.has('REDENSYL') || keys.has('ANAGAIN')
            ? 2.2
            : 0.05,
      explanation: 'Targets scalp micro-environment and follicular density look.',
    },
    {
      feature: 'sebumCongestion',
      label: 'Sebum & Pore Congestion',
      score: biomarkers.sebumCongestion,
      affinity:
        keys.has('NIACINAMIDE') || keys.has('SALICYLIC_ACID') || keys.has('TEA_TREE')
          ? 1.7
          : keys.has('RICE_WATER')
            ? 1.0
            : 0.2,
      explanation: 'Balances surface sebum reflectance and clears follicular oil.',
    },
    {
      feature: 'tewlBarrierStress',
      label: 'TEWL Barrier Stress',
      score: biomarkers.tewlBarrierStress,
      affinity:
        keys.has('CERAMIDES') || keys.has('SQUALANE') || keys.has('HYALURONIC_ACID')
          ? 1.9
          : keys.has('RICE_WATER') || keys.has('SPF_FILTERS')
            ? 1.1
            : 0.15,
      explanation: 'Replenishes humectants/lipids to curb transepidermal water loss.',
    },
    {
      feature: 'erythemaRedness',
      label: 'Erythema / Redness',
      score: biomarkers.erythemaRedness,
      affinity:
        keys.has('CERAMIDES') || keys.has('SQUALANE') || keys.has('NIACINAMIDE') || keys.has('RED_VINE')
          ? 1.5
          : keys.has('SPF_FILTERS')
            ? 1.1
            : 0.1,
      explanation: 'Supports calm, barrier-buffered cosmetic comfort without acid sting.',
    },
    {
      feature: 'hyperpigmentation',
      label: 'Hyperpigmentation / Marks',
      score: biomarkers.hyperpigmentation,
      affinity:
        keys.has('VITAMIN_C') || keys.has('ALPHA_ARBUTIN') || keys.has('SPF_FILTERS')
          ? 1.8
          : keys.has('NIACINAMIDE') || keys.has('AHA_BHA_PHA')
            ? 1.1
            : 0.15,
      explanation: 'Promotes visibly brighter, more uniform skin tone and UV defense.',
    },
  ];

  const scored = rawWeights.map((item) => ({
    ...item,
    rawContribution: Math.max(0.05, item.score * item.affinity),
  }));

  const topThree = scored
    .sort((a, b) => b.rawContribution - a.rawContribution)
    .slice(0, 3);

  const topThreeTotal = topThree.reduce((sum, s) => sum + s.rawContribution, 0) || 1;
  const normalized = topThree.map((s) => ({
    feature: s.feature,
    label: s.label,
    biomarkerScore: s.score,
    contributionPct: Math.max(1, Math.round((s.rawContribution / topThreeTotal) * 100)),
    matchedActive: primaryActive,
    explanation: s.explanation,
  }));

  // Guarantee top-3 SHAP feature weights sum strictly to 100%
  const pctSum = normalized.reduce((sum, item) => sum + item.contributionPct, 0);
  if (normalized.length > 0 && pctSum !== 100) {
    normalized[0].contributionPct = Math.max(1, normalized[0].contributionPct + (100 - pctSum));
  }

  return normalized;
}

/**
 * Projects a 5D Biomarker Tensor + live weather into the Hybrid Vector-Graph Engine,
 * filters out contraindicated high-strength peels during severe erythema/TEWL,
 * and computes Molecular Weight Layering Order + SHAP explanations.
 */
export function buildVisionDiagnosticReport(params: {
  presetId: string | null;
  label: string;
  analysisSource: VisionDiagnosticResult['analysisSource'];
  baseBiomarkers: BiomarkerTensor;
  clinicalSummary: string;
  safetyCautions: string[];
  weather?: WeatherSnapshot | null;
  inferenceLatencyMs: number;
  liveQueryVector?: number[];
  liveCorpusVectors?: Record<string, number[]>;
}): VisionDiagnosticResult {
  const { adjusted, tewlDelta, sebumDelta } = applyWeatherToBiomarkers(
    params.baseBiomarkers,
    params.weather
  );

  const retrievalQuery = buildBiomarkerRetrievalQuery(adjusted, params.weather);
  const search = runHybridVectorGraphSearch(retrievalQuery, {
    topK: PILGRIM_SKUS.length,
    liveQueryVector: params.liveQueryVector,
    liveCorpusVectors: params.liveCorpusVectors,
  });

  // Safety filter: exclude harsh chemical peels when barrier stress or redness is acute (>= 3.5)
  const avoidStrongPeel = adjusted.tewlBarrierStress >= 3.5 || adjusted.erythemaRedness >= 3.5;
  const isScalpDominant = adjusted.follicleScalpStress >= 3.5;

  const filteredHits: HybridSearchHit[] = search.hits.filter((hit) => {
    if (avoidStrongPeel && (hit.sku.sku_id === 'PIL-AHA-25' || hit.sku.sku_id === 'PIL-GLY-08')) {
      return false;
    }
    if (isScalpDominant) {
      return hit.sku.category === 'Hair & Scalp' || hit.sku.sku_id === 'PIL-NIA-10';
    }
    return hit.sku.category !== 'Hair & Scalp';
  });

  const selectedHits = (filteredHits.length >= 3 ? filteredHits : search.hits).slice(0, 4);
  const recommendedSkuIds = selectedHits.map((h) => h.sku.sku_id);

  // Ensure daytime SPF 50 is present in non-scalp regimens when pigmentation or redness is elevated
  if (
    !isScalpDominant &&
    (adjusted.hyperpigmentation >= 2.5 || adjusted.erythemaRedness >= 3.0) &&
    !recommendedSkuIds.includes('PIL-SPF-50')
  ) {
    const spfHit = search.hits.find((h) => h.sku.sku_id === 'PIL-SPF-50');
    if (spfHit) {
      selectedHits[selectedHits.length - 1] = spfHit;
      recommendedSkuIds[recommendedSkuIds.length - 1] = 'PIL-SPF-50';
    }
  }

  const retrievedSkus: VisionRetrievedSku[] = selectedHits.map((hit) => ({
    sku: hit.sku,
    cosineScore: hit.cosineScore,
    bm25Score: hit.bm25Score,
    rrfRank: hit.rrfRank,
    primaryMoleculeDaltons: hit.primaryMoleculeDaltons,
    optimalPhLabel: hit.optimalPhLabel,
    shapAttributions: computeSkuShapAttributions(hit.sku, adjusted),
  }));

  const molecularLayering = computeLayeringTensor(recommendedSkuIds);
  const dynamicCautions = [...params.safetyCautions];
  if (tewlDelta > 0 && params.weather) {
    dynamicCautions.push(
      `Live weather (${params.weather.tempC}°C · ${params.weather.humidityPct}% RH) elevated TEWL Barrier Stress by +${tewlDelta.toFixed(1)} points.`
    );
  }
  if (sebumDelta > 0 && params.weather) {
    dynamicCautions.push(
      `Live humidity (${params.weather.humidityPct}% RH) elevated Sebum Congestion by +${sebumDelta.toFixed(1)} points.`
    );
  }

  return {
    presetId: params.presetId,
    label: params.label,
    analysisSource: params.analysisSource,
    biomarkers: adjusted,
    baseBiomarkers: params.baseBiomarkers,
    weatherAdjustedTewlDelta: tewlDelta,
    weatherAdjustedSebumDelta: sebumDelta,
    clinicalSummary: params.clinicalSummary,
    safetyCautions: Array.from(new Set(dynamicCautions)),
    retrievedSkus,
    recommendedSkuIds,
    molecularLayering,
    retrievalLatencyMs: search.retrievalLatencyMs,
    inferenceLatencyMs: params.inferenceLatencyMs,
  };
}

import { PILGRIM_SKUS, SKU_MAP, type ActiveKey, type PilgrimSKU } from '../data/skus.ts';
import type { WeatherSnapshot } from './ruleEngine.ts';

export interface MoleculeSpec {
  active_key: ActiveKey;
  chemicalName: string;
  molecularWeightDaltons: number;
  optimalPhMin: number;
  optimalPhMax: number;
  solubility: 'Hydrophilic' | 'Lipophilic' | 'Amphiphilic';
  clinicalRole: string;
}

export const MOLECULE_NODE_MAP: Record<ActiveKey, MoleculeSpec> = {
  GLYCOLIC_ACID: {
    active_key: 'GLYCOLIC_ACID',
    chemicalName: 'Glycolic Acid (AHA)',
    molecularWeightDaltons: 76,
    optimalPhMin: 3.4,
    optimalPhMax: 4.0,
    solubility: 'Hydrophilic',
    clinicalRole: 'Smallest-molecule AHA for rapid corneocyte resurfacing',
  },
  AHA_BHA_PHA: {
    active_key: 'AHA_BHA_PHA',
    chemicalName: 'AHA / BHA / PHA Acid Complex',
    molecularWeightDaltons: 90,
    optimalPhMin: 3.2,
    optimalPhMax: 3.8,
    solubility: 'Amphiphilic',
    clinicalRole: 'High-strength multi-depth weekly chemical exfoliant',
  },
  NIACINAMIDE: {
    active_key: 'NIACINAMIDE',
    chemicalName: 'Niacinamide (Vitamin B3)',
    molecularWeightDaltons: 122,
    optimalPhMin: 5.0,
    optimalPhMax: 7.0,
    solubility: 'Hydrophilic',
    clinicalRole: 'Sebum modulator, pore refiner & ceramide precursor',
  },
  SALICYLIC_ACID: {
    active_key: 'SALICYLIC_ACID',
    chemicalName: 'Salicylic Acid (BHA)',
    molecularWeightDaltons: 138,
    optimalPhMin: 3.5,
    optimalPhMax: 4.2,
    solubility: 'Lipophilic',
    clinicalRole: 'Oil-soluble follicular decongestant for pores & scalp',
  },
  TEA_TREE: {
    active_key: 'TEA_TREE',
    chemicalName: 'Terpinen-4-ol (Australian Tea Tree)',
    molecularWeightDaltons: 154,
    optimalPhMin: 4.5,
    optimalPhMax: 6.0,
    solubility: 'Lipophilic',
    clinicalRole: 'Botanical clarifying oil for scalp freshness',
  },
  VITAMIN_C: {
    active_key: 'VITAMIN_C',
    chemicalName: '3-O-Ethyl Ascorbic Acid',
    molecularWeightDaltons: 204,
    optimalPhMin: 4.2,
    optimalPhMax: 5.5,
    solubility: 'Amphiphilic',
    clinicalRole: 'Stabilized antioxidant brightening active',
  },
  RED_VINE: {
    active_key: 'RED_VINE',
    chemicalName: 'Resveratrol (French Red Vine)',
    molecularWeightDaltons: 228,
    optimalPhMin: 5.0,
    optimalPhMax: 6.5,
    solubility: 'Lipophilic',
    clinicalRole: 'Polyphenol free-radical shield for overnight elasticity',
  },
  ALPHA_ARBUTIN: {
    active_key: 'ALPHA_ARBUTIN',
    chemicalName: 'Alpha Arbutin',
    molecularWeightDaltons: 272,
    optimalPhMin: 4.5,
    optimalPhMax: 6.5,
    solubility: 'Hydrophilic',
    clinicalRole: 'Gentle tyrosinase-pathway tone evening active',
  },
  RETINOL: {
    active_key: 'RETINOL',
    chemicalName: 'Encapsulated Retinol (Vitamin A)',
    molecularWeightDaltons: 286,
    optimalPhMin: 5.5,
    optimalPhMax: 6.5,
    solubility: 'Lipophilic',
    clinicalRole: 'Evening cellular-renewal & fine-line smoothing retinoid',
  },
  RICE_WATER: {
    active_key: 'RICE_WATER',
    chemicalName: 'Fermented Inositol & Amino Acids (Korean Rice Water)',
    molecularWeightDaltons: 180,
    optimalPhMin: 5.0,
    optimalPhMax: 6.5,
    solubility: 'Hydrophilic',
    clinicalRole: 'Featherlight humectant ferment for humid glass-skin bounce',
  },
  SPF_FILTERS: {
    active_key: 'SPF_FILTERS',
    chemicalName: 'Broad-Spectrum UV Filters (SPF 50 PA++++)',
    molecularWeightDaltons: 380,
    optimalPhMin: 5.5,
    optimalPhMax: 7.2,
    solubility: 'Lipophilic',
    clinicalRole: 'Final daytime film-forming photoprotection shield',
  },
  SQUALANE: {
    active_key: 'SQUALANE',
    chemicalName: 'Hydrogenated Olive Squalane',
    molecularWeightDaltons: 422,
    optimalPhMin: 5.5,
    optimalPhMax: 7.0,
    solubility: 'Lipophilic',
    clinicalRole: 'Bio-mimetic emollient locking TEWL without comedogenicity',
  },
  ANAGAIN: {
    active_key: 'ANAGAIN',
    chemicalName: 'Organic Pea Sprout Peptides (Anagain)',
    molecularWeightDaltons: 520,
    optimalPhMin: 5.0,
    optimalPhMax: 6.5,
    solubility: 'Hydrophilic',
    clinicalRole: 'Botanical scalp signaling peptide for hair density look',
  },
  CERAMIDES: {
    active_key: 'CERAMIDES',
    chemicalName: 'Ceramide NP Lipid Complex',
    molecularWeightDaltons: 582,
    optimalPhMin: 5.0,
    optimalPhMax: 6.2,
    solubility: 'Lipophilic',
    clinicalRole: 'Stratum corneum mortar lipid repairing stressed barriers',
  },
  REDENSYL: {
    active_key: 'REDENSYL',
    chemicalName: 'DHQG + EGCG2 Follicle Complex (Redensyl)',
    molecularWeightDaltons: 648,
    optimalPhMin: 5.0,
    optimalPhMax: 6.2,
    solubility: 'Hydrophilic',
    clinicalRole: 'Leave-in scalp density & root-vitality botanical complex',
  },
  HYALURONIC_ACID: {
    active_key: 'HYALURONIC_ACID',
    chemicalName: 'Multi-Weight Sodium Hyaluronate',
    molecularWeightDaltons: 12000,
    optimalPhMin: 5.0,
    optimalPhMax: 6.8,
    solubility: 'Hydrophilic',
    clinicalRole: 'Multi-depth humectant matrix binding up to 1000x water',
  },
};

export interface BipartiteEdge {
  skuId: string;
  skuName: string;
  activeKey: ActiveKey;
  chemicalName: string;
  concentrationLabel: string;
  weightNormalized: number;
  molecularWeightDaltons: number;
  optimalPhRange: [number, number];
  solubility: MoleculeSpec['solubility'];
}

export interface PhClashEdge {
  skuAId: string;
  skuAName: string;
  phA: number;
  skuBId: string;
  skuBName: string;
  phB: number;
  phDelta: number;
  severity: 'PH_CLASH' | 'COMPATIBLE';
  explanation: string;
}

export interface MolecularLayeringStep {
  stepIndex: number;
  skuId: string;
  shortName: string;
  category: PilgrimSKU['category'];
  minDaltons: number;
  phMidpoint: number;
  phRangeLabel: string;
  solubility: MoleculeSpec['solubility'];
  layeringReason: string;
}

export interface LayeringTensorResult {
  orderedSteps: MolecularLayeringStep[];
  phCompatibilityEdges: PhClashEdge[];
  hasPhClash: boolean;
  maxPhDelta: number;
}

export interface HybridSearchHit {
  sku: PilgrimSKU;
  cosineScore: number;
  bm25Score: number;
  denseRank: number;
  sparseRank: number;
  rrfScore: number;
  rrfRank: number;
  matchedTokens: string[];
  primaryMoleculeDaltons: number;
  optimalPhLabel: string;
}

export interface HybridSearchResponse {
  query: string;
  embeddingSource: 'Gemini Embedding (768-d)' | 'Deterministic Semantic 768-d Projection';
  vectorDimensions: number;
  retrievalLatencyMs: number;
  graphEdgeCount: number;
  hits: HybridSearchHit[];
}

const VECTOR_DIM = 768;

// Domain semantic anchors map dermatological concepts to stable orthogonal subspaces inside 768-d space
const SEMANTIC_CONCEPT_CLUSTERS: Array<{ terms: string[]; anchorBuckets: number[]; weight: number }> = [
  {
    terms: ['acne', 'pimple', 'sebum', 'oil', 'oily', 'pore', 'pores', 'blackhead', 'blemish', 'humid', 'humidity', 'monsoon', 'shine', 'greasy', 'niacinamide', 'zinc', 'salicylic', 'bha'],
    anchorBuckets: [12, 48, 96, 144, 212, 318, 412, 520],
    weight: 2.4,
  },
  {
    terms: ['dry', 'dryness', 'dehydration', 'dehydrated', 'tewl', 'barrier', 'flaky', 'flaking', 'tight', 'redness', 'erythema', 'burning', 'stinging', 'peeling', 'heat', 'heatwave', 'arid', 'el', 'nino', 'winter', 'squalane', 'ceramide', 'hyaluronic', 'calming', 'soothing'],
    anchorBuckets: [24, 72, 128, 196, 268, 356, 464, 588],
    weight: 2.5,
  },
  {
    terms: ['dark', 'spot', 'spots', 'pigmentation', 'hyperpigmentation', 'dull', 'dullness', 'brightening', 'glow', 'radiance', 'uneven', 'tone', 'tan', 'pollution', 'vitamin', 'ascorbic', 'arbutin', 'rice'],
    anchorBuckets: [36, 84, 152, 224, 304, 392, 496, 612],
    weight: 2.3,
  },
  {
    terms: ['aging', 'anti-aging', 'wrinkle', 'wrinkles', 'fine', 'lines', 'firmness', 'overnight', 'retinol', 'vine', 'resveratrol', 'eye', 'crow'],
    anchorBuckets: [54, 108, 176, 248, 332, 428, 536, 648],
    weight: 2.4,
  },
  {
    terms: ['exfoliate', 'exfoliation', 'peel', 'peeling', 'texture', 'rough', 'aha', 'pha', 'glycolic', 'lactic', 'resurface', 'clogged'],
    anchorBuckets: [66, 118, 188, 260, 344, 444, 552, 672],
    weight: 2.3,
  },
  {
    terms: ['hair', 'scalp', 'thinning', 'fall', 'shedding', 'dandruff', 'flakes', 'follicle', 'density', 'volume', 'androgenic', 'redensyl', 'anagain', 'tea', 'tree'],
    anchorBuckets: [78, 134, 204, 280, 368, 476, 596, 704],
    weight: 2.8,
  },
  {
    terms: ['sun', 'sunscreen', 'spf', 'uv', 'uva', 'uvb', 'matte', 'photoprotection', 'outdoor', 'commute', 'white', 'cast'],
    anchorBuckets: [90, 162, 236, 312, 404, 512, 624, 736],
    weight: 2.5,
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9%+]+/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2);
}

function fnv1aHash(str: string, seed = 2166136261): number {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Projects any clinical query or SKU clinical profile into a normalized 768-dimensional Float32Array.
 * Used both as zero-latency offline fallback and deterministic clinical projection space.
 */
export function encodeDeterministic768d(text: string): Float32Array {
  const vec = new Float32Array(VECTOR_DIM);
  const tokens = tokenize(text);

  // 1. Domain semantic concept subspace projection
  for (const token of tokens) {
    for (const cluster of SEMANTIC_CONCEPT_CLUSTERS) {
      if (cluster.terms.includes(token)) {
        for (const bucket of cluster.anchorBuckets) {
          vec[bucket] += cluster.weight;
        }
      }
    }

    // 2. Signed feature hashing for fine-grained lexical semantics (unigrams + character trigrams)
    const idx1 = fnv1aHash(token, 2166136261) % VECTOR_DIM;
    const sign1 = (fnv1aHash(token, 1337) & 1) === 0 ? 1 : -1;
    vec[idx1] += sign1 * 1.1;

    const idx2 = fnv1aHash(token + '_s', 97531) % VECTOR_DIM;
    const sign2 = (fnv1aHash(token + '_s', 4242) & 1) === 0 ? 1 : -1;
    vec[idx2] += sign2 * 0.7;
  }

  // 3. Token bigrams for compound INCI terms (e.g., "vitamin c", "hyaluronic acid", "hair fall")
  for (let i = 0; i < tokens.length - 1; i++) {
    const bigram = `${tokens[i]}_${tokens[i + 1]}`;
    const idx = fnv1aHash(bigram, 77773) % VECTOR_DIM;
    const sign = (fnv1aHash(bigram, 19) & 1) === 0 ? 1 : -1;
    vec[idx] += sign * 0.9;
  }

  // L2 normalization
  let normSq = 0;
  for (let i = 0; i < VECTOR_DIM; i++) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < VECTOR_DIM; i++) {
    vec[i] = vec[i] / norm;
  }
  return vec;
}

export function cosineSimilarity(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  // Clamp to [0, 1] for intuitive positive semantic similarity display
  return Math.max(0, Math.min(1, dot / denom));
}

function buildSkuDocumentText(sku: PilgrimSKU): string {
  const activesText = sku.actives
    .map((a) => `${a.concentration} ${a.ingredient} ${a.active_key} ${MOLECULE_NODE_MAP[a.active_key]?.clinicalRole ?? ''}`)
    .join(' ');
  return [
    sku.sku_id,
    sku.name,
    sku.short_name,
    sku.origin_line,
    sku.category,
    activesText,
    sku.suitable_for.join(' '),
    sku.climate_fit.join(' '),
    sku.asci_safe_claims.join(' '),
    sku.keywords.join(' '),
  ].join(' ');
}

interface IndexedSkuDoc {
  sku: PilgrimSKU;
  tokens: string[];
  termFreq: Map<string, number>;
  vector768: Float32Array;
}

// Precompute Gold-index dense 768-d vectors + BM25 corpus statistics once at module load
const INDEXED_CORPUS: IndexedSkuDoc[] = PILGRIM_SKUS.map((sku) => {
  const docText = buildSkuDocumentText(sku);
  const tokens = tokenize(docText);
  const termFreq = new Map<string, number>();
  for (const tok of tokens) {
    termFreq.set(tok, (termFreq.get(tok) ?? 0) + 1);
  }
  return {
    sku,
    tokens,
    termFreq,
    vector768: encodeDeterministic768d(docText),
  };
});

const AVG_DOC_LEN =
  INDEXED_CORPUS.reduce((sum, doc) => sum + doc.tokens.length, 0) / Math.max(1, INDEXED_CORPUS.length);

const DOC_FREQ = new Map<string, number>();
for (const doc of INDEXED_CORPUS) {
  for (const term of doc.termFreq.keys()) {
    DOC_FREQ.set(term, (DOC_FREQ.get(term) ?? 0) + 1);
  }
}

function computeBm25(queryTokens: string[], doc: IndexedSkuDoc): { score: number; matched: string[] } {
  const k1 = 1.5;
  const b = 0.75;
  const N = INDEXED_CORPUS.length;
  let score = 0;
  const matched = new Set<string>();

  for (const q of queryTokens) {
    const tf = doc.termFreq.get(q) ?? 0;
    if (tf === 0) continue;
    matched.add(q);
    const df = DOC_FREQ.get(q) ?? 0;
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    const numerator = tf * (k1 + 1);
    const denominator = tf + k1 * (1 - b + (b * doc.tokens.length) / AVG_DOC_LEN);
    score += idf * (numerator / denominator);
  }

  return { score, matched: Array.from(matched) };
}

export function getSkuMolecularStats(sku: PilgrimSKU): {
  minDaltons: number;
  phMin: number;
  phMax: number;
  phMidpoint: number;
  primarySolubility: MoleculeSpec['solubility'];
} {
  const specs = sku.actives
    .map((a) => MOLECULE_NODE_MAP[a.active_key])
    .filter((m): m is MoleculeSpec => Boolean(m));

  if (specs.length === 0) {
    return { minDaltons: 250, phMin: 5.2, phMax: 6.2, phMidpoint: 5.7, primarySolubility: 'Hydrophilic' };
  }

  const minDaltons = Math.min(...specs.map((s) => s.molecularWeightDaltons));
  // Primary active drives formulation target pH
  const primary = specs[0];
  return {
    minDaltons,
    phMin: primary.optimalPhMin,
    phMax: primary.optimalPhMax,
    phMidpoint: Number(((primary.optimalPhMin + primary.optimalPhMax) / 2).toFixed(2)),
    primarySolubility: primary.solubility,
  };
}

export function buildBipartiteGraph(): {
  skuNodeCount: number;
  moleculeNodeCount: number;
  edges: BipartiteEdge[];
} {
  const edges: BipartiteEdge[] = [];
  const activeSet = new Set<ActiveKey>();

  for (const sku of PILGRIM_SKUS) {
    for (const active of sku.actives) {
      const spec = MOLECULE_NODE_MAP[active.active_key];
      if (!spec) continue;
      activeSet.add(active.active_key);
      const numericPct = parseFloat(active.concentration.replace(/[^0-9.]/g, '')) || 1;
      edges.push({
        skuId: sku.sku_id,
        skuName: sku.short_name,
        activeKey: active.active_key,
        chemicalName: spec.chemicalName,
        concentrationLabel: active.concentration,
        weightNormalized: Number(Math.min(1, numericPct / 25).toFixed(2)),
        molecularWeightDaltons: spec.molecularWeightDaltons,
        optimalPhRange: [spec.optimalPhMin, spec.optimalPhMax],
        solubility: spec.solubility,
      });
    }
  }

  return {
    skuNodeCount: PILGRIM_SKUS.length,
    moleculeNodeCount: activeSet.size,
    edges,
  };
}

/**
 * Computes pairwise pH clash deltas (|pH_A - pH_B| > 1.5) and orders routine steps by
 * molecular penetration physics (Cleanser -> lightest Daltons hydrophilic -> heavier lipophilic -> SPF).
 */
export function computeLayeringTensor(skuIds: string[]): LayeringTensorResult {
  const uniqueSkus = Array.from(new Set(skuIds))
    .map((id) => SKU_MAP[id])
    .filter((s): s is PilgrimSKU => Boolean(s));

  const phCompatibilityEdges: PhClashEdge[] = [];
  let maxPhDelta = 0;

  for (let i = 0; i < uniqueSkus.length; i++) {
    for (let j = i + 1; j < uniqueSkus.length; j++) {
      const a = uniqueSkus[i];
      const b = uniqueSkus[j];
      // Skip face vs scalp pairs
      if ((a.category === 'Hair & Scalp') !== (b.category === 'Hair & Scalp')) continue;

      const statsA = getSkuMolecularStats(a);
      const statsB = getSkuMolecularStats(b);
      const delta = Number(Math.abs(statsA.phMidpoint - statsB.phMidpoint).toFixed(2));
      if (delta > maxPhDelta) maxPhDelta = delta;

      const isClash = delta > 1.5;
      phCompatibilityEdges.push({
        skuAId: a.sku_id,
        skuAName: a.short_name,
        phA: statsA.phMidpoint,
        skuBId: b.sku_id,
        skuBName: b.short_name,
        phB: statsB.phMidpoint,
        phDelta: delta,
        severity: isClash ? 'PH_CLASH' : 'COMPATIBLE',
        explanation: isClash
          ? `|pH ${statsA.phMidpoint} − pH ${statsB.phMidpoint}| = ${delta} (> 1.5 threshold): separate across AM/PM or alternate nights to prevent pH buffering loss and barrier sting.`
          : `|pH ${statsA.phMidpoint} − pH ${statsB.phMidpoint}| = ${delta} (≤ 1.5): chemically compatible pH window.`,
      });
    }
  }

  // Order by formulation vehicle stage first, then smallest molecular weight (Daltons) -> heaviest occlusive
  const vehicleStageRank = (sku: PilgrimSKU): number => {
    if (sku.category === 'Cleanser') return 1;
    if (sku.category === 'Exfoliant') return 2;
    if (sku.category === 'Serum') return 3;
    if (sku.category === 'Treatment Cream') return 4;
    if (sku.category === 'Moisturizer') return 5;
    if (sku.category === 'Sunscreen') return 6;
    return 7; // Hair & Scalp
  };

  const sorted = [...uniqueSkus].sort((a, b) => {
    const stageDiff = vehicleStageRank(a) - vehicleStageRank(b);
    if (stageDiff !== 0) return stageDiff;
    const statsA = getSkuMolecularStats(a);
    const statsB = getSkuMolecularStats(b);
    // Hydrophilic penetrates before lipophilic; lighter Daltons before heavier
    const solRank = (s: MoleculeSpec['solubility']) =>
      s === 'Hydrophilic' ? 0 : s === 'Amphiphilic' ? 1 : 2;
    if (solRank(statsA.primarySolubility) !== solRank(statsB.primarySolubility)) {
      return solRank(statsA.primarySolubility) - solRank(statsB.primarySolubility);
    }
    return statsA.minDaltons - statsB.minDaltons;
  });

  const orderedSteps: MolecularLayeringStep[] = sorted.map((sku, idx) => {
    const stats = getSkuMolecularStats(sku);
    let layeringReason = `${stats.primarySolubility} active (${stats.minDaltons} Da) penetrates cleanly before heavier lipids.`;
    if (sku.category === 'Cleanser') {
      layeringReason = 'Prep step: clears surface oil/PM2.5 grime to optimize active diffusion.';
    } else if (sku.category === 'Sunscreen') {
      layeringReason = 'Final AM occlusive UV film — always applied last over all serums and moisturizers.';
    } else if (sku.category === 'Moisturizer') {
      layeringReason = `Seal step (${stats.minDaltons} Da lipid/humectant matrix) locks lower-Dalton actives and limits TEWL.`;
    } else if (sku.category === 'Hair & Scalp') {
      layeringReason = `Direct scalp follicle pathway (${stats.minDaltons} Da ${stats.primarySolubility.toLowerCase()} delivery).`;
    }

    return {
      stepIndex: idx + 1,
      skuId: sku.sku_id,
      shortName: sku.short_name,
      category: sku.category,
      minDaltons: stats.minDaltons,
      phMidpoint: stats.phMidpoint,
      phRangeLabel: `pH ${stats.phMin}–${stats.phMax}`,
      solubility: stats.primarySolubility,
      layeringReason,
    };
  });

  return {
    orderedSteps,
    phCompatibilityEdges: phCompatibilityEdges.sort((a, b) => b.phDelta - a.phDelta),
    hasPhClash: phCompatibilityEdges.some((e) => e.severity === 'PH_CLASH'),
    maxPhDelta,
  };
}

/**
 * Hybrid Dense (768-d Cosine) + Sparse (BM25) retrieval fused with Reciprocal Rank Fusion (RRF, k=60).
 */
export function runHybridVectorGraphSearch(
  query: string,
  options?: {
    topK?: number;
    liveQueryVector?: number[];
    liveCorpusVectors?: Record<string, number[]>;
  }
): HybridSearchResponse {
  const start = performance.now();
  const topK = Math.max(1, Math.min(16, options?.topK ?? 5));
  const queryTokens = tokenize(query);

  const useLiveEmbeddings =
    Boolean(options?.liveQueryVector?.length) &&
    Boolean(options?.liveCorpusVectors) &&
    Object.keys(options?.liveCorpusVectors ?? {}).length >= PILGRIM_SKUS.length;

  const queryVec = useLiveEmbeddings
    ? options!.liveQueryVector!
    : encodeDeterministic768d(query);

  const rawScores = INDEXED_CORPUS.map((doc) => {
    const docVec = useLiveEmbeddings
      ? options!.liveCorpusVectors![doc.sku.sku_id] ?? doc.vector768
      : doc.vector768;
    const cosineScore = cosineSimilarity(queryVec, docVec);
    const bm25 = computeBm25(queryTokens, doc);
    return {
      sku: doc.sku,
      cosineScore,
      bm25Score: bm25.score,
      matchedTokens: bm25.matched,
    };
  });

  // Compute dense ranks (1-indexed)
  const denseSorted = [...rawScores].sort((a, b) => b.cosineScore - a.cosineScore);
  const denseRankMap = new Map<string, number>();
  denseSorted.forEach((item, idx) => denseRankMap.set(item.sku.sku_id, idx + 1));

  // Compute sparse BM25 ranks (1-indexed)
  const sparseSorted = [...rawScores].sort((a, b) => b.bm25Score - a.bm25Score);
  const sparseRankMap = new Map<string, number>();
  sparseSorted.forEach((item, idx) => sparseRankMap.set(item.sku.sku_id, idx + 1));

  // Reciprocal Rank Fusion (k = 60)
  const RRF_K = 60;
  const fused = rawScores
    .map((item) => {
      const denseRank = denseRankMap.get(item.sku.sku_id) ?? 16;
      const sparseRank = sparseRankMap.get(item.sku.sku_id) ?? 16;
      // Weight semantic cosine slightly higher when BM25 has zero lexical overlap
      const rrfScore =
        1 / (RRF_K + denseRank) + (item.bm25Score > 0 ? 1 / (RRF_K + sparseRank) : 0.25 / (RRF_K + sparseRank));
      const molStats = getSkuMolecularStats(item.sku);
      return {
        sku: item.sku,
        cosineScore: Number(item.cosineScore.toFixed(4)),
        bm25Score: Number(item.bm25Score.toFixed(3)),
        denseRank,
        sparseRank,
        rrfScore: Number(rrfScore.toFixed(5)),
        rrfRank: 0,
        matchedTokens: item.matchedTokens,
        primaryMoleculeDaltons: molStats.minDaltons,
        optimalPhLabel: `pH ${molStats.phMin}–${molStats.phMax}`,
      };
    })
    .sort((a, b) => b.rrfScore - a.rrfScore || b.cosineScore - a.cosineScore);

  const hits: HybridSearchHit[] = fused.slice(0, topK).map((h, idx) => ({
    ...h,
    rrfRank: idx + 1,
  }));

  const graph = buildBipartiteGraph();
  const retrievalLatencyMs = Number(Math.max(0.4, performance.now() - start).toFixed(2));

  return {
    query,
    embeddingSource: useLiveEmbeddings
      ? 'Gemini Embedding (768-d)'
      : 'Deterministic Semantic 768-d Projection',
    vectorDimensions: queryVec.length,
    retrievalLatencyMs,
    graphEdgeCount: graph.edges.length,
    hits,
  };
}

export function buildBiomarkerRetrievalQuery(
  biomarkers: {
    erythemaRedness: number;
    sebumCongestion: number;
    hyperpigmentation: number;
    tewlBarrierStress: number;
    follicleScalpStress: number;
  },
  weather?: WeatherSnapshot | null
): string {
  const parts: string[] = [];

  if (biomarkers.follicleScalpStress >= 3.0) {
    parts.push('hair thinning scalp flaking androgenic follicle redensyl anagain salicylic scalp');
  }
  if (biomarkers.sebumCongestion >= 2.8) {
    parts.push('excess oil sebum congestion enlarged pores acne niacinamide zinc salicylic cleanser');
  }
  if (biomarkers.tewlBarrierStress >= 2.8) {
    parts.push('barrier dehydration tewl dryness flaking squalane ceramide hyaluronic calming moisturizer');
  }
  if (biomarkers.erythemaRedness >= 2.8) {
    parts.push('redness erythema sensitive calming ceramide squalane gentle non-stripping barrier');
  }
  if (biomarkers.hyperpigmentation >= 2.5) {
    parts.push('dark spots hyperpigmentation post-acne marks uneven tone vitamin c alpha arbutin spf 50');
  }
  if (weather) {
    if (weather.tempC > 35 || weather.humidityPct < 35) {
      parts.push('arid heatwave low humidity tewl barrier lock squalane hyaluronic spf 50');
    } else if (weather.humidityPct > 70) {
      parts.push('high humidity monsoon lightweight non-greasy niacinamide rice water matte spf');
    }
  }

  return parts.length > 0
    ? parts.join(' ')
    : 'balanced daily radiance hydration niacinamide vitamin c rice water spf 50';
}

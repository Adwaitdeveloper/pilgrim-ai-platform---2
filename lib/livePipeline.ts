import type { MedallionEtlRunReport } from './dataPipeline.ts';
import type { EvalScorecard } from './evalHarness.ts';
import type {
  BundleArchitectPayload,
  BundleArchitectResult,
  CxTriagePayload,
  CxTriageResult,
  HybridSearchApiResult,
  RegionalCampaignResult,
  StorefrontPayload,
  StorefrontResult,
  TelemetryMetrics,
  VisionDiagnosticApiResult,
} from './llmService.ts';
import type { WeatherSnapshot } from './ruleEngine.ts';
import {
  computeLayeringTensor,
  runHybridVectorGraphSearch,
  type HybridSearchResponse,
  type LayeringTensorResult,
} from './vectorGraphEngine.ts';

/* ============================================================================
 * UNIFIED REAL-TIME AI PIPELINE & LIVE SESSION TELEMETRY STORE
 * - Zero hardcoded/fake counters: starts at 0 calls, ₹0.0000 spend, 0 tickets.
 * - Executes live server-side Gemini 2.5 Flash via /api/analyze (keeping
 *   GEMINI_API_KEY strictly on the server) and records true performance.now()
 *   latency + real usageMetadata token counts on every click.
 * ========================================================================== */

export type LiveChannel =
  | 'gemini_flash_text'
  | 'gemini_vision'
  | 'vector_graph'
  | 'medallion_etl'
  | 'open_meteo_live';

export interface LiveCallRecord {
  id: string;
  timestamp: string;
  channel: LiveChannel;
  operation: string;
  source: string;
  latencyMs: number;
  retrievalMs: number;
  inputTokens: number;
  outputTokens: number;
  costInr: number;
  faithfulnessPct?: number;
}

export interface CxRootCauseCounts {
  activeMisuse: number;
  purgingVsIrritation: number;
  climateMismatch: number;
  safeInquiry: number;
}

export interface SessionTelemetryState {
  geminiKeyConfigured: boolean | null;
  totalCalls: number;
  liveGeminiCalls: number;
  fallbackCalls: number;
  weatherCalls: number;
  etlRuns: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalSpendInr: number;
  channelSpendInr: Record<LiveChannel, number>;
  channelCounts: Record<LiveChannel, number>;
  lastRetrievalMs: number | null;
  lastLlmMs: number | null;
  avgLlmMs: number | null;
  latestEval: EvalScorecard | null;
  cxCounts: CxRootCauseCounts;
  evalHistory: Array<{
    runLabel: string;
    faithfulnessPct: number;
    retrievalMs: number;
  }>;
  auditLog: LiveCallRecord[];
}

export function createInitialSessionState(): SessionTelemetryState {
  return {
    geminiKeyConfigured: null,
    totalCalls: 0,
    liveGeminiCalls: 0,
    fallbackCalls: 0,
    weatherCalls: 0,
    etlRuns: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalSpendInr: 0,
    channelSpendInr: {
      gemini_flash_text: 0,
      gemini_vision: 0,
      vector_graph: 0,
      medallion_etl: 0,
      open_meteo_live: 0,
    },
    channelCounts: {
      gemini_flash_text: 0,
      gemini_vision: 0,
      vector_graph: 0,
      medallion_etl: 0,
      open_meteo_live: 0,
    },
    lastRetrievalMs: null,
    lastLlmMs: null,
    avgLlmMs: null,
    latestEval: null,
    cxCounts: {
      activeMisuse: 0,
      purgingVsIrritation: 0,
      climateMismatch: 0,
      safeInquiry: 0,
    },
    evalHistory: [],
    auditLog: [],
  };
}

export function getCxRootCauseTotal(counts: CxRootCauseCounts): number {
  return (
    counts.activeMisuse +
    counts.purgingVsIrritation +
    counts.climateMismatch +
    counts.safeInquiry
  );
}

export function classifyCxRootCause(
  safetyStatus: 'CRITICAL' | 'CAUTION' | 'SAFE',
  tags: string[],
  ticketText: string
): keyof CxRootCauseCounts {
  const combined = `${tags.join(' ')} ${ticketText}`.toLowerCase();
  if (
    safetyStatus === 'CRITICAL' ||
    combined.includes('misuse') ||
    combined.includes('conflict') ||
    combined.includes('peel') ||
    combined.includes('retinol')
  ) {
    return 'activeMisuse';
  }
  if (
    combined.includes('shedding') ||
    combined.includes('purg') ||
    combined.includes('redensyl') ||
    combined.includes('irritation')
  ) {
    return 'purgingVsIrritation';
  }
  if (
    combined.includes('humid') ||
    combined.includes('weather') ||
    combined.includes('heat') ||
    combined.includes('mumbai') ||
    combined.includes('dry')
  ) {
    return 'climateMismatch';
  }
  return 'safeInquiry';
}

export function recordLivePipelineEvent(
  state: SessionTelemetryState,
  event: {
    channel: LiveChannel;
    operation: string;
    source: string;
    latencyMs: number;
    retrievalMs?: number;
    inputTokens?: number;
    outputTokens?: number;
    costInr?: number;
    evalScorecard?: EvalScorecard;
    cxCategory?: keyof CxRootCauseCounts;
  }
): SessionTelemetryState {
  const nowLabel = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const inputTokens = event.inputTokens ?? 0;
  const outputTokens = event.outputTokens ?? 0;
  const costInr = Number((event.costInr ?? 0).toFixed(4));
  const retrievalMs = Number(
    (event.retrievalMs ?? event.evalScorecard?.latencyBreakdown.retrievalGraphMs ?? 0).toFixed(1)
  );
  const latencyMs = Math.max(1, Math.round(event.latencyMs));

  const isGeminiLive = event.source.toLowerCase().includes('gemini') && event.source.toLowerCase().includes('live');
  const isFallback = event.source.toLowerCase().includes('fallback');
  const isLlmCall = event.channel === 'gemini_flash_text' || event.channel === 'gemini_vision';

  const prevLlmCount =
    state.channelCounts.gemini_flash_text + state.channelCounts.gemini_vision;
  const nextAvgLlmMs = isLlmCall
    ? Math.round(
        ((state.avgLlmMs ?? 0) * prevLlmCount + latencyMs) / (prevLlmCount + 1)
      )
    : state.avgLlmMs;

  const nextCxCounts: CxRootCauseCounts = event.cxCategory
    ? {
        ...state.cxCounts,
        [event.cxCategory]: state.cxCounts[event.cxCategory] + 1,
      }
    : state.cxCounts;

  const nextEvalHistory = event.evalScorecard
    ? [
        ...state.evalHistory,
        {
          runLabel: `#${state.evalHistory.length + 1}`,
          faithfulnessPct: event.evalScorecard.contextFaithfulnessPct,
          retrievalMs: Math.max(1, event.evalScorecard.latencyBreakdown.retrievalGraphMs),
        },
      ].slice(-8)
    : state.evalHistory;

  const record: LiveCallRecord = {
    id: `call-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowLabel,
    channel: event.channel,
    operation: event.operation,
    source: event.source,
    latencyMs,
    retrievalMs,
    inputTokens,
    outputTokens,
    costInr,
    faithfulnessPct: event.evalScorecard?.contextFaithfulnessPct,
  };

  return {
    ...state,
    totalCalls: state.totalCalls + 1,
    liveGeminiCalls: state.liveGeminiCalls + (isGeminiLive ? 1 : 0),
    fallbackCalls: state.fallbackCalls + (isFallback ? 1 : 0),
    weatherCalls: state.weatherCalls + (event.channel === 'open_meteo_live' ? 1 : 0),
    etlRuns: state.etlRuns + (event.channel === 'medallion_etl' ? 1 : 0),
    totalInputTokens: state.totalInputTokens + inputTokens,
    totalOutputTokens: state.totalOutputTokens + outputTokens,
    totalSpendInr: Number((state.totalSpendInr + costInr).toFixed(4)),
    channelSpendInr: {
      ...state.channelSpendInr,
      [event.channel]: Number((state.channelSpendInr[event.channel] + costInr).toFixed(4)),
    },
    channelCounts: {
      ...state.channelCounts,
      [event.channel]: state.channelCounts[event.channel] + 1,
    },
    lastRetrievalMs: retrievalMs > 0 ? retrievalMs : state.lastRetrievalMs,
    lastLlmMs: isLlmCall ? latencyMs : state.lastLlmMs,
    avgLlmMs: nextAvgLlmMs,
    latestEval: event.evalScorecard ?? state.latestEval,
    cxCounts: nextCxCounts,
    evalHistory: nextEvalHistory,
    auditLog: [record, ...state.auditLog].slice(0, 20),
  };
}

/**
 * Checks whether the Express backend has a live GEMINI_API_KEY configured (boolean only, never exposes secrets).
 */
export async function checkServerGeminiHealth(): Promise<{
  ok: boolean;
  geminiKeyConfigured: boolean;
}> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, geminiKeyConfigured: false };
    const data = (await res.json()) as { status?: string; geminiKeyConfigured?: boolean };
    return {
      ok: data.status === 'ok',
      geminiKeyConfigured: Boolean(data.geminiKeyConfigured),
    };
  } catch {
    return { ok: false, geminiKeyConfigured: false };
  }
}

async function postAnalyze<T>(payload: Record<string, unknown>): Promise<{
  data: T;
  clientRoundTripMs: number;
}> {
  const start = performance.now();
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  const clientRoundTripMs = Math.max(1, Math.round(performance.now() - start));
  if (!res.ok) {
    throw new Error(
      typeof json?.error === 'string' ? json.error : 'Live analysis request failed.'
    );
  }
  return { data: json as T, clientRoundTripMs };
}

export async function executeCxTriagePipeline(payload: CxTriagePayload): Promise<{
  result: CxTriageResult;
  roundTripMs: number;
}> {
  const { data, clientRoundTripMs } = await postAnalyze<CxTriageResult>({
    mode: 'cx_triage',
    ticketText: payload.ticketText,
    selectedSkuIds: payload.selectedSkuIds,
  });
  return { result: data, roundTripMs: clientRoundTripMs };
}

export async function executeBundleArchitectPipeline(payload: BundleArchitectPayload): Promise<{
  result: BundleArchitectResult;
  roundTripMs: number;
}> {
  const { data, clientRoundTripMs } = await postAnalyze<BundleArchitectResult>({
    mode: 'bundle_architect',
    concern: payload.concern,
    climate: payload.climate,
    marginGoal: payload.marginGoal,
  });
  return { result: data, roundTripMs: clientRoundTripMs };
}

export async function executeRegionalCampaignPipeline(hubId: string): Promise<{
  result: RegionalCampaignResult;
  roundTripMs: number;
}> {
  const { data, clientRoundTripMs } = await postAnalyze<RegionalCampaignResult>({
    mode: 'regional_campaign',
    hubId,
  });
  return { result: data, roundTripMs: clientRoundTripMs };
}

export async function executeStorefrontPipeline(payload: StorefrontPayload): Promise<{
  result: StorefrontResult;
  roundTripMs: number;
}> {
  const { data, clientRoundTripMs } = await postAnalyze<StorefrontResult>({
    mode: 'storefront_recommend',
    concern: payload.concern,
    climate: payload.climate,
    includeConflictDemo: payload.includeConflictDemo,
    weather: payload.weather,
  });
  return { result: data, roundTripMs: clientRoundTripMs };
}

export async function executeVisionDiagnosticPipeline(params: {
  presetId?: string;
  imageBase64?: string;
  mimeType?: string;
  weather?: WeatherSnapshot;
}): Promise<{
  result: VisionDiagnosticApiResult;
  roundTripMs: number;
}> {
  const { data, clientRoundTripMs } = await postAnalyze<VisionDiagnosticApiResult>({
    mode: 'vision_diagnostic',
    presetId: params.presetId,
    imageBase64: params.imageBase64,
    mimeType: params.mimeType,
    weather: params.weather,
  });
  return { result: data, roundTripMs: clientRoundTripMs };
}

export async function executeHybridVectorGraphPipeline(
  query: string,
  topK = 5
): Promise<{
  result: HybridSearchApiResult;
  roundTripMs: number;
}> {
  const start = performance.now();
  try {
    const { data, clientRoundTripMs } = await postAnalyze<HybridSearchApiResult>({
      mode: 'hybrid_search',
      query,
      topK,
    });
    return { result: data, roundTripMs: clientRoundTripMs };
  } catch {
    // Pure local deterministic Vector-Graph fallback if network drops
    const search: HybridSearchResponse = runHybridVectorGraphSearch(query, { topK });
    const layeringTensor: LayeringTensorResult = computeLayeringTensor(
      search.hits.map((h) => h.sku.sku_id)
    );
    return {
      result: { mode: 'hybrid_search', search, layeringTensor },
      roundTripMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }
}

export async function executeMedallionEtlPipeline(): Promise<{
  report: MedallionEtlRunReport;
  roundTripMs: number;
}> {
  const { data, clientRoundTripMs } = await postAnalyze<{
    mode: 'run_etl';
    report: MedallionEtlRunReport;
  }>({
    mode: 'run_etl',
  });
  return { report: data.report, roundTripMs: clientRoundTripMs };
}

export function telemetryToEvent(
  channel: LiveChannel,
  operation: string,
  telemetry: TelemetryMetrics,
  evalScorecard: EvalScorecard,
  roundTripMs: number,
  cxCategory?: keyof CxRootCauseCounts
) {
  return {
    channel,
    operation,
    source: telemetry.source,
    latencyMs: telemetry.latencyMs > 0 ? telemetry.latencyMs : roundTripMs,
    retrievalMs: evalScorecard.latencyBreakdown.retrievalGraphMs,
    inputTokens: telemetry.inputTokens,
    outputTokens: telemetry.outputTokens,
    costInr: telemetry.costInr,
    evalScorecard,
    cxCategory,
  };
}

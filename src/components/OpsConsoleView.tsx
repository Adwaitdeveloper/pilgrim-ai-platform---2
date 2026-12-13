import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  GitBranch,
  Loader2,
  MapPin,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { REGIONAL_HUB_MAP, REGIONAL_SALES_HUBS } from '../../data/regionalSales';
import { PILGRIM_SKUS, SKU_MAP } from '../../data/skus';
import type { MedallionEtlRunReport } from '../../lib/dataPipeline';
import {
  downloadCsvReport,
  downloadJsonReport,
  simulateBusinessRoi,
} from '../../lib/finopsTracker';
import {
  classifyCxRootCause,
  executeBundleArchitectPipeline,
  executeCxTriagePipeline,
  executeHybridVectorGraphPipeline,
  executeMedallionEtlPipeline,
  executeRegionalCampaignPipeline,
  getCxRootCauseTotal,
  telemetryToEvent,
  type SessionTelemetryState,
} from '../../lib/livePipeline';
import type {
  BundleArchitectResult,
  CxTriageResult,
  HybridSearchApiResult,
  RegionalCampaignResult,
} from '../../lib/llmService';
import type { LiveEventInput } from '../App';
import {
  BANDIT_ARM_DEFINITIONS,
  BANDIT_UPDATED_EVENT,
  CONTEXT_DIMENSION_LABELS,
  computeArmPosteriorStats,
  loadBanditPolicy,
  resetBanditPolicy,
  type BanditPolicyState,
} from '../lib/contextualBandit';
import {
  AreaComparisonChart,
  BanditPosteriorChart,
  HeatmapMatrix,
  ReferenceBarChart,
  ReferenceProgressBars,
  ReferenceRingProgress,
  ReferenceTrendLineChart,
  RoiGaugeChart,
  WaterfallChart,
} from './Charts';
import { IndiaHubMap } from './IndiaHubMap';
import type { OpsTabId } from './InterviewerBriefingView';

const PRESET_TICKETS = [
  {
    id: 'peel-retinol',
    label: 'Peel + Retinol Stinging',
    shortDesc: '25% AHA Peel + 0.5% Retinol same night',
    ticketText:
      'I bought your 25% AHA BHA PHA Peeling Solution and 0.5% Retinol Night Cream last week. I used the peel for 10 minutes last night and immediately applied the retinol night cream after washing it off. Now my cheeks are stinging, red, and peeling badly! I want a refund and am posting a 1-star review.',
    skuIds: ['PIL-AHA-25', 'PIL-RET-05'],
  },
  {
    id: 'redensyl-shedding',
    label: 'Redensyl Week 2 Shedding',
    shortDesc: 'Concerned customer seeing early hair fall',
    ticketText:
      'Hi Pilgrim team, I have been using the Redensyl 3% + Anagain 4% Hair Growth Serum every night for 15 days now. Today while combing I noticed slightly more hair strands falling than usual. Is this serum damaging my roots? Should I stop using it immediately?',
    skuIds: ['PIL-REDEN-HAIR'],
  },
  {
    id: 'vitc-niacinamide-mumbai',
    label: 'Vitamin C + Niacinamide Humidity',
    shortDesc: 'Layering query for humid coastal climate',
    ticketText:
      'Hello! I live in Mumbai where it gets super humid by 10 AM. Can I layer your 10% Vitamin C Face Serum and 10% Niacinamide + 1% Zinc Serum together in the morning, or will they cancel each other out and make my skin greasy?',
    skuIds: ['PIL-VITC-10', 'PIL-NIA-10'],
  },
];

const PRESET_BUNDLES = [
  {
    label: 'Mumbai Oil & Glow (High Margin)',
    concern: 'Excess Oil, Enlarged Pores & Dullness',
    climate: 'Mumbai - High Humidity',
    marginGoal: 'High Margin (65%+)' as const,
  },
  {
    label: 'Delhi Dry Anti-Aging (High Margin)',
    concern: 'Fine Lines, Dryness & Barrier Support',
    climate: 'Delhi - Dry & Polluted',
    marginGoal: 'High Margin (65%+)' as const,
  },
  {
    label: 'Scalp Detox & Hair Density',
    concern: 'Hair Thinning & Flaky Oily Scalp',
    climate: 'Bengaluru - Mild & Temperate',
    marginGoal: 'Balanced AOV Lift' as const,
  },
];

const CONCERNS = [
  'Excess Oil, Enlarged Pores & Dullness',
  'Dark Spots & Uneven Skin Tone',
  'Fine Lines, Dryness & Barrier Support',
  'Acne-Prone & Clogged Pores',
  'Hair Thinning & Flaky Oily Scalp',
];

const CLIMATES = [
  'Mumbai - High Humidity',
  'Delhi - Dry & Polluted',
  'Bengaluru - Mild & Temperate',
  'Chennai - Hot & Humid',
  'Jaipur - Arid Heat',
];

const MARGIN_GOALS = [
  'High Margin (65%+)',
  'Balanced AOV Lift',
  'First-Time Acquisition',
] as const;

const SAMPLE_VECTOR_QUERIES = [
  'oily pores humid Mumbai niacinamide salicylic',
  'arid heatwave dry barrier redness squalane ceramide',
  'hair thinning flaky scalp redensyl anagain',
];

const HEATMAP_COLUMNS = ['Acne & Oil', 'Barrier / Dry', 'Pigmentation', 'Hair Density'];

function getRegionalHeatmap(hubId: string) {
  if (['mumbai', 'pune', 'hyderabad'].includes(hubId)) {
    return [
      { rowLabel: '18–24 Gen-Z', values: [86, 28, 62, 48] },
      { rowLabel: '25–34 Millennials', values: [64, 46, 78, 72] },
      { rowLabel: '35+ Mature', values: [32, 68, 74, 58] },
    ];
  }
  if (['delhi', 'jaipur', 'lucknow', 'chandigarh'].includes(hubId)) {
    return [
      { rowLabel: '18–24 Gen-Z', values: [66, 58, 64, 52] },
      { rowLabel: '25–34 Millennials', values: [48, 84, 79, 68] },
      { rowLabel: '35+ Mature', values: [24, 91, 82, 61] },
    ];
  }
  return [
    { rowLabel: '18–24 Gen-Z', values: [72, 44, 56, 68] },
    { rowLabel: '25–34 Millennials', values: [54, 62, 74, 88] },
    { rowLabel: '35+ Mature', values: [28, 74, 76, 79] },
  ];
}

function formatInrCompact(amount: number): string {
  if (amount >= 1_00_00_000) return `₹${(amount / 1_00_00_000).toFixed(2)} Cr`;
  return `₹${(amount / 1_00_000).toFixed(1)} L`;
}

interface OpsConsoleViewProps {
  sessionState: SessionTelemetryState;
  onRecordEvent: (event: LiveEventInput) => void;
  activeTab: OpsTabId;
  onTabChange: (tab: OpsTabId) => void;
}

export function OpsConsoleView({
  sessionState,
  onRecordEvent,
  activeTab,
}: OpsConsoleViewProps) {
  // CX & Safety Triage state
  const [ticketText, setTicketText] = useState(PRESET_TICKETS[0].ticketText);
  const [selectedSkuIds, setSelectedSkuIds] = useState<string[]>(PRESET_TICKETS[0].skuIds);
  const [showSkuOverride, setShowSkuOverride] = useState(false);
  const [cxResult, setCxResult] = useState<CxTriageResult | null>(null);
  const [cxLoading, setCxLoading] = useState(false);
  const [cxError, setCxError] = useState<string | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);

  // Growth & Regional Demand state
  const [growthSubView, setGrowthSubView] = useState<'bundles' | 'regional'>('bundles');
  const [concern, setConcern] = useState(PRESET_BUNDLES[0].concern);
  const [climate, setClimate] = useState(PRESET_BUNDLES[0].climate);
  const [marginGoal, setMarginGoal] = useState<(typeof MARGIN_GOALS)[number]>(
    PRESET_BUNDLES[0].marginGoal
  );
  const [bundleResult, setBundleResult] = useState<BundleArchitectResult | null>(null);
  const [bundleLoading, setBundleLoading] = useState(false);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [copiedHookIdx, setCopiedHookIdx] = useState<number | null>(null);

  const [selectedHubId, setSelectedHubId] = useState<string>('pune');
  const [regionalResult, setRegionalResult] = useState<RegionalCampaignResult | null>(null);
  const [regionalLoading, setRegionalLoading] = useState(false);
  const [regionalError, setRegionalError] = useState<string | null>(null);

  // Data Pipeline & FinOps state
  const [etlReport, setEtlReport] = useState<MedallionEtlRunReport | null>(null);
  const [etlLoading, setEtlLoading] = useState(false);
  const [etlError, setEtlError] = useState<string | null>(null);
  const [vectorQuery, setVectorQuery] = useState(SAMPLE_VECTOR_QUERIES[0]);
  const [vectorResult, setVectorResult] = useState<HybridSearchApiResult | null>(null);
  const [vectorLoading, setVectorLoading] = useState(false);
  const [showRoiSimulator, setShowRoiSimulator] = useState(false);
  const [monthlyVisitors, setMonthlyVisitors] = useState<number>(200000);
  const [interceptionConvPct, setInterceptionConvPct] = useState<number>(28);

  // Live RL Policy sync
  const [banditPolicy, setBanditPolicy] = useState<BanditPolicyState>(() => loadBanditPolicy());

  useEffect(() => {
    const syncBandit = () => setBanditPolicy(loadBanditPolicy());
    window.addEventListener(BANDIT_UPDATED_EVENT, syncBandit);
    window.addEventListener('storage', syncBandit);
    return () => {
      window.removeEventListener(BANDIT_UPDATED_EVENT, syncBandit);
      window.removeEventListener('storage', syncBandit);
    };
  }, []);

  const banditArmRows = useMemo(
    () =>
      BANDIT_ARM_DEFINITIONS.map((def) => {
        const arm = banditPolicy.arms[def.armId];
        const stats = computeArmPosteriorStats(arm);
        return {
          armId: def.armId,
          label: def.shortName,
          meanPct: stats.meanPct,
          ciLowerPct: stats.ciLowerPct,
          ciUpperPct: stats.ciUpperPct,
          alpha: arm.alpha,
          beta: arm.beta,
          pulls: arm.pulls,
          weights: arm.weights,
          color: def.color,
        };
      }),
    [banditPolicy]
  );

  const roiSim = useMemo(
    () => simulateBusinessRoi(monthlyVisitors, interceptionConvPct),
    [monthlyVisitors, interceptionConvPct]
  );

  const selectedHub = REGIONAL_HUB_MAP[selectedHubId] ?? REGIONAL_SALES_HUBS[0];
  const totalTriaged = getCxRootCauseTotal(sessionState.cxCounts);

  const cxProgressBars = useMemo(() => {
    const denom = Math.max(1, totalTriaged);
    return [
      {
        label: 'Active Misuse / Clash',
        valuePct: totalTriaged > 0 ? (sessionState.cxCounts.activeMisuse / denom) * 100 : 0,
        displayValue: `${sessionState.cxCounts.activeMisuse}`,
      },
      {
        label: 'Purging vs. Irritation',
        valuePct:
          totalTriaged > 0 ? (sessionState.cxCounts.purgingVsIrritation / denom) * 100 : 0,
        displayValue: `${sessionState.cxCounts.purgingVsIrritation}`,
      },
      {
        label: 'Climate Mismatch',
        valuePct: totalTriaged > 0 ? (sessionState.cxCounts.climateMismatch / denom) * 100 : 0,
        displayValue: `${sessionState.cxCounts.climateMismatch}`,
      },
      {
        label: 'Safe Layering Inquiry',
        valuePct: totalTriaged > 0 ? (sessionState.cxCounts.safeInquiry / denom) * 100 : 0,
        displayValue: `${sessionState.cxCounts.safeInquiry}`,
      },
    ];
  }, [sessionState.cxCounts, totalTriaged]);

  const waterfallSteps = useMemo(() => {
    if (!bundleResult) return [];
    const firstSkuPrice = SKU_MAP[bundleResult.skuIds[0]]?.price_inr ?? 445;
    const crossSell = Math.max(0, bundleResult.economics.subtotalInr - firstSkuPrice);
    const discount = -Math.abs(bundleResult.economics.bundleDiscountInr);
    return [
      {
        label: 'Hero SKU',
        delta: firstSkuPrice,
        sublabel: SKU_MAP[bundleResult.skuIds[0]]?.short_name.slice(0, 14),
      },
      {
        label: '+Cross-Sell',
        delta: crossSell,
        sublabel: `${bundleResult.skuIds.length - 1} paired`,
      },
      {
        label: '−Discount',
        delta: discount,
        sublabel: `${Math.round(bundleResult.economics.discountRate * 100)}% tier`,
      },
      {
        label: 'Net AOV',
        delta: bundleResult.economics.finalAovInr,
        isTotal: true,
        sublabel: '68% Margin',
      },
    ];
  }, [bundleResult]);

  const regionalMapPins = useMemo(
    () =>
      REGIONAL_SALES_HUBS.map((hub) => ({
        id: hub.id,
        label: hub.city,
        sublabel: hub.id === selectedHubId ? formatInrCompact(hub.monthlyRevenueInr) : undefined,
        mapX: hub.mapX,
        mapY: hub.mapY,
      })),
    [selectedHubId]
  );

  const regionalBarPairs = useMemo(
    () =>
      REGIONAL_SALES_HUBS.map((h) => ({
        id: h.id,
        label: h.city.split(' ')[0].slice(0, 6),
        limeValue: h.onlinePct,
        tealValue: h.offlinePct,
      })),
    []
  );

  const ageConcernRows = useMemo(() => getRegionalHeatmap(selectedHubId), [selectedHubId]);

  const regionalConcernBars = useMemo(() => {
    const row = ageConcernRows[1] ?? ageConcernRows[0];
    return HEATMAP_COLUMNS.map((col, idx) => ({
      label: col,
      valuePct: row.values[idx] ?? 50,
      displayValue: `${row.values[idx] ?? 50}%`,
    }));
  }, [ageConcernRows]);

  const finopsTrendData = useMemo(() => {
    if (sessionState.evalHistory.length > 0) {
      return sessionState.evalHistory.map((h, i) => ({
        label: `0${i + 1}`,
        value: Math.round(h.faithfulnessPct),
        secondaryValue: Math.min(100, Math.round(h.retrievalMs)),
      }));
    }
    return [
      { label: '01', value: 94, secondaryValue: 12 },
      { label: '02', value: 96, secondaryValue: 10 },
      { label: '03', value: 97, secondaryValue: 9 },
      { label: '04', value: 98, secondaryValue: 8 },
    ];
  }, [sessionState.evalHistory]);

  async function runTicketTriage(overrideText?: string, overrideSkus?: string[]) {
    const textToSend = (overrideText ?? ticketText).trim();
    const skusToSend = overrideSkus ?? selectedSkuIds;
    if (!textToSend) {
      setCxError('Enter a customer support message to analyze.');
      return;
    }

    setCxLoading(true);
    setCxError(null);
    setCopiedReply(false);
    try {
      const { result, roundTripMs } = await executeCxTriagePipeline({
        ticketText: textToSend,
        selectedSkuIds: skusToSend,
      });
      setCxResult(result);
      const cxCat = classifyCxRootCause(result.safety.status, result.qaRootCauseTags, textToSend);
      onRecordEvent(
        telemetryToEvent(
          'gemini_flash_text',
          `CX Triage (${result.safety.status})`,
          result.telemetry,
          result.evalScorecard,
          roundTripMs,
          cxCat
        )
      );
    } catch (err) {
      setCxError(err instanceof Error ? err.message : 'Unable to reach analysis service.');
    } finally {
      setCxLoading(false);
    }
  }

  async function runBundleGeneration(
    overrideConcern?: string,
    overrideClimate?: string,
    overrideMargin?: (typeof MARGIN_GOALS)[number]
  ) {
    setBundleLoading(true);
    setBundleError(null);
    setCopiedHookIdx(null);
    try {
      const { result, roundTripMs } = await executeBundleArchitectPipeline({
        concern: overrideConcern ?? concern,
        climate: overrideClimate ?? climate,
        marginGoal: overrideMargin ?? marginGoal,
      });
      setBundleResult(result);
      onRecordEvent(
        telemetryToEvent(
          'gemini_flash_text',
          `ASCI Bundle (${result.bundleName.slice(0, 24)})`,
          result.telemetry,
          result.evalScorecard,
          roundTripMs
        )
      );
    } catch (err) {
      setBundleError(err instanceof Error ? err.message : 'Unable to reach analysis service.');
    } finally {
      setBundleLoading(false);
    }
  }

  async function runRegionalPlaybook() {
    setRegionalLoading(true);
    setRegionalError(null);
    try {
      const { result, roundTripMs } = await executeRegionalCampaignPipeline(selectedHubId);
      setRegionalResult(result);
      onRecordEvent(
        telemetryToEvent(
          'gemini_flash_text',
          `Regional Playbook (${result.hub.city})`,
          result.telemetry,
          result.evalScorecard,
          roundTripMs
        )
      );
    } catch (err) {
      setRegionalError(err instanceof Error ? err.message : 'Unable to generate playbook.');
    } finally {
      setRegionalLoading(false);
    }
  }

  async function runEtlBatch() {
    setEtlLoading(true);
    setEtlError(null);
    try {
      const { report, roundTripMs } = await executeMedallionEtlPipeline();
      setEtlReport(report);
      onRecordEvent({
        channel: 'medallion_etl',
        operation: `Medallion ETL (${report.runId}: ${report.bronze.ingestedCount}→${report.silver.cleanedCount} rows)`,
        source: 'Deterministic Medallion Pipeline',
        latencyMs: roundTripMs,
        retrievalMs: report.gold.stageDurationMs,
        costInr: 0,
      });
    } catch (err) {
      setEtlError(err instanceof Error ? err.message : 'Unable to run Medallion ETL.');
    } finally {
      setEtlLoading(false);
    }
  }

  async function runVectorDebug(overrideQuery?: string) {
    const q = (overrideQuery ?? vectorQuery).trim();
    if (!q) return;
    setVectorLoading(true);
    try {
      const { result, roundTripMs } = await executeHybridVectorGraphPipeline(q, 5);
      setVectorResult(result);
      onRecordEvent({
        channel: 'vector_graph',
        operation: `Hybrid RRF Query ("${q.slice(0, 26)}")`,
        source: result.search.embeddingSource,
        latencyMs: roundTripMs,
        retrievalMs: result.search.retrievalLatencyMs,
        costInr: 0,
      });
    } finally {
      setVectorLoading(false);
    }
  }

  async function copyText(text: string, onSuccess: () => void) {
    try {
      await navigator.clipboard.writeText(text);
      onSuccess();
    } catch {
      onSuccess();
    }
  }

  function exportSessionAuditCsv() {
    const rows = sessionState.auditLog.map((entry) => [
      entry.timestamp,
      entry.channel,
      entry.operation,
      entry.source,
      entry.latencyMs,
      entry.inputTokens + entry.outputTokens,
      entry.costInr,
    ]);
    downloadCsvReport(
      'pilgrim-live-session-telemetry.csv',
      ['Timestamp', 'Channel', 'Operation', 'Engine Source', 'Latency (ms)', 'Tokens', 'Cost (INR)'],
      rows.length > 0 ? rows : [['—', 'none', 'No live calls executed yet', '—', 0, 0, 0]]
    );
  }

  /* ======================================================================== */
  /* VIEW 1: CX & SAFETY TRIAGE (3-ROW FLAT BENTO GRID)                       */
  /* ======================================================================== */
  if (activeTab === 'cx_evals') {
    const asciRingScore = cxResult ? cxResult.evalScorecard.asciSafetyScorePct : 100;
    return (
      <div className="space-y-6">
        {/* ROW 1: 3-Column KPI Stat Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-sm bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800">Tickets Triaged</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Live session resolutions · {sessionState.cxCounts.activeMisuse} active misuse clashes
            </p>
            <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
              {totalTriaged}
            </div>
          </div>

          <div className="rounded-sm bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800">Active Safety Classification</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {cxResult ? cxResult.escalationPriority : 'Awaiting ticket run'}
            </p>
            <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
              {cxResult ? cxResult.safety.status : 'READY'}
            </div>
          </div>

          <div className="rounded-sm bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800">Context Faithfulness</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {cxResult
                ? `${cxResult.telemetry.latencyMs}ms · ₹${cxResult.telemetry.costInr.toFixed(4)}`
                : 'LLM-as-a-Judge grounding verification'}
            </p>
            <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
              {cxResult ? `${cxResult.evalScorecard.contextFaithfulnessPct}%` : '—'}
            </div>
          </div>
        </div>

        {/* ROW 2: 2-Column Interactive Triage Workspace (5/7 Split) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Card (5 cols): Scenario Presets & Ticket Input */}
          <div className="space-y-4 rounded-sm bg-white p-6 shadow-sm lg:col-span-5">
            <div>
              <h3 className="text-base font-bold text-slate-800">Customer Ticket Console</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Select a real formulation complaint or type a custom ticket message
              </p>
            </div>

            <div className="space-y-2">
              {PRESET_TICKETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setTicketText(preset.ticketText);
                    setSelectedSkuIds(preset.skuIds);
                    void runTicketTriage(preset.ticketText, preset.skuIds);
                  }}
                  className="flex w-full items-center justify-between gap-3 border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-[#2B6E7D] hover:bg-slate-100"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-800">{preset.label}</div>
                    <div className="truncate text-[11px] text-slate-500">{preset.shortDesc}</div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#2B6E7D]" />
                </button>
              ))}
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-3">
              <label htmlFor="cx-ticket-input" className="block text-xs font-semibold text-slate-700">
                Ticket Transcript
              </label>
              <textarea
                id="cx-ticket-input"
                rows={4}
                value={ticketText}
                onChange={(e) => {
                  setTicketText(e.target.value);
                  if (!showSkuOverride) setSelectedSkuIds([]);
                }}
                className="w-full border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:border-[#2B6E7D] focus:outline-none"
              />

              <button
                type="button"
                onClick={() => setShowSkuOverride((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2B6E7D] hover:underline"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>
                  {showSkuOverride
                    ? 'Hide order SKUs'
                    : `Attach order SKUs (${selectedSkuIds.length} selected)`}
                </span>
              </button>

              {showSkuOverride && (
                <div className="grid max-h-36 grid-cols-1 gap-1 overflow-y-auto border border-slate-200 bg-slate-50 p-2">
                  {PILGRIM_SKUS.map((sku) => {
                    const active = selectedSkuIds.includes(sku.sku_id);
                    return (
                      <button
                        key={sku.sku_id}
                        type="button"
                        onClick={() =>
                          setSelectedSkuIds((prev) =>
                            prev.includes(sku.sku_id)
                              ? prev.filter((id) => id !== sku.sku_id)
                              : [...prev, sku.sku_id]
                          )
                        }
                        className={`flex items-center justify-between px-2 py-1 text-left text-[11px] ${
                          active ? 'bg-[#2B6E7D] font-semibold text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        <span className="truncate">{sku.short_name}</span>
                        <span className="font-mono">₹{sku.price_inr}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {cxError && <p className="text-xs font-medium text-red-700">{cxError}</p>}

              <button
                type="button"
                disabled={cxLoading}
                onClick={() => void runTicketTriage()}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E] disabled:opacity-60"
              >
                {cxLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Running Safety Graph &amp; Drafting Reply...</span>
                  </>
                ) : (
                  <span>Analyze Ticket &amp; Draft ASCI Reply</span>
                )}
              </button>
            </div>
          </div>

          {/* Right Card (7 cols): Live Diagnosis & Drafted Reply */}
          <div className="space-y-4 rounded-sm bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  ASCI-Compliant Diagnosis &amp; Response Draft
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Deterministic chemical rules execute before response generation
                </p>
              </div>
              {cxResult && (
                <button
                  type="button"
                  onClick={() =>
                    void copyText(cxResult.empatheticReply, () => setCopiedReply(true))
                  }
                  className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copiedReply ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Reply</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {!cxResult && !cxLoading && (
              <div className="border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                <ShieldCheck className="mx-auto h-9 w-9 text-[#2B6E7D]" />
                <h4 className="mt-3 text-sm font-bold text-slate-800">
                  Run a ticket preset to inspect deterministic conflict resolution
                </h4>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                  Detects active-ingredient misuse (e.g., 25% AHA Peel + 0.5% Retinol), drafts an
                  empathetic ASCI-safe response, and updates session root-cause counts live.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const p = PRESET_TICKETS[0];
                    setTicketText(p.ticketText);
                    setSelectedSkuIds(p.skuIds);
                    void runTicketTriage(p.ticketText, p.skuIds);
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 bg-[#2B6E7D] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E525E]"
                >
                  <span>Run Peel + Retinol Ticket</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {cxLoading && (
              <div className="space-y-3 py-4">
                <div className="h-5 w-44 animate-pulse bg-slate-100" />
                <div className="h-24 w-full animate-pulse bg-slate-100" />
                <div className="h-28 w-full animate-pulse bg-slate-100" />
              </div>
            )}

            {cxResult && !cxLoading && (
              <div className="space-y-4">
                <div
                  className={`border p-4 ${
                    cxResult.safety.status === 'CRITICAL'
                      ? 'border-red-200 bg-red-50'
                      : cxResult.safety.status === 'CAUTION'
                        ? 'border-amber-200 bg-amber-50'
                        : 'border-emerald-200 bg-emerald-50/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-slate-900">
                      {cxResult.safety.status === 'CRITICAL' ? (
                        <ShieldAlert className="h-4 w-4 text-red-700" />
                      ) : cxResult.safety.status === 'CAUTION' ? (
                        <AlertTriangle className="h-4 w-4 text-amber-700" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-emerald-700" />
                      )}
                      Safety Status: {cxResult.safety.status}
                    </span>
                    <span className="text-slate-700">{cxResult.escalationPriority}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    {cxResult.severitySummary}
                  </p>
                </div>

                <div className="whitespace-pre-line border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
                  {cxResult.empatheticReply}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 font-mono text-[11px] text-slate-500">
                  <span className="font-semibold text-[#134A5E]">
                    {cxResult.telemetry.source} · Faithfulness{' '}
                    {cxResult.evalScorecard.contextFaithfulnessPct}% · ASCI{' '}
                    {cxResult.evalScorecard.asciSafetyScorePct}%
                  </span>
                  <span>
                    {cxResult.telemetry.latencyMs}ms ·{' '}
                    {cxResult.telemetry.inputTokens + cxResult.telemetry.outputTokens} tok · ₹
                    {cxResult.telemetry.costInr.toFixed(4)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ROW 3: 3-Column Action & Breakdown Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Card 1: Donut Ring Card */}
          <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-800">ASCI Compliance Score</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Automated therapeutic claim &amp; medical-guarantee check
              </p>
              <ReferenceRingProgress percentage={asciRingScore} sublabel="ASCI Safe" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (cxResult) {
                  void copyText(cxResult.empatheticReply, () => setCopiedReply(true));
                } else {
                  void runTicketTriage();
                }
              }}
              className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
            >
              {cxResult ? 'Copy ASCI-Safe Customer Reply' : 'Run Ticket Compliance Check'}
            </button>
          </div>

          {/* Card 2: Horizontal Progress Bars Card */}
          <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-800">CX Root-Cause Breakdown</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Live distribution across {totalTriaged} session triage run(s)
              </p>
              <div className="mt-4">
                <ReferenceProgressBars rows={cxProgressBars} />
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const p = PRESET_TICKETS[0];
                  setTicketText(p.ticketText);
                  setSelectedSkuIds(p.skuIds);
                  void runTicketTriage(p.ticketText, p.skuIds);
                }}
                className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
              >
                Run Peel Preset
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadJsonReport('pilgrim-live-cx-session.json', {
                    totalTriaged,
                    counts: sessionState.cxCounts,
                    latestResult: cxResult,
                  })
                }
                className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
              >
                Export JSON
              </button>
            </div>
          </div>

          {/* Card 3: Structured Action Feed Card */}
          <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-800">Triggered Guardrail Rules</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Deterministic active-ingredient conflicts &amp; QA root-cause tags
              </p>
              <div className="mt-4 divide-y divide-slate-100">
                {cxResult && cxResult.safety.conflicts.length > 0 ? (
                  cxResult.safety.conflicts.slice(0, 3).map((conflict) => (
                    <div key={conflict.rule.rule_id} className="py-2.5">
                      <div className="text-xs font-bold text-slate-800">{conflict.rule.title}</div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                        {conflict.rule.resolution_strategy}
                      </p>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="py-2.5">
                      <div className="text-xs font-bold text-slate-800">
                        25% AHA/BHA + Retinol Separation
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Automatically assigns Weekly Peel PM and alternate Night A/B Retinol slots.
                      </p>
                    </div>
                    <div className="py-2.5">
                      <div className="text-xs font-bold text-slate-800">
                        Redensyl Shedding Education
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Distinguishes normal telogen renewal shedding from scalp irritation.
                      </p>
                    </div>
                    <div className="py-2.5">
                      <div className="text-xs font-bold text-slate-800">
                        Zero-Refund Barrier Recovery
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Preserves retention with Ceramide + Squalane buffering guidance.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void runTicketTriage()}
              className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
            >
              Re-Run Safety Verification
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ======================================================================== */
  /* VIEW 2: GROWTH & REGIONAL MAP (3-ROW FLAT BENTO GRID)                    */
  /* ======================================================================== */
  if (activeTab === 'growth_regional') {
    const bundleMarginScore = bundleResult ? bundleResult.evalScorecard.asciSafetyScorePct : 96;
    return (
      <div className="space-y-6">
        {/* ROW 1: 3-Column KPI Stat Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-sm bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800">
              {selectedHub.city} Monthly Revenue
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {selectedHub.state} · +{selectedHub.yoyGrowthPct}% YoY · Avg AOV ₹
              {selectedHub.avgOrderValueInr}
            </p>
            <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
              {formatInrCompact(selectedHub.monthlyRevenueInr)}
            </div>
          </div>

          <div className="rounded-sm bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800">Architected Bundle AOV</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {bundleResult
                ? `${bundleResult.skuIds.length} SKUs · ${bundleResult.bundleName}`
                : 'Generate an ASCI-compliant 3-SKU bundle below'}
            </p>
            <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
              {bundleResult ? `₹${bundleResult.economics.finalAovInr}` : '₹1,245'}
            </div>
          </div>

          <div className="rounded-sm bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-800">Omnichannel Online Share</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {selectedHub.city}: {selectedHub.onlinePct}% Online D2C vs {selectedHub.offlinePct}%
              Offline Retail
            </p>
            <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
              {selectedHub.onlinePct}%
            </div>
          </div>
        </div>

        {/* ROW 2: 2-Column Primary Chart & Workspace (5-col Paired Bar/Map / 7-col Bundle/Playbook) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Card (5 cols): Paired Bar Chart (Lime + Teal) + Mode Switcher */}
          <div className="space-y-4 rounded-sm bg-white p-6 shadow-sm lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  {growthSubView === 'bundles'
                    ? 'ASCI Bundle Architect'
                    : 'Online vs. Offline Hub Split'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {growthSubView === 'bundles'
                    ? 'Configure target concern, climate & margin tier'
                    : 'Click any hub bar or map pin to localize demand'}
                </p>
              </div>
              <div className="inline-flex border border-slate-200 bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setGrowthSubView('bundles')}
                  className={`px-2.5 py-1 font-medium ${
                    growthSubView === 'bundles' ? 'bg-[#2B6E7D] text-white' : 'text-slate-600'
                  }`}
                >
                  Bundles
                </button>
                <button
                  type="button"
                  onClick={() => setGrowthSubView('regional')}
                  className={`px-2.5 py-1 font-medium ${
                    growthSubView === 'regional' ? 'bg-[#2B6E7D] text-white' : 'text-slate-600'
                  }`}
                >
                  India Map
                </button>
              </div>
            </div>

            {/* Paired Vertical Bar Chart (#9CE070 Lime + #2B6E7D Teal) */}
            <ReferenceBarChart
              items={regionalBarPairs}
              limeLabel="Online D2C %"
              tealLabel="Offline Retail %"
              selectedId={selectedHubId}
              onSelect={(id) => setSelectedHubId(id)}
              height={185}
            />

            {growthSubView === 'bundles' ? (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <div className="space-y-1.5">
                  {PRESET_BUNDLES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setConcern(preset.concern);
                        setClimate(preset.climate);
                        setMarginGoal(preset.marginGoal);
                        void runBundleGeneration(preset.concern, preset.climate, preset.marginGoal);
                      }}
                      className="flex w-full items-center justify-between border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-800 hover:border-[#2B6E7D]"
                    >
                      <span className="truncate">{preset.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#2B6E7D]" />
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <select
                    value={concern}
                    onChange={(e) => setConcern(e.target.value)}
                    aria-label="Target concern"
                    className="w-full border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                  >
                    {CONCERNS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={climate}
                      onChange={(e) => setClimate(e.target.value)}
                      aria-label="Climate context"
                      className="w-full border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                    >
                      {CLIMATES.map((cl) => (
                        <option key={cl} value={cl}>
                          {cl}
                        </option>
                      ))}
                    </select>
                    <select
                      value={marginGoal}
                      onChange={(e) => setMarginGoal(e.target.value as (typeof MARGIN_GOALS)[number])}
                      aria-label="Margin goal"
                      className="w-full border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                    >
                      {MARGIN_GOALS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {bundleError && <p className="text-xs font-medium text-red-700">{bundleError}</p>}

                <button
                  type="button"
                  disabled={bundleLoading}
                  onClick={() => void runBundleGeneration()}
                  className="inline-flex w-full items-center justify-center gap-2 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E] disabled:opacity-60"
                >
                  {bundleLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <span>Generate ASCI-Compliant Bundle</span>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <IndiaHubMap
                  pins={regionalMapPins}
                  selectedId={selectedHubId}
                  onSelect={(id) => setSelectedHubId(id)}
                  title="8 Indian Regional Demand Hubs"
                />
                {regionalError && <p className="text-xs text-red-700">{regionalError}</p>}
                <button
                  type="button"
                  disabled={regionalLoading}
                  onClick={() => void runRegionalPlaybook()}
                  className="inline-flex w-full items-center justify-center gap-2 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E] disabled:opacity-60"
                >
                  {regionalLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      <MapPin className="h-3.5 w-3.5" />
                      <span>Generate {selectedHub.city} Localized Playbook</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Right Card (7 cols): AOV Waterfall / Bundle Output & Age × Concern Heatmap */}
          <div className="space-y-5 rounded-sm bg-white p-6 shadow-sm lg:col-span-7">
            {growthSubView === 'bundles' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-800">
                      {bundleResult ? bundleResult.bundleName : 'Margin-Optimized Bundle Waterfall'}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {bundleResult
                        ? bundleResult.positioningPitch
                        : 'Select a bundle scenario on the left to inspect live AOV waterfall & Meta ad hooks'}
                    </p>
                  </div>
                  {bundleResult && (
                    <span className="inline-flex items-center gap-1 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      ASCI {bundleResult.evalScorecard.asciSafetyScorePct}%
                    </span>
                  )}
                </div>

                {bundleResult ? (
                  <div className="space-y-4">
                    <WaterfallChart steps={waterfallSteps} height={200} />

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {bundleResult.skuIds.map((id) => {
                        const sku = SKU_MAP[id];
                        if (!sku) return null;
                        return (
                          <div key={id} className="border border-slate-200 bg-slate-50 p-3 text-xs">
                            <div className="truncate font-bold text-slate-800">
                              {sku.short_name}
                            </div>
                            <div className="mt-0.5 flex items-center justify-between font-mono text-[11px] text-[#2B6E7D]">
                              <span>{sku.category}</span>
                              <span className="font-bold">₹{sku.price_inr}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="text-xs font-bold text-slate-800">
                        ASCI-Audited Meta / Instagram Ad Hooks
                      </p>
                      {bundleResult.adHooks.map((item, idx) => (
                        <div
                          key={`${item.format}-${idx}`}
                          className="flex items-start justify-between gap-2 border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700"
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] font-semibold uppercase text-[#2B6E7D]">
                              {item.format}
                            </span>
                            <p className="mt-0.5 break-words">{item.hook}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void copyText(item.hook, () => setCopiedHookIdx(idx))}
                            className="shrink-0 text-[11px] font-medium text-[#2B6E7D] hover:underline"
                          >
                            {copiedHookIdx === idx ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <HeatmapMatrix columns={HEATMAP_COLUMNS} rows={ageConcernRows} />
                    <button
                      type="button"
                      onClick={() => {
                        const p = PRESET_BUNDLES[0];
                        void runBundleGeneration(p.concern, p.climate, p.marginGoal);
                      }}
                      className="w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
                    >
                      Run Mumbai Oil &amp; Glow Bundle Analysis
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-800">
                    {selectedHub.city} Age × Concern Demand Matrix
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Top demand intensities across Gen-Z, Millennial &amp; Mature cohorts
                  </p>
                </div>

                <HeatmapMatrix columns={HEATMAP_COLUMNS} rows={ageConcernRows} />

                {regionalResult && (
                  <div className="space-y-2.5 border-t border-slate-100 pt-3 text-xs">
                    <div className="font-bold text-[#134A5E]">{regionalResult.campaignTitle}</div>
                    <p className="leading-relaxed text-slate-600">{regionalResult.cohortInsight}</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {regionalResult.onlineStrategy.regionalHooks.slice(0, 2).map((item, idx) => (
                        <div key={`${item.platform}-${idx}`} className="border border-slate-200 bg-slate-50 p-2.5">
                          <div className="font-mono text-[10px] font-semibold text-[#2B6E7D]">
                            {item.platform} · {item.languageStyle}
                          </div>
                          <p className="mt-0.5 text-slate-700">{item.hook}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ROW 3: 3-Column Action & Breakdown Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Card 1: Donut Ring Card */}
          <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-800">ASCI Ad Copy Safety</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Verified cosmetic-safe positioning &amp; zero banned cure claims
              </p>
              <ReferenceRingProgress percentage={bundleMarginScore} sublabel="ASCI Pass" />
            </div>
            <button
              type="button"
              onClick={() => void runBundleGeneration()}
              className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
            >
              Generate ASCI-Safe Bundle
            </button>
          </div>

          {/* Card 2: Horizontal Progress Bars Card */}
          <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-800">
                {selectedHub.city} Concern Demand
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                25–34 Millennial cohort affinity across 4 clinical categories
              </p>
              <div className="mt-4">
                <ReferenceProgressBars rows={regionalConcernBars} />
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setGrowthSubView('regional');
                  void runRegionalPlaybook();
                }}
                className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
              >
                Hub Playbook
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCsvReport(
                    'pilgrim-regional-hubs.csv',
                    ['City', 'State', 'Monthly Revenue', 'YoY %', 'AOV', 'Online %', 'Offline %'],
                    REGIONAL_SALES_HUBS.map((h) => [
                      h.city,
                      h.state,
                      h.monthlyRevenueInr,
                      h.yoyGrowthPct,
                      h.avgOrderValueInr,
                      h.onlinePct,
                      h.offlinePct,
                    ])
                  )
                }
                className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
              >
                Export CSV
              </button>
            </div>
          </div>

          {/* Card 3: Structured Action Feed Card */}
          <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-800">ASCI Rewrites &amp; Hooks</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Compliant cosmetic framing ready for performance marketing
              </p>
              <div className="mt-4 divide-y divide-slate-100">
                <div className="py-2.5">
                  <div className="text-xs font-bold text-slate-800">Top Regional SKU</div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {SKU_MAP[selectedHub.topSellingSkuIds[0]]?.short_name ?? '10% Niacinamide Serum'} leads{' '}
                    {selectedHub.city} repeat replenishment.
                  </p>
                </div>
                <div className="py-2.5">
                  <div className="text-xs font-bold text-slate-800">ASCI Cosmetic Framing</div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Replaces “cures acne / permanent hair regrowth” with “visibly clarifies &amp;
                    supports fuller-looking density”.
                  </p>
                </div>
                <div className="py-2.5">
                  <div className="text-xs font-bold text-slate-800">Omnichannel Split Insight</div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedHub.onlinePct}% D2C web/app vs {selectedHub.offlinePct}% modern trade
                    retail counters.
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadJsonReport('pilgrim-asci-bundle.json', { bundleResult, waterfallSteps })
              }
              className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
            >
              Export Bundle JSON
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ======================================================================== */
  /* VIEW 3: DATA PIPELINE & FINOPS (3-ROW FLAT BENTO GRID)                   */
  /* ======================================================================== */
  const faithfulnessPct = sessionState.latestEval
    ? Math.round(sessionState.latestEval.contextFaithfulnessPct)
    : 98;

  return (
    <div className="space-y-6">
      {/* ROW 1: 3-Column KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Total Live Runs</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {sessionState.liveGeminiCalls} LLM · {sessionState.weatherCalls} Weather ·{' '}
            {sessionState.etlRuns} ETL batches
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {sessionState.totalCalls}
          </div>
        </div>

        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Avg Latency (ms)</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Last retrieval:{' '}
            {sessionState.lastRetrievalMs !== null ? `${sessionState.lastRetrievalMs}ms` : '—'} ·
            Local CV/RL &lt;15ms
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {sessionState.avgLlmMs !== null
              ? `${sessionState.avgLlmMs}ms`
              : sessionState.lastRetrievalMs !== null
                ? `${sessionState.lastRetrievalMs}ms`
                : '0ms'}
          </div>
        </div>

        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Session Cost (₹)</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {(sessionState.totalInputTokens + sessionState.totalOutputTokens).toLocaleString(
              'en-IN'
            )}{' '}
            tokens metered · CV/RL ₹0.00
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            ₹{sessionState.totalSpendInr.toFixed(4)}
          </div>
        </div>
      </div>

      {/* ROW 2: 2-Column ETL/Vector + RL Policy & Trend Workspace (5/7 Split) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Card (5 cols): Medallion ETL & Hybrid Vector-Graph Controls */}
        <div className="space-y-5 rounded-sm bg-white p-6 shadow-sm lg:col-span-5">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
              <Database className="h-4 w-4 text-[#2B6E7D]" />
              <span>Medallion ETL &amp; Hybrid Retrieval</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Execute Bronze → Silver PII redaction → Gold 768-d feature store &amp; inspect RRF
              scores
            </p>
          </div>

          <button
            type="button"
            disabled={etlLoading}
            onClick={() => void runEtlBatch()}
            className="inline-flex w-full items-center justify-center gap-2 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E] disabled:opacity-60"
          >
            {etlLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            <span>Run Bronze → Silver → Gold ETL Batch</span>
          </button>

          {etlError && <p className="text-xs text-red-700">{etlError}</p>}

          {etlReport && (
            <div className="space-y-2 border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="flex justify-between font-mono text-[11px] font-bold text-[#134A5E]">
                <span>Batch {etlReport.runId}</span>
                <span>
                  {etlReport.bronze.ingestedCount} → {etlReport.silver.cleanedCount} rows
                </span>
              </div>
              {etlReport.silver.piiDiffs[0] && (
                <div className="font-mono text-[10.5px]">
                  <div className="break-words text-red-700 line-through">
                    {etlReport.silver.piiDiffs[0].beforeSnippet}
                  </div>
                  <div className="mt-1 break-words font-semibold text-[#134A5E]">
                    {etlReport.silver.piiDiffs[0].afterSnippet}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Hybrid Vector-Graph Query Box */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <GitBranch className="h-3.5 w-3.5 text-[#2B6E7D]" />
              <span>Hybrid Dense Cosine + BM25 RRF Search</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={vectorQuery}
                onChange={(e) => setVectorQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void runVectorDebug();
                }}
                aria-label="Hybrid vector search query"
                className="min-w-0 flex-1 border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-[#2B6E7D] focus:outline-none"
              />
              <button
                type="button"
                disabled={vectorLoading}
                onClick={() => void runVectorDebug()}
                className="inline-flex shrink-0 items-center gap-1 bg-[#2B6E7D] px-3 py-2 text-xs font-medium text-white hover:bg-[#1E525E]"
              >
                {vectorLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>Query</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_VECTOR_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setVectorQuery(q);
                    void runVectorDebug(q);
                  }}
                  className="border border-slate-200 bg-slate-50 px-2 py-1 text-left text-[10.5px] text-slate-600 hover:bg-slate-100"
                >
                  {q}
                </button>
              ))}
            </div>

            {vectorResult && (
              <div className="overflow-x-auto border border-slate-200">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="px-2 py-1.5">Rank</th>
                      <th className="px-2 py-1.5">SKU</th>
                      <th className="px-2 py-1.5 text-right">Cos</th>
                      <th className="px-2 py-1.5 text-right">Da</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {vectorResult.search.hits.map((hit) => (
                      <tr key={hit.sku.sku_id}>
                        <td className="px-2 py-1.5 font-bold text-[#134A5E]">#{hit.rrfRank}</td>
                        <td className="px-2 py-1.5 font-sans text-slate-800">
                          {hit.sku.short_name}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[#2B6E7D]">
                          {hit.cosineScore.toFixed(2)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-slate-500">
                          {hit.primaryMoleculeDaltons}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Card (7 cols): Live Faithfulness Trend + Online Contextual Bandit RL Policy */}
        <div className="space-y-5 rounded-sm bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                <Brain className="h-4 w-4 text-[#2B6E7D]" />
                <span>Online Contextual Bandit RL Policy &amp; Eval Trend</span>
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Live Beta(α, β) win-rates synced from Storefront Studio · External API Cost: ₹0.00
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBanditPolicy(resetBanditPolicy())}
                className="inline-flex items-center gap-1 border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset RL Policy</span>
              </button>
              <button
                type="button"
                onClick={exportSessionAuditCsv}
                className="inline-flex items-center gap-1 border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3 w-3" />
                <span>Audit CSV</span>
              </button>
            </div>
          </div>

          {/* Pure SVG RL Bandit Posterior & Convergence Chart */}
          <BanditPosteriorChart
            arms={banditArmRows}
            convergence={banditPolicy.history.map((h) => ({
              step: h.step,
              cumulativeWinRatePct: h.cumulativeWinRatePct,
              reward: h.reward,
              armShortName: h.armShortName,
            }))}
            height={165}
          />

          {/* Smooth Lime-Green Reference Trend Line Chart for Faithfulness / Latency */}
          <div className="border-t border-slate-100 pt-4">
            <ReferenceTrendLineChart
              data={finopsTrendData}
              primaryLabel="Context Faithfulness (%)"
              secondaryLabel="Retrieval Latency (ms)"
              ySuffix="%"
              height={165}
            />
          </div>

          {/* Compact 5D Context Weights Table */}
          <div className="border-t border-slate-100 pt-3">
            <div className="mb-1.5 flex justify-between text-[11px] font-bold text-[#134A5E]">
              <span>Learned 5D LinUCB Context Weights</span>
              <span className="font-mono font-normal text-slate-400">
                {banditPolicy.totalInteractions} RL updates
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1 pr-2">Arm</th>
                    {CONTEXT_DIMENSION_LABELS.map((d) => (
                      <th key={d} className="px-1 py-1 text-right">
                        {d.slice(0, 5)}
                      </th>
                    ))}
                    <th className="py-1 pl-2 text-right">Pulls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {banditArmRows.map((r) => (
                    <tr key={r.armId}>
                      <td className="py-1 pr-2 font-sans font-medium text-slate-800">{r.label}</td>
                      {r.weights.map((w, idx) => (
                        <td
                          key={`${r.armId}-${idx}`}
                          className={`px-1 py-1 text-right ${
                            w >= 0.35 ? 'font-bold text-[#134A5E]' : 'text-slate-500'
                          }`}
                        >
                          {w >= 0 ? `+${w.toFixed(2)}` : w.toFixed(2)}
                        </td>
                      ))}
                      <td className="py-1 pl-2 text-right font-bold text-slate-700">{r.pulls}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ROW 3: 3-Column Action & Breakdown Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Donut Ring Card */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Context Faithfulness</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Grounded catalog &amp; chemical-rule fidelity across live runs
            </p>
            <ReferenceRingProgress percentage={faithfulnessPct} sublabel="Faithfulness" />
          </div>
          <button
            type="button"
            onClick={() => void runEtlBatch()}
            className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
          >
            Run Medallion ETL Batch
          </button>
        </div>

        {/* Card 2: Horizontal Progress Bars Card */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Bandit Arm Win Rates</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Live Thompson Sampling Beta posterior expectations
            </p>
            <div className="mt-4">
              <ReferenceProgressBars
                rows={banditArmRows.slice(0, 4).map((r) => ({
                  label: r.label,
                  valuePct: r.meanPct,
                  displayValue: `${r.meanPct.toFixed(0)}%`,
                }))}
              />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void runVectorDebug()}
              className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
            >
              Query Vector RRF
            </button>
            <button
              type="button"
              onClick={exportSessionAuditCsv}
              className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
            >
              Export CSV
            </button>
          </div>
        </div>

        {/* Card 3: Structured Action Feed Card */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Medallion ETL Lineage</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Bronze ingestion, Silver PII redaction &amp; Gold vector store
            </p>
            <div className="mt-4 divide-y divide-slate-100">
              <div className="py-2.5">
                <div className="text-xs font-bold text-slate-800">
                  Bronze Raw Ingestion ({etlReport ? etlReport.bronze.ingestedCount : 48} rows)
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Catalog SKUs, raw customer support transcripts &amp; POS telemetry.
                </p>
              </div>
              <div className="py-2.5">
                <div className="text-xs font-bold text-slate-800">
                  Silver PII &amp; INCI Scrubbing (
                  {etlReport ? etlReport.silver.piiEntitiesMaskedCount : 0} masked)
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Regex strips phone numbers, emails &amp; normalizes INCI concentrations.
                </p>
              </div>
              <div className="py-2.5">
                <div className="text-xs font-bold text-slate-800">
                  Gold 768-d Vector Feature Store ({sessionState.auditLog.length} events logged)
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Indexed for sub-15ms Cosine + BM25 Reciprocal Rank Fusion retrieval.
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowRoiSimulator((prev) => !prev)}
            className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
          >
            {showRoiSimulator ? 'Hide Enterprise ROI Simulator' : 'Open Enterprise ROI Simulator'}
          </button>
        </div>
      </div>

      {/* Expandable Enterprise ROI Simulator Card */}
      {showRoiSimulator && (
        <div className="space-y-5 rounded-sm bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="border border-slate-200 bg-slate-50 p-4">
              <div className="flex justify-between text-xs font-semibold text-slate-800">
                <label htmlFor="sim-visitors">Monthly Storefront Visitors</label>
                <span className="font-mono text-[#134A5E]">
                  {monthlyVisitors.toLocaleString('en-IN')}
                </span>
              </div>
              <input
                id="sim-visitors"
                type="range"
                min={50000}
                max={500000}
                step={10000}
                value={monthlyVisitors}
                onChange={(e) => setMonthlyVisitors(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#2B6E7D]"
              />
            </div>
            <div className="border border-slate-200 bg-slate-50 p-4">
              <div className="flex justify-between text-xs font-semibold text-slate-800">
                <label htmlFor="sim-conv">Conflict Schedule Conversion</label>
                <span className="font-mono text-[#134A5E]">{interceptionConvPct}%</span>
              </div>
              <input
                id="sim-conv"
                type="range"
                min={10}
                max={45}
                step={1}
                value={interceptionConvPct}
                onChange={(e) => setInterceptionConvPct(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#2B6E7D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <AreaComparisonChart
                data={roiSim.cumulativeSpendCurve}
                primaryLabel="Projected AI Spend (₹K)"
                secondaryLabel="Projected CX Savings (₹K)"
                primaryColor="#2B6E7D"
                secondaryColor="#9CE070"
                yPrefix="₹"
                ySuffix="K"
                height={180}
              />
            </div>
            <div className="xl:col-span-5">
              <RoiGaugeChart
                roiMultiple={roiSim.netRoiMultiple}
                spendLabel={`₹${roiSim.monthlyApiCostInr.toLocaleString('en-IN')}/mo`}
                returnLabel={formatInrCompact(roiSim.totalMonthlyValueInr)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

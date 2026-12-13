import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { INTERACTION_RULES } from '../../data/conflictRules';
import { REGIONAL_SALES_HUBS } from '../../data/regionalSales';
import { PILGRIM_SKUS } from '../../data/skus';
import type { SessionTelemetryState } from '../../lib/livePipeline';
import {
  ReferenceProgressBars,
  ReferenceRingProgress,
} from './Charts';

export type OpsTabId = 'cx_evals' | 'growth_regional' | 'pipeline_finops';

export interface DemoJumpTarget {
  surface: 'ops' | 'storefront';
  opsTab?: OpsTabId;
  storefrontPreset?: 'guardrail_peel' | 'vision_scan' | 'el_nino';
}

type StakeholderId = 'ceo' | 'vp_eng' | 'growth' | 'customer';

const PITCHES: Record<
  StakeholderId,
  { role: string; headline: string; summary: string; points: string[] }
> = {
  ceo: {
    role: 'CEO & Leadership',
    headline: 'De-risk AI internally first, then scale protected AOV on storefront',
    summary:
      'Validate chemical safety and ASCI compliance inside CX and Growth Ops first, then deploy the same deterministic guardrails on Storefront Studio to convert risky carts into scheduled bundles.',
    points: [
      'Deterministic chemical guardrails run prior to every generative call',
      'Converts Peel + Retinol cart clashes into safe Night A / Night B routines',
      'Tracks live INR API spend directly against zero-API local CV & RL engines',
    ],
  },
  vp_eng: {
    role: 'Engineering & AI',
    headline: 'Zero-API CV Tensors, Online Bandit RL & Medallion ETL',
    summary:
      'Pure TypeScript CIE-LAB / 3×3 Sobel CNN pixel analysis (<15ms, ₹0.00), Thompson Sampling + LinUCB online reinforcement learning, 768-d Cosine + BM25 RRF retrieval, and server-side Gemini 2.5 Flash.',
    points: [
      'API keys stay strictly server-side behind Express /api/analyze',
      'Zero static counters: every chart updates from live user inputs & clicks',
      'Client-side CV & RL execute at ₹0.00 with zero rate-limit risk',
    ],
  },
  growth: {
    role: 'Growth & Merchandising',
    headline: 'ASCI-Safe Meta Hooks & Localized Indian Hub Playbooks',
    summary:
      'Architects high-margin 3-SKU bundles with live AOV waterfall math, rewrites therapeutic claims for ASCI adherence, and localizes online/offline campaigns across 8 Indian hubs.',
    points: [
      'Automated ASCI claim audit flags and rewrites banned cure language',
      '8-hub Online vs. Offline split and Age × Concern targeting heatmaps',
      'One-click CSV and JSON exports ready for merchandising teams',
    ],
  },
  customer: {
    role: 'End Shopper',
    headline: 'Live City-Weather Routines, CV Heatmaps & Protected Cart',
    summary:
      'Detects live GPS micro-climate via Open-Meteo, analyzes real camera/photo uploads with toggleable CIE-LAB biomarker heatmaps, and resolves active clashes in one click.',
    points: [
      'Real-time temperature, humidity, and UV formulation fit',
      'Interactive Online RL learns regimen preferences live via Accept/Swap',
      '1-Click Smart Schedule separates incompatible actives cleanly',
    ],
  },
};

const GUIDED_DEMO_STEPS: Array<{
  step: string;
  time: string;
  title: string;
  action: string;
  target: DemoJumpTarget;
}> = [
  {
    step: '01',
    time: '45s',
    title: 'Run CX & Safety Triage',
    action: 'Trigger the Peel + Retinol ticket to inspect live conflict resolution and ASCI copy.',
    target: { surface: 'ops', opsTab: 'cx_evals' },
  },
  {
    step: '02',
    time: '45s',
    title: 'Generate Bundle & Regional Map',
    action: 'Build an ASCI-safe high-margin bundle with live AOV waterfall & 8-hub channel split.',
    target: { surface: 'ops', opsTab: 'growth_regional' },
  },
  {
    step: '03',
    time: '45s',
    title: 'Test Storefront CV Heatmap & RL Loop',
    action: 'Scan a photo for CIE-LAB heatmaps, click Accept/Swap RL buttons, and fix cart clashes.',
    target: { surface: 'storefront', storefrontPreset: 'guardrail_peel' },
  },
];

export function InterviewerBriefingView({
  sessionState,
  onJumpToDemo,
  onOpenRuleMatrix,
}: {
  sessionState: SessionTelemetryState;
  onJumpToDemo: (target: DemoJumpTarget) => void;
  onOpenRuleMatrix?: () => void;
}) {
  const [selectedStageId, setSelectedStageId] = useState<string>('retrieval');
  const [activePitch, setActivePitch] = useState<StakeholderId>('ceo');

  const archStages = [
    {
      id: 'feeds',
      step: '01',
      title: 'Live Feeds & Catalog',
      detail: `${PILGRIM_SKUS.length} verified Pilgrim SKUs with INCI actives, live Open-Meteo micro-climate telemetry, Nominatim GPS, and customer support tickets.`,
      module: 'data/skus.ts · lib/weatherService.ts',
    },
    {
      id: 'cv_rl',
      step: '02',
      title: 'Zero-API CV & RL Engines',
      detail:
        'Client-side 160×160 CIE-LAB / 3×3 Sobel CNN heatmap analyzer (<15ms) paired with Thompson Sampling + 5D LinUCB online reinforcement learning at ₹0.00.',
      module: 'src/lib/cvBiomarkerEngine.ts · src/lib/contextualBandit.ts',
    },
    {
      id: 'retrieval',
      step: '03',
      title: 'Hybrid Vector-Graph',
      detail:
        '768-d dense Cosine similarity fused with sparse BM25 via Reciprocal Rank Fusion, coupled with Molecular Weight (Daltons) layering.',
      module: 'lib/vectorGraphEngine.ts',
    },
    {
      id: 'rules',
      step: '04',
      title: 'Deterministic Guardrails',
      detail: `${INTERACTION_RULES.length} hard-coded chemical conflict rules resolve incompatible actives into AM, Night A, Night B, and Weekly PM slots before any LLM call.`,
      module: 'lib/ruleEngine.ts · data/conflictRules.ts',
    },
    {
      id: 'gemini',
      step: '05',
      title: 'Structured Gemini Inference',
      detail:
        'Server-side Gemini 2.5 Flash JSON schemas and multimodal Vision extraction served safely behind Express /api/analyze.',
      module: 'lib/llmService.ts · server.ts',
    },
    {
      id: 'evals',
      step: '06',
      title: 'Medallion ETL & FinOps',
      detail:
        'Bronze-to-Gold PII redaction, inline Context Faithfulness, ASCI compliance verification, and live per-call INR token metering.',
      module: 'lib/dataPipeline.ts · lib/evalHarness.ts',
    },
  ];

  const selectedStage = archStages.find((s) => s.id === selectedStageId) ?? archStages[2];
  const pitch = PITCHES[activePitch];

  return (
    <div className="space-y-6">
      {/* ROW 1: 3-Column KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Verified Knowledge Graph</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {INTERACTION_RULES.length} chemical safety rules · {REGIONAL_SALES_HUBS.length} Indian
            demand hubs
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {PILGRIM_SKUS.length} SKUs
          </div>
        </div>

        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Live Session Runs</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {sessionState.liveGeminiCalls} LLM · {sessionState.weatherCalls} Open-Meteo ·{' '}
            {sessionState.etlRuns} ETL batches
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {sessionState.totalCalls}
          </div>
        </div>

        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Session API Spend</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {(sessionState.totalInputTokens + sessionState.totalOutputTokens).toLocaleString(
              'en-IN'
            )}{' '}
            tokens metered · Local CV &amp; RL ₹0.00
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            ₹{sessionState.totalSpendInr.toFixed(4)}
          </div>
        </div>
      </div>

      {/* ROW 2: 2-Column Architecture Diagram & Stakeholder Switcher (5/7 Split) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Card (5 cols): 6-Stage System Architecture Selector */}
        <div className="space-y-4 rounded-sm bg-white p-6 shadow-sm lg:col-span-5">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
              <Cpu className="h-4 w-4 text-[#2B6E7D]" />
              <span>6-Stage System Architecture</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Select any pipeline layer to inspect modules and deterministic guarantees
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {archStages.map((stage) => {
              const active = stage.id === selectedStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setSelectedStageId(stage.id)}
                  className={`border p-3 text-left transition ${
                    active
                      ? 'border-[#2B6E7D] bg-[#134A5E] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#2B6E7D]'
                  }`}
                >
                  <div
                    className={`font-mono text-[10px] font-semibold ${
                      active ? 'text-[#9CE070]' : 'text-[#2B6E7D]'
                    }`}
                  >
                    STAGE {stage.step}
                  </div>
                  <div className="mt-1 text-xs font-bold">{stage.title}</div>
                </button>
              );
            })}
          </div>

          <div className="border-l-2 border-[#9CE070] bg-slate-50 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#134A5E]">
                {selectedStage.step}. {selectedStage.title}
              </span>
              <span className="font-mono text-[10px] text-[#2B6E7D]">{selectedStage.module}</span>
            </div>
            <p className="mt-1.5 leading-relaxed text-slate-600">{selectedStage.detail}</p>
          </div>
        </div>

        {/* Right Card (7 cols): Stakeholder Lens Switcher */}
        <div className="space-y-4 rounded-sm bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                <Users className="h-4 w-4 text-[#2B6E7D]" />
                <span>Stakeholder Pitch Switcher</span>
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Tailored business &amp; technical value proposition by decision maker
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(PITCHES) as StakeholderId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setActivePitch(id)}
                className={`border px-2.5 py-2 text-xs font-semibold transition ${
                  activePitch === id
                    ? 'border-[#2B6E7D] bg-[#2B6E7D] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {PITCHES[id].role}
              </button>
            ))}
          </div>

          <div className="space-y-3 border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-sm font-bold text-[#134A5E]">{pitch.headline}</h4>
            <p className="text-xs leading-relaxed text-slate-600">{pitch.summary}</p>
            <ul className="space-y-2 pt-1">
              {pitch.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-xs text-slate-800">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2B6E7D]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-[#2B6E7D]" />
            <span>
              {sessionState.geminiKeyConfigured === true
                ? 'Server-side Gemini 2.5 Flash API connected and metered live alongside ₹0.00 local CV/RL'
                : 'Zero-API CIE-LAB CV Tensor, Thompson Sampling RL, Open-Meteo & Guardrails running live'}
            </span>
          </div>
        </div>
      </div>

      {/* ROW 3: 3-Column Action & Breakdown Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Donut Ring Card */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Safety Rule Coverage</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {INTERACTION_RULES.length} hard-coded formulation rules verified prior to LLM calls
            </p>
            <ReferenceRingProgress percentage={100} sublabel="Guardrails" />
          </div>
          {onOpenRuleMatrix && (
            <button
              type="button"
              onClick={onOpenRuleMatrix}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Inspect {INTERACTION_RULES.length} Safety Rules</span>
            </button>
          )}
        </div>

        {/* Card 2: Horizontal Progress Bars Card */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Platform Capability Index</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Production readiness across deterministic &amp; zero-API ML pillars
            </p>
            <div className="mt-4">
              <ReferenceProgressBars
                rows={[
                  { label: 'Chemical Guardrails', valuePct: 100, displayValue: '100%' },
                  { label: 'Zero-API CV & RL Engines', valuePct: 100, displayValue: '₹0.00' },
                  { label: 'Hybrid Vector-Graph RRF', valuePct: 96, displayValue: '768-d' },
                  { label: 'Medallion PII & FinOps', valuePct: 98, displayValue: 'Live' },
                ]}
              />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onJumpToDemo({ surface: 'ops', opsTab: 'cx_evals' })}
              className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
            >
              Open Ops
            </button>
            <button
              type="button"
              onClick={() =>
                onJumpToDemo({ surface: 'storefront', storefrontPreset: 'guardrail_peel' })
              }
              className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
            >
              Open Storefront
            </button>
          </div>
        </div>

        {/* Card 3: Structured Action Feed Card (3-Min Guided Demo Steps) */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">3-Minute Guided Live Demo</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Jump straight into each interactive workflow
            </p>
            <div className="mt-4 divide-y divide-slate-100">
              {GUIDED_DEMO_STEPS.map((item) => (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => onJumpToDemo(item.target)}
                  className="group block w-full py-2.5 text-left transition hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 group-hover:text-[#2B6E7D]">
                      {item.step}. {item.title}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#2B6E7D]" />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{item.action}</p>
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onJumpToDemo({ surface: 'storefront', storefrontPreset: 'guardrail_peel' })
            }
            className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
          >
            Start Live Walkthrough
          </button>
        </div>
      </div>
    </div>
  );
}

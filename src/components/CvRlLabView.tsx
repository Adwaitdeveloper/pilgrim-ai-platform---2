import { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Camera,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  ThumbsUp,
  Upload,
  Video,
} from 'lucide-react';
import { SKU_MAP } from '../../data/skus';
import { BIOMARKER_META, buildVisionDiagnosticReport, type VisionDiagnosticResult } from '../../lib/visionDiagnostic';
import type { LiveEventInput } from '../App';
import {
  BANDIT_ARM_DEFINITIONS,
  BANDIT_UPDATED_EVENT,
  CONTEXT_DIMENSION_LABELS,
  buildContextVector,
  computeArmPosteriorStats,
  loadBanditPolicy,
  recordBanditReward,
  resetBanditPolicy,
  selectBanditRegimen,
  type BanditArmId,
  type BanditPolicyState,
  type BanditRecommendation,
} from '../lib/contextualBandit';
import { analyzeImageTensor, type CvTensorAnalysisResult } from '../lib/cvBiomarkerEngine';
import { CameraUploadModal, type CapturedImagePayload } from './CameraUploadModal';
import {
  BanditPosteriorChart,
  ReferenceProgressBars,
  ReferenceRingProgress,
} from './Charts';

interface CvRlLabViewProps {
  onChangeCart: (skuIds: string[]) => void;
  onRecordEvent: (event: LiveEventInput) => void;
  onJumpToStorefront: () => void;
}

export function CvRlLabView({
  onChangeCart,
  onRecordEvent,
  onJumpToStorefront,
}: CvRlLabViewProps) {
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureTab, setCaptureTab] = useState<'camera' | 'upload'>('upload');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cvAnalysis, setCvAnalysis] = useState<CvTensorAnalysisResult | null>(null);
  const [visionReport, setVisionReport] = useState<VisionDiagnosticResult | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [banditPolicy, setBanditPolicy] = useState<BanditPolicyState>(() => loadBanditPolicy());
  const [excludedArms, setExcludedArms] = useState<BanditArmId[]>([]);
  const [feedbackNote, setFeedbackNote] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setBanditPolicy(loadBanditPolicy());
    window.addEventListener(BANDIT_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BANDIT_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const contextVector = useMemo(
    () =>
      buildContextVector({
        biomarkers: cvAnalysis?.biomarkers ?? null,
        concern: 'Dullness & Dark Spots',
      }),
    [cvAnalysis]
  );

  const [banditRec, setBanditRec] = useState<BanditRecommendation>(() =>
    selectBanditRegimen({
      policy: loadBanditPolicy(),
      contextVector: buildContextVector({ concern: 'Dullness & Dark Spots' }),
    })
  );

  useEffect(() => {
    setExcludedArms([]);
    setBanditRec(
      selectBanditRegimen({
        policy: banditPolicy,
        contextVector,
        scalpBoost: cvAnalysis?.biomarkers.follicleScalpStress ?? 0,
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextVector]);

  const armRows = useMemo(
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

  const leadingArm = useMemo(
    () => [...armRows].sort((a, b) => b.meanPct - a.meanPct)[0],
    [armRows]
  );

  async function handleImageReady(payload: CapturedImagePayload) {
    setPreviewUrl(payload.previewUrl);
    setShowHeatmap(true);
    setScanning(true);
    setScanError(null);
    try {
      const result = await analyzeImageTensor(payload.previewUrl);
      setCvAnalysis(result);

      const report = buildVisionDiagnosticReport({
        presetId: null,
        label:
          payload.captureSource === 'live_camera'
            ? 'Live Camera CIE-LAB Tensor Scan'
            : 'Uploaded Photo CIE-LAB Tensor Scan',
        analysisSource: 'Deterministic Biomarker Pipeline',
        baseBiomarkers: result.biomarkers,
        clinicalSummary: result.clinicalSummary,
        safetyCautions: result.safetyCautions,
        inferenceLatencyMs: Math.round(result.inferenceLatencyMs),
      });
      setVisionReport(report);

      onRecordEvent({
        channel: 'vector_graph',
        operation: `CV Lab Tensor Scan (${result.pixelGrid})`,
        source: result.engineLabel,
        latencyMs: Math.round(result.inferenceLatencyMs),
        retrievalMs: report.retrievalLatencyMs,
        costInr: 0,
      });
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to analyze image tensor.');
    } finally {
      setScanning(false);
    }
  }

  function handleAcceptArm() {
    const active = banditRec.selectedArm;
    const next = recordBanditReward({
      armId: active.definition.armId,
      reward: 1,
      contextVector,
      selectionMode: banditRec.selectionMode,
    });
    setBanditPolicy(next);
    setExcludedArms([]);
    const refreshed = selectBanditRegimen({
      policy: next,
      contextVector,
      scalpBoost: cvAnalysis?.biomarkers.follicleScalpStress ?? 0,
    });
    setBanditRec(refreshed);
    const updated = next.arms[active.definition.armId];
    setFeedbackNote(
      `+1 Reward → ${active.definition.shortName} updated to Beta(α=${updated.alpha}, β=${updated.beta})`
    );
    onRecordEvent({
      channel: 'vector_graph',
      operation: `RL Lab Accept (+1): ${active.definition.shortName}`,
      source: 'Thompson Sampling + LinUCB (Local)',
      latencyMs: Math.max(1, Math.round(refreshed.decisionLatencyMs)),
      retrievalMs: Math.max(1, Math.round(refreshed.decisionLatencyMs)),
      costInr: 0,
    });
  }

  function handleSwapArm() {
    const rejected = banditRec.selectedArm;
    const next = recordBanditReward({
      armId: rejected.definition.armId,
      reward: 0,
      contextVector,
      selectionMode: banditRec.selectionMode,
    });
    setBanditPolicy(next);
    const nextExcl = Array.from(new Set([...excludedArms, rejected.definition.armId]));
    const effective = nextExcl.length >= 5 ? [rejected.definition.armId] : nextExcl;
    setExcludedArms(effective);
    const refreshed = selectBanditRegimen({
      policy: next,
      contextVector,
      excludeArmIds: effective,
      scalpBoost: cvAnalysis?.biomarkers.follicleScalpStress ?? 0,
    });
    setBanditRec(refreshed);
    setFeedbackNote(
      `0 Reward → Penalized ${rejected.definition.shortName} & swapped to ${refreshed.selectedArm.definition.shortName} (${refreshed.selectionMode})`
    );
    onRecordEvent({
      channel: 'vector_graph',
      operation: `RL Lab Swap (0): ${rejected.definition.shortName} → ${refreshed.selectedArm.definition.shortName}`,
      source: 'Thompson Sampling + LinUCB (Local)',
      latencyMs: Math.max(1, Math.round(refreshed.decisionLatencyMs)),
      retrievalMs: Math.max(1, Math.round(refreshed.decisionLatencyMs)),
      costInr: 0,
    });
  }

  function handleReset() {
    const fresh = resetBanditPolicy();
    setBanditPolicy(fresh);
    setExcludedArms([]);
    setBanditRec(selectBanditRegimen({ policy: fresh, contextVector }));
    setFeedbackNote('RL Bandit policy reset to Beta(1, 1) prior across all 5 arms.');
  }

  const biomarkerBars = useMemo(() => {
    const b = cvAnalysis?.biomarkers;
    if (b) {
      return [
        { label: 'Erythema (CIE a*)', valuePct: (b.erythemaRedness / 5) * 100, displayValue: `${b.erythemaRedness.toFixed(1)}/5` },
        { label: 'Sebum Specular (Y>215)', valuePct: (b.sebumCongestion / 5) * 100, displayValue: `${b.sebumCongestion.toFixed(1)}/5` },
        { label: 'Pigment Sobel (L*)', valuePct: (b.hyperpigmentation / 5) * 100, displayValue: `${b.hyperpigmentation.toFixed(1)}/5` },
        { label: 'TEWL Laplacian Roughness', valuePct: (b.tewlBarrierStress / 5) * 100, displayValue: `${b.tewlBarrierStress.toFixed(1)}/5` },
      ];
    }
    return armRows.slice(0, 4).map((row) => ({
      label: row.label,
      valuePct: row.meanPct,
      displayValue: `${row.meanPct.toFixed(0)}%`,
    }));
  }, [cvAnalysis, armRows]);

  return (
    <div className="space-y-6">
      {/* ROW 1: 3-Column KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">CV Tensor Inference</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            160×160 CIE-LAB + 3×3 Sobel CNN · ₹0.00 API Cost
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {cvAnalysis ? `${cvAnalysis.inferenceLatencyMs}ms` : 'Ready'}
          </div>
        </div>

        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Leading Arm Posterior</h3>
          <p className="mt-0.5 truncate text-xs text-slate-400">
            {leadingArm ? leadingArm.label : 'Uniform Prior'} · Beta({leadingArm?.alpha ?? 1},{' '}
            {leadingArm?.beta ?? 1})
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {leadingArm ? `${leadingArm.meanPct.toFixed(1)}%` : '50.0%'}
          </div>
        </div>

        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Online RL Updates</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {banditPolicy.totalAccepts} accepts · {banditPolicy.totalSwaps} swaps · Local Storage
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {banditPolicy.totalInteractions}
          </div>
        </div>
      </div>

      {/* ROW 2: 2-Column Interactive CV Tensor + RL Policy Workspace (5/7 Split) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Card (5 cols): Zero-API Computer Vision Tensor & Heatmap Overlay */}
        <div className="flex flex-col justify-between space-y-4 rounded-sm bg-white p-6 shadow-sm lg:col-span-5">
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Zero-API CV Tensor &amp; Heatmap Analyzer
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Real-time HTML5 Canvas RGB → CIE L*a*b* / YCbCr &amp; 3×3 Sobel/Laplacian kernels
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCaptureTab('camera');
                  setCaptureOpen(true);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#2B6E7D] px-3 py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
              >
                <Video className="h-3.5 w-3.5" />
                <span>Live Camera</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCaptureTab('upload');
                  setCaptureOpen(true);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Photo</span>
              </button>
            </div>

            {scanning && (
              <div className="flex items-center gap-2 border border-slate-200 bg-slate-50 p-4 text-xs text-[#134A5E]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Running 160×160 CIE-LAB &amp; 3×3 Sobel convolution...</span>
              </div>
            )}

            {scanError && <p className="text-xs font-medium text-red-700">{scanError}</p>}

            {previewUrl && cvAnalysis ? (
              <div className="space-y-3">
                <div className="relative aspect-square max-h-60 w-full overflow-hidden border border-slate-200 bg-slate-900">
                  <img
                    src={previewUrl}
                    alt="Uploaded or captured skin scan"
                    className="h-full w-full object-cover"
                  />
                  {showHeatmap && cvAnalysis.heatmapOverlayUrl && (
                    <img
                      src={cvAnalysis.heatmapOverlayUrl}
                      alt="CIE-LAB biomarker segmentation heatmap"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                  <span className="absolute left-2 top-2 bg-slate-950/80 px-2 py-0.5 font-mono text-[10px] text-white">
                    {cvAnalysis.pixelGrid} · {cvAnalysis.channelStats.skinPixelPct}% ROI
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowHeatmap((p) => !p)}
                  className="inline-flex w-full items-center justify-center gap-2 bg-[#2B6E7D] py-2 text-xs font-medium text-white transition hover:bg-[#1E525E]"
                >
                  {showHeatmap ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>
                    {showHeatmap
                      ? 'Hide CV Biomarker Heatmap Overlay'
                      : 'Show CV Biomarker Heatmap Overlay'}
                  </span>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 bg-[#E14137]" />
                    Erythema <strong className="font-mono">{cvAnalysis.zoneCoverage.erythemaPct}%</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 bg-[#D97706]" />
                    Sebum <strong className="font-mono">{cvAnalysis.zoneCoverage.sebumPct}%</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 bg-[#2B6E7D]" />
                    Pigment <strong className="font-mono">{cvAnalysis.zoneCoverage.pigmentationPct}%</strong>
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-2.5 font-mono text-[11px] text-[#134A5E]">
                  Engine: {cvAnalysis.engineLabel} | Inference: {cvAnalysis.inferenceLatencyMs}ms |
                  API Cost: ₹0.00
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
                <Camera className="h-8 w-8 text-[#2B6E7D]" />
                <p className="mt-2.5 text-sm font-semibold text-slate-800">
                  Capture or upload any skin/scalp photo
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Runs real pixel tensor transforms (CIE L*a*b*, YCbCr, 3×3 Sobel/Laplacian) in
                  under 15ms with a live toggleable RGBA heatmap overlay.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Card (7 cols): Live Thompson Sampling + Contextual LinUCB RL Policy */}
        <div className="space-y-4 rounded-sm bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                <Brain className="h-4 w-4 text-[#2B6E7D]" />
                <span>Online Contextual Bandit RL Policy</span>
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Live Beta(α, β) Thompson Sampling posterior win-rates &amp; online convergence curve
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 font-mono text-[10px] font-semibold ${
                  banditRec.selectionMode === 'Exploit Best Policy'
                    ? 'bg-[#2B6E7D] text-white'
                    : 'bg-[#9CE070] text-[#134A5E]'
                }`}
              >
                {banditRec.selectionMode}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset RL</span>
              </button>
            </div>
          </div>

          <BanditPosteriorChart
            arms={armRows}
            convergence={banditPolicy.history.map((h) => ({
              step: h.step,
              cumulativeWinRatePct: h.cumulativeWinRatePct,
              reward: h.reward,
              armShortName: h.armShortName,
            }))}
            height={165}
          />

          {/* Interactive Active Arm Control Bar */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-slate-800">
                  Active Policy Arm: {banditRec.selectedArm.definition.name}
                </span>
                <span className="ml-2 font-mono text-[#2B6E7D]">
                  ({banditRec.selectedArm.posteriorMeanPct.toFixed(1)}% · 95% CI{' '}
                  {banditRec.selectedArm.ciLowerPct.toFixed(0)}–
                  {banditRec.selectedArm.ciUpperPct.toFixed(0)}%)
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {banditRec.decisionLatencyMs}ms · ₹0.00
              </span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleAcceptArm}
                className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>Accept &amp; Add Regimen (+1 RL Reward)</span>
              </button>
              <button
                type="button"
                onClick={handleSwapArm}
                className="inline-flex flex-1 items-center justify-center gap-1.5 border border-[#2B6E7D] bg-white py-2.5 text-xs font-medium text-[#2B6E7D] transition hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Swap / Reject Regimen (0 RL Reward)</span>
              </button>
            </div>

            {feedbackNote && (
              <p className="border-l-2 border-[#9CE070] bg-slate-50 px-3 py-1.5 font-mono text-[11px] text-slate-700">
                {feedbackNote}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ROW 3: 3-Column Action & Breakdown Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Donut Ring Card */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Active Policy Confidence</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {banditRec.selectedArm.definition.shortName} · Beta(
              {banditRec.selectedArm.state.alpha}, {banditRec.selectedArm.state.beta})
            </p>
            <ReferenceRingProgress
              percentage={banditRec.selectedArm.posteriorMeanPct}
              sublabel="Posterior Win"
            />
          </div>
          <button
            type="button"
            onClick={handleAcceptArm}
            className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
          >
            Reinforce Policy (+1 Reward)
          </button>
        </div>

        {/* Card 2: Horizontal Progress Bars Card */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              {cvAnalysis ? 'Live 4-Axis CV Biomarkers' : 'Arm Posterior Breakdown'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {cvAnalysis
                ? 'Extracted from local 160×160 RGBA pixel tensor'
                : 'Live Beta posterior win-rate across top 4 strategies'}
            </p>
            <div className="mt-4">
              <ReferenceProgressBars rows={biomarkerBars} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSwapArm}
              className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
            >
              Swap Arm (0 RL)
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
            >
              Reset Policy
            </button>
          </div>
        </div>

        {/* Card 3: Structured Action Feed Card */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Tensor &amp; Weight Diagnostics</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Live 5D state vector &amp; top matched formulations
            </p>
            <div className="mt-4 divide-y divide-slate-100">
              <div className="py-2.5">
                <div className="text-xs font-bold text-slate-800">5D Contextual State (x_t)</div>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                  {CONTEXT_DIMENSION_LABELS.map(
                    (l, idx) => `${l.slice(0, 4)}:${contextVector[idx].toFixed(2)}`
                  ).join(' · ')}
                </p>
              </div>
              <div className="py-2.5">
                <div className="text-xs font-bold text-slate-800">CIE-LAB &amp; Sobel Telemetry</div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {cvAnalysis
                    ? `L*=${cvAnalysis.channelStats.meanL}, a*=${cvAnalysis.channelStats.meanA}, Sobel=${cvAnalysis.channelStats.sobelMean}, Lap σ²=${cvAnalysis.channelStats.laplacianVariance}`
                    : `Scan a photo to populate live L*a*b* channel & ${BIOMARKER_META.length}-axis tensor stats.`}
                </p>
              </div>
              <div className="py-2.5">
                <div className="text-xs font-bold text-slate-800">Recommended Regimen SKUs</div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {(visionReport?.recommendedSkuIds ?? banditRec.selectedArm.definition.skuIds)
                    .map((id) => SKU_MAP[id]?.short_name ?? id)
                    .join(' → ')}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangeCart(
                visionReport?.recommendedSkuIds ?? banditRec.selectedArm.definition.skuIds
              );
              onJumpToStorefront();
            }}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Load Regimen into Smart Cart</span>
          </button>
        </div>
      </div>

      <CameraUploadModal
        isOpen={captureOpen}
        initialTab={captureTab}
        onClose={() => setCaptureOpen(false)}
        onImageReady={(payload) => void handleImageReady(payload)}
      />
    </div>
  );
}

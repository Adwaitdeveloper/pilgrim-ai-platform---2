import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CalendarClock,
  Camera,
  CheckCircle2,
  CloudRain,
  Compass,
  Eye,
  EyeOff,
  Flame,
  FlaskConical,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { PILGRIM_SKUS, SKU_MAP, type PilgrimSKU, type ProductCategory } from '../../data/skus';
import {
  executeStorefrontPipeline,
  executeVisionDiagnosticPipeline,
  telemetryToEvent,
} from '../../lib/livePipeline';
import type { StorefrontResult } from '../../lib/llmService';
import {
  calculateEconomics,
  evaluateSafety,
  resolveSchedule,
  type WeatherSnapshot,
} from '../../lib/ruleEngine';
import { computeLayeringTensor } from '../../lib/vectorGraphEngine';
import {
  BIOMARKER_META,
  VISION_CLINICAL_PRESETS,
  buildVisionDiagnosticReport,
  type VisionDiagnosticResult,
} from '../../lib/visionDiagnostic';
import {
  INDIAN_CITY_HUBS,
  SIMULATED_CLIMATE_SHIFTS,
  detectBrowserLocationWeather,
  evaluateClimateFormulation,
  fetchCityWeather,
  searchCityWeather,
} from '../../lib/weatherService';
import type { LiveEventInput } from '../App';
import {
  BANDIT_UPDATED_EVENT,
  CONTEXT_DIMENSION_LABELS,
  buildContextVector,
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
  RadarChart,
  ReferenceProgressBars,
  ReferenceRingProgress,
  ReferenceTrendLineChart,
} from './Charts';
import { IndiaHubMap } from './IndiaHubMap';

const SHOPPER_CONCERNS = [
  'Dullness & Dark Spots',
  'Excess Oil & Enlarged Pores',
  'Fine Lines & Dry Barrier',
  'Hair Thinning & Flaky Scalp',
  'Dullness, Texture & Fine Lines',
];

const CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  'Exfoliant',
  'Serum',
  'Treatment Cream',
  'Moisturizer',
  'Cleanser',
  'Sunscreen',
  'Hair & Scalp',
];

function getOriginLabel(sku: PilgrimSKU): string {
  const origin = sku.origin_line.toLowerCase();
  if (origin.includes('korean') || origin.includes('rice') || origin.includes('jeju')) {
    return 'Korean Beauty';
  }
  if (origin.includes('squalane') || origin.includes('spanish')) {
    return 'Spanish Squalane';
  }
  if (origin.includes('french') || origin.includes('red vine')) {
    return 'French Red Vine';
  }
  return 'Clinical Actives';
}

function projectIndiaCoordsToMap(lat: number, lon: number): { mapX: number; mapY: number } | null {
  if (lat < 6 || lat > 38 || lon < 66 || lon > 98) return null;
  const mapX = Math.max(40, Math.min(395, 118 + (lon - 72.88) * 12));
  const mapY = Math.max(45, Math.min(435, 129 + (30.73 - lat) * 13.4));
  return { mapX, mapY };
}

interface StorefrontViewProps {
  cartSkuIds: string[];
  onChangeCart: (next: string[]) => void;
  onRecordEvent: (event: LiveEventInput) => void;
  autoTriggerPreset?: 'guardrail_peel' | 'vision_scan' | 'el_nino' | null;
  onClearTrigger?: () => void;
  onWeatherLocationChange?: (locationLabel: string) => void;
  searchFilter?: string;
}

export function StorefrontView({
  cartSkuIds,
  onChangeCart,
  onRecordEvent,
  autoTriggerPreset,
  onClearTrigger,
  onWeatherLocationChange,
  searchFilter = '',
}: StorefrontViewProps) {
  const [selectedHubId, setSelectedHubId] = useState<string>('');
  const [concern, setConcern] = useState(SHOPPER_CONCERNS[0]);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherLatencyMs, setWeatherLatencyMs] = useState<number | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [geoStatus, setGeoStatus] = useState<string | null>(
    'Detecting live browser GPS & Open-Meteo telemetry...'
  );
  const [customLivePin, setCustomLivePin] = useState<{
    label: string;
    mapX: number;
    mapY: number;
  } | null>(null);

  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [citySearchLoading, setCitySearchLoading] = useState(false);

  const [leftCardMode, setLeftCardMode] = useState<'climate' | 'vision'>('climate');
  const [rightPanelMode, setRightPanelMode] = useState<'regimen' | 'catalog' | 'trend'>('regimen');

  const [captureModalOpen, setCaptureModalOpen] = useState(false);
  const [captureModalTab, setCaptureModalTab] = useState<'camera' | 'upload'>('camera');

  const [visionResult, setVisionResult] = useState<VisionDiagnosticResult | null>(null);
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [cvAnalysis, setCvAnalysis] = useState<CvTensorAnalysisResult | null>(null);
  const [showHeatmapOverlay, setShowHeatmapOverlay] = useState(true);

  // Engine 2: Dynamic Online Contextual Bandit RL State (persisted in localStorage)
  const [banditPolicy, setBanditPolicy] = useState<BanditPolicyState>(() => loadBanditPolicy());
  const [excludedBanditArms, setExcludedBanditArms] = useState<BanditArmId[]>([]);
  const [banditRec, setBanditRec] = useState<BanditRecommendation>(() =>
    selectBanditRegimen({
      policy: loadBanditPolicy(),
      contextVector: buildContextVector({ concern: SHOPPER_CONCERNS[0] }),
      concern: SHOPPER_CONCERNS[0],
    })
  );
  const [banditFeedback, setBanditFeedback] = useState<string | null>(null);

  const [recommendation, setRecommendation] = useState<StorefrontResult | null>(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);

  const [scheduleFixApplied, setScheduleFixApplied] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProductCategory>('All');
  const [orderConfirmedId, setOrderConfirmedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (weather && onWeatherLocationChange) {
      onWeatherLocationChange(
        `${weather.locationName.split(',')[0]} · ${Math.round(weather.tempC)}°C`
      );
    }
  }, [weather, onWeatherLocationChange]);

  async function selectHubWeather(hubId: string, statusNote?: string) {
    setSelectedHubId(hubId);
    setWeatherLoading(true);
    setCustomLivePin(null);
    setGeoStatus(statusNote ?? null);

    const res = await fetchCityWeather(hubId);
    setWeather(res.snapshot);
    setWeatherLatencyMs(res.fetchLatencyMs);
    setWeatherLoading(false);

    onRecordEvent({
      channel: 'open_meteo_live',
      operation: `Open-Meteo Live Weather (${res.snapshot.locationName})`,
      source: res.snapshot.source,
      latencyMs: res.fetchLatencyMs,
      retrievalMs: res.fetchLatencyMs,
      costInr: 0,
    });
  }

  async function runLiveGpsDetection(fallbackHubOnDeny: boolean) {
    setWeatherLoading(true);
    setGeoStatus('Detecting exact browser GPS + Nominatim locality + Open-Meteo...');
    const res = await detectBrowserLocationWeather();

    if (res.weather && res.coords) {
      setSelectedHubId('');
      setWeather(res.weather.snapshot);
      setWeatherLatencyMs(res.weather.fetchLatencyMs);
      setWeatherLoading(false);
      setGeoStatus(
        `Live GPS resolved via Nominatim & Open-Meteo at ${res.weather.snapshot.observedAt}`
      );
      const projected = projectIndiaCoordsToMap(res.coords.lat, res.coords.lon);
      setCustomLivePin(projected ? { label: 'Live GPS', ...projected } : null);

      onRecordEvent({
        channel: 'open_meteo_live',
        operation: `Live GPS → ${res.weather.snapshot.locationName}`,
        source: res.weather.snapshot.source,
        latencyMs: res.weather.fetchLatencyMs,
        retrievalMs: res.weather.fetchLatencyMs,
        costInr: 0,
      });
      return;
    }

    if (fallbackHubOnDeny && !weather) {
      await selectHubWeather(
        'bengaluru',
        res.error ??
          'GPS declined — synced live Open-Meteo for Bengaluru. Search any city or click a pin.'
      );
    } else {
      setWeatherLoading(false);
      setGeoStatus(res.error ?? 'GPS unavailable — search any city or click an India map pin.');
    }
  }

  useEffect(() => {
    void runLiveGpsDetection(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onPolicyUpdate = () => setBanditPolicy(loadBanditPolicy());
    window.addEventListener(BANDIT_UPDATED_EVENT, onPolicyUpdate);
    return () => window.removeEventListener(BANDIT_UPDATED_EVENT, onPolicyUpdate);
  }, []);

  const liveContextVector = useMemo(
    () =>
      buildContextVector({
        biomarkers: visionResult?.biomarkers ?? null,
        weather,
        concern,
      }),
    [visionResult, weather, concern]
  );

  useEffect(() => {
    setExcludedBanditArms([]);
    setBanditRec(
      selectBanditRegimen({
        policy: banditPolicy,
        contextVector: liveContextVector,
        scalpBoost: visionResult?.biomarkers.follicleScalpStress ?? 0,
        concern,
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveContextVector, concern, visionResult?.biomarkers.follicleScalpStress]);

  useEffect(() => {
    if (!autoTriggerPreset) return;
    if (autoTriggerPreset === 'guardrail_peel') {
      const next = Array.from(
        new Set([...cartSkuIds, 'PIL-AHA-25', 'PIL-RET-05', 'PIL-SQUAL-MOIST'])
      );
      onChangeCart(next);
      setScheduleFixApplied(false);
      setRightPanelMode('regimen');
    } else if (autoTriggerPreset === 'el_nino') {
      setSelectedHubId('');
      setCustomLivePin(null);
      setWeather(SIMULATED_CLIMATE_SHIFTS.el_nino);
      setLeftCardMode('climate');
      setGeoStatus('Heatwave stress-test active. Click any city pin or GPS for live weather.');
    } else if (autoTriggerPreset === 'vision_scan') {
      setLeftCardMode('vision');
      void runVisionPreset(VISION_CLINICAL_PRESETS[0].id);
    }
    onClearTrigger?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerPreset]);

  const weatherMatch = useMemo(
    () => (weather ? evaluateClimateFormulation(weather, cartSkuIds) : null),
    [weather, cartSkuIds]
  );
  const safety = useMemo(() => evaluateSafety(cartSkuIds), [cartSkuIds]);
  const schedule = useMemo(() => resolveSchedule(cartSkuIds), [cartSkuIds]);
  const molecularLayering = useMemo(() => computeLayeringTensor(cartSkuIds), [cartSkuIds]);
  const economics = useMemo(() => calculateEconomics(cartSkuIds), [cartSkuIds]);

  const cartSkus = useMemo(
    () => cartSkuIds.map((id) => SKU_MAP[id]).filter((s): s is PilgrimSKU => Boolean(s)),
    [cartSkuIds]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return PILGRIM_SKUS.filter((sku) => {
      const matchesCat = categoryFilter === 'All' || sku.category === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        sku.name.toLowerCase().includes(q) ||
        sku.short_name.toLowerCase().includes(q) ||
        sku.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, searchFilter]);

  const radarAxes = useMemo(() => {
    if (!visionResult) return [];
    return [
      { label: 'Erythema', value: visionResult.biomarkers.erythemaRedness, baseline: 1.2 },
      { label: 'Sebum', value: visionResult.biomarkers.sebumCongestion, baseline: 1.2 },
      { label: 'Pigmentation', value: visionResult.biomarkers.hyperpigmentation, baseline: 1.2 },
      { label: 'TEWL Stress', value: visionResult.biomarkers.tewlBarrierStress, baseline: 1.2 },
      { label: 'Scalp Stress', value: visionResult.biomarkers.follicleScalpStress, baseline: 1.2 },
    ];
  }, [visionResult]);

  const barrierTrendPoints = useMemo(() => {
    const base = weather && weather.humidityPct < 30 ? 54 : 60;
    const hasConflict = safety.conflicts.length > 0 && !scheduleFixApplied;
    return [
      { label: '01', value: base, secondaryValue: base },
      { label: '02', value: base + 9, secondaryValue: hasConflict ? base - 10 : base - 4 },
      { label: '03', value: base + 17, secondaryValue: hasConflict ? base - 16 : base - 7 },
      { label: '04', value: base + 24, secondaryValue: hasConflict ? base - 19 : base - 5 },
      { label: '05', value: base + 29, secondaryValue: hasConflict ? base - 15 : base - 1 },
      { label: '06', value: Math.min(95, base + 33), secondaryValue: hasConflict ? base - 12 : base + 2 },
      { label: '07', value: Math.min(98, base + 36), secondaryValue: hasConflict ? base - 10 : base + 4 },
    ];
  }, [weather, safety.conflicts.length, scheduleFixApplied]);

  const mapPins = useMemo(
    () =>
      INDIAN_CITY_HUBS.map((hub) => ({
        id: hub.id,
        label: hub.city,
        sublabel:
          hub.id === selectedHubId && weather
            ? `${Math.round(weather.tempC)}°C · ${weather.humidityPct}%`
            : undefined,
        mapX: hub.mapX,
        mapY: hub.mapY,
      })),
    [selectedHubId, weather]
  );

  const biomarkerPeak = useMemo(() => {
    if (!visionResult) return null;
    const vals = Object.values(visionResult.biomarkers);
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    return Number(avg.toFixed(1));
  }, [visionResult]);

  const safetyRingPct = useMemo(() => {
    if (cartSkus.length === 0) return 100;
    if (scheduleFixApplied || safety.conflicts.length === 0) return 100;
    return safety.status === 'CRITICAL' ? 42 : 68;
  }, [cartSkus.length, scheduleFixApplied, safety]);

  const row3ProgressBars = useMemo(() => {
    if (visionResult) {
      return [
        {
          label: 'Erythema / Redness',
          valuePct: (visionResult.biomarkers.erythemaRedness / 5) * 100,
          displayValue: `${visionResult.biomarkers.erythemaRedness.toFixed(1)}/5`,
        },
        {
          label: 'Sebum Congestion',
          valuePct: (visionResult.biomarkers.sebumCongestion / 5) * 100,
          displayValue: `${visionResult.biomarkers.sebumCongestion.toFixed(1)}/5`,
        },
        {
          label: 'Hyperpigmentation',
          valuePct: (visionResult.biomarkers.hyperpigmentation / 5) * 100,
          displayValue: `${visionResult.biomarkers.hyperpigmentation.toFixed(1)}/5`,
        },
        {
          label: 'TEWL Barrier Stress',
          valuePct: (visionResult.biomarkers.tewlBarrierStress / 5) * 100,
          displayValue: `${visionResult.biomarkers.tewlBarrierStress.toFixed(1)}/5`,
        },
      ];
    }
    return banditRec.rankedArms.slice(0, 4).map((arm) => ({
      label: arm.definition.shortName,
      valuePct: arm.posteriorMeanPct,
      displayValue: `${arm.posteriorMeanPct.toFixed(0)}%`,
    }));
  }, [visionResult, banditRec]);

  function addSkuToCart(skuId: string) {
    if (!cartSkuIds.includes(skuId)) {
      onChangeCart([...cartSkuIds, skuId]);
      setScheduleFixApplied(false);
      setOrderConfirmedId(null);
    }
  }

  function removeSkuFromCart(skuId: string) {
    onChangeCart(cartSkuIds.filter((id) => id !== skuId));
    setScheduleFixApplied(false);
    setOrderConfirmedId(null);
  }

  async function handleCitySearch(e: React.FormEvent) {
    e.preventDefault();
    if (!citySearchQuery.trim()) return;
    setCitySearchLoading(true);
    setWeatherLoading(true);
    setGeoStatus(`Geocoding "${citySearchQuery.trim()}" via Nominatim & fetching Open-Meteo...`);
    const result = await searchCityWeather(citySearchQuery);
    setCitySearchLoading(false);
    setWeatherLoading(false);

    if ('error' in result) {
      setGeoStatus(result.error);
      return;
    }

    setSelectedHubId('');
    setWeather(result.snapshot);
    setWeatherLatencyMs(result.fetchLatencyMs);
    setGeoStatus(
      `Synced live Open-Meteo for ${result.snapshot.locationName} at ${result.snapshot.observedAt}`
    );
    const projected = projectIndiaCoordsToMap(result.coords.lat, result.coords.lon);
    setCustomLivePin(
      projected ? { label: result.snapshot.locationName.split(',')[0], ...projected } : null
    );
    onRecordEvent({
      channel: 'open_meteo_live',
      operation: `City Search → ${result.snapshot.locationName}`,
      source: result.snapshot.source,
      latencyMs: result.fetchLatencyMs,
      retrievalMs: result.fetchLatencyMs,
      costInr: 0,
    });
  }

  async function runVisionPreset(presetId: string) {
    setLeftCardMode('vision');
    setVisionLoading(true);
    setVisionError(null);
    setUploadedPreviewUrl(null);
    setCvAnalysis(null);
    try {
      const { result, roundTripMs } = await executeVisionDiagnosticPipeline({
        presetId,
        weather: weather ?? undefined,
      });
      setVisionResult(result.diagnostic);
      setRightPanelMode('regimen');
      onRecordEvent(
        telemetryToEvent(
          'gemini_vision',
          `Biomarker Vision Scan (${presetId})`,
          result.telemetry,
          result.evalScorecard,
          roundTripMs
        )
      );
    } catch (err) {
      setVisionError(err instanceof Error ? err.message : 'Unable to run diagnostic scan.');
    } finally {
      setVisionLoading(false);
    }
  }

  async function handleCapturedImageReady(payload: CapturedImagePayload) {
    setLeftCardMode('vision');
    setUploadedPreviewUrl(payload.previewUrl);
    setShowHeatmapOverlay(true);
    setVisionLoading(true);
    setVisionError(null);
    try {
      const cvResult = await analyzeImageTensor(payload.previewUrl, weather);
      setCvAnalysis(cvResult);

      const diagnostic = buildVisionDiagnosticReport({
        presetId: null,
        label:
          payload.captureSource === 'live_camera'
            ? 'Live Camera CIE-LAB Tensor Scan'
            : 'Uploaded Photo CIE-LAB Tensor Scan',
        analysisSource: 'Deterministic Biomarker Pipeline',
        baseBiomarkers: cvResult.biomarkers,
        clinicalSummary: cvResult.clinicalSummary,
        safetyCautions: cvResult.safetyCautions,
        weather,
        inferenceLatencyMs: Math.round(cvResult.inferenceLatencyMs),
      });

      setVisionResult(diagnostic);
      setRightPanelMode('regimen');

      onRecordEvent({
        channel: 'vector_graph',
        operation:
          payload.captureSource === 'live_camera'
            ? `Local CV Tensor Scan (Camera · ${cvResult.pixelGrid})`
            : `Local CV Tensor Scan (Upload · ${cvResult.pixelGrid})`,
        source: cvResult.engineLabel,
        latencyMs: Math.round(cvResult.inferenceLatencyMs),
        retrievalMs: diagnostic.retrievalLatencyMs,
        costInr: 0,
      });
    } catch (err) {
      setVisionError(err instanceof Error ? err.message : 'Unable to scan captured image.');
    } finally {
      setVisionLoading(false);
    }
  }

  function handleAcceptBanditRegimen() {
    const activeArm = banditRec.selectedArm;
    const nextPolicy = recordBanditReward({
      armId: activeArm.definition.armId,
      reward: 1,
      contextVector: liveContextVector,
      selectionMode: banditRec.selectionMode,
    });
    setBanditPolicy(nextPolicy);
    setExcludedBanditArms([]);
    onChangeCart(activeArm.definition.skuIds);
    setScheduleFixApplied(false);
    setOrderConfirmedId(null);

    const updatedRec = selectBanditRegimen({
      policy: nextPolicy,
      contextVector: liveContextVector,
      scalpBoost: visionResult?.biomarkers.follicleScalpStress ?? 0,
      concern,
    });
    setBanditRec(updatedRec);

    const updatedArm = nextPolicy.arms[activeArm.definition.armId];
    const winPct = ((updatedArm.alpha / (updatedArm.alpha + updatedArm.beta)) * 100).toFixed(1);
    setBanditFeedback(
      `+1 Reward recorded for ${activeArm.definition.shortName} (α=${updatedArm.alpha}, β=${updatedArm.beta} → ${winPct}%). Added ${activeArm.definition.skuIds.length} SKUs.`
    );

    onRecordEvent({
      channel: 'vector_graph',
      operation: `RL Bandit Accept (+1): ${activeArm.definition.shortName}`,
      source: 'Thompson Sampling + LinUCB (Local)',
      latencyMs: Math.max(1, Math.round(updatedRec.decisionLatencyMs)),
      retrievalMs: Math.max(1, Math.round(updatedRec.decisionLatencyMs)),
      costInr: 0,
    });
  }

  function handleSwapBanditRegimen() {
    const rejectedArm = banditRec.selectedArm;
    const nextPolicy = recordBanditReward({
      armId: rejectedArm.definition.armId,
      reward: 0,
      contextVector: liveContextVector,
      selectionMode: banditRec.selectionMode,
    });
    setBanditPolicy(nextPolicy);

    const nextExcluded = Array.from(
      new Set([...excludedBanditArms, rejectedArm.definition.armId])
    );
    const effectiveExcluded =
      nextExcluded.length >= 5 ? [rejectedArm.definition.armId] : nextExcluded;
    setExcludedBanditArms(effectiveExcluded);

    const nextRec = selectBanditRegimen({
      policy: nextPolicy,
      contextVector: liveContextVector,
      excludeArmIds: effectiveExcluded,
      scalpBoost: visionResult?.biomarkers.follicleScalpStress ?? 0,
      concern,
    });
    setBanditRec(nextRec);

    const updatedRejected = nextPolicy.arms[rejectedArm.definition.armId];
    setBanditFeedback(
      `0 Reward for ${rejectedArm.definition.shortName} (β=${updatedRejected.beta}) → Swapped to ${nextRec.selectedArm.definition.shortName} (${nextRec.selectionMode}).`
    );

    onRecordEvent({
      channel: 'vector_graph',
      operation: `RL Bandit Swap (0): ${rejectedArm.definition.shortName} → ${nextRec.selectedArm.definition.shortName}`,
      source: 'Thompson Sampling + LinUCB (Local)',
      latencyMs: Math.max(1, Math.round(nextRec.decisionLatencyMs)),
      retrievalMs: Math.max(1, Math.round(nextRec.decisionLatencyMs)),
      costInr: 0,
    });
  }

  function handleResetBanditPolicy() {
    const fresh = resetBanditPolicy();
    setBanditPolicy(fresh);
    setExcludedBanditArms([]);
    setBanditRec(
      selectBanditRegimen({
        policy: fresh,
        contextVector: liveContextVector,
        scalpBoost: visionResult?.biomarkers.follicleScalpStress ?? 0,
        concern,
      })
    );
    setBanditFeedback('RL Bandit policy reset to uniform Beta(1, 1) prior across all 5 arms.');
  }

  async function runAiRoutine() {
    setRecLoading(true);
    setRecError(null);
    setOrderConfirmedId(null);
    setScheduleFixApplied(false);
    try {
      const activeLocation = weather?.locationName ?? 'India';
      const { result, roundTripMs } = await executeStorefrontPipeline({
        concern,
        climate: activeLocation,
        weather: weather ?? undefined,
      });
      setRecommendation(result);
      onChangeCart(result.recommendedSkuIds);
      setRightPanelMode('regimen');
      onRecordEvent(
        telemetryToEvent(
          'gemini_flash_text',
          `Storefront Weather Routine (${activeLocation.split(',')[0].trim()})`,
          result.telemetry,
          result.evalScorecard,
          roundTripMs
        )
      );
    } catch (err) {
      setRecError(err instanceof Error ? err.message : 'Unable to generate routine.');
    } finally {
      setRecLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* ==================================================================== */}
      {/* ROW 1: 3-COLUMN KPI STAT CARDS                                       */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Live Cart AOV</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {economics.itemCount} active SKUs
            {economics.bundleDiscountInr > 0
              ? ` · Saved ₹${economics.bundleDiscountInr} bundle tier`
              : ' · Add 2+ SKUs for bundle savings'}
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            ₹{economics.finalAovInr.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Live Weather °C / Humidity</h3>
          <p className="mt-0.5 truncate text-xs text-slate-400">
            {weather
              ? `${weather.locationName} · UV ${weather.uvIndex} · ${weather.source}`
              : 'Syncing live Open-Meteo telemetry...'}
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {weather ? `${Math.round(weather.tempC)}°C / ${weather.humidityPct}%` : '—'}
          </div>
        </div>

        <div className="rounded-sm bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-800">Detected Biomarker Index</h3>
          <p className="mt-0.5 truncate text-xs text-slate-400">
            {cvAnalysis
              ? `Local CIE-LAB ${cvAnalysis.inferenceLatencyMs}ms · ₹0.00 API Cost`
              : visionResult
                ? `${visionResult.analysisSource} · ${visionResult.inferenceLatencyMs}ms`
                : `RL Bandit: ${banditRec.selectedArm.definition.shortName} (${banditRec.selectedArm.posteriorMeanPct.toFixed(0)}%)`}
          </p>
          <div className="mt-4 text-4xl font-semibold tabular-nums text-[#134A5E]">
            {biomarkerPeak !== null
              ? `${biomarkerPeak.toFixed(1)} / 5.0`
              : `${banditRec.selectedArm.posteriorMeanPct.toFixed(0)}%`}
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ROW 2: 2-COLUMN PRIMARY WORKSPACE (5-COL LEFT / 7-COL RIGHT)         */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT CARD (5 cols): Climate Map + Camera/Photo CV Scan Switcher */}
        <div className="space-y-4 rounded-sm bg-white p-6 shadow-sm lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-800">
                {leftCardMode === 'climate'
                  ? 'Live Micro-Climate Profile'
                  : 'Skin & Scalp Biomarker Scan'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {leftCardMode === 'climate'
                  ? 'Real-time GPS Open-Meteo temperature, humidity & UV'
                  : 'Zero-API CIE-LAB + 3×3 Sobel CNN heatmap overlay'}
              </p>
            </div>
            <div className="inline-flex border border-slate-200 bg-slate-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLeftCardMode('climate')}
                className={`px-2.5 py-1 font-medium transition ${
                  leftCardMode === 'climate'
                    ? 'bg-[#2B6E7D] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Weather &amp; Map
              </button>
              <button
                type="button"
                onClick={() => setLeftCardMode('vision')}
                className={`px-2.5 py-1 font-medium transition ${
                  leftCardMode === 'vision'
                    ? 'bg-[#2B6E7D] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                CV Camera Scan
              </button>
            </div>
          </div>

          {leftCardMode === 'climate' ? (
            <div className="space-y-4">
              {/* GPS + City Search */}
              <div className="flex gap-2">
                <form onSubmit={(e) => void handleCitySearch(e)} className="flex min-w-0 flex-1 gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={citySearchQuery}
                      onChange={(e) => setCitySearchQuery(e.target.value)}
                      placeholder="Search city (e.g. Kochi, Indore)..."
                      aria-label="Search city for live Open-Meteo weather"
                      className="w-full border border-slate-200 bg-white py-2 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#2B6E7D] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={citySearchLoading}
                    className="shrink-0 border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {citySearchLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Go'}
                  </button>
                </form>
                <button
                  type="button"
                  disabled={weatherLoading}
                  onClick={() => void runLiveGpsDetection(false)}
                  title="Detect My Exact GPS Location"
                  className="inline-flex shrink-0 items-center gap-1 bg-[#2B6E7D] px-3 py-2 text-xs font-medium text-white hover:bg-[#1E525E] disabled:opacity-60"
                >
                  {weatherLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Compass className="h-3.5 w-3.5" />
                  )}
                  <span>GPS</span>
                </button>
              </div>

              {/* Active Location Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-slate-800">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2B6E7D]" />
                  <span className="truncate">
                    {weather ? weather.locationName : 'Detecting location...'}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {weather ? `${weather.observedAt}${weatherLatencyMs ? ` (${weatherLatencyMs}ms)` : ''}` : 'Syncing...'}
                </span>
              </div>

              {/* Interactive India Map */}
              <IndiaHubMap
                pins={mapPins}
                selectedId={selectedHubId}
                onSelect={(hubId) => void selectHubWeather(hubId)}
                title="Interactive 8-Hub India Climate Map"
                customLivePin={customLivePin}
              />

              {/* Quick Hub + Stress-Test Buttons */}
              <div className="flex flex-wrap gap-1.5">
                {INDIAN_CITY_HUBS.map((hub) => (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => void selectHubWeather(hub.id)}
                    className={`px-2 py-1 text-[11px] font-medium transition ${
                      selectedHubId === hub.id
                        ? 'bg-[#2B6E7D] text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {hub.city}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedHubId('');
                    setCustomLivePin(null);
                    setWeather(SIMULATED_CLIMATE_SHIFTS.el_nino);
                    setGeoStatus('Heatwave stress-test active. Click GPS or any pin for live weather.');
                  }}
                  className="inline-flex items-center gap-1 border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                >
                  <Flame className="h-3 w-3" />
                  <span>42°C Heat</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedHubId('');
                    setCustomLivePin(null);
                    setWeather(SIMULATED_CLIMATE_SHIFTS.monsoon);
                    setGeoStatus('Monsoon stress-test active. Click GPS or any pin for live weather.');
                  }}
                  className="inline-flex items-center gap-1 border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-[#134A5E] hover:bg-slate-200"
                >
                  <CloudRain className="h-3 w-3" />
                  <span>88% Monsoon</span>
                </button>
              </div>

              {/* Climate Formulation Note */}
              {weatherMatch && (
                <div className="border-l-2 border-[#9CE070] bg-slate-50 p-3 text-xs">
                  <div className="font-semibold text-[#134A5E]">{weatherMatch.headline}</div>
                  <p className="mt-0.5 leading-relaxed text-slate-600">{weatherMatch.rationale}</p>
                  {geoStatus && <p className="mt-1.5 text-[10px] text-slate-400">{geoStatus}</p>}
                </div>
              )}

              {/* Concern Selector & AI Routine Generator */}
              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <label
                  htmlFor="storefront-concern"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Primary Skin or Scalp Goal
                </label>
                <select
                  id="storefront-concern"
                  value={concern}
                  onChange={(e) => setConcern(e.target.value)}
                  className="w-full border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#2B6E7D] focus:outline-none"
                >
                  {SHOPPER_CONCERNS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={recLoading}
                  onClick={() => void runAiRoutine()}
                  className="inline-flex w-full items-center justify-center gap-2 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E] disabled:opacity-60"
                >
                  {recLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Generate Climate-Matched Regimen</span>
                </button>
                {recError && <p className="text-xs font-medium text-red-700">{recError}</p>}
              </div>
            </div>
          ) : (
            /* CV Camera / Photo Diagnostic Tab inside Left Card */
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCaptureModalTab('camera');
                    setCaptureModalOpen(true);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Open Live Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCaptureModalTab('upload');
                    setCaptureModalOpen(true);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 border border-slate-300 bg-white py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Photo</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Clinical Benchmark Presets
                </p>
                {VISION_CLINICAL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={visionLoading}
                    onClick={() => void runVisionPreset(preset.id)}
                    className={`w-full border p-2.5 text-left transition ${
                      visionResult?.presetId === preset.id
                        ? 'border-[#2B6E7D] bg-slate-50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#134A5E]">
                      <Camera className="h-3.5 w-3.5 shrink-0" />
                      <span>{preset.shortTitle}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                      {preset.clinicalContext}
                    </p>
                  </button>
                ))}
              </div>

              {visionError && <p className="text-xs font-medium text-red-700">{visionError}</p>}

              {visionLoading && (
                <div className="flex items-center gap-2 border border-slate-200 bg-slate-50 p-3 text-xs text-[#134A5E]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Running CIE-LAB tensor &amp; 18-SKU hybrid ranking...</span>
                </div>
              )}

              {visionResult && !visionLoading && (
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  {uploadedPreviewUrl && (
                    <div className="space-y-2">
                      <div className="relative aspect-square max-h-56 w-full overflow-hidden border border-slate-200 bg-slate-900">
                        <img
                          src={uploadedPreviewUrl}
                          alt="Captured skin or scalp preview"
                          className="h-full w-full object-cover"
                        />
                        {cvAnalysis && showHeatmapOverlay && cvAnalysis.heatmapOverlayUrl && (
                          <img
                            src={cvAnalysis.heatmapOverlayUrl}
                            alt="CIE-LAB & Sobel CV biomarker heatmap overlay"
                            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                          />
                        )}
                      </div>

                      {cvAnalysis && (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowHeatmapOverlay((prev) => !prev)}
                            className="inline-flex w-full items-center justify-center gap-1.5 bg-[#2B6E7D] py-2 text-xs font-medium text-white hover:bg-[#1E525E]"
                          >
                            {showHeatmapOverlay ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {showHeatmapOverlay
                                ? 'Hide CV Biomarker Heatmap Overlay'
                                : 'Show CV Biomarker Heatmap Overlay'}
                            </span>
                          </button>

                          <div className="flex flex-wrap justify-between gap-2 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-700">
                            <span className="inline-flex items-center gap-1">
                              <span className="h-2 w-2 bg-[#E14137]" />
                              Erythema {cvAnalysis.zoneCoverage.erythemaPct}%
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span className="h-2 w-2 bg-[#D97706]" />
                              Sebum {cvAnalysis.zoneCoverage.sebumPct}%
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span className="h-2 w-2 bg-[#2B6E7D]" />
                              Pigment {cvAnalysis.zoneCoverage.pigmentationPct}%
                            </span>
                          </div>

                          <div className="font-mono text-[10.5px] text-[#134A5E]">
                            Engine: {cvAnalysis.engineLabel} | Inference:{' '}
                            {cvAnalysis.inferenceLatencyMs}ms | API Cost: ₹0.00
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  <RadarChart axes={radarAxes} size={220} />

                  <div className="space-y-1 text-xs">
                    {BIOMARKER_META.map((m) => (
                      <div key={m.key} className="flex justify-between">
                        <span className="text-slate-600">{m.label}</span>
                        <span className="font-mono font-semibold text-[#134A5E]">
                          {visionResult.biomarkers[m.key].toFixed(1)} / 5.0
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeCart(visionResult.recommendedSkuIds);
                      setScheduleFixApplied(false);
                      setRightPanelMode('regimen');
                    }}
                    className="w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white hover:bg-[#1E525E]"
                  >
                    Load {visionResult.recommendedSkuIds.length} Scan-Matched SKUs to Cart
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT CARD (7 cols): Contextual Bandit RL + Smart Cart / Catalog / Recovery Trend */}
        <div className="space-y-5 rounded-sm bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Personalized Regimen, Online RL &amp; Smart Cart
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Thompson Sampling policy, active-ingredient conflict guardrails &amp; 28-day curve
              </p>
            </div>
            <div className="inline-flex border border-slate-200 bg-slate-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setRightPanelMode('regimen')}
                className={`px-2.5 py-1 font-medium transition ${
                  rightPanelMode === 'regimen'
                    ? 'bg-[#2B6E7D] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Smart Cart &amp; RL
              </button>
              <button
                type="button"
                onClick={() => setRightPanelMode('trend')}
                className={`px-2.5 py-1 font-medium transition ${
                  rightPanelMode === 'trend'
                    ? 'bg-[#2B6E7D] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Barrier Trend
              </button>
              <button
                type="button"
                onClick={() => setRightPanelMode('catalog')}
                className={`px-2.5 py-1 font-medium transition ${
                  rightPanelMode === 'catalog'
                    ? 'bg-[#2B6E7D] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {PILGRIM_SKUS.length} SKUs
              </button>
            </div>
          </div>

          {rightPanelMode === 'regimen' && (
            <div className="space-y-4">
              {/* Online Contextual Bandit RL Panel */}
              <div className="space-y-3 border border-slate-200 bg-slate-50/75 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#134A5E]">
                        <Brain className="h-3.5 w-3.5 text-[#2B6E7D]" />
                        Online Contextual Bandit RL
                      </span>
                      <span
                        className={`px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          banditRec.selectionMode === 'Exploit Best Policy'
                            ? 'bg-[#2B6E7D] text-white'
                            : 'bg-[#9CE070] text-[#134A5E]'
                        }`}
                      >
                        {banditRec.selectionMode}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">
                        Posterior {banditRec.selectedArm.posteriorMeanPct.toFixed(1)}% (95% CI{' '}
                        {banditRec.selectedArm.ciLowerPct.toFixed(0)}–
                        {banditRec.selectedArm.ciUpperPct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900">
                      {banditRec.selectedArm.definition.name}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {banditRec.selectedArm.definition.rationale}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetBanditPolicy}
                    className="inline-flex shrink-0 items-center gap-1 border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset RL</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {banditRec.selectedArm.definition.skuIds.map((id) => {
                    const s = SKU_MAP[id];
                    if (!s) return null;
                    return (
                      <span
                        key={id}
                        className="border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                      >
                        {s.short_name}{' '}
                        <span className="font-mono text-[#134A5E]">₹{s.price_inr}</span>
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-500">
                  <span>
                    x_t:{' '}
                    {CONTEXT_DIMENSION_LABELS.map(
                      (lbl, i) => `${lbl.slice(0, 4)}=${(banditRec.contextVector[i] ?? 0).toFixed(2)}`
                    ).join(' · ')}
                  </span>
                  <span>
                    α={banditRec.selectedArm.state.alpha} β={banditRec.selectedArm.state.beta} ·{' '}
                    {banditRec.decisionLatencyMs}ms · ₹0.00
                  </span>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleAcceptBanditRegimen}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#2B6E7D] py-2 text-xs font-medium text-white hover:bg-[#1E525E]"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>Accept &amp; Add Regimen (+1 RL Reward)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSwapBanditRegimen}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 border border-[#2B6E7D] bg-white py-2 text-xs font-medium text-[#2B6E7D] hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Swap / Reject Regimen (0 RL Reward)</span>
                  </button>
                </div>

                {banditFeedback && (
                  <p className="border-l-2 border-[#9CE070] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#134A5E]">
                    {banditFeedback}
                  </p>
                )}
              </div>

              {/* Chemical Guardrail Alert / Safe Banner */}
              {cartSkus.length > 0 && (
                <div
                  className={`border p-3.5 ${
                    safety.status === 'CRITICAL' && !scheduleFixApplied
                      ? 'border-red-200 bg-red-50'
                      : safety.status === 'CAUTION' && !scheduleFixApplied
                        ? 'border-amber-200 bg-amber-50'
                        : 'border-emerald-200 bg-emerald-50/70'
                  }`}
                >
                  {safety.conflicts.length > 0 && !scheduleFixApplied ? (
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-2">
                        {safety.status === 'CRITICAL' ? (
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        )}
                        <div className="min-w-0 text-xs">
                          <div className="font-bold text-slate-900">
                            Active Clash Detected ({safety.conflicts.length}):{' '}
                            {safety.conflicts[0].skuA.short_name} +{' '}
                            {safety.conflicts[0].skuB.short_name}
                          </div>
                          <p className="mt-0.5 text-slate-700">
                            {safety.conflicts[0].rule.resolution_strategy}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setScheduleFixApplied(true)}
                        className="inline-flex shrink-0 items-center gap-1.5 bg-[#2B6E7D] px-3 py-2 text-xs font-medium text-white hover:bg-[#1E525E]"
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        <span>1-Click Smart Fix</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-800">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        {scheduleFixApplied
                          ? 'Smart Schedule Active — Conflicting Actives Separated Safely'
                          : 'Chemical Compatibility Verified (Zero Active Clashes)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeCart(Array.from(new Set([...cartSkuIds, 'PIL-AHA-25', 'PIL-RET-05'])));
                          setScheduleFixApplied(false);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2B6E7D] hover:underline"
                      >
                        <FlaskConical className="h-3 w-3" />
                        <span>Test Peel Clash</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Active Smart Cart Table */}
              <div className="border border-slate-200 p-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <ShoppingBag className="h-3.5 w-3.5 text-[#2B6E7D]" />
                    Active Smart Cart ({economics.itemCount} SKUs)
                  </span>
                  {schedule.am.length > 0 && (
                    <span className="font-mono text-[10px] text-slate-500">
                      AM: {schedule.am.length} · Night A: {schedule.pmNightA.length} · Weekly:{' '}
                      {schedule.weeklyPm.length}
                    </span>
                  )}
                </div>

                {cartSkus.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    Cart is empty. Accept an RL regimen or add products from the 18-SKU catalog.
                  </p>
                ) : (
                  <>
                    <ul className="divide-y divide-slate-100">
                      {cartSkus.map((sku) => (
                        <li
                          key={sku.sku_id}
                          className="flex items-center justify-between gap-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-800">
                              {sku.short_name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {getOriginLabel(sku)} · {sku.category} · {sku.usage_window}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span className="font-mono font-semibold tabular-nums text-slate-800">
                              ₹{sku.price_inr}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeSkuFromCart(sku.sku_id)}
                              aria-label={`Remove ${sku.short_name}`}
                              className="p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <div>
                        <span className="text-[11px] text-slate-500">Net Protected AOV</span>
                        <div className="font-mono text-lg font-bold tabular-nums text-[#134A5E]">
                          ₹{economics.finalAovInr}
                        </div>
                      </div>
                      {orderConfirmedId ? (
                        <span className="border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                          Order {orderConfirmedId} Confirmed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setOrderConfirmedId(
                              `PIL-${Math.floor(100000 + Math.random() * 900000)}`
                            )
                          }
                          className="bg-[#2B6E7D] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E525E]"
                        >
                          Checkout Safe Routine · ₹{economics.finalAovInr}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Climate-Matched AI Routine Output (when generated) */}
              {recommendation && (
                <div className="space-y-2.5 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#134A5E]">{recommendation.routineTitle}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {recommendation.telemetry.source} · {recommendation.telemetry.latencyMs}ms ·
                      Faithfulness {recommendation.evalScorecard.contextFaithfulnessPct}%
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {recommendation.climateInsight}
                  </p>
                </div>
              )}
            </div>
          )}

          {rightPanelMode === 'trend' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  28-Day Skin Barrier Recovery Index (Smart Schedule vs. Unguided Mixing)
                </h4>
                <p className="mt-0.5 text-xs text-slate-400">
                  Simulated dynamically from live {weather?.locationName ?? 'city'} humidity &amp;
                  current active cart conflict state
                </p>
              </div>
              <ReferenceTrendLineChart
                data={barrierTrendPoints}
                primaryLabel="Smart Conflict-Free Schedule (%)"
                secondaryLabel="Unguided Active Mixing (%)"
                ySuffix="%"
                height={235}
              />
            </div>
          )}

          {rightPanelMode === 'catalog' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 text-xs font-medium transition ${
                      categoryFilter === cat
                        ? 'bg-[#2B6E7D] text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid max-h-[460px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredCatalog.map((sku) => {
                  const inCart = cartSkuIds.includes(sku.sku_id);
                  return (
                    <article
                      key={sku.sku_id}
                      className="flex flex-col border border-slate-200 bg-white"
                    >
                      <div className="aspect-4/3 w-full bg-slate-100">
                        {!failedImages[sku.sku_id] ? (
                          <img
                            src={sku.image_url}
                            alt={sku.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [sku.sku_id]: true }))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center p-3 text-center text-xs text-slate-500">
                            {sku.short_name}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#2B6E7D]">
                          {getOriginLabel(sku)} · {sku.category}
                        </div>
                        <h4 className="mt-0.5 text-xs font-bold text-slate-800">
                          {sku.short_name}
                        </h4>
                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                          {sku.asci_safe_claims[0]}
                        </p>
                        <div className="mt-auto flex items-center justify-between pt-3">
                          <span className="font-mono text-sm font-bold text-[#134A5E]">
                            ₹{sku.price_inr}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              inCart ? removeSkuFromCart(sku.sku_id) : addSkuToCart(sku.sku_id)
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium ${
                              inCart
                                ? 'border border-[#2B6E7D] bg-white text-[#2B6E7D]'
                                : 'bg-[#2B6E7D] text-white hover:bg-[#1E525E]'
                            }`}
                          >
                            {inCart ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                <span>In Cart</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-3 w-3" />
                                <span>Add</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ROW 3: 3-COLUMN ACTION & BREAKDOWN CARDS                             */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Donut Ring Card (Formulation Safety Score) */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Formulation Safety Score</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {safety.conflicts.length > 0 && !scheduleFixApplied
                ? `${safety.conflicts.length} active chemical clash requires slot separation`
                : 'Deterministic AM / Night A / Night B compliance'}
            </p>
            <ReferenceRingProgress percentage={safetyRingPct} sublabel="Safety Score" />
          </div>
          <button
            type="button"
            onClick={() => {
              if (safety.conflicts.length > 0 && !scheduleFixApplied) {
                setScheduleFixApplied(true);
              } else {
                onChangeCart(Array.from(new Set([...cartSkuIds, 'PIL-AHA-25', 'PIL-RET-05'])));
                setScheduleFixApplied(false);
                setRightPanelMode('regimen');
              }
            }}
            className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
          >
            {safety.conflicts.length > 0 && !scheduleFixApplied
              ? 'Apply 1-Click Smart Schedule'
              : 'Simulate 25% Peel + Retinol Clash'}
          </button>
        </div>

        {/* Card 2: Horizontal Progress Bars Card (4-Biomarker / Bandit Scores) */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              {visionResult ? '4-Biomarker Tensor Profile' : 'RL Strategy Win Rates'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {visionResult
                ? 'Live CIE-LAB / Vision severity distribution'
                : 'Live Thompson Sampling Beta posterior scores'}
            </p>
            <div className="mt-4">
              <ReferenceProgressBars rows={row3ProgressBars} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setLeftCardMode('vision');
                setCaptureModalTab('camera');
                setCaptureModalOpen(true);
              }}
              className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
            >
              Open CV Scan
            </button>
            <button
              type="button"
              onClick={() => setRightPanelMode('catalog')}
              className="bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
            >
              Browse {PILGRIM_SKUS.length} SKUs
            </button>
          </div>
        </div>

        {/* Card 3: Structured Action Feed Card (Dalton Molecular Layering Steps) */}
        <div className="flex flex-col justify-between rounded-sm bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-800">Dalton Molecular Layering</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Ordered smallest-to-largest molecular weight (Da) for penetration
            </p>
            <div className="mt-4 divide-y divide-slate-100">
              {molecularLayering.orderedSteps.slice(0, 3).map((step) => (
                <div key={step.skuId} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-slate-800">
                      Step {step.stepIndex}: {step.shortName}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-[#2B6E7D]">
                      {step.minDaltons} Da
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {SKU_MAP[step.skuId]?.usage_window ?? 'AM/PM'} · {step.layeringReason}
                  </p>
                </div>
              ))}
              {molecularLayering.orderedSteps.length === 0 && (
                <div className="py-4 text-xs text-slate-500">
                  Add SKUs to compute molecular weight (Daltons) layering sequence.
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (weatherMatch) {
                onChangeCart(weatherMatch.boostedSkuIds);
                setScheduleFixApplied(false);
                setRightPanelMode('regimen');
              }
            }}
            className="mt-4 w-full bg-[#2B6E7D] py-2.5 text-xs font-medium text-white transition hover:bg-[#1E525E]"
          >
            Load Weather-Matched Bundle
          </button>
        </div>
      </div>

      {/* Real getUserMedia Live Camera + Drag-and-Drop Photo Upload Modal */}
      <CameraUploadModal
        isOpen={captureModalOpen}
        initialTab={captureModalTab}
        onClose={() => setCaptureModalOpen(false)}
        onImageReady={(payload) => void handleCapturedImageReady(payload)}
      />
    </div>
  );
}

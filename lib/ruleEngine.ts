import { PILGRIM_SKUS, SKU_MAP, type ActiveKey, type MarginTier, type PilgrimSKU } from '../data/skus.ts';
import { INTERACTION_RULES, type InteractionRule, type InteractionSeverity } from '../data/conflictRules.ts';

export interface DetectedInteraction {
  rule: InteractionRule;
  skuA: PilgrimSKU;
  skuB: PilgrimSKU;
}

export interface SafetyEvaluation {
  status: 'SAFE' | 'CAUTION' | 'CRITICAL';
  conflicts: DetectedInteraction[];
  synergies: DetectedInteraction[];
  missingSunscreenWarning: boolean;
}

export interface ResolvedSchedule {
  am: PilgrimSKU[];
  pmNightA: PilgrimSKU[];
  pmNightB: PilgrimSKU[];
  weeklyPm: PilgrimSKU[];
  scheduleNotes: string[];
  conflictPreventedCount: number;
}

export interface CartEconomics {
  itemCount: number;
  subtotalInr: number;
  discountRate: number;
  bundleDiscountInr: number;
  finalAovInr: number;
  blendedMarginTier: MarginTier;
  nextTierHint: string | null;
}

export interface WeatherSnapshot {
  locationName: string;
  lat: number;
  lon: number;
  tempC: number;
  apparentTempC?: number;
  humidityPct: number;
  uvIndex: number;
  conditionLabel: string;
  source: 'Open-Meteo Live' | 'Simulated Extreme' | 'Deterministic Baseline';
  observedAt: string;
}

export type WeatherClimateRegime =
  | 'EL_NINO_HEAT_DRY'
  | 'HIGH_HUMIDITY'
  | 'HIGH_UV_ALERT'
  | 'TEMPERATE_BALANCED';

export interface WeatherFormulationMatch {
  climateRegime: WeatherClimateRegime;
  regimeLabel: string;
  headline: string;
  rationale: string;
  tewlRisk: 'HIGH' | 'MODERATE' | 'LOW';
  sebumCongestionRisk: 'HIGH' | 'MODERATE' | 'LOW';
  boostedSkuIds: string[];
  cautionSkuIds: string[];
  warnings: string[];
  recommendedAction: string;
}

export const SIMULATED_WEATHER_PRESETS: Record<'el_nino' | 'monsoon', WeatherSnapshot> = {
  el_nino: {
    locationName: 'El Niño Heatwave Simulation (Jaipur / Delhi Belt)',
    lat: 26.9124,
    lon: 75.7873,
    tempC: 42,
    humidityPct: 18,
    uvIndex: 10.4,
    conditionLabel: 'Extreme Arid Heatwave',
    source: 'Simulated Extreme',
    observedAt: 'Live Simulation',
  },
  monsoon: {
    locationName: 'Monsoon Humidity Simulation (Mumbai / Konkan)',
    lat: 19.076,
    lon: 72.8777,
    tempC: 31,
    humidityPct: 88,
    uvIndex: 5.2,
    conditionLabel: 'Heavy Monsoon Humidity',
    source: 'Simulated Extreme',
    observedAt: 'Live Simulation',
  },
};

function getSkuActiveKeys(sku: PilgrimSKU): Set<ActiveKey> {
  return new Set(sku.actives.map((a) => a.active_key));
}

function isScalpOnly(sku: PilgrimSKU): boolean {
  return sku.category === 'Hair & Scalp';
}

function ruleMatchesPair(rule: InteractionRule, skuA: PilgrimSKU, skuB: PilgrimSKU): boolean {
  // Never raise a facial chemical conflict between a hair/scalp product and a face product
  const scalpA = isScalpOnly(skuA);
  const scalpB = isScalpOnly(skuB);
  if (scalpA !== scalpB) {
    return false;
  }

  const keysA = getSkuActiveKeys(skuA);
  const keysB = getSkuActiveKeys(skuB);

  const forward = keysA.has(rule.active_a) && keysB.has(rule.active_b);
  const reverse = keysA.has(rule.active_b) && keysB.has(rule.active_a);
  return forward || reverse;
}

export function evaluateSafety(skuIds: string[]): SafetyEvaluation {
  const uniqueSkus = Array.from(new Set(skuIds))
    .map((id) => SKU_MAP[id])
    .filter((sku): sku is PilgrimSKU => Boolean(sku));

  const conflicts: DetectedInteraction[] = [];
  const synergies: DetectedInteraction[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < uniqueSkus.length; i++) {
    for (let j = i + 1; j < uniqueSkus.length; j++) {
      const skuA = uniqueSkus[i];
      const skuB = uniqueSkus[j];

      for (const rule of INTERACTION_RULES) {
        if (ruleMatchesPair(rule, skuA, skuB)) {
          const dedupeKey = `${rule.rule_id}::${[skuA.sku_id, skuB.sku_id].sort().join('|')}`;
          if (seenPairs.has(dedupeKey)) continue;
          seenPairs.add(dedupeKey);

          if (rule.severity === 'SYNERGY') {
            synergies.push({ rule, skuA, skuB });
          } else {
            conflicts.push({ rule, skuA, skuB });
          }
        }
      }
    }
  }

  const severityOrder: Record<InteractionSeverity, number> = {
    CRITICAL: 0,
    HIGH: 1,
    MODERATE: 2,
    SYNERGY: 3,
  };
  conflicts.sort((a, b) => severityOrder[a.rule.severity] - severityOrder[b.rule.severity]);

  const hasCritical = conflicts.some((c) => c.rule.severity === 'CRITICAL');
  const hasCaution = conflicts.some((c) => c.rule.severity === 'HIGH' || c.rule.severity === 'MODERATE');

  const hasPhotosensitizingActive = uniqueSkus.some((sku) => {
    const keys = getSkuActiveKeys(sku);
    return (
      !isScalpOnly(sku) &&
      (keys.has('AHA_BHA_PHA') || keys.has('RETINOL') || keys.has('GLYCOLIC_ACID'))
    );
  });
  const hasSpf = uniqueSkus.some((sku) => getSkuActiveKeys(sku).has('SPF_FILTERS'));

  return {
    status: hasCritical ? 'CRITICAL' : hasCaution ? 'CAUTION' : 'SAFE',
    conflicts,
    synergies,
    missingSunscreenWarning: hasPhotosensitizingActive && !hasSpf,
  };
}

export function resolveSchedule(skuIds: string[]): ResolvedSchedule {
  const uniqueSkus = Array.from(new Set(skuIds))
    .map((id) => SKU_MAP[id])
    .filter((sku): sku is PilgrimSKU => Boolean(sku));

  const safety = evaluateSafety(skuIds);
  const am: PilgrimSKU[] = [];
  const pmNightA: PilgrimSKU[] = [];
  const pmNightB: PilgrimSKU[] = [];
  const weeklyPm: PilgrimSKU[] = [];
  const scheduleNotes: string[] = [];

  const hasRetinol = uniqueSkus.some((s) => getSkuActiveKeys(s).has('RETINOL'));
  const hasSalicylicOrGlycolicFace = uniqueSkus.some(
    (s) =>
      !isScalpOnly(s) &&
      (getSkuActiveKeys(s).has('SALICYLIC_ACID') || getSkuActiveKeys(s).has('GLYCOLIC_ACID')) &&
      s.usage_window !== 'WEEKLY_PM'
  );
  const hasWeeklyPeel = uniqueSkus.some((s) => s.sku_id === 'PIL-AHA-25');

  const categorySortRank: Record<string, number> = {
    Cleanser: 1,
    Exfoliant: 2,
    Serum: 3,
    'Treatment Cream': 4,
    Moisturizer: 5,
    Sunscreen: 6,
    'Hair & Scalp': 7,
  };

  for (const sku of uniqueSkus) {
    const keys = getSkuActiveKeys(sku);

    if (sku.usage_window === 'WEEKLY_PM') {
      weeklyPm.push(sku);
      continue;
    }

    if (sku.usage_window === 'AM') {
      am.push(sku);
      continue;
    }

    if (sku.usage_window === 'PM') {
      if (keys.has('RETINOL')) {
        pmNightB.push(sku);
      } else if (keys.has('GLYCOLIC_ACID')) {
        pmNightA.push(sku);
      } else if (isScalpOnly(sku)) {
        pmNightA.push(sku);
        pmNightB.push(sku);
      } else {
        pmNightA.push(sku);
      }
      continue;
    }

    if (sku.usage_window === 'AM_PM') {
      if (hasRetinol && !isScalpOnly(sku) && (keys.has('SALICYLIC_ACID') || keys.has('GLYCOLIC_ACID'))) {
        am.push(sku);
        pmNightA.push(sku);
      } else {
        am.push(sku);
        pmNightA.push(sku);
        pmNightB.push(sku);
      }
    }
  }

  if (hasWeeklyPeel) {
    const soothingHydrators = uniqueSkus.filter(
      (s) =>
        s.category === 'Moisturizer' ||
        s.sku_id === 'PIL-VINE-CLNS' ||
        s.sku_id === 'PIL-HA-02'
    );
    for (const hydrator of soothingHydrators) {
      if (!weeklyPm.some((item) => item.sku_id === hydrator.sku_id)) {
        weeklyPm.push(hydrator);
      }
    }
  }

  const sortByStep = (list: PilgrimSKU[]) =>
    list.sort((a, b) => (categorySortRank[a.category] ?? 9) - (categorySortRank[b.category] ?? 9));

  sortByStep(am);
  sortByStep(pmNightA);
  sortByStep(pmNightB);
  sortByStep(weeklyPm);

  if (hasWeeklyPeel && hasRetinol) {
    scheduleNotes.push(
      'Weekly Peel (Sunday PM) is strictly isolated from Retinol (Mon/Wed/Fri PM) so barrier turnover stays safe.'
    );
  }
  if (hasRetinol && hasSalicylicOrGlycolicFace) {
    scheduleNotes.push(
      'Exfoliating acids run on PM Night A (Tue/Thu/Sat) while Retinol runs on PM Night B (Mon/Wed/Fri) to prevent dryness.'
    );
  }
  if (uniqueSkus.some((s) => getSkuActiveKeys(s).has('VITAMIN_C')) && (hasWeeklyPeel || hasSalicylicOrGlycolicFace)) {
    scheduleNotes.push(
      'Vitamin C stays locked to AM daily for antioxidant radiance without clashing with evening acids.'
    );
  }
  if (safety.missingSunscreenWarning) {
    scheduleNotes.push(
      'High-turnover actives detected — pair with SPF 50 PA++++ Matte Sunscreen every morning to protect fresh skin.'
    );
  }

  return {
    am,
    pmNightA,
    pmNightB,
    weeklyPm,
    scheduleNotes,
    conflictPreventedCount: safety.conflicts.length,
  };
}

export function calculateEconomics(skuIds: string[]): CartEconomics {
  const uniqueSkus = Array.from(new Set(skuIds))
    .map((id) => SKU_MAP[id])
    .filter((sku): sku is PilgrimSKU => Boolean(sku));

  const itemCount = uniqueSkus.length;
  const subtotalInr = uniqueSkus.reduce((sum, sku) => sum + sku.price_inr, 0);

  let discountRate = 0;
  if (itemCount >= 4) {
    discountRate = 0.15;
  } else if (itemCount === 3) {
    discountRate = 0.1;
  }

  const bundleDiscountInr = Math.round(subtotalInr * discountRate);
  const finalAovInr = subtotalInr - bundleDiscountInr;

  const highMarginCount = uniqueSkus.filter((s) => s.margin_tier === 'HIGH').length;
  const blendedMarginTier: MarginTier =
    itemCount === 0
      ? 'CORE'
      : highMarginCount / itemCount >= 0.6
        ? 'HIGH'
        : highMarginCount > 0
          ? 'MEDIUM'
          : 'CORE';

  let nextTierHint: string | null = null;
  if (itemCount === 2) {
    nextTierHint = 'Add 1 more SKU to unlock 10% Routine Bundle savings';
  } else if (itemCount === 3) {
    nextTierHint = 'Add 1 more SKU to upgrade to 15% Complete Regimen savings';
  }

  return {
    itemCount,
    subtotalInr,
    discountRate,
    bundleDiscountInr,
    finalAovInr,
    blendedMarginTier,
    nextTierHint,
  };
}

export function extractSkusFromText(inputText: string): PilgrimSKU[] {
  const normalized = inputText.toLowerCase();
  const matched: PilgrimSKU[] = [];

  for (const sku of PILGRIM_SKUS) {
    const isHit =
      normalized.includes(sku.sku_id.toLowerCase()) ||
      normalized.includes(sku.short_name.toLowerCase()) ||
      sku.keywords.some((kw) => normalized.includes(kw.toLowerCase()));

    if (isHit) {
      matched.push(sku);
    }
  }

  return matched;
}

// ---------------------------------------------------------------------------
// DETERMINISTIC WEATHER-TO-FORMULATION PREDICTION ENGINE
// ---------------------------------------------------------------------------
export function evaluateWeatherMatch(
  weather: WeatherSnapshot,
  currentCartSkuIds: string[] = []
): WeatherFormulationMatch {
  const { tempC, humidityPct, uvIndex, locationName } = weather;
  const warnings: string[] = [];
  const hasPeelInCart = currentCartSkuIds.includes('PIL-AHA-25');
  const hasGlycolicInCart = currentCartSkuIds.includes('PIL-GLY-08');
  const hasSpfInCart = currentCartSkuIds.includes('PIL-SPF-50');

  // 1. El Niño Heat / Low Humidity (TEWL & Barrier Dehydration Regime)
  if (tempC > 35 || humidityPct < 35) {
    warnings.push(
      'Peak heat & arid air elevate transepidermal water loss (TEWL) — avoid over-exfoliating with 25% AHA/BHA Peel during peak UV days.'
    );
    if (hasPeelInCart || hasGlycolicInCart) {
      warnings.push(
        'Exfoliating acid detected in your cart: restrict use to once every 10 days (PM only) and seal immediately with Spanish Squalane or Ceramides.'
      );
    }
    if (!hasSpfInCart) {
      warnings.push(
        `UV Index is ${uvIndex.toFixed(1)} in ${locationName} — broad-spectrum SPF 50 PA++++ is essential before stepping outdoors.`
      );
    }

    return {
      climateRegime: 'EL_NINO_HEAT_DRY',
      regimeLabel: 'Arid Heat / High TEWL Stress',
      headline: `Barrier-Lock & UV Shield Boost Active for ${locationName} (${Math.round(tempC)}°C · ${Math.round(humidityPct)}% RH)`,
      rationale:
        'Dry heat pulls moisture rapidly out of the stratum corneum. Deterministic formulation logic prioritizes humectant 2% Hyaluronic Acid, lipid-locking Spanish Squalane, and matte SPF 50 while flagging strong acid peels.',
      tewlRisk: 'HIGH',
      sebumCongestionRisk: 'LOW',
      boostedSkuIds: ['PIL-SQUAL-MOIST', 'PIL-HA-02', 'PIL-SPF-50', 'PIL-CER-BAR'],
      cautionSkuIds: ['PIL-AHA-25', 'PIL-GLY-08'],
      warnings,
      recommendedAction: 'Boost Spanish Squalane + Hyaluronic Acid + SPF 50',
    };
  }

  // 2. High Humidity (Excess Sebum & Pore Congestion Regime)
  if (humidityPct > 70) {
    warnings.push(
      'Relative humidity above 70% traps sweat and excess sebum — avoid thick multi-layer occlusives during daytime.'
    );
    if (uvIndex >= 7 && !hasSpfInCart) {
      warnings.push(
        `Humid UV Index ${uvIndex.toFixed(1)} calls for dry-touch SPF 50 PA++++ Matte Sunscreen that resists sweat-sheen.`
      );
    }

    return {
      climateRegime: 'HIGH_HUMIDITY',
      regimeLabel: 'High Humidity / Sebum Control',
      headline: `Lightweight Pore-Clarifying Match Active for ${locationName} (${Math.round(tempC)}°C · ${Math.round(humidityPct)}% RH)`,
      rationale:
        'Elevated coastal/monsoon humidity slows sweat evaporation and raises shine and congested-pore risk. Deterministic rules prioritize featherlight 10% Niacinamide + 1% Zinc, Salicylic Foaming Cleanser, and Korean Rice Water gel hydration.',
      tewlRisk: 'LOW',
      sebumCongestionRisk: 'HIGH',
      boostedSkuIds: ['PIL-NIA-10', 'PIL-SAL-CLNS', 'PIL-RICE-MOIST', 'PIL-SPF-50'],
      cautionSkuIds: ['PIL-CER-BAR'],
      warnings,
      recommendedAction: 'Prioritize 10% Niacinamide + Salicylic Cleanser + Rice Water Gel',
    };
  }

  // 3. High UV Index in Moderate Humidity
  if (uvIndex >= 7) {
    if (hasPeelInCart) {
      warnings.push(
        'Strong daytime UV detected — keep 25% AHA/BHA/PHA Peel strictly to Sunday PM and reapply SPF 50 every 3 hours.'
      );
    }
    return {
      climateRegime: 'HIGH_UV_ALERT',
      regimeLabel: 'High UV Photoprotection',
      headline: `Antioxidant + UV Defense Match for ${locationName} (UV ${uvIndex.toFixed(1)} · ${Math.round(tempC)}°C)`,
      rationale:
        'Strong daytime solar radiation accelerates free-radical dullness and uneven pigmentation. Pairing morning 10% Vitamin C with SPF 50 PA++++ provides layered photoprotection.',
      tewlRisk: 'MODERATE',
      sebumCongestionRisk: 'MODERATE',
      boostedSkuIds: ['PIL-VITC-10', 'PIL-SPF-50', 'PIL-ARB-02', 'PIL-RICE-MOIST'],
      cautionSkuIds: ['PIL-AHA-25'],
      warnings,
      recommendedAction: 'Pair 10% Vitamin C + SPF 50 PA++++ AM Shield',
    };
  }

  // 4. Temperate / Balanced Climate
  return {
    climateRegime: 'TEMPERATE_BALANCED',
    regimeLabel: 'Temperate Balanced Micro-Climate',
    headline: `Balanced Active Absorption Window in ${locationName} (${Math.round(tempC)}°C · ${Math.round(humidityPct)}% RH)`,
    rationale:
      'Mild temperature and moderate humidity support optimal skin barrier tolerance—ideal for steady daily Vitamin C, Niacinamide, and evening Retinol or Scalp Redensyl routines.',
    tewlRisk: 'LOW',
    sebumCongestionRisk: 'LOW',
    boostedSkuIds: ['PIL-VITC-10', 'PIL-NIA-10', 'PIL-RICE-MOIST', 'PIL-SPF-50'],
    cautionSkuIds: [],
    warnings,
    recommendedAction: 'Apply Balanced AM Radiance + PM Renewal Routine',
  };
}

function decodeWmoCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Hazy / Mist';
  if (code <= 67) return 'Rain / Drizzle';
  if (code <= 82) return 'Monsoon Showers';
  return 'Thunderstorm / Humid';
}

export async function fetchLiveWeather(
  lat: number,
  lon: number,
  locationName: string,
  fallbackBaseline?: { tempC: number; humidityPct: number; uvIndex: number; conditionLabel: string }
): Promise<WeatherSnapshot> {
  const safeLat = Math.max(-90, Math.min(90, Number(lat) || 19.076));
  const safeLon = Math.max(-180, Math.min(180, Number(lon) || 72.8777));

  const fallback: WeatherSnapshot = {
    locationName,
    lat: safeLat,
    lon: safeLon,
    tempC: fallbackBaseline?.tempC ?? 31,
    humidityPct: fallbackBaseline?.humidityPct ?? 65,
    uvIndex: fallbackBaseline?.uvIndex ?? 7.2,
    conditionLabel: fallbackBaseline?.conditionLabel ?? 'Seasonal Indian Baseline',
    source: 'Deterministic Baseline',
    observedAt: 'Baseline Cache',
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', safeLat.toFixed(4));
    url.searchParams.set('longitude', safeLon.toFixed(4));
    url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,weather_code');
    url.searchParams.set('hourly', 'uv_index');
    url.searchParams.set('forecast_days', '1');
    url.searchParams.set('timezone', 'auto');

    const response = await fetch(url.toString(), { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return fallback;
    }

    const data = (await response.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        time?: string;
      };
      hourly?: {
        uv_index?: number[];
      };
    };

    const tempC = data.current?.temperature_2m;
    const humidityPct = data.current?.relative_humidity_2m;
    const weatherCode = data.current?.weather_code ?? 0;

    if (typeof tempC !== 'number' || typeof humidityPct !== 'number') {
      return fallback;
    }

    const hourlyUv = data.hourly?.uv_index ?? [];
    const currentHour = new Date().getHours();
    const peakOrCurrentUv =
      typeof hourlyUv[currentHour] === 'number' && hourlyUv[currentHour] > 0
        ? hourlyUv[currentHour]
        : hourlyUv.length > 0
          ? Math.max(...hourlyUv.filter((v) => typeof v === 'number'))
          : fallback.uvIndex;

    return {
      locationName,
      lat: safeLat,
      lon: safeLon,
      tempC: Number(tempC.toFixed(1)),
      humidityPct: Math.round(humidityPct),
      uvIndex: Number((peakOrCurrentUv || fallback.uvIndex).toFixed(1)),
      conditionLabel: decodeWmoCode(weatherCode),
      source: 'Open-Meteo Live',
      observedAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  } catch {
    return fallback;
  }
}

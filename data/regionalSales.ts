export interface RegionalSalesHub {
  id: string;
  city: string;
  locality: string;
  state: string;
  climateProfile: string;
  lat: number;
  lon: number;
  /** Normalized coordinates on our 420x460 India SVG map */
  mapX: number;
  mapY: number;
  monthlyRevenueInr: number;
  yoyGrowthPct: number;
  avgOrderValueInr: number;
  onlinePct: number;
  offlinePct: number;
  offlineChannelMix: string;
  dominantAgeGroup: string;
  ageCohortTag: 'Gen-Z Heavy' | 'Millennial Core' | 'Dual Student + Corporate' | 'Affluent Urban';
  femalePct: number;
  malePct: number;
  topSellingSkuIds: string[];
  localityDemandDrivers: string[];
  baselineWeather: {
    tempC: number;
    humidityPct: number;
    uvIndex: number;
    conditionLabel: string;
  };
}

export interface StorefrontWeatherHub {
  id: string;
  city: string;
  climateTag: string;
  lat: number;
  lon: number;
  mapX: number;
  mapY: number;
  baselineWeather: {
    tempC: number;
    humidityPct: number;
    uvIndex: number;
    conditionLabel: string;
  };
}

export const REGIONAL_SALES_HUBS: RegionalSalesHub[] = [
  {
    id: 'mumbai',
    city: 'Mumbai',
    locality: 'Andheri West & Bandra',
    state: 'Maharashtra',
    climateProfile: 'Coastal High Humidity (75–88% RH)',
    lat: 19.076,
    lon: 72.8777,
    mapX: 118,
    mapY: 288,
    monthlyRevenueInr: 1_84_50_000,
    yoyGrowthPct: 44,
    avgOrderValueInr: 1145,
    onlinePct: 68,
    offlinePct: 32,
    offlineChannelMix: 'EBO Flagships (Linking Rd / Infiniti Mall), Nykaa Luxe & Health & Glow',
    dominantAgeGroup: '24–34 Urban Professionals',
    ageCohortTag: 'Millennial Core',
    femalePct: 64,
    malePct: 36,
    topSellingSkuIds: ['PIL-NIA-10', 'PIL-VITC-10', 'PIL-SPF-50', 'PIL-RICE-MOIST'],
    localityDemandDrivers: [
      'Dense media, agency, and finance hubs drive strong repeat purchases of sweat-proof matte SPF and oil-control Niacinamide',
      'High monsoon & coastal humidity penalizes heavy creams — Korean Rice Water gel textures see 2.3x higher reorder rates',
      'Bandra & Andheri EBO walk-ins convert heavily on 3-SKU glass-skin bundles during weekend mall footfall',
    ],
    baselineWeather: {
      tempC: 31,
      humidityPct: 81,
      uvIndex: 7.4,
      conditionLabel: 'Coastal Humid & Partly Cloudy',
    },
  },
  {
    id: 'pune',
    city: 'Pune',
    locality: 'Viman Nagar & Kothrud',
    state: 'Maharashtra',
    climateProfile: 'Moderate / Dry Plateau',
    lat: 18.5204,
    lon: 73.8567,
    mapX: 131,
    mapY: 300,
    monthlyRevenueInr: 96_40_000,
    yoyGrowthPct: 58,
    avgOrderValueInr: 895,
    onlinePct: 74,
    offlinePct: 26,
    offlineChannelMix: 'Phoenix Marketcity Kiosks, College-Belt Pharmacies & Modern Trade',
    dominantAgeGroup: '18–24 Gen-Z Students & Freshers',
    ageCohortTag: 'Gen-Z Heavy',
    femalePct: 58,
    malePct: 42,
    topSellingSkuIds: ['PIL-SAL-CLNS', 'PIL-NIA-10', 'PIL-REDEN-HAIR', 'PIL-SPF-50'],
    localityDemandDrivers: [
      'High concentration of engineering, management, and arts colleges fuels strong demand for accessible anti-acne cleansers and hair-fall serums',
      'Rising male Gen-Z adoption (42%) led by 3% Redensyl Hair Growth Serum and zero-white-cast SPF 50',
      'Hostel hard-water complaints make Scalp Exfoliating + Redensyl duo the highest-converting entry bundle under ₹999',
    ],
    baselineWeather: {
      tempC: 29,
      humidityPct: 42,
      uvIndex: 7.1,
      conditionLabel: 'Warm & Dry Plateau Breeze',
    },
  },
  {
    id: 'bengaluru',
    city: 'Bengaluru',
    locality: 'Koramangala & HSR Layout',
    state: 'Karnataka',
    climateProfile: 'Temperate + Hard-Water Urban',
    lat: 12.9716,
    lon: 77.5946,
    mapX: 175,
    mapY: 367,
    monthlyRevenueInr: 1_62_00_000,
    yoyGrowthPct: 51,
    avgOrderValueInr: 1265,
    onlinePct: 76,
    offlinePct: 24,
    offlineChannelMix: 'Quick Commerce (Blinkit / Zepto 10-min), Koramangala EBO & Beauty Boutiques',
    dominantAgeGroup: '25–34 Tech & Startup Professionals',
    ageCohortTag: 'Millennial Core',
    femalePct: 55,
    malePct: 45,
    topSellingSkuIds: ['PIL-REDEN-HAIR', 'PIL-SCALP-SAL', 'PIL-VITC-10', 'PIL-RET-05'],
    localityDemandDrivers: [
      'Acute borewell hard-water hair fall across ORR/HSR drives India’s highest per-capita velocity on 3% Redensyl + 4% Anagain Serum',
      'Ingredient-literate tech audience scrutinizes INCI percentages and responds strongly to transparent clinical formulation breakdowns',
      '45% male skincare/haircare share — highest across all 8 hubs — with strong late-night quick-commerce replenishment',
    ],
    baselineWeather: {
      tempC: 26,
      humidityPct: 54,
      uvIndex: 6.5,
      conditionLabel: 'Mild & Breezy Temperate',
    },
  },
  {
    id: 'delhi',
    city: 'Delhi NCR',
    locality: 'North Campus & Gurugram CyberHub',
    state: 'Delhi / Haryana',
    climateProfile: 'Extreme Heat, Dry Winter & High AQI',
    lat: 28.6139,
    lon: 77.209,
    mapX: 168,
    mapY: 164,
    monthlyRevenueInr: 1_92_80_000,
    yoyGrowthPct: 47,
    avgOrderValueInr: 1310,
    onlinePct: 62,
    offlinePct: 38,
    offlineChannelMix: 'Ambience Mall / Select Citywalk EBOs, Nykaa On-Trend & Premium Chemists',
    dominantAgeGroup: '20–34 Dual Student + Corporate',
    ageCohortTag: 'Dual Student + Corporate',
    femalePct: 62,
    malePct: 38,
    topSellingSkuIds: ['PIL-SQUAL-MOIST', 'PIL-CER-BAR', 'PIL-VITC-10', 'PIL-RET-05'],
    localityDemandDrivers: [
      'Severe PM2.5 pollution and sharp summer-to-winter humidity drops create year-round demand for antioxidant Vitamin C and Ceramide barrier repair',
      'Bifurcated demand: North Campus students index high on single-SKU peels/cleansers while Gurugram corporate parks buy 4-SKU anti-aging regimens',
      'Strongest offline retail share (38%) driven by high-footfall NCR mall EBOs and bridal/festive gifting sets',
    ],
    baselineWeather: {
      tempC: 37,
      humidityPct: 26,
      uvIndex: 8.6,
      conditionLabel: 'Hot, Dry & Urban Haze',
    },
  },
  {
    id: 'hyderabad',
    city: 'Hyderabad',
    locality: 'Gachibowli & Jubilee Hills',
    state: 'Telangana',
    climateProfile: 'Warm Semi-Arid & High UV',
    lat: 17.385,
    lon: 78.4867,
    mapX: 186,
    mapY: 312,
    monthlyRevenueInr: 1_12_40_000,
    yoyGrowthPct: 53,
    avgOrderValueInr: 1120,
    onlinePct: 71,
    offlinePct: 29,
    offlineChannelMix: 'Inorbit Mall EBO, Shoppers Stop Beauty & Apollo Pharmacy Modern Trade',
    dominantAgeGroup: '24–34 IT & Pharma Professionals',
    ageCohortTag: 'Millennial Core',
    femalePct: 60,
    malePct: 40,
    topSellingSkuIds: ['PIL-SPF-50', 'PIL-ARB-02', 'PIL-REDEN-HAIR', 'PIL-RICE-MOIST'],
    localityDemandDrivers: [
      'Intense midday UV index across HITEC City & Gachibowli commutes fuels strong repeat adoption of SPF 50 PA++++ and Alpha Arbutin dark-spot serums',
      'High disposable income in Jubilee Hills & Banjara Hills supports Spanish Squalane & Korean Glass-Skin premium bundles',
      'Strong Telugu + English social video engagement with dermatologist-backed ingredient myth-busting reels',
    ],
    baselineWeather: {
      tempC: 34,
      humidityPct: 38,
      uvIndex: 8.2,
      conditionLabel: 'Bright Sun & Warm Breeze',
    },
  },
  {
    id: 'jaipur',
    city: 'Jaipur',
    locality: 'Malviya Nagar & C-Scheme',
    state: 'Rajasthan',
    climateProfile: 'Arid / El Niño Heatwave Prone',
    lat: 26.9124,
    lon: 75.7873,
    mapX: 150,
    mapY: 192,
    monthlyRevenueInr: 58_90_000,
    yoyGrowthPct: 64,
    avgOrderValueInr: 1035,
    onlinePct: 65,
    offlinePct: 35,
    offlineChannelMix: 'World Trade Park Kiosks, GT Central & Local Beauty General Trade',
    dominantAgeGroup: '20–30 Tier-1/2 Rising D2C',
    ageCohortTag: 'Gen-Z Heavy',
    femalePct: 67,
    malePct: 33,
    topSellingSkuIds: ['PIL-SQUAL-MOIST', 'PIL-HA-02', 'PIL-SPF-50', 'PIL-CER-BAR'],
    localityDemandDrivers: [
      'Extreme dry heat and low relative humidity (<25%) drive urgent transepidermal water loss (TEWL) — boosting Squalane & Hyaluronic Acid adoption',
      'High wedding & festive gifting seasonality creates Q3/Q4 spikes in complete radiance + barrier recovery boxes',
      'Fastest YoY growth hub (64%) as Tier-2 shoppers shift from generic creams to transparent active percentages',
    ],
    baselineWeather: {
      tempC: 40,
      humidityPct: 19,
      uvIndex: 9.4,
      conditionLabel: 'Arid Heat & Extreme UV',
    },
  },
  {
    id: 'lucknow',
    city: 'Lucknow',
    locality: 'Gomti Nagar & Hazratganj',
    state: 'Uttar Pradesh',
    climateProfile: 'Humid Monsoon / Dry Winter Swings',
    lat: 26.8467,
    lon: 80.9462,
    mapX: 215,
    mapY: 193,
    monthlyRevenueInr: 51_20_000,
    yoyGrowthPct: 61,
    avgOrderValueInr: 925,
    onlinePct: 59,
    offlinePct: 41,
    offlineChannelMix: 'Lulu Mall & Phoenix Palassio Beauty Counters + Regional Pharmacy Chains',
    dominantAgeGroup: '18–26 Gen-Z & Early Career',
    ageCohortTag: 'Gen-Z Heavy',
    femalePct: 66,
    malePct: 34,
    topSellingSkuIds: ['PIL-SAL-CLNS', 'PIL-ARB-02', 'PIL-RICE-MOIST', 'PIL-REDEN-HAIR'],
    localityDemandDrivers: [
      'Highest offline-assisted discovery (41%) where in-store beauty advisors at Lulu Mall educate first-time active skincare buyers',
      'High sensitivity to Cash-on-Delivery (COD) trust and routine confusion — clear AM/PM Hindi-English insert cards cut RTO returns',
      'Strong demand for Korean Rice Water glow kits and Alpha Arbutin uneven-tone solutions',
    ],
    baselineWeather: {
      tempC: 35,
      humidityPct: 58,
      uvIndex: 7.9,
      conditionLabel: 'Warm & Humid Plains',
    },
  },
  {
    id: 'chandigarh',
    city: 'Chandigarh',
    locality: 'Sector 17 & Mohali IT City',
    state: 'Chandigarh / Punjab',
    climateProfile: 'Dry Winter & Hot Summer',
    lat: 30.7333,
    lon: 76.7794,
    mapX: 162,
    mapY: 129,
    monthlyRevenueInr: 64_80_000,
    yoyGrowthPct: 49,
    avgOrderValueInr: 1385,
    onlinePct: 61,
    offlinePct: 39,
    offlineChannelMix: 'Elante Mall Flagship Counter, Premium Salon Partners & Nykaa Luxe',
    dominantAgeGroup: '25–38 Affluent Tricity Urban',
    ageCohortTag: 'Affluent Urban',
    femalePct: 68,
    malePct: 32,
    topSellingSkuIds: ['PIL-RET-05', 'PIL-SQUAL-MOIST', 'PIL-AHA-25', 'PIL-CER-BAR'],
    localityDemandDrivers: [
      'Highest Average Order Value (₹1,385) driven by premium French Red Vine Retinol and Spanish Squalane multi-step regimens',
      'Harsh winter dryness across Tricity makes 5% Ceramide Barrier Cream and Squalane Moisturizer winter category leaders',
      'Strong salon & bridal studio word-of-mouth referrals for weekly 25% AHA/BHA/PHA Peeling Solution prep',
    ],
    baselineWeather: {
      tempC: 33,
      humidityPct: 31,
      uvIndex: 7.8,
      conditionLabel: 'Dry Sunny Foothills',
    },
  },
];

export const STOREFRONT_WEATHER_HUBS: StorefrontWeatherHub[] = [
  {
    id: 'mumbai',
    city: 'Mumbai',
    climateTag: 'Coastal Humid',
    lat: 19.076,
    lon: 72.8777,
    mapX: 118,
    mapY: 288,
    baselineWeather: { tempC: 31, humidityPct: 81, uvIndex: 7.4, conditionLabel: 'Coastal Humid' },
  },
  {
    id: 'pune',
    city: 'Pune',
    climateTag: 'Moderate / Dry',
    lat: 18.5204,
    lon: 73.8567,
    mapX: 131,
    mapY: 300,
    baselineWeather: { tempC: 29, humidityPct: 42, uvIndex: 7.1, conditionLabel: 'Warm & Moderate Dry' },
  },
  {
    id: 'delhi',
    city: 'Delhi NCR',
    climateTag: 'Extreme Heat / Pollution',
    lat: 28.6139,
    lon: 77.209,
    mapX: 168,
    mapY: 164,
    baselineWeather: { tempC: 37, humidityPct: 26, uvIndex: 8.6, conditionLabel: 'Hot, Dry & Hazy' },
  },
  {
    id: 'bengaluru',
    city: 'Bengaluru',
    climateTag: 'Temperate',
    lat: 12.9716,
    lon: 77.5946,
    mapX: 175,
    mapY: 367,
    baselineWeather: { tempC: 26, humidityPct: 54, uvIndex: 6.5, conditionLabel: 'Mild Temperate' },
  },
  {
    id: 'jaipur',
    city: 'Jaipur',
    climateTag: 'Arid / El Niño Heat',
    lat: 26.9124,
    lon: 75.7873,
    mapX: 150,
    mapY: 192,
    baselineWeather: { tempC: 40, humidityPct: 19, uvIndex: 9.4, conditionLabel: 'Arid Heatwave' },
  },
  {
    id: 'chennai',
    city: 'Chennai',
    climateTag: 'Tropical Humid',
    lat: 13.0827,
    lon: 80.2707,
    mapX: 211,
    mapY: 366,
    baselineWeather: { tempC: 34, humidityPct: 79, uvIndex: 8.8, conditionLabel: 'Tropical Humid & High UV' },
  },
];

export const REGIONAL_HUB_MAP: Record<string, RegionalSalesHub> = Object.fromEntries(
  REGIONAL_SALES_HUBS.map((hub) => [hub.id, hub])
);

export type UsageWindow = 'AM' | 'PM' | 'AM_PM' | 'WEEKLY_PM';
export type MarginTier = 'HIGH' | 'MEDIUM' | 'CORE';
export type ProductCategory = 'Exfoliant' | 'Serum' | 'Treatment Cream' | 'Moisturizer' | 'Cleanser' | 'Sunscreen' | 'Hair & Scalp';

export type ActiveKey =
  | 'AHA_BHA_PHA'
  | 'RETINOL'
  | 'VITAMIN_C'
  | 'NIACINAMIDE'
  | 'SALICYLIC_ACID'
  | 'GLYCOLIC_ACID'
  | 'SQUALANE'
  | 'HYALURONIC_ACID'
  | 'REDENSYL'
  | 'ANAGAIN'
  | 'RICE_WATER'
  | 'ALPHA_ARBUTIN'
  | 'CERAMIDES'
  | 'SPF_FILTERS'
  | 'RED_VINE'
  | 'TEA_TREE';

export interface ActiveIngredient {
  ingredient: string;
  concentration: string;
  active_key: ActiveKey;
}

export interface PilgrimSKU {
  sku_id: string;
  name: string;
  short_name: string;
  origin_line: string;
  category: ProductCategory;
  price_inr: number;
  margin_tier: MarginTier;
  actives: ActiveIngredient[];
  suitable_for: string[];
  climate_fit: string[];
  usage_window: UsageWindow;
  asci_safe_claims: string[];
  image_url: string;
  keywords: string[];
}

const IMG_SERUM = '/src/assets/images/pilgrim_active_serum_1797072789927.jpg';
const IMG_CREAM = '/src/assets/images/pilgrim_night_cream_1797072793537.jpg';
const IMG_HYDRA = '/src/assets/images/pilgrim_hydra_care_1797072792670.jpg';
const IMG_HAIR = '/src/assets/images/pilgrim_hair_serum_1797072793573.jpg';

export const PILGRIM_SKUS: PilgrimSKU[] = [
  {
    sku_id: 'PIL-AHA-25',
    name: '25% AHA, 2% BHA, 5% PHA Peeling Solution',
    short_name: '25% AHA/BHA/PHA Peel',
    origin_line: 'Australian Kakadu & Clinical Actives',
    category: 'Exfoliant',
    price_inr: 545,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Glycolic & Lactic Acid (AHA)', concentration: '25%', active_key: 'AHA_BHA_PHA' },
      { ingredient: 'Salicylic Acid (BHA)', concentration: '2%', active_key: 'SALICYLIC_ACID' },
      { ingredient: 'Gluconolactone (PHA)', concentration: '5%', active_key: 'AHA_BHA_PHA' },
    ],
    suitable_for: ['Dullness', 'Uneven Texture', 'Clogged Pores', 'Post-Acne Marks'],
    climate_fit: ['All Indian Climates (PM Wash-Off)', 'Mumbai - High Humidity', 'Delhi - Dry & Polluted'],
    usage_window: 'WEEKLY_PM',
    asci_safe_claims: [
      'Visibly resurfaces dull surface buildup in a 10-minute weekly rinse-off treatment',
      'Helps refine the appearance of uneven skin texture and congested pores',
    ],
    image_url: IMG_SERUM,
    keywords: ['peel', 'peeling solution', '25% aha', 'aha bha', 'aha/bha', 'pha'],
  },
  {
    sku_id: 'PIL-NIA-10',
    name: '10% Niacinamide + 1% Zinc Face Serum',
    short_name: '10% Niacinamide Serum',
    origin_line: 'Korean Jeju Lotus Actives',
    category: 'Serum',
    price_inr: 445,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Niacinamide (Vitamin B3)', concentration: '10%', active_key: 'NIACINAMIDE' },
      { ingredient: 'Zinc PCA', concentration: '1%', active_key: 'NIACINAMIDE' },
    ],
    suitable_for: ['Excess Oil', 'Enlarged Pores', 'Blemish-Prone', 'Uneven Tone'],
    climate_fit: ['Mumbai - High Humidity', 'Chennai - Hot & Humid', 'Bengaluru - Mild & Temperate'],
    usage_window: 'AM_PM',
    asci_safe_claims: [
      'Helps balance surface sebum shine for a fresher matte finish in humid weather',
      'Supports visibly smoother skin texture and reinforces moisture barrier resilience',
    ],
    image_url: IMG_SERUM,
    keywords: ['niacinamide', 'zinc', '10% niacinamide', 'sebum', 'pore serum'],
  },
  {
    sku_id: 'PIL-VITC-10',
    name: '10% Vitamin C Face Serum with Spanish Squalane',
    short_name: '10% Vitamin C Serum',
    origin_line: 'Spanish Squalane & Clinical Brightening',
    category: 'Serum',
    price_inr: 545,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: '3-O-Ethyl Ascorbic Acid (Vitamin C)', concentration: '10%', active_key: 'VITAMIN_C' },
      { ingredient: 'Olive-Derived Squalane', concentration: '2%', active_key: 'SQUALANE' },
    ],
    suitable_for: ['Dullness', 'Dark Spots', 'Urban Pollution Stress', 'Uneven Radiance'],
    climate_fit: ['Mumbai - High Humidity', 'Delhi - Dry & Polluted', 'Bengaluru - Mild & Temperate'],
    usage_window: 'AM',
    asci_safe_claims: [
      'Promotes visibly brighter, more even-looking radiance over consistent morning use',
      'Provides antioxidant support against daily urban environmental dullness',
    ],
    image_url: IMG_SERUM,
    keywords: ['vitamin c', 'vit c', '10% vitamin c', 'ascorbic', 'brightening serum'],
  },
  {
    sku_id: 'PIL-RET-05',
    name: '0.5% Retinol Night Cream with French Red Vine',
    short_name: '0.5% Retinol Night Cream',
    origin_line: 'French Red Vine (Vitis Vinifera)',
    category: 'Treatment Cream',
    price_inr: 595,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Encapsulated Retinol', concentration: '0.5%', active_key: 'RETINOL' },
      { ingredient: 'French Red Vine Extract', concentration: '1%', active_key: 'RED_VINE' },
      { ingredient: 'Hyaluronic Acid', concentration: '0.5%', active_key: 'HYALURONIC_ACID' },
    ],
    suitable_for: ['Fine Lines', 'Early Signs of Aging', 'Loss of Firmness', 'Overnight Renewal'],
    climate_fit: ['Delhi - Dry & Polluted', 'Bengaluru - Mild & Temperate', 'Jaipur - Arid Heat'],
    usage_window: 'PM',
    asci_safe_claims: [
      'Helps soften the appearance of fine lines and supports overnight skin smoothness',
      'Formulated with antioxidant-rich Red Vine extract for a supple morning complexion',
    ],
    image_url: IMG_CREAM,
    keywords: ['retinol', '0.5% retinol', 'night cream', 'red vine retinol', 'anti-aging cream'],
  },
  {
    sku_id: 'PIL-RICE-MOIST',
    name: 'Korean Rice Water Hydra Glow Moisturizer',
    short_name: 'Korean Rice Water Moisturizer',
    origin_line: 'Korean Jeju Rice Water',
    category: 'Moisturizer',
    price_inr: 445,
    margin_tier: 'MEDIUM',
    actives: [
      { ingredient: 'Fermented Korean Rice Water', concentration: '5%', active_key: 'RICE_WATER' },
      { ingredient: 'Hyaluronic Acid Complex', concentration: '1%', active_key: 'HYALURONIC_ACID' },
      { ingredient: 'Niacinamide', concentration: '2%', active_key: 'NIACINAMIDE' },
    ],
    suitable_for: ['Dehydration', 'Glass-Skin Glow', 'Combination Skin', 'Humid Climates'],
    climate_fit: ['Mumbai - High Humidity', 'Chennai - Hot & Humid', 'Bengaluru - Mild & Temperate'],
    usage_window: 'AM_PM',
    asci_safe_claims: [
      'Delivers featherlight non-greasy hydration inspired by Korean glass-skin rituals',
      'Leaves skin looking visibly dewy and bouncy without heavy residue in humidity',
    ],
    image_url: IMG_HYDRA,
    keywords: ['rice water', 'korean rice', 'hydra glow', 'gel moisturizer'],
  },
  {
    sku_id: 'PIL-SAL-CLNS',
    name: 'Salicylic & Glycolic Acid Foaming Cleanser',
    short_name: 'Salicylic + Glycolic Cleanser',
    origin_line: 'Clinical Pore-Clarifying',
    category: 'Cleanser',
    price_inr: 295,
    margin_tier: 'CORE',
    actives: [
      { ingredient: 'Salicylic Acid (BHA)', concentration: '1%', active_key: 'SALICYLIC_ACID' },
      { ingredient: 'Glycolic Acid (AHA)', concentration: '1%', active_key: 'GLYCOLIC_ACID' },
    ],
    suitable_for: ['Oily Skin', 'Blackheads', 'Acne-Prone', 'Humid Sweat Buildup'],
    climate_fit: ['Mumbai - High Humidity', 'Chennai - Hot & Humid', 'Delhi - Dry & Polluted'],
    usage_window: 'AM_PM',
    asci_safe_claims: [
      'Gently lifts excess oil, sweat, and pore-clogging city grime without tight dryness',
      'Helps keep blemish-prone skin feeling clean and refreshed',
    ],
    image_url: IMG_HYDRA,
    keywords: ['foaming cleanser', 'salicylic cleanser', 'glycolic cleanser', 'face wash'],
  },
  {
    sku_id: 'PIL-SQUAL-MOIST',
    name: 'Spanish Squalane Glow Moisturizer',
    short_name: 'Squalane Glow Moisturizer',
    origin_line: 'Spanish Olive Squalane',
    category: 'Moisturizer',
    price_inr: 495,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Plant-Derived Squalane', concentration: '5%', active_key: 'SQUALANE' },
      { ingredient: 'Niacinamide', concentration: '2%', active_key: 'NIACINAMIDE' },
      { ingredient: 'Ceramide NP', concentration: '0.5%', active_key: 'CERAMIDES' },
    ],
    suitable_for: ['Dryness', 'Compromised Barrier', 'Post-Actives Buffering', 'Winter Flaking'],
    climate_fit: ['Delhi - Dry & Polluted', 'Jaipur - Arid Heat', 'Bengaluru - Mild & Temperate'],
    usage_window: 'AM_PM',
    asci_safe_claims: [
      'Locks in lasting moisture to comfort dry, tight skin barriers',
      'Pairs smoothly with active night routines to cushion moisture loss',
    ],
    image_url: IMG_CREAM,
    keywords: ['squalane', 'squalane glow', 'spanish squalane', 'barrier moisturizer'],
  },
  {
    sku_id: 'PIL-REDEN-HAIR',
    name: 'Redensyl 3% + Anagain 4% Hair Growth Serum',
    short_name: '3% Redensyl Hair Serum',
    origin_line: 'Swiss Redensyl & Organic Pea Sprout',
    category: 'Hair & Scalp',
    price_inr: 595,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Redensyl', concentration: '3%', active_key: 'REDENSYL' },
      { ingredient: 'Anagain (Pea Sprout Extract)', concentration: '4%', active_key: 'ANAGAIN' },
    ],
    suitable_for: ['Hair Thinning', 'Reduced Volume', 'Scalp Vitality', 'Daily Leave-In'],
    climate_fit: ['All Indian Climates', 'Mumbai - High Humidity', 'Delhi - Dry & Polluted'],
    usage_window: 'PM',
    asci_safe_claims: [
      'Nourishes the scalp to support the look of thicker, fuller-bodied hair over 12 weeks',
      'Lightweight water-based leave-in formula with zero greasy buildup',
    ],
    image_url: IMG_HAIR,
    keywords: ['redensyl', 'anagain', 'hair growth serum', 'hair serum', 'shedding', 'hair fall'],
  },
  {
    sku_id: 'PIL-SCALP-SAL',
    name: '2% Salicylic Acid Anti-Dandruff Scalp Serum',
    short_name: '2% Salicylic Scalp Serum',
    origin_line: 'Australian Tea Tree & BHA',
    category: 'Hair & Scalp',
    price_inr: 445,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Salicylic Acid', concentration: '2%', active_key: 'SALICYLIC_ACID' },
      { ingredient: 'Australian Tea Tree Oil', concentration: '0.5%', active_key: 'TEA_TREE' },
    ],
    suitable_for: ['Flaky Scalp', 'Oily Scalp Buildup', 'Itchy Humidity Scalp'],
    climate_fit: ['Mumbai - High Humidity', 'Chennai - Hot & Humid', 'Bengaluru - Mild & Temperate'],
    usage_window: 'WEEKLY_PM',
    asci_safe_claims: [
      'Gently exfoliates visible surface flakes and excess scalp oil buildup',
      'Leaves the scalp feeling clean, soothed, and refreshed before shampooing',
    ],
    image_url: IMG_HAIR,
    keywords: ['scalp serum', 'dandruff', 'anti-dandruff', '2% salicylic scalp', 'flaky scalp'],
  },
  {
    sku_id: 'PIL-SPF-50',
    name: 'SPF 50 PA++++ Matte Mineral & Hybrid Sunscreen',
    short_name: 'SPF 50 PA++++ Matte Sunscreen',
    origin_line: 'Korean White Lotus UV Shield',
    category: 'Sunscreen',
    price_inr: 395,
    margin_tier: 'CORE',
    actives: [
      { ingredient: 'Broad-Spectrum UV Filters (SPF 50 PA++++)', concentration: 'SPF 50', active_key: 'SPF_FILTERS' },
      { ingredient: 'Niacinamide', concentration: '1%', active_key: 'NIACINAMIDE' },
    ],
    suitable_for: ['Daily UV Protection', 'Post-Active Protection', 'Zero White Cast', 'Humid Indian Summers'],
    climate_fit: ['Mumbai - High Humidity', 'Chennai - Hot & Humid', 'Delhi - Dry & Polluted', 'Jaipur - Arid Heat'],
    usage_window: 'AM',
    asci_safe_claims: [
      'Provides broad-spectrum UVA/UVB protection with a dry-touch matte finish',
      'Blends seamlessly on Indian skin tones with zero chalky white cast',
    ],
    image_url: IMG_HYDRA,
    keywords: ['sunscreen', 'spf 50', 'matte sunscreen', 'uv', 'sunblock'],
  },
  {
    sku_id: 'PIL-ARB-02',
    name: '2% Alpha Arbutin + 3% Vitamin C Brightening Serum',
    short_name: '2% Alpha Arbutin Serum',
    origin_line: 'Korean Jeju Camellia Brightening',
    category: 'Serum',
    price_inr: 495,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Alpha Arbutin', concentration: '2%', active_key: 'ALPHA_ARBUTIN' },
      { ingredient: 'Vitamin C Derivative', concentration: '3%', active_key: 'VITAMIN_C' },
      { ingredient: 'Hyaluronic Acid', concentration: '1%', active_key: 'HYALURONIC_ACID' },
    ],
    suitable_for: ['Uneven Skin Tone', 'Stubborn Dark Spots', 'Post-Blemish Marks'],
    climate_fit: ['Mumbai - High Humidity', 'Delhi - Dry & Polluted', 'Bengaluru - Mild & Temperate'],
    usage_window: 'AM_PM',
    asci_safe_claims: [
      'Helps visibly fade the look of dark spots and uneven sun patches',
      'Supports a clearer, more luminous complexion with gentle daily layering',
    ],
    image_url: IMG_SERUM,
    keywords: ['alpha arbutin', 'arbutin', 'dark spots', 'pigmentation'],
  },
  {
    sku_id: 'PIL-HA-02',
    name: '2% Hyaluronic Acid Hydration Super Serum',
    short_name: '2% Hyaluronic Acid Serum',
    origin_line: 'Korean Jeju Multi-Weight HA',
    category: 'Serum',
    price_inr: 445,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Multi-Molecular Hyaluronic Acid', concentration: '2%', active_key: 'HYALURONIC_ACID' },
      { ingredient: 'Panthenol (Vitamin B5)', concentration: '1%', active_key: 'CERAMIDES' },
    ],
    suitable_for: ['Dehydrated Skin', 'Tightness', 'Barrier Buffering', 'All Skin Types'],
    climate_fit: ['Delhi - Dry & Polluted', 'Jaipur - Arid Heat', 'Bengaluru - Mild & Temperate'],
    usage_window: 'AM_PM',
    asci_safe_claims: [
      'Draws surface hydration to visibly plump dry lines and replenish bounce',
      'Layers effortlessly under active serums and daily moisturizers',
    ],
    image_url: IMG_SERUM,
    keywords: ['hyaluronic', 'hyaluronic acid', 'ha serum', 'hydration serum'],
  },
  {
    sku_id: 'PIL-GLY-08',
    name: '8% Glycolic Acid Glow Toner',
    short_name: '8% Glycolic Acid Toner',
    origin_line: 'Clinical Smoothness Exfoliant',
    category: 'Exfoliant',
    price_inr: 395,
    margin_tier: 'MEDIUM',
    actives: [
      { ingredient: 'Glycolic Acid (AHA)', concentration: '8%', active_key: 'GLYCOLIC_ACID' },
      { ingredient: 'Aloe & Chamomile Buffer', concentration: '2%', active_key: 'HYALURONIC_ACID' },
    ],
    suitable_for: ['Rough Texture', 'Dullness', 'Ingrown Hairs', 'Oily T-Zone'],
    climate_fit: ['Mumbai - High Humidity', 'Bengaluru - Mild & Temperate', 'Chennai - Hot & Humid'],
    usage_window: 'PM',
    asci_safe_claims: [
      'Sweeps away surface dead skin cells for a visibly smoother, radiant glow',
      'Helps prep evening skin to absorb hydrating moisturizers more evenly',
    ],
    image_url: IMG_HYDRA,
    keywords: ['glycolic toner', '8% glycolic', 'toner', 'exfoliating toner'],
  },
  {
    sku_id: 'PIL-CER-BAR',
    name: '5% Ceramide + Squalane Barrier Repair Cream',
    short_name: '5% Ceramide Barrier Cream',
    origin_line: 'Spanish Squalane & Lipid Complex',
    category: 'Moisturizer',
    price_inr: 525,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Bio-Identical Ceramide Complex', concentration: '5%', active_key: 'CERAMIDES' },
      { ingredient: 'Spanish Olive Squalane', concentration: '3%', active_key: 'SQUALANE' },
    ],
    suitable_for: ['Sensitized Skin', 'Post-Peel Recovery', 'Over-Exfoliated Barrier', 'Winter Dryness'],
    climate_fit: ['Delhi - Dry & Polluted', 'Jaipur - Arid Heat', 'All Indian Climates (PM Recovery)'],
    usage_window: 'AM_PM',
    asci_safe_claims: [
      'Replenishes essential surface lipids to calm the feel of dry, stressed skin',
      'Helps restore comfort and suppleness after strong exfoliating routines',
    ],
    image_url: IMG_CREAM,
    keywords: ['ceramide', 'barrier repair', 'barrier cream', 'recovery cream', 'calming cream'],
  },
  {
    sku_id: 'PIL-VINE-CLNS',
    name: 'French Red Vine Gentle Micellar Gel Cleanser',
    short_name: 'Red Vine Gentle Cleanser',
    origin_line: 'French Red Vine',
    category: 'Cleanser',
    price_inr: 275,
    margin_tier: 'CORE',
    actives: [
      { ingredient: 'French Red Vine Resveratrol', concentration: '1%', active_key: 'RED_VINE' },
      { ingredient: 'Glycerin & Oat Amino Acids', concentration: '3%', active_key: 'HYALURONIC_ACID' },
    ],
    suitable_for: ['Sensitive Skin', 'Dry Skin', 'Retinol Routines', 'Daily Gentle Wash'],
    climate_fit: ['Delhi - Dry & Polluted', 'Jaipur - Arid Heat', 'Bengaluru - Mild & Temperate'],
    usage_window: 'AM_PM',
    asci_safe_claims: [
      'Cleanses daily dust and sunscreen residue while respecting the skin moisture barrier',
      'Non-stripping pH-balanced gel ideal alongside high-strength evening actives',
    ],
    image_url: IMG_HYDRA,
    keywords: ['red vine cleanser', 'gentle cleanser', 'micellar gel', 'mild face wash'],
  },
  {
    sku_id: 'PIL-RET-EYE',
    name: '0.2% Retinol & Spanish Squalane Under-Eye Cream',
    short_name: '0.2% Retinol Under-Eye Cream',
    origin_line: 'Spanish Squalane & Night Renewal',
    category: 'Treatment Cream',
    price_inr: 475,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Gentle Retinol', concentration: '0.2%', active_key: 'RETINOL' },
      { ingredient: 'Spanish Squalane', concentration: '4%', active_key: 'SQUALANE' },
    ],
    suitable_for: ['Crow’s Feet', 'Under-Eye Dryness', 'Tired-Looking Eyes'],
    climate_fit: ['All Indian Climates', 'Delhi - Dry & Polluted', 'Mumbai - High Humidity'],
    usage_window: 'PM',
    asci_safe_claims: [
      'Cushions delicate under-eye skin with squalane while smoothing fine crease appearance',
      'Lightweight evening cream formulated for gentle overnight eye-contour care',
    ],
    image_url: IMG_CREAM,
    keywords: ['eye cream', 'under-eye', 'retinol eye', 'dark circles'],
  },
  {
    sku_id: 'PIL-KOJIC-02',
    name: '2% Kojic Acid + 1% Alpha Arbutin Dark Spot Serum',
    short_name: '2% Kojic Acid Serum',
    origin_line: 'Korean Clinical Brightening Actives',
    category: 'Serum',
    price_inr: 495,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Kojic Acid Dipalmitate + Alpha Arbutin', concentration: '2% + 1%', active_key: 'ALPHA_ARBUTIN' },
      { ingredient: 'Niacinamide (Vitamin B3)', concentration: '3%', active_key: 'NIACINAMIDE' },
    ],
    suitable_for: ['Stubborn Dark Spots', 'Post-Acne Marks', 'Melasma-Prone Tone', 'Sun Tanning'],
    climate_fit: ['All Indian Climates', 'Chennai - Hot & Humid', 'Hyderabad - Warm & Sunny'],
    usage_window: 'PM',
    asci_safe_claims: [
      'Targets the look of stubborn sun spots and post-blemish marks with gentle nightly brightening actives',
      'Pairs Kojic Acid and Alpha Arbutin with Niacinamide to support visibly even-toned radiance',
    ],
    image_url: IMG_SERUM,
    keywords: ['kojic', 'kojic acid', 'dark spot', 'pigmentation', 'marks', 'arbutin'],
  },
  {
    sku_id: 'PIL-SQUAL-MASK',
    name: 'Spanish Squalane & Ceramide Overnight Sleeping Mask',
    short_name: 'Squalane Sleeping Mask',
    origin_line: 'Spanish Squalane',
    category: 'Moisturizer',
    price_inr: 575,
    margin_tier: 'HIGH',
    actives: [
      { ingredient: 'Spanish Olive Squalane', concentration: '6%', active_key: 'SQUALANE' },
      { ingredient: 'Ceramide NP Complex', concentration: '2%', active_key: 'CERAMIDES' },
      { ingredient: 'Multi-Weight Hyaluronic Acid', concentration: '1%', active_key: 'HYALURONIC_ACID' },
    ],
    suitable_for: ['Overnight Dehydration', 'Dry & Flaky Skin', 'AC-Induced Dryness', 'Barrier Recovery'],
    climate_fit: ['Delhi - Dry & Polluted', 'Jaipur - Arid Heat', 'Pune - Deccan Dry-Warm'],
    usage_window: 'PM',
    asci_safe_claims: [
      'Cushions dry, heat-stressed skin overnight with bio-mimetic Spanish Squalane and Ceramides',
      'Locks in surface moisture while you sleep for visibly plumper, calmer morning skin',
    ],
    image_url: IMG_CREAM,
    keywords: ['sleeping mask', 'overnight mask', 'squalane mask', 'dryness', 'barrier mask'],
  },
];

export const SKU_MAP: Record<string, PilgrimSKU> = Object.fromEntries(
  PILGRIM_SKUS.map((sku) => [sku.sku_id, sku])
);

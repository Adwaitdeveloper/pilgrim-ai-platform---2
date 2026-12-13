import type { ActiveKey } from './skus.ts';

export type InteractionSeverity = 'CRITICAL' | 'HIGH' | 'MODERATE' | 'SYNERGY';

export interface InteractionRule {
  rule_id: string;
  active_a: ActiveKey;
  active_b: ActiveKey;
  severity: InteractionSeverity;
  title: string;
  chemistry_reason: string;
  resolution_strategy: string;
  split_action: 'SEPARATE_WEEKLY_VS_PM' | 'SEPARATE_AM_VS_PM' | 'ALTERNATE_PM_NIGHTS' | 'LAYER_SYNERGY';
}

export const INTERACTION_RULES: InteractionRule[] = [
  {
    rule_id: 'RULE-CRIT-01',
    active_a: 'AHA_BHA_PHA',
    active_b: 'RETINOL',
    severity: 'CRITICAL',
    title: 'High-Strength Acid Peel + Retinol Barrier Clash',
    chemistry_reason:
      'Layering a 25% AHA / 2% BHA / 5% PHA chemical peel with Retinol on the same night causes severe stratum corneum over-exfoliation, pH shock, stinging, and moisture-barrier breakdown.',
    resolution_strategy:
      'Keep both products in the regimen, but strictly isolate the Peel to 1x Weekly PM (skipping Retinol that evening) and schedule Retinol on alternate PM nights.',
    split_action: 'SEPARATE_WEEKLY_VS_PM',
  },
  {
    rule_id: 'RULE-CRIT-02',
    active_a: 'GLYCOLIC_ACID',
    active_b: 'RETINOL',
    severity: 'CRITICAL',
    title: 'Leave-On Glycolic Acid + Retinol Irritation Risk',
    chemistry_reason:
      'Combining low-pH Glycolic Acid (AHA) directly beneath Retinol accelerates penetration unpredictably and heightens peeling, redness, and transepidermal water loss.',
    resolution_strategy:
      'Alternate evening schedules: apply Glycolic Acid on PM Night A and Retinol on PM Night B, cushioned with a ceramide or squalane moisturizer.',
    split_action: 'ALTERNATE_PM_NIGHTS',
  },
  {
    rule_id: 'RULE-HIGH-01',
    active_a: 'AHA_BHA_PHA',
    active_b: 'VITAMIN_C',
    severity: 'HIGH',
    title: 'Exfoliating Acid Peel + Vitamin C pH Destabilization',
    chemistry_reason:
      'Stacking potent AHA/BHA/PHA acids alongside Vitamin C over-acidifies the skin surface, destabilizing ascorbic derivatives and triggering reactive redness.',
    resolution_strategy:
      'Move Vitamin C exclusively to the AM routine (followed by SPF 50) and reserve the AHA/BHA/PHA Peeling Solution strictly for Weekly PM.',
    split_action: 'SEPARATE_AM_VS_PM',
  },
  {
    rule_id: 'RULE-HIGH-02',
    active_a: 'AHA_BHA_PHA',
    active_b: 'GLYCOLIC_ACID',
    severity: 'HIGH',
    title: 'Duplicate AHA Exfoliation Stacking',
    chemistry_reason:
      'Using an 8% Glycolic Acid toner on the same night as a 25% AHA/BHA/PHA Peeling Solution doubles acid load and risks chemical over-exfoliation.',
    resolution_strategy:
      'Skip the Glycolic Acid Toner completely on Weekly Peel night and 24 hours afterward.',
    split_action: 'SEPARATE_WEEKLY_VS_PM',
  },
  {
    rule_id: 'RULE-MOD-01',
    active_a: 'RETINOL',
    active_b: 'SALICYLIC_ACID',
    severity: 'MODERATE',
    title: 'Retinol + Salicylic Acid Excess Dryness',
    chemistry_reason:
      'Simultaneous Salicylic Acid (lipophilic BHA) and Retinol strip surface sebum while accelerating cell turnover, leading to flaky patches and sensitivity.',
    resolution_strategy:
      'Use Salicylic Acid cleanser/treatment in the AM or on PM Night A, and reserve Retinol for PM Night B with a gentle non-active cleanser.',
    split_action: 'ALTERNATE_PM_NIGHTS',
  },
  {
    rule_id: 'RULE-MOD-02',
    active_a: 'GLYCOLIC_ACID',
    active_b: 'VITAMIN_C',
    severity: 'MODERATE',
    title: 'Glycolic Acid + Vitamin C Layering Sensitivity',
    chemistry_reason:
      'Using leave-on Glycolic Acid and Vitamin C in the same application window increases tingling in humid or sensitive skin profiles.',
    resolution_strategy:
      'Keep Vitamin C in the AM antioxidant window and Glycolic Acid exclusively in PM Night A.',
    split_action: 'SEPARATE_AM_VS_PM',
  },
  {
    rule_id: 'RULE-SYN-01',
    active_a: 'RETINOL',
    active_b: 'SQUALANE',
    severity: 'SYNERGY',
    title: 'Retinol + Spanish Squalane Barrier Buffer',
    chemistry_reason:
      'Olive-derived Squalane mimics skin-native lipids and cushions Retinol dryness without clogging pores or interfering with retinoid absorption.',
    resolution_strategy:
      'Apply Squalane Moisturizer right after (or sandwich around) Retinol on PM nights for comfortable acclimation.',
    split_action: 'LAYER_SYNERGY',
  },
  {
    rule_id: 'RULE-SYN-02',
    active_a: 'RETINOL',
    active_b: 'CERAMIDES',
    severity: 'SYNERGY',
    title: 'Retinol + Ceramide Lipid Recovery',
    chemistry_reason:
      'Bio-identical ceramides replenish intercellular lipids depleted during retinoid acclimation, minimizing flaking and redness.',
    resolution_strategy:
      'Seal Retinol nights with the 5% Ceramide Barrier Repair Cream.',
    split_action: 'LAYER_SYNERGY',
  },
  {
    rule_id: 'RULE-SYN-03',
    active_a: 'NIACINAMIDE',
    active_b: 'HYALURONIC_ACID',
    severity: 'SYNERGY',
    title: 'Niacinamide + Hyaluronic Acid Hydration Matrix',
    chemistry_reason:
      'Humectant Hyaluronic Acid binds water while Niacinamide strengthens barrier integrity and balances sebum—ideal for humid Indian climates.',
    resolution_strategy:
      'Layer Hyaluronic Acid on damp skin followed by Niacinamide in AM and/or PM.',
    split_action: 'LAYER_SYNERGY',
  },
  {
    rule_id: 'RULE-SYN-04',
    active_a: 'VITAMIN_C',
    active_b: 'SPF_FILTERS',
    severity: 'SYNERGY',
    title: 'Vitamin C + SPF 50 Photoprotection Boost',
    chemistry_reason:
      'Antioxidant Vitamin C neutralizes UV-induced free radicals underneath broad-spectrum SPF 50 filters for superior daytime urban defense.',
    resolution_strategy:
      'Layer 10% Vitamin C Serum every morning directly before SPF 50 Matte Sunscreen.',
    split_action: 'LAYER_SYNERGY',
  },
  {
    rule_id: 'RULE-SYN-05',
    active_a: 'NIACINAMIDE',
    active_b: 'VITAMIN_C',
    severity: 'SYNERGY',
    title: 'Modern Ethyl Ascorbic Vitamin C + Niacinamide Radiance Pair',
    chemistry_reason:
      'Pilgrim uses stabilized 3-O-Ethyl Ascorbic Acid at skin-friendly pH, making it compatible with 10% Niacinamide without flushing—especially effective for humid climates.',
    resolution_strategy:
      'Apply Vitamin C first on dry skin, wait 60 seconds, then layer Niacinamide and finish with SPF 50.',
    split_action: 'LAYER_SYNERGY',
  },
  {
    rule_id: 'RULE-SYN-06',
    active_a: 'REDENSYL',
    active_b: 'SALICYLIC_ACID',
    severity: 'SYNERGY',
    title: 'Clean Scalp Prep + Redensyl Follicle Absorption',
    chemistry_reason:
      'Weekly Salicylic Acid scalp exfoliation clears excess sebum and flakes so nightly water-based 3% Redensyl + 4% Anagain absorbs evenly.',
    resolution_strategy:
      'Use 2% Salicylic Scalp Serum 1x weekly pre-shampoo, and apply 3% Redensyl Hair Growth Serum nightly on a clean dry scalp.',
    split_action: 'SEPARATE_WEEKLY_VS_PM',
  },
];

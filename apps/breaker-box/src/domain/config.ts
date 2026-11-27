import type { LoadKind, Phase } from '../model';

/** Copper resistivity at working temperature (Ohm * mm^2 / m). */
export const COPPER_RHO = 0.0225;

/** Continuous load limit as a fraction of breaker rating (80% rule). */
export const CONTINUOUS_LIMIT_FACTOR = 0.8;

/** Intermittent duty factor (50%). */
export const INTERMITTENT_DUTY_FACTOR = 0.5;

/** Maximum permitted voltage drop percentage. */
export const MAX_VOLTAGE_DROP_PCT = 5.0;

/** Maximum permitted phase imbalance percentage ((max - min) / mean). */
export const MAX_PHASE_IMBALANCE_PCT = 20.0;

/** Maximum greedy re-plan moves for phase balancing. */
export const MAX_BALANCE_MOVES = 3;

/** Type-C breaker magnetic inrush trip multiple (5x breakerAmps). */
export const TYPE_C_INRUSH_MULTIPLE = 5;

/** Generator sizing headroom multiplier (125%). */
export const GENERATOR_HEADROOM_FACTOR = 1.25;

export const DEFAULT_PF: Record<LoadKind, number> = {
  resistive: 1.0,
  heating: 1.0,
  led: 0.9,
  electronic: 0.95,
  motor: 0.8,
};

export const STANDARD_CABLE_MM2 = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50] as const;

export const STANDARD_GEN_KVA = [10, 15, 20, 30, 45, 60, 80, 100, 125, 150, 200] as const;

export const PHASES: Phase[] = ['L1', 'L2', 'L3'];

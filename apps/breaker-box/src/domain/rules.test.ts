import { describe, expect, it } from 'vitest';

import type { Circuit, Load, PowerPlan } from '../model';
import {
  computeLoadAmps,
  computePhaseImbalancePct,
  computeVoltageDropPct,
  evaluatePowerPlan,
  findPassingCableMm2,
  sizeGeneratorKva,
} from './rules';

const plan: PowerPlan = {
  id: 'p1',
  planName: 'Marquee Gala Power',
  venue: 'South Lawn',
  supplyVolts: 230,
  phases: 3,
  supplyAmpsPerPhase: 63,
  ownerSub: 'elec-1',
  ownerName: 'Alex Rivera',
};

function mkCircuit(overrides: Partial<Circuit> & { id: string }): Circuit {
  return {
    planId: 'p1',
    ownerSub: 'elec-1',
    label: `C-${overrides.id}`,
    phase: 'L1',
    breakerAmps: 16,
    cableMm2: 2.5,
    cableLengthM: 15,
    rcd: true,
    outdoor: true,
    ...overrides,
  };
}

function mkLoad(overrides: Partial<Load> & { id: string }): Load {
  return {
    planId: 'p1',
    ownerSub: 'elec-1',
    circuitId: 'c1',
    label: `Load ${overrides.id}`,
    vendor: 'Caterer',
    watts: 1000,
    qty: 1,
    pf: 1.0,
    kind: 'resistive',
    inrush: 1.0,
    duty: 'continuous',
    area: 'Marquee',
    addedBySub: 'elec-1',
    ...overrides,
  };
}

describe('Breaker Box pure rules', () => {
  it('AC1: amps, 80% headroom and intermittent 50% duty match hand-computed values', () => {
    // 2300 W at 230 V, pf 1.0, continuous => 10.0 A
    const cont = computeLoadAmps({ watts: 2300, qty: 1, pf: 1.0, kind: 'heating', duty: 'continuous', inrush: 1.0 }, 230);
    expect(cont.rawAmps).toBe(10);
    expect(cont.effectiveAmps).toBe(10);

    // 2300 W at 230 V, pf 1.0, intermittent => raw 10 A, effective 5 A
    const inter = computeLoadAmps({ watts: 2300, qty: 1, pf: 1.0, kind: 'heating', duty: 'intermittent', inrush: 1.0 }, 230);
    expect(inter.rawAmps).toBe(10);
    expect(inter.effectiveAmps).toBe(5);

    // 16 A breaker => 80% limit = 12.8 A; 10 A continuous => 2.8 A headroom
    const summary = evaluatePowerPlan(plan, [mkCircuit({ id: 'c1', breakerAmps: 16 })], [
      mkLoad({ id: 'l1', circuitId: 'c1', watts: 2300, duty: 'continuous' }),
    ]);
    expect(summary.byCircuitId['c1'].limitAmps).toBe(12.8);
    expect(summary.byCircuitId['c1'].headroomAmps).toBe(2.8);
    expect(summary.byCircuitId['c1'].overLimit).toBe(false);
  });

  it('AC2: long thin cable (40 m, 1.5 mm^2, 10 A) fails 5% VD and recommends passing size; length change flips verdict', () => {
    // VD% = 2 * 40 * 10 * 0.0225 / (1.5 * 230) * 100 = 18 / 345 * 100 = 5.22% > 5%
    const vdFail = computeVoltageDropPct(40, 10, 1.5, 230);
    expect(vdFail).toBe(5.22);
    expect(findPassingCableMm2(40, 10, 230)).toBe(2.5);

    // Shortening to 35 m => 2 * 35 * 10 * 0.0225 / (1.5 * 230) * 100 = 4.57% <= 5%
    const vdPass = computeVoltageDropPct(35, 10, 1.5, 230);
    expect(vdPass).toBe(4.57);
  });

  it('AC3: greedy phase balance re-plan reduces >30% imbalance below 20% in at most 3 moves', () => {
    const circuits = [
      mkCircuit({ id: 'c1', phase: 'L1', breakerAmps: 32 }),
      mkCircuit({ id: 'c2', phase: 'L2', breakerAmps: 32 }),
      mkCircuit({ id: 'c3', phase: 'L3', breakerAmps: 32 }),
    ];
    const loads = [
      mkLoad({ id: 'l1', circuitId: 'c1', watts: 2300 }), // 10 A on L1
      mkLoad({ id: 'l2', circuitId: 'c1', watts: 920 }),  // 4 A on L1
      mkLoad({ id: 'l3', circuitId: 'c1', watts: 920 }),  // 4 A on L1 (total L1 = 18 A)
      mkLoad({ id: 'l4', circuitId: 'c2', watts: 2760 }), // 12 A on L2
      mkLoad({ id: 'l5', circuitId: 'c3', watts: 2300 }), // 10 A on L3
    ];
    // L1=18, L2=12, L3=10 => mean=13.33, imb = 8/13.33 = 60% -> moving 4A to L3 gives 14/12/14 => 15% <= 20%
    const summary = evaluatePowerPlan(plan, circuits, loads);
    expect(summary.phaseImbalancePct).toBeGreaterThan(30);
    expect(summary.balanceMoves.length).toBeGreaterThan(0);
    expect(summary.balanceMoves.length).toBeLessThanOrEqual(3);
    expect(summary.projectedImbalancePct).toBeLessThanOrEqual(20);
  });

  it('Rule 5: inrush check and generator sizing', () => {
    expect(sizeGeneratorKva(20)).toBe(30); // 20 * 1.25 = 25 -> 30 kVA standard
    expect(computePhaseImbalancePct({ L1: 20, L2: 20, L3: 20 })).toBe(0);
  });
});

import type { Circuit, Load, Phase, PowerPlan } from '../model';
import {
  CONTINUOUS_LIMIT_FACTOR,
  COPPER_RHO,
  DEFAULT_PF,
  GENERATOR_HEADROOM_FACTOR,
  INTERMITTENT_DUTY_FACTOR,
  MAX_BALANCE_MOVES,
  MAX_PHASE_IMBALANCE_PCT,
  MAX_VOLTAGE_DROP_PCT,
  PHASES,
  STANDARD_CABLE_MM2,
  STANDARD_GEN_KVA,
  TYPE_C_INRUSH_MULTIPLE,
} from './config';

export interface LoadCalc {
  load: Load;
  pf: number;
  rawAmps: number;
  effectiveAmps: number;
  kva: number;
  inrushAmps: number;
}

export interface CircuitCalc {
  circuit: Circuit;
  loads: LoadCalc[];
  rawAmps: number;
  effectiveAmps: number;
  limitAmps: number; // 0.8 * breakerAmps
  headroomAmps: number;
  pctOfLimit: number;
  overLimit: boolean; // > 100% of 80% limit (tripped)
  nearLimit: boolean; // >= 85% of 80% limit
  voltageDropPct: number;
  voltageDropFail: boolean;
  passingCableMm2: number;
  inrushAmps: number;
  inrushLimitAmps: number;
  inrushFail: boolean;
  totalWatts: number;
  totalKva: number;
}

export interface BalanceMove {
  loadId: string;
  loadLabel: string;
  fromCircuitId: string;
  fromCircuitLabel: string;
  fromPhase: Phase;
  toCircuitId: string;
  toCircuitLabel: string;
  toPhase: Phase;
  imbalanceBeforePct: number;
  imbalanceAfterPct: number;
}

export interface PowerPlanSummary {
  plan: PowerPlan;
  circuits: CircuitCalc[];
  byCircuitId: Record<string, CircuitCalc>;
  unassignedLoads: LoadCalc[];
  phaseAmps: Record<Phase, number>;
  phaseImbalancePct: number;
  imbalanceFail: boolean;
  balanceMoves: BalanceMove[];
  projectedImbalancePct: number;
  totalWatts: number;
  totalKva: number;
  supplyHeadroomAmps: number;
  generatorKva: number;
  trippedCount: number;
  vdFailCount: number;
  inrushFailCount: number;
}

/** Rule 1: Single-phase current I = (watts * qty) / (volts * pf). */
export function computeLoadAmps(load: Pick<Load, 'watts' | 'qty' | 'pf' | 'kind' | 'duty' | 'inrush'>, volts: number): {
  pf: number;
  rawAmps: number;
  effectiveAmps: number;
  kva: number;
  inrushAmps: number;
} {
  const pf = load.pf > 0 && load.pf <= 1 ? load.pf : DEFAULT_PF[load.kind];
  const totalW = Math.max(0, load.watts * load.qty);
  const rawAmps = volts > 0 ? totalW / (volts * pf) : 0;
  const dutyFactor = load.duty === 'intermittent' ? INTERMITTENT_DUTY_FACTOR : 1.0;
  const effectiveAmps = rawAmps * dutyFactor;
  const kva = (rawAmps * volts) / 1000;
  const inrushAmps = load.kind === 'motor' || load.kind === 'heating' ? rawAmps * Math.max(1, load.inrush) : 0;
  return {
    pf,
    rawAmps: round2(rawAmps),
    effectiveAmps: round2(effectiveAmps),
    kva: round2(kva),
    inrushAmps: round2(inrushAmps),
  };
}

/** Rule 3: Voltage drop VD% = 2 * L * I * rho / (A * V) * 100. */
export function computeVoltageDropPct(lengthM: number, amps: number, cableMm2: number, volts: number): number {
  if (cableMm2 <= 0 || volts <= 0 || lengthM <= 0 || amps <= 0) return 0;
  return round2(((2 * lengthM * amps * COPPER_RHO) / (cableMm2 * volts)) * 100);
}

/** Smallest standard cable size (mm^2) that keeps VD% <= 5%. */
export function findPassingCableMm2(lengthM: number, amps: number, volts: number): number {
  for (const mm2 of STANDARD_CABLE_MM2) {
    if (computeVoltageDropPct(lengthM, amps, mm2, volts) <= MAX_VOLTAGE_DROP_PCT) {
      return mm2;
    }
  }
  return STANDARD_CABLE_MM2[STANDARD_CABLE_MM2.length - 1];
}

/** Rule 4: Phase imbalance = (max - min) / mean * 100 across L1, L2, L3. */
export function computePhaseImbalancePct(phaseAmps: Record<Phase, number>): number {
  const vals = [phaseAmps.L1, phaseAmps.L2, phaseAmps.L3];
  const mean = (vals[0] + vals[1] + vals[2]) / 3;
  if (mean <= 0) return 0;
  const max = Math.max(...vals);
  const min = Math.min(...vals);
  return round2(((max - min) / mean) * 100);
}

/** Rule 5: Generator kVA = sum(kVA) * 1.25 rounded up to standard size. */
export function sizeGeneratorKva(totalKva: number): number {
  const target = totalKva * GENERATOR_HEADROOM_FACTOR;
  for (const sz of STANDARD_GEN_KVA) {
    if (sz >= target) return sz;
  }
  return Math.ceil(target / 50) * 50;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Full electrical plan calculation + greedy phase-balance re-plan (up to 3 moves).
 */
export function evaluatePowerPlan(
  plan: PowerPlan,
  circuits: Circuit[],
  loads: Load[],
  extraLoad?: Load | null,
): PowerPlanSummary {
  const allLoads = extraLoad ? [...loads, extraLoad] : loads;
  const loadCalcs: LoadCalc[] = allLoads.map((load) => ({
    load,
    ...computeLoadAmps(load, plan.supplyVolts),
  }));

  const circuitCalcs: CircuitCalc[] = circuits.map((circuit) => {
    const assigned = loadCalcs.filter((lc) => lc.load.circuitId === circuit.id);
    const rawAmps = round2(assigned.reduce((s, l) => s + l.rawAmps, 0));
    const effectiveAmps = round2(assigned.reduce((s, l) => s + l.effectiveAmps, 0));
    const limitAmps = round2(circuit.breakerAmps * CONTINUOUS_LIMIT_FACTOR);
    const headroomAmps = round2(limitAmps - effectiveAmps);
    const pctOfLimit = limitAmps > 0 ? round2((effectiveAmps / limitAmps) * 100) : 0;
    const overLimit = effectiveAmps > limitAmps;
    const nearLimit = !overLimit && pctOfLimit >= 85;
    const voltageDropPct = computeVoltageDropPct(circuit.cableLengthM, rawAmps, circuit.cableMm2, plan.supplyVolts);
    const voltageDropFail = voltageDropPct > MAX_VOLTAGE_DROP_PCT;
    const passingCableMm2 = findPassingCableMm2(circuit.cableLengthM, rawAmps, plan.supplyVolts);
    const inrushAmps = round2(assigned.reduce((s, l) => s + l.inrushAmps, 0));
    const inrushLimitAmps = round2(circuit.breakerAmps * TYPE_C_INRUSH_MULTIPLE);
    const inrushFail = inrushAmps > inrushLimitAmps;
    const totalWatts = assigned.reduce((s, l) => s + l.load.watts * l.load.qty, 0);
    const totalKva = round2(assigned.reduce((s, l) => s + l.kva, 0));

    return {
      circuit,
      loads: assigned,
      rawAmps,
      effectiveAmps,
      limitAmps,
      headroomAmps,
      pctOfLimit,
      overLimit,
      nearLimit,
      voltageDropPct,
      voltageDropFail,
      passingCableMm2,
      inrushAmps,
      inrushLimitAmps,
      inrushFail,
      totalWatts,
      totalKva,
    };
  });

  const byCircuitId: Record<string, CircuitCalc> = {};
  for (const cc of circuitCalcs) byCircuitId[cc.circuit.id] = cc;

  const unassignedLoads = loadCalcs.filter((lc) => !lc.load.circuitId || !byCircuitId[lc.load.circuitId]);

  const phaseAmps: Record<Phase, number> = { L1: 0, L2: 0, L3: 0 };
  for (const cc of circuitCalcs) {
    phaseAmps[cc.circuit.phase] = round2(phaseAmps[cc.circuit.phase] + cc.effectiveAmps);
  }
  const phaseImbalancePct = computePhaseImbalancePct(phaseAmps);
  const imbalanceFail = phaseImbalancePct > MAX_PHASE_IMBALANCE_PCT;

  // Rule 4: Greedy balance re-plan (up to 3 moves)
  const balanceMoves: BalanceMove[] = [];
  const simCircuitMap = new Map<string, string>(
    allLoads.filter((l) => l.circuitId && byCircuitId[l.circuitId]).map((l) => [l.id, l.circuitId!]),
  );
  const circuitMeta = new Map(circuits.map((c) => [c.id, c]));
  const loadEffMap = new Map(loadCalcs.map((lc) => [lc.load.id, lc.effectiveAmps]));
  const loadLabelMap = new Map(allLoads.map((l) => [l.id, l.label]));

  const computeSimState = () => {
    const pAmps: Record<Phase, number> = { L1: 0, L2: 0, L3: 0 };
    const cAmps = new Map<string, number>();
    for (const c of circuits) cAmps.set(c.id, 0);
    for (const [lid, cid] of simCircuitMap.entries()) {
      const c = circuitMeta.get(cid);
      if (!c) continue;
      const eff = loadEffMap.get(lid) ?? 0;
      pAmps[c.phase] += eff;
      cAmps.set(cid, (cAmps.get(cid) ?? 0) + eff);
    }
    return { pAmps, cAmps, imb: computePhaseImbalancePct(pAmps) };
  };

  let sim = computeSimState();
  for (let step = 0; step < MAX_BALANCE_MOVES && sim.imb > MAX_PHASE_IMBALANCE_PCT; step++) {
    let bestMove: BalanceMove | null = null;
    let bestImb = sim.imb;

    for (const [lid, fromCid] of simCircuitMap.entries()) {
      const fromC = circuitMeta.get(fromCid);
      if (!fromC) continue;
      const eff = loadEffMap.get(lid) ?? 0;
      if (eff <= 0) continue;

      for (const toC of circuits) {
        if (toC.phase === fromC.phase) continue;
        const toUsed = sim.cAmps.get(toC.id) ?? 0;
        if (toUsed + eff > toC.breakerAmps * CONTINUOUS_LIMIT_FACTOR) continue;

        const nextP: Record<Phase, number> = { ...sim.pAmps };
        nextP[fromC.phase] = Math.max(0, nextP[fromC.phase] - eff);
        nextP[toC.phase] += eff;
        const nextImb = computePhaseImbalancePct(nextP);
        if (nextImb < bestImb - 0.1) {
          bestImb = nextImb;
          bestMove = {
            loadId: lid,
            loadLabel: loadLabelMap.get(lid) ?? lid,
            fromCircuitId: fromC.id,
            fromCircuitLabel: fromC.label,
            fromPhase: fromC.phase,
            toCircuitId: toC.id,
            toCircuitLabel: toC.label,
            toPhase: toC.phase,
            imbalanceBeforePct: sim.imb,
            imbalanceAfterPct: nextImb,
          };
        }
      }
    }

    if (!bestMove) break;
    simCircuitMap.set(bestMove.loadId, bestMove.toCircuitId);
    balanceMoves.push(bestMove);
    sim = computeSimState();
  }

  const totalWatts = circuitCalcs.reduce((s, c) => s + c.totalWatts, 0);
  const totalKva = round2(circuitCalcs.reduce((s, c) => s + c.totalKva, 0));
  const maxPhaseAmps = Math.max(...PHASES.map((p) => phaseAmps[p]));
  const supplyHeadroomAmps = round2(plan.supplyAmpsPerPhase - maxPhaseAmps);

  return {
    plan,
    circuits: circuitCalcs,
    byCircuitId,
    unassignedLoads,
    phaseAmps,
    phaseImbalancePct,
    imbalanceFail,
    balanceMoves,
    projectedImbalancePct: sim.imb,
    totalWatts,
    totalKva,
    supplyHeadroomAmps,
    generatorKva: sizeGeneratorKva(totalKva),
    trippedCount: circuitCalcs.filter((c) => c.overLimit).length,
    vdFailCount: circuitCalcs.filter((c) => c.voltageDropFail).length,
    inrushFailCount: circuitCalcs.filter((c) => c.inrushFail).length,
  };
}

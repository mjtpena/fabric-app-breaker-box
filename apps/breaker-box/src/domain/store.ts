import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import { limits, type Circuit, type Load, type LoadDuty, type LoadKind, type PowerPlan, type Schema } from '../model';
import { DEFAULT_PF } from './config';
import { evaluatePowerPlan, type BalanceMove } from './rules';

export interface PowerBundle {
  plan: PowerPlan;
  circuits: Circuit[];
  loads: Load[];
}

export async function loadPowerBundle(store: DataStore<Schema>): Promise<PowerBundle | null> {
  const [plans, circuits, loads] = await Promise.all([
    store.repo('PowerPlan').list(),
    store.repo('Circuit').list(),
    store.repo('Load').list(),
  ]);
  const plan = plans[0];
  if (!plan) return null;
  return {
    plan,
    circuits: circuits.filter((c) => c.planId === plan.id).sort((a, b) => a.label.localeCompare(b.label)),
    loads: loads.filter((l) => l.planId === plan.id),
  };
}

export function isElectrician(actor: Person, plan: PowerPlan): boolean {
  return actor.isAdmin || actor.sub === plan.ownerSub;
}

export function canEditLoad(actor: Person, plan: PowerPlan, load: Load): boolean {
  return isElectrician(actor, plan) || actor.sub === load.addedBySub;
}

export async function createLoad(
  store: DataStore<Schema>,
  actor: Person,
  plan: PowerPlan,
  input: {
    label: string;
    vendor: string;
    circuitId: string | null;
    watts: number;
    qty: number;
    kind: LoadKind;
    duty: LoadDuty;
    inrush: number;
    area: string;
  },
): Promise<Load> {
  const label = input.label.trim();
  const vendor = input.vendor.trim();
  const area = input.area.trim();
  if (label.length < limits.loadLabel.min || label.length > limits.loadLabel.max) {
    throw new RuleError(`Load label must be ${limits.loadLabel.min}–${limits.loadLabel.max} characters.`);
  }
  if (vendor.length < limits.vendor.min || vendor.length > limits.vendor.max) {
    throw new RuleError(`Vendor must be ${limits.vendor.min}–${limits.vendor.max} characters.`);
  }
  if (input.watts < 10 || input.watts > 50000) {
    throw new RuleError('Watts must be between 10 and 50,000 W.');
  }
  if (input.qty < 1 || input.qty > 1000) {
    throw new RuleError('Quantity must be between 1 and 1,000.');
  }
  return store.repo('Load').create({
    planId: plan.id,
    ownerSub: plan.ownerSub,
    circuitId: input.circuitId,
    label,
    vendor,
    watts: Math.round(input.watts),
    qty: Math.round(input.qty),
    pf: DEFAULT_PF[input.kind],
    kind: input.kind,
    inrush: Number(input.inrush),
    duty: input.duty,
    area: area || 'Marquee',
    addedBySub: actor.sub,
  });
}

export async function updateLoad(
  store: DataStore<Schema>,
  actor: Person,
  plan: PowerPlan,
  load: Load,
  patch: Partial<Pick<Load, 'label' | 'circuitId' | 'watts' | 'qty' | 'duty' | 'area'>>,
): Promise<Load> {
  if (!canEditLoad(actor, plan, load)) {
    throw new PermissionError('You can only edit your own loads.');
  }
  return store.repo('Load').update(load.id, patch);
}

export async function deleteLoad(
  store: DataStore<Schema>,
  actor: Person,
  plan: PowerPlan,
  load: Load,
): Promise<void> {
  if (!canEditLoad(actor, plan, load)) {
    throw new PermissionError('You can only delete your own loads.');
  }
  await store.repo('Load').remove(load.id);
}

export async function updateCircuitCable(
  store: DataStore<Schema>,
  actor: Person,
  plan: PowerPlan,
  circuit: Circuit,
  patch: Partial<Pick<Circuit, 'cableMm2' | 'cableLengthM' | 'breakerAmps' | 'phase'>>,
): Promise<Circuit> {
  if (!isElectrician(actor, plan)) {
    throw new PermissionError('Only the production electrician can modify circuits.');
  }
  return store.repo('Circuit').update(circuit.id, patch);
}

export async function applyBalanceMoves(
  store: DataStore<Schema>,
  actor: Person,
  plan: PowerPlan,
  moves: BalanceMove[],
): Promise<void> {
  if (!isElectrician(actor, plan)) {
    throw new PermissionError('Only the production electrician can rewire circuits.');
  }
  for (const m of moves) {
    await store.repo('Load').update(m.loadId, { circuitId: m.toCircuitId });
  }
}

export { evaluatePowerPlan };

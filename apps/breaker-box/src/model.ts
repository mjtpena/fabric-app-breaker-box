import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type Phase = 'L1' | 'L2' | 'L3';
export type LoadKind = 'resistive' | 'led' | 'motor' | 'electronic' | 'heating';
export type LoadDuty = 'continuous' | 'intermittent';

export const limits = {
  planName: { min: 3, max: 80 },
  venue: { min: 1, max: 120 },
  circuitLabel: { min: 3, max: 40 },
  loadLabel: { min: 3, max: 60 },
  vendor: { min: 1, max: 60 },
  area: { min: 1, max: 40 },
} as const;

export interface PowerPlan {
  id: string;
  planName: string;
  venue: string;
  supplyVolts: number;
  phases: number;
  supplyAmpsPerPhase: number;
  ownerSub: string;
  ownerName: string;
}

export interface Circuit {
  id: string;
  planId: string;
  ownerSub: string;
  label: string;
  phase: Phase;
  breakerAmps: number;
  cableMm2: number;
  cableLengthM: number;
  rcd: boolean;
  outdoor: boolean;
}

export interface Load {
  id: string;
  planId: string;
  ownerSub: string;
  circuitId: string | null;
  label: string;
  vendor: string;
  watts: number;
  qty: number;
  pf: number;
  kind: LoadKind;
  inrush: number;
  duty: LoadDuty;
  area: string;
  addedBySub: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  PowerPlan: PowerPlan;
  Circuit: Circuit;
  Load: Load;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  PowerPlan: {
    name: 'PowerPlan',
    fields: {
      id: 'uuid',
      planName: 'text',
      venue: 'text',
      supplyVolts: 'int',
      phases: 'int',
      supplyAmpsPerPhase: 'int',
      ownerSub: 'text',
      ownerName: 'text',
    },
  },
  Circuit: {
    name: 'Circuit',
    fields: {
      id: 'uuid',
      planId: 'uuid',
      ownerSub: 'text',
      label: 'text',
      phase: 'text',
      breakerAmps: 'int',
      cableMm2: 'decimal',
      cableLengthM: 'decimal',
      rcd: 'bool',
      outdoor: 'bool',
    },
  },
  Load: {
    name: 'Load',
    fields: {
      id: 'uuid',
      planId: 'uuid',
      ownerSub: 'text',
      circuitId: 'uuid',
      label: 'text',
      vendor: 'text',
      watts: 'int',
      qty: 'int',
      pf: 'decimal',
      kind: 'text',
      inrush: 'decimal',
      duty: 'text',
      area: 'text',
      addedBySub: 'text',
    },
  },
};

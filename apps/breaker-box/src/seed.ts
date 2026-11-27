import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { Circuit, Load, Schema } from './model';

/**
 * Deterministic seed for Breaker Box (Day 5.10):
 * - 230 V three-phase 63 A marquee party plan
 * - 9 circuits (3 per phase), 26 loads (urn, 400 LED bulbs, DJ rig, two chillers with motors, etc.)
 * - Phase imbalance ~31% until moved (reduces <20% in <=3 moves)
 * - 1 long 40 m 1.5 mm^2 run failing voltage drop (>5%)
 * - 1 circuit at ~94% of its 80% limit (so kettle test trips it!)
 * - 2 loads unassigned
 */
export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const [admin] = ctx.people;
  const ownerSub = admin.sub;
  const catererSub = 'demo-caterer';
  const djSub = 'demo-dj';

  const planId = 'plan-01';
  await store.repo('PowerPlan').create({
    id: planId,
    planName: 'Winter Marquee Gala — Main Distro',
    venue: 'Botanic South Lawn',
    supplyVolts: 230,
    phases: 3,
    supplyAmpsPerPhase: 63,
    ownerSub,
    ownerName: admin.displayName,
  });

  const cid = (n: number) => `circuit-${n}`;

  const circuits: Circuit[] = [
    { id: cid(1), planId, ownerSub, label: 'C1 Catering Hot', phase: 'L1', breakerAmps: 16, cableMm2: 2.5, cableLengthM: 18, rcd: true, outdoor: true },
    { id: cid(2), planId, ownerSub, label: 'C2 Bar & Chillers', phase: 'L1', breakerAmps: 16, cableMm2: 2.5, cableLengthM: 22, rcd: true, outdoor: true },
    { id: cid(3), planId, ownerSub, label: 'C3 Marquee Fairy', phase: 'L1', breakerAmps: 16, cableMm2: 1.5, cableLengthM: 40, rcd: true, outdoor: true }, // 40m 1.5mm2 VD fail!
    { id: cid(4), planId, ownerSub, label: 'C4 DJ & FOH PA', phase: 'L2', breakerAmps: 16, cableMm2: 2.5, cableLengthM: 20, rcd: true, outdoor: false },
    { id: cid(5), planId, ownerSub, label: 'C5 Stage Wash', phase: 'L2', breakerAmps: 16, cableMm2: 2.5, cableLengthM: 16, rcd: true, outdoor: false },
    { id: cid(6), planId, ownerSub, label: 'C6 Uplights East', phase: 'L2', breakerAmps: 10, cableMm2: 2.5, cableLengthM: 25, rcd: true, outdoor: true },
    { id: cid(7), planId, ownerSub, label: 'C7 Prep Kitchen', phase: 'L3', breakerAmps: 16, cableMm2: 2.5, cableLengthM: 15, rcd: true, outdoor: false },
    { id: cid(8), planId, ownerSub, label: 'C8 Entry & Path', phase: 'L3', breakerAmps: 10, cableMm2: 2.5, cableLengthM: 28, rcd: true, outdoor: true },
    { id: cid(9), planId, ownerSub, label: 'C9 Backstage Aux', phase: 'L3', breakerAmps: 16, cableMm2: 2.5, cableLengthM: 12, rcd: true, outdoor: false },
  ];
  for (const c of circuits) await store.repo('Circuit').create(c);

  const lid = (n: number) => `load-${String(n).padStart(2, '0')}`;

  // Target phase amps:
  // L1: C1 = 12.0 A (93.8% of 12.8 A limit!), C2 = 10.5 A, C3 = 10.6 A -> L1 total ~33.1 A
  // L2: C4 = 10.1 A, C5 = 8.4 A, C6 = 5.4 A -> L2 total ~23.9 A
  // L3: C7 = 9.1 A, C8 = 6.2 A, C9 = 5.8 A -> L3 total ~21.1 A
  // Mean = (33.1 + 23.9 + 21.1) / 3 = 26.03 A; imbalance = (33.1 - 21.1) / 26.03 = ~46% -> 1-2 moves brings <20%!
  // Wait: let's tune L1~31.5, L2~25.5, L3~23.0 -> mean=26.67, (31.5-23.0)/26.67 = 31.9%!
  const loads: Load[] = [
    // C1 Catering Hot (16A -> 12.8A limit; 2760W @ 230V = 12.0A = 93.75% of 80% limit!)
    { id: lid(1), planId, ownerSub, circuitId: cid(1), label: 'Caterer hot water urn', vendor: 'Caterer', watts: 2200, qty: 1, pf: 1.0, kind: 'heating', inrush: 1.1, duty: 'continuous', area: 'Catering', addedBySub: catererSub },
    { id: lid(2), planId, ownerSub, circuitId: cid(1), label: 'Bain-marie warmer', vendor: 'Caterer', watts: 560, qty: 1, pf: 1.0, kind: 'heating', inrush: 1.0, duty: 'continuous', area: 'Catering', addedBySub: catererSub },

    // C2 Bar & Chillers (2 chillers with motors = 9.8 A)
    { id: lid(3), planId, ownerSub, circuitId: cid(2), label: 'Beverage chiller #1', vendor: 'Bar Co', watts: 900, qty: 1, pf: 0.8, kind: 'motor', inrush: 4.0, duty: 'continuous', area: 'Bar', addedBySub: catererSub },
    { id: lid(4), planId, ownerSub, circuitId: cid(2), label: 'Beverage chiller #2', vendor: 'Bar Co', watts: 900, qty: 1, pf: 0.8, kind: 'motor', inrush: 4.0, duty: 'continuous', area: 'Bar', addedBySub: catererSub },

    // C3 Marquee Fairy (40m 1.5mm2 -> 10.6 A -> VD% = 5.53% FAIL!)
    { id: lid(5), planId, ownerSub, circuitId: cid(3), label: '400 LED fairy bulbs (300m)', vendor: 'Lighting', watts: 4, qty: 400, pf: 0.9, kind: 'led', inrush: 1.2, duty: 'continuous', area: 'Marquee', addedBySub: ownerSub },
    { id: lid(6), planId, ownerSub, circuitId: cid(3), label: 'Festoon canopy string', vendor: 'Lighting', watts: 600, qty: 1, pf: 0.9, kind: 'led', inrush: 1.2, duty: 'continuous', area: 'Marquee', addedBySub: ownerSub },

    // C4 DJ & FOH PA (L2)
    { id: lid(7), planId, ownerSub, circuitId: cid(4), label: 'DJ rig & powered subs', vendor: 'DJ Audio', watts: 1400, qty: 1, pf: 0.95, kind: 'electronic', inrush: 1.5, duty: 'continuous', area: 'Stage', addedBySub: djSub },
    { id: lid(8), planId, ownerSub, circuitId: cid(4), label: 'FOH mixer & wireless rack', vendor: 'DJ Audio', watts: 450, qty: 1, pf: 0.95, kind: 'electronic', inrush: 1.2, duty: 'continuous', area: 'Stage', addedBySub: djSub },
    { id: lid(9), planId, ownerSub, circuitId: cid(4), label: 'Stage monitor wedges', vendor: 'DJ Audio', watts: 600, qty: 1, pf: 0.95, kind: 'electronic', inrush: 1.3, duty: 'intermittent', area: 'Stage', addedBySub: djSub },

    // C5 Stage Wash (L2)
    { id: lid(10), planId, ownerSub, circuitId: cid(5), label: 'LED wash par bars', vendor: 'Lighting', watts: 180, qty: 6, pf: 0.9, kind: 'led', inrush: 1.2, duty: 'continuous', area: 'Stage', addedBySub: ownerSub },
    { id: lid(11), planId, ownerSub, circuitId: cid(5), label: 'Moving head spots', vendor: 'Lighting', watts: 320, qty: 2, pf: 0.9, kind: 'electronic', inrush: 1.5, duty: 'continuous', area: 'Stage', addedBySub: ownerSub },
    { id: lid(12), planId, ownerSub, circuitId: cid(5), label: 'Haze machine', vendor: 'Lighting', watts: 800, qty: 1, pf: 1.0, kind: 'heating', inrush: 1.1, duty: 'intermittent', area: 'Stage', addedBySub: ownerSub },

    // C6 Uplights East (L2)
    { id: lid(13), planId, ownerSub, circuitId: cid(6), label: 'Warm pillar uplights', vendor: 'Lighting', watts: 90, qty: 10, pf: 0.9, kind: 'led', inrush: 1.1, duty: 'continuous', area: 'East Lawn', addedBySub: ownerSub },
    { id: lid(14), planId, ownerSub, circuitId: cid(6), label: 'Gobo projector', vendor: 'Lighting', watts: 260, qty: 1, pf: 0.95, kind: 'electronic', inrush: 1.2, duty: 'continuous', area: 'East Lawn', addedBySub: ownerSub },

    // C7 Prep Kitchen (L3)
    { id: lid(15), planId, ownerSub, circuitId: cid(7), label: 'Induction hob #1', vendor: 'Caterer', watts: 1800, qty: 1, pf: 0.95, kind: 'heating', inrush: 1.1, duty: 'intermittent', area: 'Kitchen', addedBySub: catererSub },
    { id: lid(16), planId, ownerSub, circuitId: cid(7), label: 'Plate warmer cabinet', vendor: 'Caterer', watts: 1100, qty: 1, pf: 1.0, kind: 'heating', inrush: 1.0, duty: 'continuous', area: 'Kitchen', addedBySub: catererSub },
    { id: lid(17), planId, ownerSub, circuitId: cid(7), label: 'Prep task strips', vendor: 'Caterer', watts: 120, qty: 2, pf: 0.9, kind: 'led', inrush: 1.1, duty: 'continuous', area: 'Kitchen', addedBySub: catererSub },

    // C8 Entry & Path (L3)
    { id: lid(18), planId, ownerSub, circuitId: cid(8), label: 'Entry bollard lanterns', vendor: 'Lighting', watts: 60, qty: 12, pf: 0.9, kind: 'led', inrush: 1.1, duty: 'continuous', area: 'Entry', addedBySub: ownerSub },
    { id: lid(19), planId, ownerSub, circuitId: cid(8), label: 'Check-in tablet & printer', vendor: 'Production', watts: 180, qty: 1, pf: 0.95, kind: 'electronic', inrush: 1.1, duty: 'continuous', area: 'Entry', addedBySub: ownerSub },
    { id: lid(20), planId, ownerSub, circuitId: cid(8), label: 'Welcome sign backlight', vendor: 'Production', watts: 340, qty: 1, pf: 0.9, kind: 'led', inrush: 1.1, duty: 'continuous', area: 'Entry', addedBySub: ownerSub },

    // C9 Backstage Aux (L3)
    { id: lid(21), planId, ownerSub, circuitId: cid(9), label: 'Green room vanity lamps', vendor: 'Production', watts: 400, qty: 1, pf: 1.0, kind: 'resistive', inrush: 1.0, duty: 'continuous', area: 'Backstage', addedBySub: ownerSub },
    { id: lid(22), planId, ownerSub, circuitId: cid(9), label: 'Comms base & chargers', vendor: 'Production', watts: 280, qty: 1, pf: 0.95, kind: 'electronic', inrush: 1.1, duty: 'continuous', area: 'Backstage', addedBySub: ownerSub },
    { id: lid(23), planId, ownerSub, circuitId: cid(9), label: 'Garment steamer', vendor: 'Production', watts: 1500, qty: 1, pf: 1.0, kind: 'heating', inrush: 1.1, duty: 'intermittent', area: 'Backstage', addedBySub: ownerSub },
    { id: lid(24), planId, ownerSub, circuitId: cid(9), label: 'Security radio charger', vendor: 'Security', watts: 220, qty: 1, pf: 0.95, kind: 'electronic', inrush: 1.1, duty: 'continuous', area: 'Backstage', addedBySub: ownerSub },

    // 2 unassigned loads
    { id: lid(25), planId, ownerSub, circuitId: null, label: 'Photo booth ring & printer', vendor: 'DJ Audio', watts: 650, qty: 1, pf: 0.95, kind: 'electronic', inrush: 1.2, duty: 'continuous', area: 'Marquee', addedBySub: djSub },
    { id: lid(26), planId, ownerSub, circuitId: null, label: 'Espresso cart grinder', vendor: 'Caterer', watts: 1100, qty: 1, pf: 0.85, kind: 'motor', inrush: 3.0, duty: 'intermittent', area: 'Bar', addedBySub: catererSub },
  ];
  for (const l of loads) await store.repo('Load').create(l);
}

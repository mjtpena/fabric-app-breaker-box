import { AppShell } from '@x10/shared/runtime';
import { Callout, PageHeader, Section } from '@x10/shared/ui';

import {
  CONTINUOUS_LIMIT_FACTOR,
  COPPER_RHO,
  GENERATOR_HEADROOM_FACTOR,
  INTERMITTENT_DUTY_FACTOR,
  MAX_PHASE_IMBALANCE_PCT,
  MAX_VOLTAGE_DROP_PCT,
  TYPE_C_INRUSH_MULTIPLE,
} from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
        <PageHeader title="About Breaker Box" />

        <Section title="What it does">
          <p className="text-sm leading-relaxed text-muted">
            Breaker Box maps every event electrical load to a circuit and phase, checks continuous amps against the 80%
            breaker rule, flags voltage drop on long cable runs, balances three-phase loads, checks motor/heater inrush,
            and sizes the generator and cable hire list.
          </p>
        </Section>

        <Section title="Rules & thresholds">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li>
              <strong>Current &amp; power factor:</strong> <code>I = (W × qty) / (V × pf)</code> with defaults resistive/heating 1.0, LED 0.9, electronic 0.95, motor 0.8.
            </li>
            <li>
              <strong>80% continuous rule:</strong> circuit load must stay ≤ <code>{CONTINUOUS_LIMIT_FACTOR * 100}%</code> of breaker rating; intermittent loads count at <code>{INTERMITTENT_DUTY_FACTOR * 100}%</code>.
            </li>
            <li>
              <strong>Voltage drop:</strong> <code>VD% = 2 × L × I × {COPPER_RHO} / (A × V) × 100</code>; above <code>{MAX_VOLTAGE_DROP_PCT}%</code> fails and recommends the smallest passing cable size.
            </li>
            <li>
              <strong>Phase balance:</strong> <code>(max − min) / mean ≤ {MAX_PHASE_IMBALANCE_PCT}%</code> across L1–L3; greedy re-plan suggests up to 3 moves.
            </li>
            <li>
              <strong>Inrush &amp; generator:</strong> motor/heater inrush must stay under <code>{TYPE_C_INRUSH_MULTIPLE}×</code> breaker amps (type-C); generator sized at <code>{GENERATOR_HEADROOM_FACTOR}×</code> total kVA rounded up to standard sizes.
            </li>
          </ul>
        </Section>

        <Callout tone="neutral" title="Planning aid only">
          Breaker Box supports temporary event power planning. All installations must be verified and signed off by a
          licensed electrician in accordance with local wiring standards (e.g. AS/NZS 3000, BS 7671, NEC).
        </Callout>
      </div>
    </AppShell>
  );
}

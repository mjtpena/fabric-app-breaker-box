import { useCallback, useMemo } from 'react';
import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { Button, DataState, EmptyState, PageHeader, Section } from '@x10/shared/ui';

import type { Schema } from '../model';
import { evaluatePowerPlan, loadPowerBundle } from '../domain/store';

export function SingleLinePage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadPowerBundle(store), [store]);
  const bundleState = useAsync(load, [load]);
  const bundle = bundleState.data ?? null;

  const summary = useMemo(() => {
    if (!bundle) return null;
    return evaluatePowerPlan(bundle.plan, bundle.circuits, bundle.loads);
  }, [bundle]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
        <PageHeader
          title="Single-line diagram"
          actions={
            <Button variant="secondary" onClick={() => window.print()} className="no-print">
              Print one-line
            </Button>
          }
        />
        <DataState state={bundleState} isEmpty={(d) => !d} empty={<EmptyState title="No power plan" />}>
          {() =>
            summary ? (
              <Section title={`${summary.plan.planName} — ${summary.plan.supplyVolts}V ${summary.plan.phases}Φ ${summary.plan.supplyAmpsPerPhase}A`}>
                <div className="overflow-x-auto rounded-xl border border-line bg-surface p-4">
                  <svg viewBox="0 0 920 340" className="w-full" role="img" aria-label="Printable single-line schematic">
                    {/* Main supply feeder */}
                    <line x1="460" y1="20" x2="460" y2="70" stroke="currentColor" strokeWidth="2.5" />
                    <rect x="360" y="10" width="200" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <text x="460" y="29" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="currentColor">
                      SUPPLY {summary.plan.supplyVolts}V {summary.plan.phases}P {summary.plan.supplyAmpsPerPhase}A
                    </text>

                    {/* Main busbar */}
                    <line x1="60" y1="70" x2="860" y2="70" stroke="currentColor" strokeWidth="3" />

                    {/* Branch circuits */}
                    {summary.circuits.map((cc, idx) => {
                      const x = 90 + idx * (740 / Math.max(1, summary.circuits.length - 1));
                      return (
                        <g key={cc.circuit.id}>
                          <line x1={x} y1="70" x2={x} y2="125" stroke="currentColor" strokeWidth="1.5" />
                          {/* Breaker symbol */}
                          <path d={`M ${x} 125 Q ${x + 12} 142 ${x} 160`} fill="none" stroke="currentColor" strokeWidth="1.8" />
                          <line x1={x} y1="160" x2={x} y2="220" stroke="currentColor" strokeWidth="1.5" />
                          <text x={x} y="240" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="monospace" fill="currentColor">
                            {cc.circuit.label.split(' ')[0]} ({cc.circuit.phase})
                          </text>
                          <text x={x} y="256" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="currentColor">
                            {cc.circuit.breakerAmps}A · {cc.effectiveAmps}A
                          </text>
                          <text x={x} y="272" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="currentColor">
                            {cc.circuit.cableLengthM}m {cc.circuit.cableMm2}mm²
                          </text>
                          <text x={x} y="288" textAnchor="middle" fontSize="9" fontFamily="monospace" fill={cc.voltageDropFail ? '#d9483b' : 'currentColor'}>
                            VD {cc.voltageDropPct}%
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </Section>
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}

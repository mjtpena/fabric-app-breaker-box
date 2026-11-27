import { useCallback, useMemo, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { Badge, Button, DataState, EmptyState, InlineError, PageHeader, Section, Stat, StatStrip, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import type { Schema } from '../model';
import { applyBalanceMoves, evaluatePowerPlan, isElectrician, loadPowerBundle } from '../domain/store';

export function RewirePage() {
  const { store, me } = useApp<Schema>();
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => loadPowerBundle(store), [store]);
  const bundleState = useAsync(load, [load]);
  usePolling(bundleState.reload, 5000);
  const bundle = bundleState.data ?? null;

  const summary = useMemo(() => {
    if (!bundle) return null;
    return evaluatePowerPlan(bundle.plan, bundle.circuits, bundle.loads);
  }, [bundle]);

  const elec = bundle ? isElectrician(me, bundle.plan) : false;

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
        <PageHeader
          title="Rewire (phase balance)"
          actions={
            elec && summary && summary.balanceMoves.length > 0 ? (
              <Button
                variant="primary"
                onClick={async () => {
                  if (!bundle) return;
                  setErr(null);
                  try {
                    await applyBalanceMoves(store, me, bundle.plan, summary.balanceMoves);
                    await bundleState.reload();
                  } catch (e) {
                    setErr(e instanceof Error ? e.message : 'Rewire failed');
                  }
                }}
              >
                Apply {summary.balanceMoves.length} balance move{summary.balanceMoves.length > 1 ? 's' : ''}
              </Button>
            ) : undefined
          }
        />

        <InlineError error={err} />

        <DataState state={bundleState} isEmpty={(d) => !d} empty={<EmptyState title="No power plan" />}>
          {() =>
            summary ? (
              <>
                <StatStrip>
                  <Stat
                    label="Current imbalance"
                    value={`${summary.phaseImbalancePct.toFixed(1)}%`}
                    tone={summary.imbalanceFail ? 'bad' : 'ok'}
                  />
                  <Stat label="Projected imbalance" value={`${summary.projectedImbalancePct.toFixed(1)}%`} tone="ok" />
                  <Stat label="L1 / L2 / L3" value={`${summary.phaseAmps.L1}A · ${summary.phaseAmps.L2}A · ${summary.phaseAmps.L3}A`} />
                </StatStrip>

                <Section title="Recommended greedy moves (≤ 3)">
                  {summary.balanceMoves.length === 0 ? (
                    <EmptyState title="Phases balanced within 20%" />
                  ) : (
                    <TableWrap>
                      <Table>
                        <thead>
                          <Tr>
                            <Th>Load</Th>
                            <Th>From</Th>
                            <Th>To</Th>
                            <Th numeric>Before</Th>
                            <Th numeric>After</Th>
                          </Tr>
                        </thead>
                        <tbody>
                          {summary.balanceMoves.map((m) => (
                            <Tr key={m.loadId}>
                              <Td className="font-medium">{m.loadLabel}</Td>
                              <Td>
                                {m.fromCircuitLabel} <Badge tone="neutral">{m.fromPhase}</Badge>
                              </Td>
                              <Td>
                                {m.toCircuitLabel} <Badge tone="ok">{m.toPhase}</Badge>
                              </Td>
                              <Td numeric>{m.imbalanceBeforePct.toFixed(1)}%</Td>
                              <Td numeric>{m.imbalanceAfterPct.toFixed(1)}%</Td>
                            </Tr>
                          ))}
                        </tbody>
                      </Table>
                    </TableWrap>
                  )}
                </Section>
              </>
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}

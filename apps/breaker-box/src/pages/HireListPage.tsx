import { useCallback, useMemo } from 'react';
import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { Badge, DataState, EmptyState, PageHeader, Section, Stat, StatStrip, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import type { Schema } from '../model';
import { evaluatePowerPlan, loadPowerBundle } from '../domain/store';

export function HireListPage() {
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
        <PageHeader title="Hire list" />
        <DataState state={bundleState} isEmpty={(d) => !d} empty={<EmptyState title="No hire items" />}>
          {() =>
            summary ? (
              <>
                <StatStrip>
                  <Stat label="Generator size" value={`${summary.generatorKva} kVA`} />
                  <Stat label="Connected kVA" value={`${summary.totalKva.toFixed(1)} kVA`} />
                  <Stat label="Supply headroom" value={`${summary.supplyHeadroomAmps} A`} />
                  <Stat label="Cable upgrades" value={String(summary.vdFailCount)} tone={summary.vdFailCount > 0 ? 'warn' : 'ok'} />
                </StatStrip>

                <Section title="Distros, leads & generator order">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Item</Th>
                          <Th>Spec</Th>
                          <Th numeric>Length / Qty</Th>
                          <Th>Note</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        <Tr>
                          <Td className="font-medium">Silenced 3-phase generator</Td>
                          <Td>{summary.generatorKva} kVA · 63A 3Φ</Td>
                          <Td numeric>1</Td>
                          <Td>1.25× headroom over {summary.totalKva.toFixed(1)} kVA</Td>
                        </Tr>
                        <Tr>
                          <Td className="font-medium">Main 63A 3Φ distro board</Td>
                          <Td>{summary.circuits.length} RCBO ways</Td>
                          <Td numeric>1</Td>
                          <Td>IP44 outdoor enclosure</Td>
                        </Tr>
                        {summary.circuits.map((cc) => (
                          <Tr key={cc.circuit.id}>
                            <Td className="font-medium">{cc.circuit.label} lead</Td>
                            <Td>
                              {cc.voltageDropFail ? `${cc.passingCableMm2} mm² (upgraded)` : `${cc.circuit.cableMm2} mm²`} H07RN-F
                            </Td>
                            <Td numeric>{cc.circuit.cableLengthM} m</Td>
                            <Td>
                              {cc.voltageDropFail ? (
                                <Badge tone="warn">Upgraded from {cc.circuit.cableMm2} mm² (VD {cc.voltageDropPct}%)</Badge>
                              ) : (
                                <Badge tone="ok">VD {cc.voltageDropPct}%</Badge>
                              )}
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </>
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}

import { useCallback, useMemo, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  EmptyState,
  FloatingPanel,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type LegendItem,
  type TodayItem,
} from '@x10/shared/ui';

import type { Load, Schema } from '../model';
import { evaluatePowerPlan, loadPowerBundle } from '../domain/store';
import { DistributionBoardStage, type BoardLens } from '../stage/DistributionBoardStage';

const LENSES: { value: BoardLens; label: string }[] = [
  { value: 'load', label: 'Load %' },
  { value: 'vd', label: 'Voltage drop' },
  { value: 'phase', label: 'Phase balance' },
  { value: 'inrush', label: 'Inrush' },
  { value: 'kind', label: 'Kind' },
];

export function HomePage() {
  const { store } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<BoardLens>('load');
  const [viewRole, setViewRole] = useState<string>('electrician');
  const [selectedCircuitId, setSelectedCircuitId] = useState<string | null>(null);
  const [kettleCircuitId, setKettleCircuitId] = useState<string | null>(null);

  const load = useCallback(() => loadPowerBundle(store), [store]);
  const bundleState = useAsync(load, [load]);
  usePolling(bundleState.reload, 5000);
  const bundle = bundleState.data ?? null;

  const kettleLoad: Load | null = useMemo(() => {
    if (!bundle || !kettleCircuitId) return null;
    return {
      id: 'kettle-test',
      planId: bundle.plan.id,
      ownerSub: bundle.plan.ownerSub,
      circuitId: kettleCircuitId,
      label: 'Kettle test (2.4kW)',
      vendor: 'Caterer',
      watts: 2400,
      qty: 1,
      pf: 1.0,
      kind: 'heating',
      inrush: 1.0,
      duty: 'continuous',
      area: 'Test',
      addedBySub: bundle.plan.ownerSub,
    };
  }, [bundle, kettleCircuitId]);

  const summary = useMemo(() => {
    if (!bundle) return null;
    return evaluatePowerPlan(bundle.plan, bundle.circuits, bundle.loads, kettleLoad);
  }, [bundle, kettleLoad]);

  const roleOptions = useMemo(
    () => [
      { value: 'electrician', label: 'Electrician' },
      { value: 'Caterer', label: 'Caterer' },
      { value: 'DJ Audio', label: 'DJ Audio' },
    ],
    [],
  );

  useHotkeys({
    '1': () => setLens('load'),
    '2': () => setLens('vd'),
    '3': () => setLens('phase'),
    '4': () => setLens('inrush'),
    '5': () => setLens('kind'),
    v: () => setViewRole((r) => (r === 'electrician' ? 'Caterer' : r === 'Caterer' ? 'DJ Audio' : 'electrician')),
    escape: () => setSelectedCircuitId(null),
  });

  const todayItems: TodayItem[] = useMemo(() => {
    if (!summary) return [];
    const items: TodayItem[] = [];
    for (const c of summary.circuits.filter((x) => x.overLimit || x.nearLimit)) {
      items.push({
        id: `lim:${c.circuit.id}`,
        title: c.overLimit ? `Tripped: ${c.circuit.label}` : `Near 80% limit: ${c.circuit.label}`,
        meta: `${c.pctOfLimit.toFixed(0)}% of ${c.limitAmps}A limit (${c.headroomAmps}A headroom)`,
        severity: c.overLimit ? 'bad' : 'warn',
        onClick: () => setSelectedCircuitId(c.circuit.id),
      });
    }
    if (summary.imbalanceFail) {
      items.push({
        id: 'phase-imbalance',
        title: `Phase imbalance ${summary.phaseImbalancePct.toFixed(1)}%`,
        meta: `L1 ${summary.phaseAmps.L1}A · L2 ${summary.phaseAmps.L2}A · L3 ${summary.phaseAmps.L3}A`,
        severity: 'warn',
        onClick: () => setLens('phase'),
      });
    }
    for (const c of summary.circuits.filter((x) => x.voltageDropFail)) {
      items.push({
        id: `vd:${c.circuit.id}`,
        title: `Voltage drop fail: ${c.circuit.label}`,
        meta: `${c.voltageDropPct}% (>5%) — upgrade to ${c.passingCableMm2} mm²`,
        severity: 'bad',
        onClick: () => {
          setLens('vd');
          setSelectedCircuitId(c.circuit.id);
        },
      });
    }
    if (summary.unassignedLoads.length > 0) {
      items.push({
        id: 'unassigned',
        title: `${summary.unassignedLoads.length} unassigned loads`,
        meta: summary.unassignedLoads.map((l) => l.load.label).join(', '),
        severity: 'info',
      });
    }
    return items.slice(0, 5);
  }, [summary]);

  const legendItems: LegendItem[] = [
    { label: 'Phase L1', color: '#c88a2b' },
    { label: 'Phase L2', color: '#3b7a9e' },
    { label: 'Phase L3', color: '#7c5cbf' },
    { label: 'Tripped / VD fail', color: '#d9483b' },
  ];

  const selected = selectedCircuitId && summary ? summary.byCircuitId[selectedCircuitId] ?? null : null;

  const meta = summary
    ? `${summary.circuits.length} circuits · Imbalance ${summary.phaseImbalancePct.toFixed(1)}% · Gen ${summary.generatorKva} kVA`
    : 'Loading distro…';

  return (
    <AppShell immersive>
      <DataState state={bundleState} isEmpty={(d) => !d} empty={<EmptyState title="No power plan" />}>
        {() =>
          summary ? (
            <StagePage
              label="Distribution board"
              view={view}
              title={summary.plan.planName}
              meta={meta}
              breadcrumb={[
                { label: summary.plan.venue, onClick: () => setSelectedCircuitId(null) },
                ...(selected ? [{ label: selected.circuit.label }] : []),
              ]}
              topRight={<ViewToggle value={view} onChange={setView} stageLabel="Board" glass={view === 'stage'} />}
              lenses={<LensBar lenses={LENSES} value={lens} onChange={(v) => setLens(v as BoardLens)} />}
              legend={<Legend title="Busbars" items={legendItems} collapsible />}
              bottomRight={<ViewAsSwitch options={roleOptions} value={viewRole} onChange={setViewRole} />}
              side={
                <TodayPanel
                  bare
                  items={todayItems}
                  activeId={selectedCircuitId ? `lim:${selectedCircuitId}` : undefined}
                />
              }
              sideCount={todayItems.length}
              stage={
                <div className="relative h-full w-[calc(100%-var(--side-w,0px))]">
                  <DistributionBoardStage
                    summary={summary}
                    lens={lens}
                    selectedCircuitId={selectedCircuitId}
                    highlightVendor={viewRole === 'electrician' ? null : viewRole}
                    kettleCircuitId={kettleCircuitId}
                    onSelectCircuit={setSelectedCircuitId}
                  />
                  {selected && (
                    <div className="pointer-events-auto absolute bottom-20 left-4 z-20 w-80 max-w-[calc(100%-2rem)]">
                      <FloatingPanel>
                        <div className="space-y-2 p-3 text-sm">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-semibold text-fg">{selected.circuit.label}</div>
                              <div className="text-xs text-muted">
                                {selected.circuit.phase} · {selected.circuit.breakerAmps}A · {selected.circuit.cableLengthM}m @ {selected.circuit.cableMm2}mm²
                              </div>
                            </div>
                            <Badge tone={selected.overLimit ? 'bad' : selected.nearLimit ? 'warn' : 'ok'}>
                              {selected.overLimit ? 'TRIPPED' : `${selected.pctOfLimit.toFixed(0)}%`}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 text-xs font-mono text-muted">
                            <div>Load: {selected.effectiveAmps}A / {selected.limitAmps}A</div>
                            <div>Headroom: {selected.headroomAmps}A</div>
                            <div>VD: {selected.voltageDropPct}% {selected.voltageDropFail ? `(use ${selected.passingCableMm2}mm²)` : 'OK'}</div>
                            <div>Inrush: {selected.inrushAmps}A / {selected.inrushLimitAmps}A</div>
                          </div>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {kettleCircuitId === selected.circuit.id ? (
                              <Button size="sm" variant="secondary" onClick={() => setKettleCircuitId(null)}>
                                Remove kettle test
                              </Button>
                            ) : (
                              <Button size="sm" variant="primary" onClick={() => setKettleCircuitId(selected.circuit.id)}>
                                Drop 2.4kW kettle
                              </Button>
                            )}
                          </div>
                        </div>
                      </FloatingPanel>
                    </div>
                  )}
                </div>
              }
              list={
                <div className="space-y-4 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="font-medium text-fg">
                      Phase imbalance:{' '}
                      <span className="font-mono font-semibold" data-testid="list-imbalance">
                        {summary.phaseImbalancePct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="font-mono text-muted">
                      Supply headroom: {summary.supplyHeadroomAmps}A · Generator: {summary.generatorKva} kVA
                    </div>
                  </div>
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Circuit</Th>
                          <Th>Phase</Th>
                          <Th numeric>Breaker</Th>
                          <Th numeric>Eff. Amps</Th>
                          <Th numeric>Headroom</Th>
                          <Th numeric>VD %</Th>
                          <Th>State</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {summary.circuits.map((cc) => (
                          <Tr key={cc.circuit.id} data-testid={`list-row-${cc.circuit.id}`}>
                            <Td className="font-medium">{cc.circuit.label}</Td>
                            <Td>{cc.circuit.phase}</Td>
                            <Td numeric>{cc.circuit.breakerAmps}A</Td>
                            <Td numeric>{cc.effectiveAmps}A</Td>
                            <Td numeric>{cc.headroomAmps}A</Td>
                            <Td numeric>
                              <Badge tone={cc.voltageDropFail ? 'bad' : 'ok'}>
                                {cc.voltageDropPct}% {cc.voltageDropFail ? `→ ${cc.passingCableMm2}mm²` : ''}
                              </Badge>
                            </Td>
                            <Td>
                              <Badge tone={cc.overLimit ? 'bad' : cc.nearLimit ? 'warn' : 'ok'}>
                                {cc.overLimit ? 'TRIPPED' : 'OK'}
                              </Badge>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </div>
              }
            />
          ) : null
        }
      </DataState>
    </AppShell>
  );
}

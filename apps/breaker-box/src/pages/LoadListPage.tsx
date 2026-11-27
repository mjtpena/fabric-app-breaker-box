import { useCallback, useMemo, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Dialog,
  EmptyState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { LoadDuty, LoadKind, Schema } from '../model';
import { canEditLoad, createLoad, deleteLoad, evaluatePowerPlan, loadPowerBundle } from '../domain/store';

export function LoadListPage() {
  const { store, me } = useApp<Schema>();
  const [openAdd, setOpenAdd] = useState(false);
  const [label, setLabel] = useState('');
  const [vendor, setVendor] = useState(me.displayName);
  const [circuitId, setCircuitId] = useState('');
  const [watts, setWatts] = useState('1200');
  const [qty, setQty] = useState('1');
  const [kind, setKind] = useState<LoadKind>('electronic');
  const [duty, setDuty] = useState<LoadDuty>('continuous');
  const [area, setArea] = useState('Marquee');
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(() => loadPowerBundle(store), [store]);
  const bundleState = useAsync(load, [load]);
  usePolling(bundleState.reload, 5000);
  const bundle = bundleState.data ?? null;

  const summary = useMemo(() => {
    if (!bundle) return null;
    return evaluatePowerPlan(bundle.plan, bundle.circuits, bundle.loads);
  }, [bundle]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    setFormError(null);
    try {
      await createLoad(store, me, bundle.plan, {
        label,
        vendor,
        circuitId: circuitId || null,
        watts: Number(watts),
        qty: Number(qty),
        kind,
        duty,
        inrush: kind === 'motor' ? 4.0 : 1.1,
        area,
      });
      setLabel('');
      setOpenAdd(false);
      await bundleState.reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not add load');
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
        <PageHeader
          title="Load list"
          actions={
            <Button variant="primary" onClick={() => setOpenAdd(true)}>
              Add load
            </Button>
          }
        />

        <DataState state={bundleState} isEmpty={(d) => !d} empty={<EmptyState title="No loads" />}>
          {() =>
            bundle && summary ? (
              <>
                <StatStrip>
                  <Stat label="Total loads" value={String(bundle.loads.length)} />
                  <Stat label="Connected kW" value={`${(summary.totalWatts / 1000).toFixed(1)} kW`} />
                  <Stat label="Apparent kVA" value={`${summary.totalKva.toFixed(1)} kVA`} />
                  <Stat
                    label="Unassigned"
                    value={String(summary.unassignedLoads.length)}
                    tone={summary.unassignedLoads.length > 0 ? 'warn' : 'ok'}
                  />
                </StatStrip>

                <InlineError error={formError} />

                <Section title="Electrical loads">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Load</Th>
                          <Th>Vendor</Th>
                          <Th>Circuit</Th>
                          <Th>Kind</Th>
                          <Th>Duty</Th>
                          <Th numeric>Watts</Th>
                          <Th>Action</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {bundle.loads.map((l) => {
                          const circuit = bundle.circuits.find((c) => c.id === l.circuitId);
                          const editable = canEditLoad(me, bundle.plan, l);
                          return (
                            <Tr key={l.id}>
                              <Td className="font-medium">{l.label}</Td>
                              <Td>{l.vendor}</Td>
                              <Td>{circuit ? circuit.label : <Badge tone="warn">Unassigned</Badge>}</Td>
                              <Td>{l.kind}</Td>
                              <Td>{l.duty}</Td>
                              <Td numeric>{(l.watts * l.qty).toLocaleString()}W</Td>
                              <Td>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={!editable}
                                  data-testid={`delete-load-${l.id}`}
                                  onClick={async () => {
                                    setFormError(null);
                                    try {
                                      await deleteLoad(store, me, bundle.plan, l);
                                      await bundleState.reload();
                                    } catch (err) {
                                      setFormError(err instanceof Error ? err.message : 'Delete failed');
                                    }
                                  }}
                                >
                                  Remove
                                </Button>
                              </Td>
                            </Tr>
                          );
                        })}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </>
            ) : null
          }
        </DataState>

        <Dialog open={openAdd} onClose={() => setOpenAdd(false)} title="Add electrical load">
          <form onSubmit={handleCreate} className="space-y-3">
            <InlineError error={formError} />
            <Field label="Load label" htmlFor="ld-label">
              <Input id="ld-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Coffee machine" required />
            </Field>
            <Field label="Vendor" htmlFor="ld-vendor">
              <Input id="ld-vendor" value={vendor} onChange={(e) => setVendor(e.target.value)} required />
            </Field>
            <Field label="Circuit" htmlFor="ld-circuit">
              <Select id="ld-circuit" value={circuitId} onChange={(e) => setCircuitId(e.target.value)}>
                <option value="">Unassigned</option>
                {bundle?.circuits.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.phase} · {c.breakerAmps}A)
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Watts" htmlFor="ld-watts">
                <Input id="ld-watts" type="number" value={watts} onChange={(e) => setWatts(e.target.value)} min={10} max={50000} required />
              </Field>
              <Field label="Quantity" htmlFor="ld-qty">
                <Input id="ld-qty" type="number" value={qty} onChange={(e) => setQty(e.target.value)} min={1} max={1000} required />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Kind" htmlFor="ld-kind">
                <Select id="ld-kind" value={kind} onChange={(e) => setKind(e.target.value as LoadKind)}>
                  <option value="resistive">Resistive</option>
                  <option value="led">LED</option>
                  <option value="motor">Motor</option>
                  <option value="electronic">Electronic</option>
                  <option value="heating">Heating</option>
                </Select>
              </Field>
              <Field label="Duty" htmlFor="ld-duty">
                <Select id="ld-duty" value={duty} onChange={(e) => setDuty(e.target.value as LoadDuty)}>
                  <option value="continuous">Continuous</option>
                  <option value="intermittent">Intermittent (50%)</option>
                </Select>
              </Field>
              <Field label="Area" htmlFor="ld-area">
                <Input id="ld-area" value={area} onChange={(e) => setArea(e.target.value)} required />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpenAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save load
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppShell>
  );
}

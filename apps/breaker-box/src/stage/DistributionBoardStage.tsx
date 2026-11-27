import { useReducedMotion, useThemeColors } from '@x10/shared/ui';

import type { Phase } from '../model';
import type { CircuitCalc, PowerPlanSummary } from '../domain/rules';

export type BoardLens = 'load' | 'vd' | 'phase' | 'inrush' | 'kind';

interface Props {
  summary: PowerPlanSummary;
  lens: BoardLens;
  selectedCircuitId: string | null;
  highlightVendor: string | null;
  kettleCircuitId: string | null;
  onSelectCircuit: (circuitId: string | null) => void;
}

const PHASE_COLOR: Record<Phase, string> = {
  L1: '#c88a2b', // warm gold
  L2: '#3b7a9e', // slate blue
  L3: '#7c5cbf', // deep plum
};

export function DistributionBoardStage({
  summary,
  lens,
  selectedCircuitId,
  highlightVendor,
  kettleCircuitId,
  onSelectCircuit,
}: Props) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();

  const W = 1040;
  const H = 560;
  const boardX = 56;
  const boardY = 34;
  const boardW = W - 112;
  const boardH = H - 68;

  const busY = boardY + 34;
  const railY = boardY + 136;
  const count = Math.max(1, summary.circuits.length);
  const slotW = (boardW - 48) / count;

  const phaseMax = Math.max(1, summary.plan.supplyAmpsPerPhase);

  const meterColor = (cc: CircuitCalc) => {
    if (lens === 'vd') return cc.voltageDropFail ? '#d9483b' : cc.voltageDropPct > 3.5 ? '#d97706' : '#2f857a';
    if (lens === 'inrush') return cc.inrushFail ? '#d9483b' : cc.inrushAmps > cc.inrushLimitAmps * 0.6 ? '#d97706' : '#3b7a9e';
    if (lens === 'phase') return PHASE_COLOR[cc.circuit.phase];
    if (cc.overLimit) return '#d9483b';
    if (cc.nearLimit) return '#d97706';
    return PHASE_COLOR[cc.circuit.phase];
  };

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
      onClick={() => onSelectCircuit(null)}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-full w-full max-h-[calc(100vh-110px)]"
        role="img"
        aria-label="Breaker Box distribution board SVG"
      >
        {/* Metal switchboard enclosure */}
        <rect
          x={boardX}
          y={boardY}
          width={boardW}
          height={boardH}
          rx="14"
          fill={colors.surface}
          stroke={colors.line}
          strokeWidth="2"
        />
        <rect
          x={boardX + 12}
          y={boardY + 12}
          width={boardW - 24}
          height={boardH - 24}
          rx="8"
          fill="none"
          stroke={colors.line}
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {/* Three coloured busbars across the top (L1, L2, L3) */}
        {(['L1', 'L2', 'L3'] as Phase[]).map((ph, idx) => {
          const y = busY + idx * 24;
          const amps = summary.phaseAmps[ph];
          const fillW = Math.min(1, amps / phaseMax) * (boardW - 180);
          return (
            <g key={ph}>
              <text x={boardX + 26} y={y + 4} fontSize="11" fontWeight="700" fontFamily="monospace" fill={PHASE_COLOR[ph]}>
                {ph}
              </text>
              <rect
                x={boardX + 58}
                y={y - 6}
                width={boardW - 180}
                height={12}
                rx="4"
                fill={colors.line}
                fillOpacity="0.25"
              />
              <rect
                x={boardX + 58}
                y={y - 6}
                width={Math.max(4, fillW)}
                height={12}
                rx="4"
                fill={PHASE_COLOR[ph]}
                fillOpacity={lens === 'phase' ? 1 : 0.85}
                style={{ transition: reducedMotion ? 'none' : 'width 220ms ease' }}
              />
              <text
                x={boardX + boardW - 24}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fontFamily="monospace"
                fill={colors.text}
              >
                {amps.toFixed(1)}A / {phaseMax}A
              </text>
            </g>
          );
        })}

        {/* Phase imbalance badge */}
        <g>
          <rect
            x={boardX + boardW - 196}
            y={boardY + 98}
            width={172}
            height={22}
            rx="5"
            fill={summary.imbalanceFail ? '#d9483b' : '#2f857a'}
            fillOpacity="0.16"
          />
          <text
            x={boardX + boardW - 110}
            y={boardY + 113}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="monospace"
            fill={summary.imbalanceFail ? '#d9483b' : '#2f857a'}
          >
            IMBALANCE {summary.phaseImbalancePct.toFixed(1)}% {summary.imbalanceFail ? '(>20%)' : 'OK'}
          </text>
        </g>

        {/* Metallic DIN rail */}
        <rect
          x={boardX + 20}
          y={railY + 58}
          width={boardW - 40}
          height={18}
          rx="2"
          fill={colors.line}
          fillOpacity="0.35"
        />

        {/* Breakers on DIN rail */}
        {summary.circuits.map((cc, idx) => {
          const x = boardX + 24 + idx * slotW + 6;
          const w = Math.max(66, slotW - 12);
          const isSelected = selectedCircuitId === cc.circuit.id;
          const hasVendor =
            !highlightVendor || cc.loads.some((l) => l.load.vendor === highlightVendor);
          const hasKettle = kettleCircuitId === cc.circuit.id;
          const fillPct = Math.min(1.15, cc.pctOfLimit / 100);
          const meterH = 88;
          const barH = Math.min(meterH, fillPct * meterH);
          const col = meterColor(cc);

          // Voltage drop needle angle (-60 deg at 0%, +60 deg at 8%)
          const vdRatio = Math.min(1, cc.voltageDropPct / 8);
          const angleDeg = -60 + vdRatio * 120;

          return (
            <g
              key={cc.circuit.id}
              opacity={hasVendor ? 1 : 0.28}
              className="cursor-pointer"
              data-testid={`breaker-${cc.circuit.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectCircuit(cc.circuit.id);
              }}
            >
              {/* Warm pilot lamp above breaker (goes out when tripped!) */}
              <circle
                cx={x + w / 2}
                cy={railY - 12}
                r={5.5}
                fill={cc.overLimit ? colors.line : '#f5b942'}
                fillOpacity={cc.overLimit ? 0.35 : 0.95}
                stroke={colors.line}
                strokeWidth="1"
              />

              {/* Breaker body */}
              <rect
                x={x}
                y={railY}
                width={w}
                height={132}
                rx="6"
                fill={colors.surface}
                stroke={isSelected ? colors.text : cc.overLimit ? '#d9483b' : colors.line}
                strokeWidth={isSelected || cc.overLimit ? 2.2 : 1.2}
              />

              {/* Phase stripe at top of breaker */}
              <rect x={x + 1} y={railY + 1} width={w - 2} height={6} rx="3" fill={PHASE_COLOR[cc.circuit.phase]} />

              {/* Circuit code & amp rating */}
              <text x={x + 8} y={railY + 22} fontSize="10" fontWeight="700" fontFamily="monospace" fill={colors.text}>
                {cc.circuit.label.split(' ')[0]} · {cc.circuit.breakerAmps}A
              </text>
              <text x={x + 8} y={railY + 34} fontSize="8.5" fill={colors.muted}>
                {cc.circuit.phase} · {cc.circuit.cableMm2}mm²
              </text>

              {/* Toggle switch (UP = ON, MIDDLE = TRIPPED) */}
              <rect x={x + 10} y={railY + 46} width={24} height={46} rx="4" fill={colors.line} fillOpacity="0.22" />
              <rect
                x={x + 12}
                y={cc.overLimit ? railY + 62 : railY + 49}
                width={20}
                height={14}
                rx="3"
                fill={cc.overLimit ? '#d9483b' : '#2f857a'}
                style={{ transition: reducedMotion ? 'none' : 'y 160ms ease' }}
              />
              <text
                x={x + 22}
                y={railY + 106}
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fontFamily="monospace"
                fill={cc.overLimit ? '#d9483b' : colors.muted}
                data-testid={`breaker-state-${cc.circuit.id}`}
              >
                {cc.overLimit ? 'TRIP' : 'ON'}
              </text>

              {/* Vertical load meter (% of 80% limit) */}
              <rect
                x={x + w - 22}
                y={railY + 38}
                width={12}
                height={meterH}
                rx="3"
                fill={colors.line}
                fillOpacity="0.2"
              />
              <rect
                x={x + w - 22}
                y={railY + 38 + (meterH - barH)}
                width={12}
                height={Math.max(2, barH)}
                rx="3"
                fill={col}
                style={{ transition: reducedMotion ? 'none' : 'all 200ms ease' }}
              />

              {/* Percentage readout */}
              <text x={x + w / 2} y={railY + 124} textAnchor="middle" fontSize="9.5" fontWeight="600" fontFamily="monospace" fill={col}>
                {cc.pctOfLimit.toFixed(0)}%
              </text>

              {/* Voltage-drop gauge needle below breaker */}
              <g transform={`translate(${x + w / 2}, ${railY + 164})`}>
                <path d="M -20 0 A 20 20 0 0 1 20 0" fill="none" stroke={colors.line} strokeWidth="2" />
                <line
                  x1="0"
                  y1="0"
                  x2={Math.sin((angleDeg * Math.PI) / 180) * 17}
                  y2={-Math.cos((angleDeg * Math.PI) / 180) * 17}
                  stroke={cc.voltageDropFail ? '#d9483b' : colors.text}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="0" cy="0" r="2.5" fill={colors.text} />
                <text
                  x="0"
                  y="14"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontFamily="monospace"
                  fontWeight={cc.voltageDropFail ? 700 : 400}
                  fill={cc.voltageDropFail ? '#d9483b' : colors.muted}
                >
                  VD {cc.voltageDropPct.toFixed(1)}%
                </text>
              </g>

              {/* Load tags hanging below */}
              {cc.loads.slice(0, 3).map((lc, li) => (
                <g key={lc.load.id} transform={`translate(${x + 2}, ${railY + 190 + li * 26})`}>
                  <rect
                    width={w - 4}
                    height={22}
                    rx="4"
                    fill={lc.load.id === 'kettle-test' ? '#d9483b' : colors.line}
                    fillOpacity={lc.load.id === 'kettle-test' ? 0.22 : 0.14}
                  />
                  <text x="5" y="10" fontSize="8" fontWeight="600" fill={colors.text}>
                    {lc.load.label.slice(0, 12)}
                  </text>
                  <text x="5" y="19" fontSize="7.5" fontFamily="monospace" fill={colors.muted}>
                    {lc.load.watts * lc.load.qty}W · {lc.effectiveAmps}A
                  </text>
                </g>
              ))}
              {hasKettle && (
                <text x={x + w / 2} y={railY + 282} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#d9483b">
                  +2.4kW KETTLE
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

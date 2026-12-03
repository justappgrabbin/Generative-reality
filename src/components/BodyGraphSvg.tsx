import React from 'react';
import { CENTER_META, CenterId, CHANNELS, SingleChartResult } from '../engine/humanDesign';

interface BodyGraphSvgProps {
  chart: SingleChartResult;
  selectedCenter: CenterId | null;
  onSelectCenter: (center: CenterId) => void;
}

const CENTER_POS: Record<CenterId, { x: number; y: number }> = {
  head: { x: 160, y: 42 },
  ajna: { x: 160, y: 112 },
  throat: { x: 160, y: 190 },
  g: { x: 160, y: 274 },
  heart: { x: 222, y: 318 },
  spleen: { x: 64, y: 368 },
  sacral: { x: 160, y: 374 },
  solar: { x: 256, y: 368 },
  root: { x: 160, y: 452 },
};

export const BodyGraphSvg: React.FC<BodyGraphSvgProps> = ({
  chart,
  selectedCenter,
  onSelectCenter,
}) => {
  const definedSet = new Set(chart.definedCenters);
  const pGates = new Set(chart.personalityGates.map((g) => g.gate));
  const dGates = new Set(chart.designGates.map((g) => g.gate));
  const activeChannelIds = new Set(chart.activeChannels.map((c) => c.id));

  const renderShape = (id: CenterId, isDefined: boolean, isSelected: boolean) => {
    const pos = CENTER_POS[id];
    const fill = isDefined ? CENTER_META[id].color : '#1b232d';
    const stroke = isSelected ? '#f4e3be' : isDefined ? '#f3efe6' : '#586675';
    const strokeW = isSelected ? 2.5 : 1.4;

    switch (id) {
      case 'head':
        return (
          <polygon
            points={`${pos.x},${pos.y - 24} ${pos.x + 28},${pos.y + 20} ${pos.x - 28},${pos.y + 20}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeW}
          />
        );
      case 'ajna':
        return (
          <polygon
            points={`${pos.x - 28},${pos.y - 20} ${pos.x + 28},${pos.y - 20} ${pos.x},${pos.y + 24}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeW}
          />
        );
      case 'throat':
      case 'sacral':
      case 'root':
        return (
          <rect
            x={pos.x - 24}
            y={pos.y - 22}
            width={48}
            height={44}
            rx={4}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeW}
          />
        );
      case 'g':
        return (
          <polygon
            points={`${pos.x},${pos.y - 28} ${pos.x + 28},${pos.y} ${pos.x},${pos.y + 28} ${pos.x - 28},${pos.y}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeW}
          />
        );
      case 'heart':
        return (
          <polygon
            points={`${pos.x},${pos.y - 18} ${pos.x + 24},${pos.y + 14} ${pos.x - 20},${pos.y + 14}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeW}
          />
        );
      case 'spleen':
        return (
          <polygon
            points={`${pos.x - 22},${pos.y - 26} ${pos.x + 26},${pos.y} ${pos.x - 22},${pos.y + 26}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeW}
          />
        );
      case 'solar':
        return (
          <polygon
            points={`${pos.x + 22},${pos.y - 26} ${pos.x - 26},${pos.y} ${pos.x + 22},${pos.y + 26}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeW}
          />
        );
    }
  };

  return (
    <svg
      viewBox="0 0 320 495"
      className="w-full max-w-[290px] h-auto mx-auto select-none"
      role="img"
      aria-label={`Human Design BodyGraph for ${chart.label}`}
    >
      {/* Subtle architectural aura halo */}
      <ellipse
        cx={160}
        cy={250}
        rx={144}
        ry={232}
        fill="none"
        stroke="rgba(212, 163, 89, 0.14)"
        strokeDasharray="4 6"
      />

      {/* All 36 Channel Conduits */}
      {CHANNELS.map((ch, idx) => {
        const pA = CENTER_POS[ch.centerA];
        const pB = CENTER_POS[ch.centerB];
        const isActive = activeChannelIds.has(ch.id);
        const hasA = pGates.has(ch.gateA) || dGates.has(ch.gateA);
        const hasB = pGates.has(ch.gateB) || dGates.has(ch.gateB);
        const isDesignA = dGates.has(ch.gateA) && !pGates.has(ch.gateA);
        const isDesignB = dGates.has(ch.gateB) && !pGates.has(ch.gateB);

        // Slight parallel offset so multiple channels between same centers stay legible
        const samePairIdx = CHANNELS.slice(0, idx).filter(
          (o) =>
            (o.centerA === ch.centerA && o.centerB === ch.centerB) ||
            (o.centerA === ch.centerB && o.centerB === ch.centerA)
        ).length;
        const offset = (samePairIdx - 0.5) * 6;
        const dx = pB.x - pA.x;
        const dy = pB.y - pA.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * offset;
        const ny = (dx / len) * offset;

        const x1 = pA.x + nx;
        const y1 = pA.y + ny;
        const x2 = pB.x + nx;
        const y2 = pB.y + ny;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;

        return (
          <g key={ch.id}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="rgba(148, 163, 184, 0.16)"
              strokeWidth={isActive ? 4.5 : 2}
              strokeLinecap="round"
            />
            {hasA && (
              <line
                x1={x1}
                y1={y1}
                x2={mx}
                y2={my}
                stroke={isDesignA ? '#C85545' : '#D4A359'}
                strokeWidth={isActive ? 4 : 2.6}
                strokeLinecap="round"
              />
            )}
            {hasB && (
              <line
                x1={mx}
                y1={my}
                x2={x2}
                y2={y2}
                stroke={isDesignB ? '#C85545' : '#D4A359'}
                strokeWidth={isActive ? 4 : 2.6}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}

      {/* 9 Interactive Centers */}
      {(Object.keys(CENTER_POS) as CenterId[]).map((id) => {
        const pos = CENTER_POS[id];
        const isDefined = definedSet.has(id);
        const isSelected = selectedCenter === id;
        return (
          <g
            key={id}
            onClick={() => onSelectCenter(id)}
            className="cursor-pointer transition-opacity hover:opacity-90"
          >
            {renderShape(id, isDefined, isSelected)}
            <text
              x={pos.x}
              y={pos.y + 4}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill={isDefined ? '#10161d' : '#cbd5e1'}
              style={{ pointerEvents: 'none' }}
            >
              {id === 'solar' ? 'Solar' : id === 'heart' ? 'Ego' : id === 'g' ? 'G' : CENTER_META[id].name}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

import React, { useState } from 'react';
import { X, Network, Layers } from 'lucide-react';
import {
  AgentEntity,
  ElectromagneticBridge,
  EmergentAccomplishment,
} from '../engine/emergence';
import { ChartSystem, GATE_NAMES } from '../engine/humanDesign';

interface IdentityWebModalProps {
  agents: AgentEntity[];
  bridges: ElectromagneticBridge[];
  accomplishments: EmergentAccomplishment[];
  activeLens: ChartSystem;
  onSelectLens: (lens: ChartSystem) => void;
  onFocusAgent: (id: string) => void;
  onClose: () => void;
}

export const IdentityWebModal: React.FC<IdentityWebModalProps> = ({
  agents,
  bridges,
  accomplishments,
  activeLens,
  onSelectLens,
  onFocusAgent,
  onClose,
}) => {
  const [selectedBridgeId, setSelectedBridgeId] = useState<string | null>(
    bridges[0]?.id ?? null
  );

  // Arrange agents on a balanced decentralized ring
  const nodePositions = agents.map((a, idx) => {
    const angle = (idx / Math.max(1, agents.length)) * Math.PI * 2 - Math.PI / 2;
    return {
      agent: a,
      x: 220 + Math.cos(angle) * 145,
      y: 195 + Math.sin(angle) * 135,
    };
  });
  const posMap = new Map(nodePositions.map((n) => [n.agent.id, n]));
  const selectedBridge = bridges.find((b) => b.id === selectedBridgeId) ?? bridges[0] ?? null;

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#090d11]/85 p-0 sm:p-6">
      <div className="w-full max-w-5xl h-[100dvh] sm:h-auto sm:max-h-[88vh] flex flex-col bg-[#121820] border-t sm:border border-[#d4a359]/25 rounded-none sm:rounded-xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#f5efe2] truncate">
              Decentralized Identity Web
            </h2>
            <p className="text-[11px] sm:text-xs text-[#9ea8b4] mt-0.5 truncate">
              Electromagnetic channel bridges &amp; unlocked co-operative abilities
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Identity Web"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#9ea8b4] hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lens Selector */}
        <div className="flex items-center justify-between gap-3 px-6 py-2.5 bg-[#0e1319] border-b border-white/10 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            {(
              [
                ['tropical', 'Tropical'],
                ['faganBradley', 'Fagan-Bradley'],
                ['trueSidereal', 'True Sidereal'],
                ['draconicMean', 'Draconic Mean'],
                ['draconicTrue', 'Draconic True'],
              ] as Array<[ChartSystem, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectLens(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  activeLens === id
                    ? 'bg-[#d4a359] text-[#11161c]'
                    : 'text-[#aeb8c4] hover:text-white hover:bg-white/5'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-[#9ea8b4] tabular-nums whitespace-nowrap">
            {bridges.filter((b) => b.connectionType === 'Electromagnetic').length} Electromagnetic Bridges ·{' '}
            {accomplishments.length} Emergent Abilities
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Decentralized Mesh SVG */}
          <div className="lg:col-span-6 bg-[#0e141b] border border-white/10 rounded-xl p-4 flex flex-col">
            <svg viewBox="0 0 440 390" className="w-full h-auto select-none">
              <circle
                cx={220}
                cy={195}
                r={145}
                fill="none"
                stroke="rgba(212, 163, 89, 0.12)"
                strokeDasharray="4 6"
              />

              {/* Bridges */}
              {bridges.slice(0, 18).map((br) => {
                const nA = posMap.get(br.agentAId);
                const nB = posMap.get(br.agentBId);
                if (!nA || !nB) return null;
                const isSelected = selectedBridge?.id === br.id;
                const stroke =
                  br.connectionType === 'Electromagnetic'
                    ? '#d4a359'
                    : br.connectionType === 'Companionship'
                    ? '#62a39f'
                    : '#9b6b5c';
                return (
                  <line
                    key={br.id}
                    x1={nA.x}
                    y1={nA.y}
                    x2={nB.x}
                    y2={nB.y}
                    stroke={stroke}
                    strokeWidth={isSelected ? 3.5 : br.connectionType === 'Electromagnetic' ? 2 : 1.1}
                    strokeOpacity={isSelected ? 1 : 0.55}
                    className="cursor-pointer"
                    onClick={() => setSelectedBridgeId(br.id)}
                  />
                );
              })}

              {/* Agent Identity Nodes */}
              {nodePositions.map(({ agent, x, y }) => (
                <g
                  key={agent.id}
                  onClick={() => {
                    onFocusAgent(agent.id);
                    onClose();
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={agent.isUserTwin ? 26 : 21}
                    fill="#161f29"
                    stroke={agent.accentColor}
                    strokeWidth={agent.isUserTwin ? 3 : 2}
                  />
                  <text
                    x={x}
                    y={y - 2}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#f5efe2"
                  >
                    {agent.name}
                  </text>
                  <text
                    x={x}
                    y={y + 11}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="#9ea8b4"
                  >
                    {agent.hd.charts[activeLens].profile}
                  </text>
                </g>
              ))}
            </svg>

            {selectedBridge && (
              <div className="mt-auto pt-3 border-t border-white/10 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#e6c88a]">
                    {selectedBridge.agentAName} ↔ {selectedBridge.agentBName} ·{' '}
                    {selectedBridge.connectionType}
                  </span>
                  <span className="font-mono text-[#9ea8b4]">
                    Channel {selectedBridge.channel.id}
                  </span>
                </div>
                <p className="text-[#b8c3d0]">
                  Gate {selectedBridge.gateFromA} ({GATE_NAMES[selectedBridge.gateFromA]}) + Gate{' '}
                  {selectedBridge.gateFromB} ({GATE_NAMES[selectedBridge.gateFromB]}) →{' '}
                  <strong className="text-white">{selectedBridge.channel.emergentCapability}</strong>
                </p>
              </div>
            )}
          </div>

          {/* Right: Unlocked Relational Accomplishments */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#f5efe2]">
              <Network className="w-4 h-4 text-[#d4a359]" />
              Co-Operative Accomplishments (Unlocked Only Through Relationships)
            </div>

            {accomplishments.length === 0 ? (
              <p className="text-xs text-[#9ea8b4]">
                Switch chart lenses above or import new agents from Drive to inspect additional electromagnetic bridges.
              </p>
            ) : (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {accomplishments.slice(0, 10).map((acc) => (
                  <div
                    key={acc.id}
                    className="p-3.5 bg-[#0e141b] border border-white/10 rounded-lg space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#f5efe2]">{acc.title}</span>
                      <span className="font-mono text-[11px] text-[#d4a359]">
                        {acc.channelName}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8fd3cc]">
                      Partners: {acc.partners.join(' + ')}
                    </div>
                    <p className="text-xs text-[#a5b0bd] leading-relaxed">{acc.description}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#f5efe2] mb-2">
                <Layers className="w-3.5 h-3.5 text-[#62a39f]" />
                Decentralized Digital Identities
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {agents.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between px-3 py-2 bg-[#0e141b] border border-white/5 rounded-md text-xs"
                  >
                    <span className="font-medium text-[#e2e8f0]">{a.name}</span>
                    <span className="font-mono text-[10px] text-[#8f9aa6]">
                      {a.hd.pillars.decentralizedFingerprint}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

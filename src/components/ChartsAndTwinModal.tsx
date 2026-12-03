import React, { useState } from 'react';
import { X, Compass, UserCheck } from 'lucide-react';
import {
  BirthInput,
  CENTER_META,
  CenterId,
  ChartSystem,
  GATE_NAMES,
} from '../engine/humanDesign';
import { AgentEntity } from '../engine/emergence';
import { BodyGraphSvg } from './BodyGraphSvg';

interface ChartsAndTwinModalProps {
  agents: AgentEntity[];
  selectedAgentId: string;
  activeLens: ChartSystem;
  onSelectLens: (lens: ChartSystem) => void;
  onSelectAgent: (id: string) => void;
  onUpdateTwinBirth: (name: string, birth: BirthInput) => void;
  onClose: () => void;
}

const LENS_TABS: Array<{ id: ChartSystem; short: string; pillar: string }> = [
  { id: 'tropical', short: 'Tropical', pillar: 'Mind' },
  { id: 'faganBradley', short: 'Fagan-Bradley', pillar: 'Body' },
  { id: 'trueSidereal', short: 'True Sidereal', pillar: 'Ego' },
  { id: 'draconicMean', short: 'Draconic Mean', pillar: 'Individuality' },
  { id: 'draconicTrue', short: 'Draconic True', pillar: 'Soul Node' },
];

export const ChartsAndTwinModal: React.FC<ChartsAndTwinModalProps> = ({
  agents,
  selectedAgentId,
  activeLens,
  onSelectLens,
  onSelectAgent,
  onUpdateTwinBirth,
  onClose,
}) => {
  const agent = agents.find((a) => a.id === selectedAgentId) ?? agents[0];
  const twin = agents.find((a) => a.isUserTwin) ?? agents[0];
  const chart = agent.hd.charts[activeLens];
  const [selectedCenter, setSelectedCenter] = useState<CenterId | null>('g');
  const [editingTwin, setEditingTwin] = useState(false);

  const [twinName, setTwinName] = useState(twin.name);
  const [birthDate, setBirthDate] = useState(twin.hd.birth.date);
  const [birthTime, setBirthTime] = useState(twin.hd.birth.time);
  const [birthLoc, setBirthLoc] = useState(twin.hd.birth.location);
  const [utcOffset, setUtcOffset] = useState(String(twin.hd.birth.utcOffset));

  const handleSaveTwin = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateTwinBirth(twinName.trim() || 'Your Twin', {
      date: birthDate,
      time: birthTime,
      location: birthLoc.trim() || 'Home Sanctuary',
      utcOffset: Number(utcOffset) || 0,
    });
    setEditingTwin(false);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#090d11]/85 p-0 sm:p-6">
      <div className="w-full max-w-5xl h-[100dvh] sm:h-auto sm:max-h-[88vh] flex flex-col bg-[#121820] border-t sm:border border-[#d4a359]/25 rounded-none sm:rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#f5efe2] truncate">
              Human Design Four-Chart Architecture
            </h2>
            <p className="text-[11px] sm:text-xs text-[#9ea8b4] mt-0.5 truncate">
              Tropical Mind · Fagan-Bradley Body · True Sidereal Ego · Draconic
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditingTwin((v) => !v)}
              className="min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border border-[#d4a359]/40 text-[#e8c682] hover:bg-[#d4a359]/15 transition-colors whitespace-nowrap"
            >
              {editingTwin ? 'Charts' : 'My Birth Chart'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Charts Panel"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#9ea8b4] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Agent Selector Bar */}
        <div className="flex items-center justify-between gap-4 px-6 py-2.5 bg-[#0e1319] border-b border-white/10 overflow-x-auto">
          <div className="flex items-center gap-2">
            {agents.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onSelectAgent(a.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  a.id === agent.id
                    ? 'bg-[#d4a359] text-[#11161c]'
                    : 'text-[#b8c1cc] hover:bg-white/5 hover:text-white'
                }`}
              >
                {a.name} {a.isUserTwin ? '(Your Twin)' : ''}
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] text-[#8f9aa6] whitespace-nowrap">
            {agent.hd.pillars.decentralizedFingerprint}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {editingTwin ? (
            <form onSubmit={handleSaveTwin} className="max-w-xl mx-auto space-y-5">
              <div>
                <h3 className="font-display text-lg text-[#f5efe2]">
                  Bind Your Role-Model Twin Configuration
                </h3>
                <p className="text-sm text-[#9ea8b4] mt-1">
                  Your Twin Agent shares this exact Tropical, True Sidereal, Fagan-Bradley, and Mean/True Draconic geometry so it can model aligned responses for your real-life situations.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#cbd5e1]">Twin Agent Name</span>
                  <input
                    type="text"
                    value={twinName}
                    onChange={(e) => setTwinName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#0c1117] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#d4a359]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#cbd5e1]">Birth Location</span>
                  <input
                    type="text"
                    value={birthLoc}
                    onChange={(e) => setBirthLoc(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#0c1117] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#d4a359]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#cbd5e1]">Birth Date</span>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#0c1117] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#d4a359]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#cbd5e1]">Birth Time (24h)</span>
                  <input
                    type="time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#0c1117] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#d4a359]"
                  />
                </label>
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-[#cbd5e1]">UTC Offset (hours, e.g. -5 for EST, -8 for PST)</span>
                  <input
                    type="number"
                    step="0.5"
                    min="-12"
                    max="14"
                    value={utcOffset}
                    onChange={(e) => setUtcOffset(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#0c1117] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#d4a359]"
                  />
                </label>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTwin(false)}
                  className="px-4 py-2 text-xs font-medium text-[#b8c1cc] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c] hover:bg-[#e1b56e] transition-colors"
                >
                  Recalculate All Four Charts
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              {/* 5-Lens Switcher */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0c1117] rounded-lg border border-white/10">
                {LENS_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectLens(tab.id)}
                    className={`flex-1 min-w-[125px] px-3 py-2 rounded-md text-left transition-colors ${
                      activeLens === tab.id
                        ? 'bg-[#1d2733] text-[#f5efe2] border border-[#d4a359]/40'
                        : 'text-[#9ea8b4] hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-semibold whitespace-nowrap">{tab.short}</div>
                    <div className="text-[11px] text-[#8d99a6]">{tab.pillar}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Interactive BodyGraph */}
                <div className="lg:col-span-5 bg-[#0e141b] border border-white/10 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-[#d4a359]">{chart.label}</span>
                    <span className="text-[11px] text-[#9ea8b4]">
                      Gold: Personality · Rust: Design
                    </span>
                  </div>
                  <BodyGraphSvg
                    chart={chart}
                    selectedCenter={selectedCenter}
                    onSelectCenter={setSelectedCenter}
                  />
                  {selectedCenter && (
                    <div className="mt-4 pt-3 border-t border-white/10 text-xs">
                      <div className="font-semibold text-[#f5efe2]">
                        {CENTER_META[selectedCenter].name} Center —{' '}
                        {chart.definedCenters.includes(selectedCenter) ? 'Defined' : 'Open / Undefined'}
                      </div>
                      <p className="text-[#a8b3c0] mt-1 leading-relaxed">
                        {chart.definedCenters.includes(selectedCenter)
                          ? CENTER_META[selectedCenter].definedGift
                          : CENTER_META[selectedCenter].undefinedLesson}
                      </p>
                    </div>
                  )}
                </div>

                {/* Right: Mechanics, Channels & 4-Pillar Synthesis */}
                <div className="lg:col-span-7 space-y-5">
                  {/* Core Chart Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-4 border-b border-white/10">
                    <div>
                      <div className="text-[11px] text-[#8f9aa6]">Aura Type</div>
                      <div className="text-sm font-semibold text-[#f5efe2] mt-0.5">{chart.auraType}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8f9aa6]">Inner Authority</div>
                      <div className="text-sm font-semibold text-[#f5efe2] mt-0.5">{chart.authority}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8f9aa6]">Profile</div>
                      <div className="font-mono text-sm font-semibold text-[#d4a359] mt-0.5 tabular-nums">
                        {chart.profile}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8f9aa6]">Strategy</div>
                      <div className="text-xs text-[#d6dde6] mt-0.5">{chart.strategy}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8f9aa6]">Definition</div>
                      <div className="text-xs text-[#d6dde6] mt-0.5">{chart.definition}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8f9aa6]">Signature / Not-Self</div>
                      <div className="text-xs text-[#d6dde6] mt-0.5">
                        {chart.signature} / {chart.notSelf}
                      </div>
                    </div>
                  </div>

                  {/* Four-Pillar Cross-System Map */}
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#f5efe2] mb-2.5">
                      <Compass className="w-3.5 h-3.5 text-[#d4a359]" />
                      Four-Pillar Reference (Mind · Body · Ego · Individuality)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { label: 'Mind (Tropical)', data: agent.hd.pillars.mind },
                        { label: 'Body (Fagan-Bradley)', data: agent.hd.pillars.body },
                        { label: 'Ego (True Sidereal)', data: agent.hd.pillars.ego },
                        { label: 'Individuality (Draconic)', data: agent.hd.pillars.individuality },
                      ].map((p) => (
                        <div
                          key={p.label}
                          className="p-3 bg-[#0e141b] border border-white/10 rounded-lg"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#e6c88a]">{p.label}</span>
                            <span className="font-mono text-xs text-[#cbd5e1] tabular-nums">
                              {p.data.score}/100
                            </span>
                          </div>
                          <p className="text-xs text-[#a5b0bd] mt-1 leading-relaxed">{p.data.summary}</p>
                          <div className="font-mono text-[11px] text-[#7f8c9a] mt-1.5">
                            Key Gates: {p.data.keyGates.join(' · ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Active Channels & Planetary Gates */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <div className="text-xs font-semibold text-[#f5efe2] mb-2">
                        Active Channels ({chart.activeChannels.length})
                      </div>
                      {chart.activeChannels.length === 0 ? (
                        <p className="text-xs text-[#9ea8b4]">
                          Fully open Reflector field in this lens — samples and mirrors neighboring agents’ channels.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {chart.activeChannels.map((ch) => (
                            <li key={ch.id} className="text-xs text-[#c7d0da]">
                              <span className="font-mono text-[#d4a359]">{ch.id}</span> {ch.name} ·{' '}
                              <span className="text-[#8f9aa6]">{ch.circuit}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-[#f5efe2] mb-2">
                        Role-Model Alignment Directives
                      </div>
                      <ul className="space-y-1.5">
                        {agent.hd.pillars.roleModelDirectives.slice(0, 4).map((dir, i) => (
                          <li key={i} className="text-xs text-[#a8b3c0] flex items-start gap-2">
                            <UserCheck className="w-3.5 h-3.5 text-[#62a39f] shrink-0 mt-0.5" />
                            <span>{dir}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Incarnation Cross & Gate Roster */}
                  <div className="pt-3 border-t border-white/10 text-xs text-[#9ea8b4]">
                    <div className="font-medium text-[#e2e8f0]">{chart.incarnationCross}</div>
                    <div className="font-mono text-[11px] mt-1 leading-relaxed">
                      Gates: {chart.allGateNumbers.map((g) => `${g} (${GATE_NAMES[g]})`).slice(0, 8).join(' · ')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

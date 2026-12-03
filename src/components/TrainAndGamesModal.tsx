import React, { useMemo, useState } from 'react';
import { X, Sparkles, CheckCircle2, AlertCircle, Brain, Gamepad2, BarChart3 } from 'lucide-react';
import {
  AgentEntity,
  ElectromagneticBridge,
  QualitativeMetrics,
  TrainingMemoryEntry,
  generateAdaptiveChallenges,
} from '../engine/emergence';
import { soundEngine } from '../engine/sound';

interface TrainAndGamesModalProps {
  twin: AgentEntity;
  agents: AgentEntity[];
  bridges: ElectromagneticBridge[];
  metrics: QualitativeMetrics;
  gameStats: { attempts: number; aligned: number; streak: number };
  onRecordGameResult: (isAligned: boolean) => void;
  onAddTrainingMemory: (entry: TrainingMemoryEntry, newThought: string) => void;
  onClose: () => void;
}

interface CoachApiResult {
  agentReconfiguration: string;
  somaticCue: string;
  mindReframe: string;
  egoAlignment: string;
  individualityInsight: string;
  possibilitiesToCorrect: string[];
  memoryDistillation: string;
}

interface PatternApiResult {
  synthesisHeadline: string;
  underlyingPatterns: Array<{
    patternName: string;
    pillar: string;
    observation: string;
    improvement: string;
  }>;
  nextTrainingFocus: string;
}

export const TrainAndGamesModal: React.FC<TrainAndGamesModalProps> = ({
  twin,
  agents,
  bridges,
  metrics,
  gameStats,
  onRecordGameResult,
  onAddTrainingMemory,
  onClose,
}) => {
  const [tab, setTab] = useState<'train' | 'games' | 'patterns'>('train');

  // Train & Situation Mirror state
  const [situation, setSituation] = useState('');
  const [userLesson, setUserLesson] = useState('');
  const [coaching, setCoaching] = useState<CoachApiResult | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  // Adaptive Micro-Games state
  const [difficulty, setDifficulty] = useState(1);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);

  // Qualitative Patterns AI state
  const [patternReport, setPatternReport] = useState<PatternApiResult | null>(null);
  const [patternLoading, setPatternLoading] = useState(false);
  const [patternError, setPatternError] = useState<string | null>(null);

  const challenges = useMemo(
    () => generateAdaptiveChallenges(twin, agents, bridges, difficulty),
    [twin, agents, bridges, difficulty]
  );
  const activeChallenge = challenges[challengeIdx % challenges.length];

  const handleRunMirrorCoaching = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!situation.trim()) return;
    setCoachLoading(true);
    setCoachError(null);

    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          situation: situation.trim(),
          userLesson: userLesson.trim(),
          twinProfile: {
            name: twin.name,
            tropical: {
              auraType: twin.hd.charts.tropical.auraType,
              strategy: twin.hd.charts.tropical.strategy,
              authority: twin.hd.charts.tropical.authority,
              profile: twin.hd.charts.tropical.profile,
              undefinedCenters: twin.hd.charts.tropical.undefinedCenters,
            },
            faganBradley: {
              auraType: twin.hd.charts.faganBradley.auraType,
              authority: twin.hd.charts.faganBradley.authority,
              profile: twin.hd.charts.faganBradley.profile,
            },
            trueSidereal: {
              auraType: twin.hd.charts.trueSidereal.auraType,
              profile: twin.hd.charts.trueSidereal.profile,
            },
            draconicTrue: {
              auraType: twin.hd.charts.draconicTrue.auraType,
              profile: twin.hd.charts.draconicTrue.profile,
            },
            draconicMean: {
              auraType: twin.hd.charts.draconicMean.auraType,
              profile: twin.hd.charts.draconicMean.profile,
            },
          },
          recentMemories: twin.trainingMemory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach coaching engine.');
      }
      const typed = data as CoachApiResult;
      setCoaching(typed);
      soundEngine.playAlignedSuccess();

      onAddTrainingMemory(
        {
          id: `mem-${Date.now()}`,
          timestamp: Date.now(),
          situation: situation.trim(),
          userLesson: userLesson.trim() || typed.memoryDistillation,
          reconfiguration: typed.agentReconfiguration,
          impactMetric: 'Authority',
        },
        typed.agentReconfiguration.slice(0, 95)
      );
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setCoachLoading(false);
    }
  };

  const handlePickGameOption = (optId: string, isAligned: boolean) => {
    if (pickedOptionId) return;
    setPickedOptionId(optId);
    onRecordGameResult(isAligned);
    if (isAligned) {
      soundEngine.playAlignedSuccess();
    } else {
      soundEngine.playFrictionCue();
    }
  };

  const handleNextChallenge = () => {
    setPickedOptionId(null);
    if (challengeIdx + 1 >= challenges.length) {
      setDifficulty((d) => d + 1);
      setChallengeIdx(0);
    } else {
      setChallengeIdx((i) => i + 1);
    }
  };

  const handleAnalyzePatterns = async () => {
    setPatternLoading(true);
    setPatternError(null);
    try {
      const res = await fetch('/api/ai/patterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metrics,
          twinProfile: twin.hd.pillars,
          memories: twin.trainingMemory,
          gameStats,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pattern analysis failed.');
      setPatternReport(data as PatternApiResult);
      soundEngine.playBridgeHarmonic();
    } catch (err) {
      setPatternError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setPatternLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#090d11]/85 p-0 sm:p-6">
      <div className="w-full max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[88vh] flex flex-col bg-[#121820] border-t sm:border border-[#d4a359]/25 rounded-none sm:rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#f5efe2] truncate">
              Role-Model Twin Training &amp; Modules
            </h2>
            <p className="text-[11px] sm:text-xs text-[#9ea8b4] mt-0.5 truncate">
              Train {twin.name} · Adaptive Games · Qualitative Patterns
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Training Modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#9ea8b4] hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2 bg-[#0e1319] border-b border-white/10 overflow-x-auto no-scrollbar">
          {[
            { id: 'train' as const, label: 'Train Twin & Mirror Situation', icon: Brain },
            { id: 'games' as const, label: 'Adaptive Training Games', icon: Gamepad2 },
            { id: 'patterns' as const, label: 'Qualitative Patterns', icon: BarChart3 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-[#d4a359] text-[#11161c]'
                    : 'text-[#aeb8c4] hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'train' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleRunMirrorCoaching} className="lg:col-span-6 space-y-4">
                <div>
                  <h3 className="font-display text-base text-[#f5efe2]">
                    Situation Mirror &amp; Agent Reconfiguration
                  </h3>
                  <p className="text-xs text-[#9ea8b4] mt-1">
                    Share what is happening with someone right now and teach {twin.name} any context you already know. Your Twin shares your exact chart and will reconfigure itself to show possibilities for correcting the situation.
                  </p>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#cbd5e1]">
                    What situation is happening right now?
                  </span>
                  <textarea
                    rows={3}
                    value={situation}
                    onChange={(e) => setSituation(e.target.value)}
                    placeholder="e.g., A collaborator keeps pushing me for an instant commitment before my emotional clarity settles, and I feel frustrated..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0c1117] border border-white/15 rounded-lg text-white placeholder:text-[#667382] focus:outline-none focus:border-[#d4a359]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#cbd5e1]">
                    Teach your Twin (what you know about your triggers or patterns)
                  </span>
                  <textarea
                    rows={2}
                    value={userLesson}
                    onChange={(e) => setUserLesson(e.target.value)}
                    placeholder="e.g., When my open Heart center feels pressured, I over-promise unless I pause and check my body first."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0c1117] border border-white/15 rounded-lg text-white placeholder:text-[#667382] focus:outline-none focus:border-[#d4a359]"
                  />
                </label>

                {coachError && (
                  <div className="p-3 text-xs text-[#fca5a5] bg-[#451a1a]/60 border border-[#f87171]/30 rounded-lg">
                    {coachError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={coachLoading || !situation.trim()}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c] hover:bg-[#e1b56e] disabled:opacity-50 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {coachLoading ? 'Reconfiguring Twin Agent...' : 'Train Twin & Calculate Possibilities'}
                </button>

                {/* Stored Twin Training Memory */}
                <div className="pt-3 border-t border-white/10">
                  <div className="text-xs font-semibold text-[#cbd5e1] mb-2">
                    Twin Knowledge Memory ({twin.trainingMemory.length} lessons)
                  </div>
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {twin.trainingMemory.map((m) => (
                      <div key={m.id} className="p-2.5 bg-[#0e141b] border border-white/10 rounded-lg text-xs">
                        <div className="font-medium text-[#e6c88a]">{m.situation}</div>
                        <div className="text-[#9ea8b4] mt-0.5">{m.userLesson}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </form>

              <div className="lg:col-span-6">
                {coaching ? (
                  <div className="space-y-4 bg-[#0e141b] border border-[#d4a359]/30 rounded-xl p-5">
                    <div>
                      <div className="text-[11px] font-medium text-[#d4a359]">
                        Twin Agent Live Reconfiguration
                      </div>
                      <p className="text-sm text-[#f5efe2] mt-1 leading-relaxed">
                        {coaching.agentReconfiguration}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-[#141c26] rounded-lg border border-white/5">
                        <div className="font-semibold text-[#e6c88a]">Tropical Mind</div>
                        <p className="text-[#b6c0cc] mt-1">{coaching.mindReframe}</p>
                      </div>
                      <div className="p-3 bg-[#141c26] rounded-lg border border-white/5">
                        <div className="font-semibold text-[#e6c88a]">Fagan-Bradley Body</div>
                        <p className="text-[#b6c0cc] mt-1">{coaching.somaticCue}</p>
                      </div>
                      <div className="p-3 bg-[#141c26] rounded-lg border border-white/5">
                        <div className="font-semibold text-[#e6c88a]">True Sidereal Ego</div>
                        <p className="text-[#b6c0cc] mt-1">{coaching.egoAlignment}</p>
                      </div>
                      <div className="p-3 bg-[#141c26] rounded-lg border border-white/5">
                        <div className="font-semibold text-[#e6c88a]">Draconic Individuality</div>
                        <p className="text-[#b6c0cc] mt-1">{coaching.individualityInsight}</p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10">
                      <div className="text-xs font-semibold text-[#f5efe2] mb-2">
                        Possibilities to Correct the Situation
                      </div>
                      <ol className="space-y-2 text-xs text-[#cbd5e1] list-decimal list-inside">
                        {coaching.possibilitiesToCorrect.map((p, i) => (
                          <li key={i} className="leading-relaxed">
                            {p}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col justify-center items-center text-center p-8 bg-[#0e141b] border border-white/10 rounded-xl">
                    <Brain className="w-8 h-8 text-[#d4a359] mb-3" />
                    <div className="font-display text-base text-[#f5efe2]">
                      Your Twin Mirrors Your Exact Four-Chart Blueprint
                    </div>
                    <p className="text-xs text-[#9ea8b4] mt-2 max-w-sm leading-relaxed">
                      Enter a real relational situation on the left. {twin.name} will demonstrate how to shift across Tropical Mind, Fagan-Bradley Body, True Sidereal Ego, and Draconic Individuality — and remember what you teach it.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'games' && activeChallenge && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="flex items-center justify-between text-xs text-[#9ea8b4] pb-3 border-b border-white/10">
                <span>
                  Module:{' '}
                  <strong className="text-[#f5efe2]">
                    {activeChallenge.module === 'strategy_pulse'
                      ? 'Strategy & Response Pulse'
                      : activeChallenge.module === 'bridge_builder'
                      ? 'Electromagnetic Bridge Builder'
                      : 'Deconditioning Mirror Drill'}
                  </strong>
                </span>
                <span className="font-mono tabular-nums">
                  Level {difficulty} · Streak {gameStats.streak} · Accuracy{' '}
                  {gameStats.attempts > 0
                    ? Math.round((gameStats.aligned / gameStats.attempts) * 100)
                    : 100}
                  %
                </span>
              </div>

              <div className="p-5 bg-[#0e141b] border border-white/10 rounded-xl space-y-4">
                <p className="text-base text-[#f5efe2] leading-relaxed font-medium">
                  {activeChallenge.prompt}
                </p>
                <p className="text-xs text-[#d4a359]">{activeChallenge.contextHint}</p>

                <div className="space-y-2.5 pt-2">
                  {activeChallenge.options.map((opt) => {
                    const isPicked = pickedOptionId === opt.id;
                    const reveal = pickedOptionId !== null;
                    let borderClass = 'border-white/12 hover:border-[#d4a359]/60 bg-[#141b24]';
                    if (reveal && opt.isAligned) {
                      borderClass = 'border-[#62a39f] bg-[#163033]';
                    } else if (isPicked && !opt.isAligned) {
                      borderClass = 'border-[#c85545] bg-[#361c1c]';
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={reveal}
                        onClick={() => handlePickGameOption(opt.id, opt.isAligned)}
                        className={`w-full text-left p-3.5 rounded-lg border transition-colors ${borderClass}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-sm text-[#eef2f6]">{opt.label}</span>
                          {reveal && opt.isAligned && (
                            <CheckCircle2 className="w-4 h-4 text-[#62a39f] shrink-0 mt-0.5" />
                          )}
                          {reveal && isPicked && !opt.isAligned && (
                            <AlertCircle className="w-4 h-4 text-[#c85545] shrink-0 mt-0.5" />
                          )}
                        </div>
                        {reveal && (isPicked || opt.isAligned) && (
                          <p className="text-xs text-[#b8c4d0] mt-2 leading-relaxed">{opt.feedback}</p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {pickedOptionId && (
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleNextChallenge}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c] hover:bg-[#e1b56e] transition-colors"
                    >
                      Next Adaptive Scenario
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'patterns' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Strategy Fidelity', val: metrics.strategyFidelity },
                  { label: 'Authority Clarity', val: metrics.authorityCoherence },
                  { label: 'Deconditioning', val: metrics.deconditioningIndex },
                  { label: 'Relational Emergence', val: metrics.relationalEmergence },
                  { label: '4-Chart Balance', val: metrics.crossChartBalance },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="p-3.5 bg-[#0e141b] border border-white/10 rounded-lg"
                  >
                    <div className="text-[11px] text-[#9ea8b4]">{m.label}</div>
                    <div className="font-mono text-2xl font-semibold text-[#f5efe2] mt-1 tabular-nums">
                      {m.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-[#0e141b] border border-white/10 rounded-xl">
                <div>
                  <div className="text-xs text-[#d4a359] font-medium">Detected Baseline Pattern</div>
                  <div className="text-sm text-[#f5efe2] mt-0.5">{metrics.dominantPattern}</div>
                </div>
                <button
                  type="button"
                  onClick={handleAnalyzePatterns}
                  disabled={patternLoading}
                  className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c] hover:bg-[#e1b56e] disabled:opacity-50 whitespace-nowrap"
                >
                  {patternLoading ? 'Synthesizing Data Points...' : 'Run Deep Pattern Synthesis'}
                </button>
              </div>

              {patternError && (
                <div className="p-3 text-xs text-[#fca5a5] bg-[#451a1a]/60 border border-[#f87171]/30 rounded-lg">
                  {patternError}
                </div>
              )}

              {patternReport && (
                <div className="space-y-4">
                  <h3 className="font-display text-lg text-[#f5efe2]">
                    {patternReport.synthesisHeadline}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {patternReport.underlyingPatterns.map((p, i) => (
                      <div
                        key={i}
                        className="p-4 bg-[#0e141b] border border-white/10 rounded-xl space-y-2"
                      >
                        <div className="text-xs text-[#d4a359] font-medium">{p.pillar}</div>
                        <div className="text-sm font-semibold text-[#f5efe2]">{p.patternName}</div>
                        <p className="text-xs text-[#a8b3c0] leading-relaxed">{p.observation}</p>
                        <div className="pt-2 border-t border-white/10 text-xs text-[#8fd3cc]">
                          Action: {p.improvement}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-[#cbd5e1]">
                    Recommended next focus: <strong className="text-[#e6c88a]">{patternReport.nextTrainingFocus}</strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

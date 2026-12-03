import React, { useEffect, useRef, useState } from 'react';
import { X, Play, Sparkles, Globe, Square } from 'lucide-react';
import {
  AgentEntity,
  ElectromagneticBridge,
  ProbabilityBranch,
  buildDeterministicPossibilityBranches,
} from '../engine/emergence';
import { GenieMoveKey, GenieWorldHandle, startGenieWorld } from '../lib/genieClient';

interface PossibilitiesModalProps {
  twin: AgentEntity;
  agents: AgentEntity[];
  bridges: ElectromagneticBridge[];
  customSeedPrompts: string[];
  onEnactIn3D: (branch: ProbabilityBranch) => void;
  onClose: () => void;
}

const DEFAULT_SCENARIOS = [
  'Navigating an uninvited critique during a creative launch',
  'Deciding whether to partner with a split-definition collaborator',
  'Setting clean boundaries when someone rushes an emotional decision',
];

const KEY_TO_GENIE: Record<string, GenieMoveKey> = {
  KeyW: 'key_w',
  KeyA: 'key_a',
  KeyS: 'key_s',
  KeyD: 'key_d',
  ArrowUp: 'arrow_up',
  ArrowDown: 'arrow_down',
  ArrowLeft: 'arrow_left',
  ArrowRight: 'arrow_right',
};

export const PossibilitiesModal: React.FC<PossibilitiesModalProps> = ({
  twin,
  agents,
  bridges,
  customSeedPrompts,
  onEnactIn3D,
  onClose,
}) => {
  const [situation, setSituation] = useState(
    customSeedPrompts[0] || DEFAULT_SCENARIOS[0]
  );
  const [branches, setBranches] = useState<ProbabilityBranch[]>(() =>
    buildDeterministicPossibilityBranches(
      customSeedPrompts[0] || DEFAULT_SCENARIOS[0],
      twin,
      agents,
      bridges
    )
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Genie 4 Live Playable World state
  const [genieBranch, setGenieBranch] = useState<ProbabilityBranch | null>(null);
  const [genieStatus, setGenieStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [genieError, setGenieError] = useState<string | null>(null);
  const [genieSecondsLeft, setGenieSecondsLeft] = useState(120);
  const [steerInput, setSteerInput] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const genieHandleRef = useRef<GenieWorldHandle | null>(null);

  const stopGenie = async () => {
    if (genieHandleRef.current) {
      const h = genieHandleRef.current;
      genieHandleRef.current = null;
      await h.stop();
    }
    setGenieStatus('idle');
  };

  useEffect(() => {
    return () => {
      if (genieHandleRef.current) {
        void genieHandleRef.current.stop();
        genieHandleRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (genieStatus !== 'live') return;
    const timer = window.setInterval(() => {
      setGenieSecondsLeft((s) => {
        if (s <= 1) {
          void stopGenie();
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    const held = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const mapped = KEY_TO_GENIE[e.code];
      if (!mapped || !genieHandleRef.current) return;
      held.add(e.code);
      void genieHandleRef.current.sendKey('key_down', mapped);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = KEY_TO_GENIE[e.code];
      if (!mapped || !genieHandleRef.current) return;
      held.delete(e.code);
      void genieHandleRef.current.sendKey('key_up', mapped);
    };
    const onBlur = () => {
      held.forEach((code) => {
        const mapped = KEY_TO_GENIE[code];
        if (mapped && genieHandleRef.current) {
          void genieHandleRef.current.sendKey('key_up', mapped);
        }
      });
      held.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [genieStatus]);

  const handleCalculatePossibilities = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!situation.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/possibilities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          situation: situation.trim(),
          twinSummary: {
            name: twin.name,
            tropical: twin.hd.charts.tropical.auraType,
            strategy: twin.hd.charts.tropical.strategy,
            authority: twin.hd.charts.tropical.authority,
            faganBradley: twin.hd.charts.faganBradley.auraType,
            draconicTrue: twin.hd.charts.draconicTrue.profile,
          },
          neighborSummaries: agents
            .filter((a) => !a.isUserTwin)
            .map((a) => ({
              name: a.name,
              archetype: a.archetype,
              auraType: a.hd.charts.tropical.auraType,
            })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not calculate possibilities.');
      if (Array.isArray(data.branches) && data.branches.length > 0) {
        setBranches(data.branches as ProbabilityBranch[]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to calculate probabilities.');
      // Still allow deterministic Human Design calculation preview so the stage stays usable
      setBranches(buildDeterministicPossibilityBranches(situation.trim(), twin, agents, bridges));
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchGenieWorld = async (branch: ProbabilityBranch) => {
    await stopGenie();
    setGenieBranch(branch);
    setGenieError(null);
    setGenieStatus('connecting');
    setGenieSecondsLeft(120);

    try {
      const res = await fetch('/api/genie/session', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not initialize Genie 4 live world.');
      }
      if (!videoRef.current) {
        throw new Error('Video surface not ready.');
      }

      const handle = await startGenieWorld(
        videoRef.current,
        data.interactionId,
        data.authToken,
        branch.genieWorldPrompt,
        (msg) => {
          setGenieError(msg);
          setGenieStatus('error');
        },
        () => {
          setGenieStatus('idle');
        }
      );
      genieHandleRef.current = handle;
      setGenieStatus('live');
    } catch (err) {
      setGenieError(err instanceof Error ? err.message : 'Genie 4 live session unavailable.');
      setGenieStatus('error');
    }
  };

  const handleSteerGenie = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!steerInput.trim() || !genieHandleRef.current) return;
    const text = steerInput.trim();
    setSteerInput('');
    await genieHandleRef.current.steerWorld(text);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#090d11]/85 p-0 sm:p-6">
      <div className="w-full max-w-5xl h-[100dvh] sm:h-auto sm:max-h-[88vh] flex flex-col bg-[#121820] border-t sm:border border-[#d4a359]/25 rounded-none sm:rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#f5efe2] truncate">
              Possibilities Engine
            </h2>
            <p className="text-[11px] sm:text-xs text-[#9ea8b4] mt-0.5 truncate">
              Model probable timelines and watch agents act them out in 3D
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await stopGenie();
              onClose();
            }}
            aria-label="Close Possibilities Engine"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#9ea8b4] hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Scenario Input */}
          <form onSubmit={handleCalculatePossibilities} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={situation}
                onChange={(e) => setSituation(e.target.value)}
                placeholder="Describe an upcoming conversation, decision, or turning point..."
                className="flex-1 px-4 py-2.5 text-sm bg-[#0c1117] border border-white/15 rounded-lg text-white placeholder:text-[#667382] focus:outline-none focus:border-[#d4a359]"
              />
              <button
                type="submit"
                disabled={loading || !situation.trim()}
                className="flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c] hover:bg-[#e1b56e] disabled:opacity-50 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {loading ? 'Modeling Branches...' : 'Calculate Probabilities'}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8f9aa6]">
              <span>Presets:</span>
              {[...customSeedPrompts.slice(0, 2), ...DEFAULT_SCENARIOS].slice(0, 3).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSituation(preset)}
                  className="text-left text-[#c4ced8] hover:text-[#e6c88a] underline decoration-white/20 underline-offset-4 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </form>

          {error && (
            <div className="p-3 text-xs text-[#fde68a] bg-[#453110]/60 border border-[#d4a359]/30 rounded-lg">
              AI route notice: {error} Showing deterministic Human Design probability branches below.
            </div>
          )}

          {/* 3 Probability Branches */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {branches.map((branch) => (
              <div
                key={branch.id}
                className="flex flex-col justify-between p-5 bg-[#0e141b] border border-white/10 rounded-xl space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-[#d4a359]">
                      {branch.alignmentTag}
                    </span>
                    <span className="font-mono text-lg font-semibold text-[#f5efe2] tabular-nums">
                      {Math.round(branch.probability)}%
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#f5efe2]">
                    {branch.title}
                  </h3>
                  <p className="text-xs text-[#a8b3c0] leading-relaxed">{branch.summary}</p>

                  {/* Choreography preview */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    {branch.agentChoreography.map((step) => (
                      <div key={step.step} className="text-[11px] text-[#cbd5e1]">
                        <span className="font-mono text-[#d4a359]">{step.step}.</span>{' '}
                        <strong className="text-white">{step.actorName}</strong>: “{step.dialogue}”
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={async () => {
                      await stopGenie();
                      onEnactIn3D(branch);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c] hover:bg-[#e1b56e] transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Act Out in 3D Courtyard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLaunchGenieWorld(branch)}
                    className="w-full flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-white/15 text-[#cbd5e1] hover:border-[#d4a359]/60 hover:text-white transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Step Inside Live Genie 4 World
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Genie 4 Live Playable World Viewport (shown when activated) */}
          {genieBranch && (
            <div className="p-4 bg-[#0b1016] border border-[#d4a359]/30 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#f5efe2]">
                    Genie 4 Live Playable World — {genieBranch.title}
                  </div>
                  <div className="text-[11px] text-[#9ea8b4]">
                    WASD Move · Arrow Keys Look · Type below to steer environment ·{' '}
                    <span className="font-mono tabular-nums">{genieSecondsLeft}s</span> remaining
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void stopGenie()}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#3b1c1c] text-[#fca5a5] hover:bg-[#522424]"
                >
                  <Square className="w-3 h-3" />
                  Stop Session
                </button>
              </div>

              <div className="relative aspect-video w-full bg-[#070a0e] rounded-lg overflow-hidden border border-white/10">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
                {genieStatus === 'connecting' && (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-[#e6c88a] bg-[#090d12]/80">
                    Connecting WebRTC stream to Genie 4 live world...
                  </div>
                )}
                {genieStatus === 'error' && genieError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-[#090d12]/90">
                    <p className="text-sm font-medium text-[#f5efe2] max-w-md">{genieError}</p>
                    <button
                      type="button"
                      onClick={() => onEnactIn3D(genieBranch)}
                      className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c]"
                    >
                      Watch in 3D Courtyard Instead
                    </button>
                  </div>
                )}
              </div>

              {genieStatus === 'live' && (
                <form onSubmit={handleSteerGenie} className="flex gap-2">
                  <input
                    type="text"
                    value={steerInput}
                    onChange={(e) => setSteerInput(e.target.value)}
                    placeholder="Steer live world (e.g., step closer to the sunlit stone pavilion)..."
                    className="flex-1 px-3 py-2 text-xs bg-[#121820] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#d4a359]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c]"
                  >
                    Steer
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

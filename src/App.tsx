import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Compass,
  Brain,
  Sparkles,
  Network,
  FolderOpen,
  Eye,
  X,
} from 'lucide-react';
import { BirthInput, ChartSystem } from './engine/humanDesign';
import {
  AgentEntity,
  ProbabilityBranch,
  TrainingMemoryEntry,
  calculateQualitativeMetrics,
  createAgent,
  createInitialAgents,
  deriveEmergentAccomplishments,
  detectElectromagneticBridges,
} from './engine/emergence';
import { soundEngine } from './engine/sound';
import {
  BIOMES,
  BiomeConfig,
  CameraPreset,
  HarmonicWorldScene,
  ProjectedAgentOverlay,
} from './three/worldScene';
import { ChartsAndTwinModal } from './components/ChartsAndTwinModal';
import { TrainAndGamesModal } from './components/TrainAndGamesModal';
import { PossibilitiesModal } from './components/PossibilitiesModal';
import { IdentityWebModal } from './components/IdentityWebModal';
import { AssembledLibraryBlueprint, DriveLibraryModal } from './components/DriveLibraryModal';

type ActiveModal = 'none' | 'charts' | 'train' | 'possibilities' | 'web' | 'drive';

const DEFAULT_USER_BIRTH: BirthInput = {
  date: '1994-07-18',
  time: '10:42',
  location: 'Los Angeles',
  utcOffset: -7,
};

import NativeSwarmView from './components/NativeSwarmView';

export default function App() {
  const [native,setNative]=useState(false);
  return native ? <NativeSwarmView onBack={()=>setNative(false)}/> : <LegacyApp onNative={()=>setNative(true)}/>;
}

function LegacyApp({onNative}:{onNative:()=>void}) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HarmonicWorldScene | null>(null);

  const [started, setStarted] = useState(false);
  const [worldSeed, setWorldSeed] = useState(1042);
  const [biome, setBiome] = useState<BiomeConfig>(BIOMES[0]);
  const [activeLens, setActiveLens] = useState<ChartSystem>('tropical');
  const [agents, setAgents] = useState<AgentEntity[]>(() =>
    createInitialAgents(DEFAULT_USER_BIRTH, 'Your Twin')
  );
  const [selectedAgentId, setSelectedAgentId] = useState<string>('twin-user');
  const [paused, setPaused] = useState(false);
  const [timeScale, setTimeScale] = useState(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [overlays, setOverlays] = useState<ProjectedAgentOverlay[]>([]);
  const [customScenarioSeeds, setCustomScenarioSeeds] = useState<string[]>([]);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  // Adaptive game performance tracking
  const [gameStats, setGameStats] = useState({ attempts: 0, aligned: 0, streak: 0 });

  // Active Possibilities Engine 3D act-out state
  const [activeBranch, setActiveBranch] = useState<ProbabilityBranch | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  const twin = useMemo(
    () => agents.find((a) => a.isUserTwin) ?? agents[0],
    [agents]
  );
  const selectedAgent = useMemo(
    () => agents.find((a) => a.id === selectedAgentId) ?? twin,
    [agents, selectedAgentId, twin]
  );
  const bridges = useMemo(
    () => detectElectromagneticBridges(agents, activeLens),
    [agents, activeLens]
  );
  const accomplishments = useMemo(
    () => deriveEmergentAccomplishments(bridges),
    [bridges]
  );
  const qualitativeMetrics = useMemo(
    () => calculateQualitativeMetrics(twin, bridges, gameStats),
    [twin, bridges, gameStats]
  );

  const showNotice = useCallback((msg: string) => {
    setToastNotice(msg);
    window.setTimeout(() => {
      setToastNotice((cur) => (cur === msg ? null : cur));
    }, 4200);
  }, []);

  // Mount Three.js world ONCE inside isolated ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const world = new HarmonicWorldScene(mount, {
      onSelectAgent: (id) => {
        setSelectedAgentId(id);
        soundEngine.playSelect();
      },
      onOverlaysUpdate: (items) => {
        setOverlays(items);
      },
      onBridgePulse: () => {
        soundEngine.playBridgeHarmonic();
      },
      onScenarioStepChange: (stepIdx) => {
        setActiveStepIdx(stepIdx);
      },
    });
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  // Sync agents & electromagnetic bridges to 3D scene
  useEffect(() => {
    worldRef.current?.syncAgents(agents, bridges);
  }, [agents, bridges]);

  useEffect(() => {
    worldRef.current?.setSelectedAgent(selectedAgentId);
  }, [selectedAgentId]);

  useEffect(() => {
    worldRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    worldRef.current?.setTimeScale(timeScale);
  }, [timeScale]);

  // Global keyboard shortcuts (Enter to start, Space to pause, H to hide dock, Esc to close modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (!started && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        setStarted(true);
        soundEngine.playBridgeHarmonic();
        return;
      }

      if (e.code === 'Escape') {
        if (activeModal !== 'none') {
          setActiveModal('none');
        } else if (activeBranch) {
          worldRef.current?.stopPossibilityActOut();
          setActiveBranch(null);
        }
        return;
      }

      if (!started || activeModal !== 'none') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.code === 'KeyH') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, activeModal, activeBranch]);

  const handleRegenerateWorld = () => {
    const nextSeed = ((worldSeed * 1664525 + 1013904223) % 9000) + 1000;
    setWorldSeed(nextSeed);
    const nextBiome = worldRef.current?.buildProceduralWorld(nextSeed);
    if (nextBiome) {
      setBiome(nextBiome);
      soundEngine.playBridgeHarmonic();
      showNotice(`Generated ${nextBiome.name} (Seed ${nextSeed})`);
    }
  };

  const handleCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    worldRef.current?.setCameraPreset(preset);
    soundEngine.playSelect();
  };

  const handleUpdateTwinBirth = (name: string, birth: BirthInput) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (!a.isUserTwin) return a;
        const rebuilt = createAgent(a.id, name, a.archetype, birth, true, a.position);
        rebuilt.trainingMemory = a.trainingMemory;
        return rebuilt;
      })
    );
    soundEngine.playAlignedSuccess();
    showNotice(`Updated ${name} across Tropical, Sidereal, Fagan-Bradley, and Draconic charts.`);
  };

  const handleAddTrainingMemory = (entry: TrainingMemoryEntry, newThought: string) => {
    setAgents((prev) =>
      prev.map((a) =>
        a.isUserTwin
          ? {
              ...a,
              state: 'Coaching',
              currentThought: newThought,
              needs: {
                ...a.needs,
                clarity: Math.min(99, a.needs.clarity + 6),
                resonance: Math.min(99, a.needs.resonance + 5),
              },
              trainingMemory: [entry, ...a.trainingMemory],
            }
          : a
      )
    );
  };

  const handleRecordGameResult = (isAligned: boolean) => {
    setGameStats((prev) => ({
      attempts: prev.attempts + 1,
      aligned: prev.aligned + (isAligned ? 1 : 0),
      streak: isAligned ? prev.streak + 1 : 0,
    }));
    setAgents((prev) =>
      prev.map((a) =>
        a.isUserTwin
          ? {
              ...a,
              needs: {
                ...a.needs,
                satisfaction: Math.max(25, Math.min(99, a.needs.satisfaction + (isAligned ? 5 : -3))),
                clarity: Math.max(25, Math.min(99, a.needs.clarity + (isAligned ? 4 : -2))),
              },
            }
          : a
      )
    );
  };

  const handleEnactIn3D = (branch: ProbabilityBranch) => {
    setActiveModal('none');
    setActiveBranch(branch);
    setActiveStepIdx(0);
    setPaused(false);
    worldRef.current?.startPossibilityActOut(branch);
    soundEngine.playBridgeHarmonic();
  };

  const handleStopActOut = () => {
    worldRef.current?.stopPossibilityActOut();
    setActiveBranch(null);
  };

  const handleApplyBlueprint = (bp: AssembledLibraryBlueprint) => {
    setAgents((prev) => {
      const updated = prev.map((a) => {
        if (!a.isUserTwin) return a;
        const mergedBirth: BirthInput = {
          date: bp.suggestedTwinBirth?.date || a.hd.birth.date,
          time: bp.suggestedTwinBirth?.time || a.hd.birth.time,
          location: bp.suggestedTwinBirth?.location || a.hd.birth.location,
          utcOffset:
            typeof bp.suggestedTwinBirth?.utcOffset === 'number'
              ? bp.suggestedTwinBirth.utcOffset
              : a.hd.birth.utcOffset,
        };
        const rebuilt = createAgent(a.id, a.name, a.archetype, mergedBirth, true, a.position);
        const importedMemories: TrainingMemoryEntry[] = bp.trainingLessons.map((lesson, i) => ({
          id: `lib-${Date.now()}-${i}`,
          timestamp: Date.now(),
          situation: bp.projectTitle,
          userLesson: lesson,
          reconfiguration: 'Imported & assembled from user Drive/Docs library.',
          impactMetric: 'Synergy',
        }));
        rebuilt.trainingMemory = [...importedMemories, ...a.trainingMemory];
        return rebuilt;
      });

      const additions = bp.customAgents.slice(0, 3).map((ca, idx) => {
        const angle = (idx + 1) * 2.1;
        return createAgent(
          `lib-agent-${Date.now()}-${idx}`,
          ca.name,
          ca.archetype,
          {
            date: /^\d{4}-\d{2}-\d{2}$/.test(ca.birthDate) ? ca.birthDate : '1993-04-12',
            time: /^\d{2}:\d{2}$/.test(ca.birthTime) ? ca.birthTime : '11:30',
            location: ca.location || 'Sanctuary',
            utcOffset: 0,
          },
          false,
          { x: Math.cos(angle) * 6.5, z: Math.sin(angle) * 6.5 }
        );
      });

      return [...updated.slice(0, 5), ...additions];
    });

    if (bp.scenarioSeeds.length > 0) {
      setCustomScenarioSeeds(bp.scenarioSeeds);
    }
    soundEngine.playAlignedSuccess();
    showNotice(`Assembled "${bp.projectTitle}" into the live simulation.`);
  };

  const toggleMute = () => {
    soundEngine.muted = !muted;
    setMuted(!muted);
  };

  const selectedChart = selectedAgent.hd.charts[activeLens];
  const activeStep = activeBranch?.agentChoreography[activeStepIdx] ?? null;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#0e1318] select-none">
      {/* Isolated Full-Bleed WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Projected 3D Agent Nameplates & Live Possibilities Dialogue */}
      {started && activeModal === 'none' && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {overlays.map((item) => {
            if (!item.visible) return null;
            const isSelected = item.id === selectedAgentId;
            const isSpeakingInStage =
              activeStep && activeStep.actorName.toLowerCase() === item.name.toLowerCase();

            return (
              <div
                key={item.id}
                style={{
                  transform: `translate3d(${Math.round(item.x)}px, ${Math.round(item.y)}px, 0) translate(-50%, -100%)`,
                }}
                className="absolute top-0 left-0 will-change-transform"
              >
                {isSpeakingInStage && activeStep && (
                  <div className="mb-1.5 max-w-[240px] px-3 py-1.5 rounded-lg bg-[#10161d]/95 border border-[#d4a359]/60 text-[11px] text-[#f5efe2] leading-snug shadow-lg">
                    “{activeStep.dialogue}”
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAgentId(item.id);
                    soundEngine.playSelect();
                  }}
                  className={`pointer-events-auto px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shadow-md ${
                    isSelected
                      ? 'bg-[#d4a359] text-[#11161c]'
                      : item.isUserTwin
                      ? 'bg-[#16202a]/92 text-[#f0d090] border border-[#d4a359]/45'
                      : 'bg-[#10161d]/88 text-[#e2e8f0] border border-white/12 hover:border-[#d4a359]/50'
                  }`}
                >
                  {item.name} · {item.auraType.replace('Manifesting Generator', 'MG')}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Atmospheric Full-Viewport Title Screen */}
      {!started && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between overflow-y-auto p-6 sm:p-10 md:p-14 bg-gradient-to-t from-[#0b1016]/92 via-[#0b1016]/55 to-[#0b1016]/35">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#cbd5e1]">
            <span className="font-mono tracking-wide text-[#e6c88a]">
              Tropical · True Sidereal · Fagan-Bradley · Draconic
            </span>
            <span className="font-mono text-[#a8b4c2]">
              {biome.name} · Seed {worldSeed}
            </span>
          </div>

          <div className="max-w-2xl space-y-5 sm:space-y-6 my-auto py-6">
            {/* Bespoke SVG BodyGraph & Mandala Lockup */}
            <div className="flex items-center gap-3.5 sm:gap-4">
              <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-12 sm:h-12 shrink-0" aria-hidden="true">
                <circle cx="32" cy="32" r="29" fill="none" stroke="#d4a359" strokeWidth="1.5" strokeOpacity="0.65" />
                <polygon points="32,8 50,32 32,56 14,32" fill="none" stroke="#f5efe2" strokeWidth="1.5" />
                <polygon points="32,17 42,32 32,47 22,32" fill="#d4a359" fillOpacity="0.22" stroke="#d4a359" strokeWidth="1.4" />
                <circle cx="32" cy="32" r="3.5" fill="#d4a359" />
              </svg>
              <div>
                <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#f7f2e7] text-balance">
                  Harmonic Commons
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base md:text-lg text-[#d4dce5] leading-relaxed max-w-xl">
              A procedural 3D community of autonomous Human Design agents. Bind your four-chart Role-Model Twin, unlock co-operative abilities through electromagnetic relationships, train through adaptive modules, and watch probable futures act out live.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <button type="button" onClick={onNative} className="min-h-[46px] px-5 py-3 text-sm font-medium rounded-lg bg-[#39264e] border border-white/15">Native swarm form studio</button>
              <button
                type="button"
                onClick={() => {
                  setStarted(true);
                  soundEngine.playBridgeHarmonic();
                }}
                className="min-h-[46px] px-6 py-3 text-sm font-semibold rounded-lg bg-[#d4a359] text-[#10161c] hover:bg-[#e2b66e] transition-colors shadow-lg"
              >
                Enter Commons
              </button>
              <button
                type="button"
                onClick={() => {
                  setStarted(true);
                  setActiveModal('charts');
                }}
                className="min-h-[46px] px-5 py-3 text-sm font-medium rounded-lg bg-[#141c24]/95 border border-white/15 text-[#eef2f6] hover:border-[#d4a359]/60 transition-colors"
              >
                Configure My Twin
              </button>
              <button
                type="button"
                onClick={() => {
                  setStarted(true);
                  setActiveModal('drive');
                }}
                className="min-h-[46px] px-5 py-3 text-sm font-medium rounded-lg bg-[#141c24]/95 border border-white/15 text-[#eef2f6] hover:border-[#d4a359]/60 transition-colors"
              >
                Assemble Drive Library
              </button>
            </div>
          </div>

          <div className="text-[11px] sm:text-xs text-[#9ea8b4] font-mono pb-safe">
            <span className="md:hidden">1-Finger Orbit · Pinch Zoom · Tap Agent Inspect</span>
            <span className="hidden md:inline">
              Drag Orbit · Scroll Zoom · WASD Pan · Click Agent Inspect · Space Pause · H Hide HUD
            </span>
          </div>
        </div>
      )}

      {/* Minimal Top World Bar (Compact on phones with thumb-accessible quick icons) */}
      {started && (
        <div className="pointer-events-none absolute top-3 sm:top-4 left-3 sm:left-5 right-3 sm:right-5 z-20 flex items-start justify-between gap-2 sm:gap-4">
          <div className="pointer-events-auto px-3 sm:px-3.5 py-2 rounded-lg bg-[#10161d]/92 border border-white/10 min-w-0">
            <div className="font-display text-sm font-semibold text-[#f5efe2] truncate">
              Harmonic Commons
            </div>
            <div className="text-[11px] text-[#9ea8b4] mt-0.5 tabular-nums truncate">
              <span className="sm:hidden">
                {selectedAgent.name} · {selectedChart.auraType.replace('Manifesting Generator', 'MG')}
              </span>
              <span className="hidden sm:inline">
                {biome.name} · Seed {worldSeed} ·{' '}
                {bridges.filter((b) => b.connectionType === 'Electromagnetic').length} Electromagnetic Bridges
              </span>
            </div>
          </div>

          {/* Mobile compact simulation controls (keep top bar slim & thumb-friendly) */}
          <div className="pointer-events-auto flex md:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume Simulation' : 'Pause Simulation'}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-lg bg-[#10161d]/92 border border-white/12 text-[#f5efe2]"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleRegenerateWorld}
              aria-label="Generate New World"
              className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-lg bg-[#10161d]/92 border border-white/12 text-[#f5efe2]"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-lg bg-[#10161d]/92 border border-white/12 text-[#f5efe2]"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {toastNotice && (
            <div className="pointer-events-auto hidden md:block px-4 py-2 rounded-lg bg-[#16222b]/95 border border-[#d4a359]/45 text-xs text-[#f5efe2] shadow-lg">
              {toastNotice}
            </div>
          )}
        </div>
      )}

      {/* Active Possibilities Engine 3D Act-Out Storyboard Ribbon */}
      {started && activeBranch && activeModal === 'none' && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 w-[min(680px,92vw)] px-4 py-3 rounded-xl bg-[#10161d]/95 border border-[#d4a359]/50 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-[#d4a359] font-medium">
                Possibilities Stage · {activeBranch.alignmentTag} ({Math.round(activeBranch.probability)}% Probability)
              </div>
              <div className="font-display text-sm font-semibold text-[#f5efe2]">
                {activeBranch.title}
              </div>
            </div>
            <button
              type="button"
              onClick={handleStopActOut}
              className="flex items-center gap-1 px-2.5 py-1 text-xs rounded-md bg-white/10 text-[#cbd5e1] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
              Exit Stage
            </button>
          </div>
          {activeStep && (
            <p className="text-xs text-[#cbd5e1] mt-2 leading-relaxed">
              <strong className="text-[#e6c88a]">{activeStep.actorName}</strong>: {activeStep.action}
            </p>
          )}
          <div className="flex items-center gap-2 mt-2.5">
            {activeBranch.agentChoreography.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                onClick={() => worldRef.current?.jumpScenarioStep(idx)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded transition-colors ${
                  idx === activeStepIdx
                    ? 'bg-[#d4a359] text-[#10161c] font-semibold'
                    : 'bg-white/5 text-[#9ea8b4] hover:text-white'
                }`}
              >
                Step {s.step} · {s.zone}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Fixed Thumb-Zone Bottom Navigation Bar (< 10% viewport height) */}
      {started && activeModal === 'none' && (
        <nav
          aria-label="Mobile workspace navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-[#10161d]/96 border-t border-[#d4a359]/25 pb-safe"
        >
          <div className="grid grid-cols-5 items-center">
            {[
              { id: 'charts' as const, label: 'Charts', icon: Compass },
              { id: 'train' as const, label: 'Train', icon: Brain },
              { id: 'possibilities' as const, label: 'Futures', icon: Sparkles, highlight: true },
              { id: 'web' as const, label: 'Web', icon: Network },
              { id: 'drive' as const, label: 'Drive', icon: FolderOpen },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModal(item.id)}
                  className={`min-h-[54px] flex flex-col items-center justify-center gap-1 py-1.5 transition-colors ${
                    item.highlight
                      ? 'text-[#e8c682]'
                      : 'text-[#b6c0cc] active:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Desktop Unified Collapsible Bottom Control Dock (Zero Side-Panel Clutter) */}
      {started && (
        <div className="hidden md:flex pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(980px,95vw)] flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="pointer-events-auto mb-1.5 flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#10161d]/92 border border-white/12 text-[11px] font-medium text-[#cbd5e1] hover:text-white transition-colors"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Show Controls (H)
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> Hide Controls (H)
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto w-full rounded-xl bg-[#10161d]/95 border border-[#d4a359]/25 shadow-2xl px-4 py-3 space-y-2.5">
              {/* Row 1: Selected Agent Readout + Primary Workspace Triggers */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-white/10">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#f5efe2] whitespace-nowrap">
                      {selectedAgent.name}
                    </span>
                    <span className="text-[#8f9aa6]">·</span>
                    <span className="text-[#e6c88a] whitespace-nowrap">
                      {selectedChart.auraType} ({selectedChart.profile})
                    </span>
                    <span className="text-[#8f9aa6] hidden sm:inline">·</span>
                    <span className="text-[#a8b4c2] truncate hidden sm:inline">
                      {selectedChart.authority} Authority · {selectedChart.strategy}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveModal('charts')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1a2430] text-[#f5efe2] hover:bg-[#d4a359] hover:text-[#10161c] transition-colors whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Charts &amp; Twin
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal('train')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1a2430] text-[#f5efe2] hover:bg-[#d4a359] hover:text-[#10161c] transition-colors whitespace-nowrap"
                  >
                    <Brain className="w-3.5 h-3.5" />
                    Train &amp; Games
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal('possibilities')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#d4a359] text-[#10161c] hover:bg-[#e1b56e] transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Possibilities
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal('web')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1a2430] text-[#f5efe2] hover:bg-[#d4a359] hover:text-[#10161c] transition-colors whitespace-nowrap"
                  >
                    <Network className="w-3.5 h-3.5" />
                    Identity Web
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal('drive')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1a2430] text-[#f5efe2] hover:bg-[#62a39f] hover:text-[#0d1417] transition-colors whitespace-nowrap"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Drive Library
                  </button>
                </div>
              </div>

              {/* Row 2: Simulation Speed, Camera Views, World Seed & Audio */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? 'Resume Simulation' : 'Pause Simulation'}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/8 text-[#f5efe2] hover:bg-white/15"
                  >
                    {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{paused ? 'Resume' : 'Pause'}</span>
                  </button>

                  {[1, 2, 4].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setTimeScale(spd)}
                      className={`px-2 py-1.5 font-mono rounded-md tabular-nums ${
                        timeScale === spd
                          ? 'bg-[#d4a359]/25 text-[#e8c682] border border-[#d4a359]/40'
                          : 'text-[#9ea8b4] hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-[#8f9aa6] mr-1 hidden sm:inline" />
                  {(
                    [
                      ['overview', 'Overview'],
                      ['follow', 'Follow Agent'],
                      ['courtyard', 'Mandala'],
                      ['amphitheater', 'Stage'],
                    ] as Array<[CameraPreset, string]>
                  ).map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleCameraPreset(preset)}
                      className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                        cameraPreset === preset
                          ? 'bg-white/15 text-white'
                          : 'text-[#9ea8b4] hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRegenerateWorld}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/12 text-[#cbd5e1] hover:border-[#d4a359]/50 hover:text-white whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    New World
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
                    className="p-1.5 rounded-md border border-white/12 text-[#cbd5e1] hover:text-white"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Focused Workspace Modals */}
      {activeModal === 'charts' && (
        <ChartsAndTwinModal
          agents={agents}
          selectedAgentId={selectedAgentId}
          activeLens={activeLens}
          onSelectLens={setActiveLens}
          onSelectAgent={setSelectedAgentId}
          onUpdateTwinBirth={handleUpdateTwinBirth}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'train' && (
        <TrainAndGamesModal
          twin={twin}
          agents={agents}
          bridges={bridges}
          metrics={qualitativeMetrics}
          gameStats={gameStats}
          onRecordGameResult={handleRecordGameResult}
          onAddTrainingMemory={handleAddTrainingMemory}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'possibilities' && (
        <PossibilitiesModal
          twin={twin}
          agents={agents}
          bridges={bridges}
          customSeedPrompts={customScenarioSeeds}
          onEnactIn3D={handleEnactIn3D}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'web' && (
        <IdentityWebModal
          agents={agents}
          bridges={bridges}
          accomplishments={accomplishments}
          activeLens={activeLens}
          onSelectLens={setActiveLens}
          onFocusAgent={(id) => {
            setSelectedAgentId(id);
            handleCameraPreset('follow');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'drive' && (
        <DriveLibraryModal
          currentTwinBirth={twin.hd.birth}
          onApplyBlueprint={handleApplyBlueprint}
          onClose={() => setActiveModal('none')}
        />
      )}
    </div>
  );
}

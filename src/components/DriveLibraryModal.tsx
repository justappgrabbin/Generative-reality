import React, { useEffect, useState } from 'react';
import { X, Search, FileText, Sparkles, Check, LogOut, FolderOpen } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  DriveFileItem,
  initGoogleWorkspaceAuth,
  listDriveLibraryFiles,
  readDriveLibraryFile,
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
} from '../lib/googleWorkspace';
import { BirthInput } from '../engine/humanDesign';

export interface AssembledLibraryBlueprint {
  projectTitle: string;
  assembledSummary: string;
  foundInLibrary: string[];
  blanksFilled: string[];
  suggestedTwinBirth?: Partial<BirthInput>;
  customAgents: Array<{
    name: string;
    archetype: string;
    birthDate: string;
    birthTime: string;
    location: string;
  }>;
  trainingLessons: string[];
  scenarioSeeds: string[];
}

interface DriveLibraryModalProps {
  currentTwinBirth: BirthInput;
  onApplyBlueprint: (blueprint: AssembledLibraryBlueprint) => void;
  onClose: () => void;
}

export const DriveLibraryModal: React.FC<DriveLibraryModalProps> = ({
  currentTwinBirth,
  onApplyBlueprint,
  onClose,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [manualNotes, setManualNotes] = useState('');
  const [assembling, setAssembling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blueprint, setBlueprint] = useState<AssembledLibraryBlueprint | null>(null);

  useEffect(() => {
    const unsub = initGoogleWorkspaceAuth(
      (u, tok) => {
        setUser(u);
        setToken(tok);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, []);

  const loadFiles = async (accessToken: string, query = '') => {
    setLoadingFiles(true);
    setError(null);
    try {
      const list = await listDriveLibraryFiles(accessToken, query);
      setFiles(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to list Google Drive files.');
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (token) {
      void loadFiles(token, '');
    }
  }, [token]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setError(null);
    try {
      const res = await signInWithGoogleWorkspace();
      setUser(res.user);
      setToken(res.accessToken);
      setNeedsAuth(false);
      await loadFiles(res.accessToken, searchQuery);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleWorkspace();
    setUser(null);
    setToken(null);
    setFiles([]);
    setSelectedIds([]);
    setNeedsAuth(true);
  };

  const toggleSelectFile = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-6)
    );
  };

  const handleAssemble = async () => {
    setAssembling(true);
    setError(null);
    try {
      const documents: Array<{ title: string; content: string }> = [];

      if (token && selectedIds.length > 0) {
        for (const id of selectedIds) {
          const item = files.find((f) => f.id === id);
          if (!item) continue;
          const content = await readDriveLibraryFile(token, item);
          if (content) {
            documents.push({ title: item.name, content });
          }
        }
      }

      if (manualNotes.trim()) {
        documents.push({ title: 'Pasted Library Notes', content: manualNotes.trim() });
      }

      if (documents.length === 0) {
        throw new Error('Select at least one Google Drive/Docs file or paste your notes below.');
      }

      const res = await fetch('/api/ai/assemble-library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documents, currentTwinBirth }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Assembly failed.');
      setBlueprint(data as AssembledLibraryBlueprint);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not assemble library.');
    } finally {
      setAssembling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#090d11]/85 p-0 sm:p-6">
      <div className="w-full max-w-5xl h-[100dvh] sm:h-auto sm:max-h-[88vh] flex flex-col bg-[#121820] border-t sm:border border-[#d4a359]/25 rounded-none sm:rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#f5efe2] truncate">
              Google Drive &amp; Docs Assembler
            </h2>
            <p className="text-[11px] sm:text-xs text-[#9ea8b4] mt-0.5 truncate">
              Import your notes, assemble what exists, and fill in the blanks
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#aeb8c4] hover:text-white border border-white/10 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Library Assembler"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#9ea8b4] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Drive Browser + Manual Note Input */}
          <div className="lg:col-span-6 space-y-5">
            {needsAuth ? (
              <div className="p-5 bg-[#0e141b] border border-white/10 rounded-xl space-y-4">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#f5efe2]">
                  <FolderOpen className="w-4 h-4 text-[#d4a359]" />
                  Connect Your Google Drive &amp; Docs Library
                </div>
                <p className="text-xs text-[#9ea8b4] leading-relaxed">
                  Sign in with Google to browse your Docs and text files in read-only mode so Harmonic Commons can extract your notes and assemble your autonomous agent network.
                </p>

                {/* Official Google Sign-In Styled Button */}
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center gap-3 px-4 py-2.5 rounded-md bg-white text-[#1f1f1f] text-sm font-medium border border-[#747775] hover:bg-[#f8f9fa] transition-colors shadow-sm disabled:opacity-60"
                >
                  <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#9ea8b4]">
                  <span>Signed in as {user?.email || user?.displayName}</span>
                  <span className="font-mono">{selectedIds.length} selected</span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (token) void loadFiles(token, searchQuery);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#7d8a98] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search your Drive & Docs (e.g., Human Design, Agents)..."
                      className="w-full pl-8 pr-3 py-2 text-xs bg-[#0c1117] border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#d4a359]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-medium bg-[#1a2430] text-[#e2e8f0] rounded-lg hover:bg-[#233040]"
                  >
                    Search
                  </button>
                </form>

                <div className="max-h-52 overflow-y-auto space-y-1.5 bg-[#0e141b] border border-white/10 rounded-lg p-2">
                  {loadingFiles ? (
                    <div className="p-4 text-center text-xs text-[#9ea8b4]">
                      Loading your Google Drive library...
                    </div>
                  ) : files.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[#9ea8b4]">
                      No matching Google Docs or text files found. Try another search term or paste notes below.
                    </div>
                  ) : (
                    files.map((file) => {
                      const active = selectedIds.includes(file.id);
                      return (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => toggleSelectFile(file.id)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-left text-xs transition-colors ${
                            active
                              ? 'bg-[#d4a359]/20 border border-[#d4a359]/50 text-[#f5efe2]'
                              : 'hover:bg-white/5 text-[#c6d0db] border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <FileText className="w-3.5 h-3.5 text-[#d4a359] shrink-0" />
                            <span className="truncate">{file.name}</span>
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-[#d4a359] shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Quick Note Paste / Supplemental Fragment Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#cbd5e1] block">
                Supplemental Notes (optional — paste excerpts alongside selected Drive docs)
              </label>
              <textarea
                rows={4}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="Paste any Human Design notes, agent concepts, birth chart details, or scenario ideas to assemble..."
                className="w-full px-3.5 py-2.5 text-xs bg-[#0c1117] border border-white/15 rounded-lg text-white placeholder:text-[#667382] focus:outline-none focus:border-[#d4a359]"
              />
            </div>

            {error && (
              <div className="p-3 text-xs text-[#fca5a5] bg-[#451a1a]/60 border border-[#f87171]/30 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleAssemble}
              disabled={assembling}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#d4a359] text-[#11161c] hover:bg-[#e1b56e] disabled:opacity-50 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {assembling ? 'Reading Docs & Filling Blanks...' : 'Assemble Library & Fill Blanks'}
            </button>
          </div>

          {/* Right: Assembled Blueprint Output */}
          <div className="lg:col-span-6">
            {blueprint ? (
              <div className="h-full flex flex-col justify-between p-5 bg-[#0e141b] border border-[#d4a359]/35 rounded-xl space-y-4">
                <div className="space-y-4 overflow-y-auto">
                  <div>
                    <div className="text-[11px] font-medium text-[#d4a359]">Assembled Blueprint</div>
                    <h3 className="font-display text-lg text-[#f5efe2] mt-0.5">
                      {blueprint.projectTitle}
                    </h3>
                    <p className="text-xs text-[#b5c0cc] mt-1 leading-relaxed">
                      {blueprint.assembledSummary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-[#141c26] rounded-lg border border-white/5">
                      <div className="font-semibold text-[#8fd3cc] mb-1.5">Found in Your Library</div>
                      <ul className="space-y-1 text-[#b8c4d0]">
                        {blueprint.foundInLibrary.map((item, i) => (
                          <li key={i}>· {item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-3 bg-[#141c26] rounded-lg border border-white/5">
                      <div className="font-semibold text-[#e6c88a] mb-1.5">Blanks Filled Automatically</div>
                      <ul className="space-y-1 text-[#b8c4d0]">
                        {blueprint.blanksFilled.map((item, i) => (
                          <li key={i}>· {item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {blueprint.customAgents.length > 0 && (
                    <div className="text-xs">
                      <div className="font-semibold text-[#f5efe2] mb-1.5">
                        Assembled Agents ({blueprint.customAgents.length})
                      </div>
                      <div className="space-y-1 text-[#aeb8c4]">
                        {blueprint.customAgents.map((a, idx) => (
                          <div key={idx}>
                            <strong className="text-[#f5efe2]">{a.name}</strong> — {a.archetype} ({a.birthDate})
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onApplyBlueprint(blueprint);
                    onClose();
                  }}
                  className="w-full py-2.5 text-xs font-semibold rounded-lg bg-[#62a39f] text-[#0b1215] hover:bg-[#74b6b2] transition-colors"
                >
                  Apply Assembled Library to Live 3D World
                </button>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-[#0e141b] border border-white/10 rounded-xl">
                <FileText className="w-8 h-8 text-[#d4a359] mb-3" />
                <div className="font-display text-base text-[#f5efe2]">
                  Ready to Assemble Your Docs &amp; Drive Notes
                </div>
                <p className="text-xs text-[#9ea8b4] mt-2 max-w-sm leading-relaxed">
                  Select any Human Design journals, lore fragments, or agent specs from Google Drive — or paste notes on the left. We will extract everything you already wrote, fill in missing mechanics, and load it directly into your live 3D simulation.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

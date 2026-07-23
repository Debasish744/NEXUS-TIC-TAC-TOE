import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, Users, Volume2, VolumeX, RotateCcw, X, Cpu, Brain, Zap, Dice1, Globe } from 'lucide-react';
import { Difficulty, GameMode, Player } from '../types';

interface GameSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  gameMode: GameMode;
  setGameMode: (mode: GameMode) => void;
  difficulty: Difficulty;
  setDifficulty: (diff: Difficulty) => void;
  humanPlayer: Player;
  setHumanPlayer: (player: Player) => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  onResetTallies: () => void;
}

export const GameSettings: React.FC<GameSettingsProps> = ({
  isOpen,
  onClose,
  gameMode,
  setGameMode,
  difficulty,
  setDifficulty,
  humanPlayer,
  setHumanPlayer,
  soundMuted,
  onToggleSound,
  onResetTallies
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c0e14]/80 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            id="settings-modal-card"
            className="
              w-full max-w-md
              bg-[#0c0e14]/90 backdrop-blur-2xl border border-white/20
              rounded-3xl p-6 shadow-[0_32px_64px_rgba(0,0,0,0.6)] text-slate-100
              relative overflow-hidden
            "
          >
            {/* Background Radial Glow */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5 relative z-10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-500/20 border border-blue-400/30 text-blue-400">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold uppercase tracking-wider text-white">
                    Engine Config
                  </h2>
                  <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                    Nexus System Preferences
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                id="close-settings-btn"
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6 text-sm relative z-10">
              {/* Game Mode Selection */}
              <div>
                <label className="block text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400 mb-2.5">
                  Game Mode
                </label>
                <div className="grid grid-cols-3 gap-2" id="mode-selector-group">
                  <button
                    id="mode-pvp-btn"
                    onClick={() => setGameMode('pvp')}
                    className={`
                      flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all
                      ${
                        gameMode === 'pvp'
                          ? 'bg-blue-500 border-blue-400 text-white shadow-lg shadow-blue-500/25'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }
                    `}
                  >
                    <Users className="w-4 h-4" />
                    Local 2P
                  </button>
                  <button
                    id="mode-ai-btn"
                    onClick={() => setGameMode('ai')}
                    className={`
                      flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all
                      ${
                        gameMode === 'ai'
                          ? 'bg-blue-500 border-blue-400 text-white shadow-lg shadow-blue-500/25'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }
                    `}
                  >
                    <Bot className="w-4 h-4" />
                    Vs AI
                  </button>
                  <button
                    id="mode-online-btn"
                    onClick={() => setGameMode('online')}
                    className={`
                      flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all
                      ${
                        gameMode === 'online'
                          ? 'bg-blue-500 border-blue-400 text-white shadow-lg shadow-blue-500/25'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }
                    `}
                  >
                    <Globe className="w-4 h-4 text-emerald-400 animate-pulse" />
                    Online
                  </button>
                </div>
              </div>

              {/* Computer AI Configuration */}
              {gameMode === 'ai' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-5 border-t border-white/10 pt-4"
                >
                  {/* Difficulty */}
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400 mb-2.5">
                      Neural Engine Difficulty
                    </label>
                    <div className="grid grid-cols-3 gap-2" id="difficulty-selector-group">
                      <button
                        id="diff-easy-btn"
                        onClick={() => setDifficulty('easy')}
                        className={`
                          flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all
                          ${
                            difficulty === 'easy'
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-md shadow-emerald-500/10'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                          }
                        `}
                      >
                        <Dice1 className="w-4 h-4" />
                        Novice
                      </button>
                      <button
                        id="diff-medium-btn"
                        onClick={() => setDifficulty('medium')}
                        className={`
                          flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all
                          ${
                            difficulty === 'medium'
                              ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-md shadow-amber-500/10'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                          }
                        `}
                      >
                        <Zap className="w-4 h-4" />
                        Adept
                      </button>
                      <button
                        id="diff-impossible-btn"
                        onClick={() => setDifficulty('impossible')}
                        className={`
                          flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all
                          ${
                            difficulty === 'impossible'
                              ? 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-md shadow-blue-500/10'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                          }
                        `}
                      >
                        <Brain className="w-4 h-4" />
                        Unbeatable
                      </button>
                    </div>
                  </div>

                  {/* Play As Selection */}
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400 mb-2.5">
                      Your Assigned Symbol
                    </label>
                    <div className="grid grid-cols-2 gap-3" id="symbol-selector-group">
                      <button
                        id="symbol-x-btn"
                        onClick={() => setHumanPlayer('X')}
                        className={`
                          py-2.5 px-3 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all text-center
                          ${
                            humanPlayer === 'X'
                              ? 'bg-blue-500/20 border-blue-400 text-blue-400 shadow-md'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                          }
                        `}
                      >
                        User [X] — First
                      </button>
                      <button
                        id="symbol-o-btn"
                        onClick={() => setHumanPlayer('O')}
                        className={`
                          py-2.5 px-3 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all text-center
                          ${
                            humanPlayer === 'O'
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400 shadow-md'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                          }
                        `}
                      >
                        User [O] — Second
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Audio & Score Controls */}
              <div className="border-t border-white/10 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                    Audio Synthesizer
                  </span>
                  <button
                    id="toggle-sound-settings-btn"
                    onClick={onToggleSound}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-xs font-mono"
                  >
                    {soundMuted ? (
                      <>
                        <VolumeX className="w-4 h-4 text-rose-400" />
                        <span className="text-rose-400 uppercase">Muted</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-400 uppercase">Active</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                    Telemetry & Scores
                  </span>
                  <button
                    id="reset-tallies-btn"
                    onClick={() => {
                      onResetTallies();
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 transition-colors text-xs font-bold uppercase tracking-wider"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Stats
                  </button>
                </div>
              </div>
            </div>

            {/* Apply Button */}
            <div className="mt-6 pt-2 relative z-10">
              <button
                id="apply-settings-btn"
                onClick={onClose}
                className="
                  w-full py-3 rounded-xl bg-slate-100 text-slate-900
                  font-extrabold text-xs uppercase tracking-widest hover:bg-white transition-all shadow-xl
                "
              >
                Save Preferences
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

import React from 'react';
import { GameMode, Player, ScoreState } from '../types';

interface TallyBoardProps {
  scores: ScoreState;
  gameMode?: GameMode;
  humanPlayer?: Player;
  onlineHostName?: string;
  onlineGuestName?: string;
}

export const TallyBoard: React.FC<TallyBoardProps> = ({
  scores,
  gameMode = 'ai',
  humanPlayer = 'X',
  onlineHostName,
  onlineGuestName
}) => {
  const totalGames = scores.X + scores.O + scores.D;
  const xPercent = totalGames > 0 ? Math.round((scores.X / totalGames) * 100) : 0;
  const oPercent = totalGames > 0 ? Math.round((scores.O / totalGames) * 100) : 0;

  const formatNumber = (num: number) => (num < 10 ? `0${num}` : `${num}`);

  const xLabel =
    gameMode === 'online'
      ? onlineHostName ? `${onlineHostName} (X)` : 'Host (X)'
      : gameMode === 'ai'
      ? humanPlayer === 'X'
        ? 'User (X)'
        : 'Nexus AI (X)'
      : 'Player X';

  const oLabel =
    gameMode === 'online'
      ? onlineGuestName ? `${onlineGuestName} (O)` : 'Guest (O)'
      : gameMode === 'ai'
      ? humanPlayer === 'O'
        ? 'User (O)'
        : 'Nexus AI (O)'
      : 'Player O';

  return (
    <div
      id="player-stats-card"
      className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl w-full"
    >
      <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 tracking-wider italic underline underline-offset-8">
        Player Stats
      </h3>

      <div className="space-y-4">
        {/* Player X Stat */}
        <div>
          <div className="flex justify-between items-end mb-1.5">
            <span className="text-xs sm:text-sm text-slate-300 font-medium uppercase tracking-wider">
              {xLabel}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-blue-400 font-mono">
              {formatNumber(scores.X)}
            </span>
          </div>
          <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-blue-400 h-full rounded-full shadow-[0_0_10px_rgba(96,165,250,0.6)] transition-all duration-500"
              style={{ width: `${xPercent}%` }}
            />
          </div>
        </div>

        {/* Player O Stat */}
        <div>
          <div className="flex justify-between items-end mb-1.5">
            <span className="text-xs sm:text-sm text-slate-300 font-medium uppercase tracking-wider">
              {oLabel}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-emerald-400 font-mono">
              {formatNumber(scores.O)}
            </span>
          </div>
          <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-400 h-full rounded-full shadow-[0_0_10px_rgba(52,211,153,0.6)] transition-all duration-500"
              style={{ width: `${oPercent}%` }}
            />
          </div>
        </div>

        {/* Stalemates / Draws */}
        <div className="flex justify-between items-center pt-3 border-t border-white/10">
          <span className="text-xs sm:text-sm text-slate-400 font-medium uppercase tracking-wider">
            Stalemates
          </span>
          <span className="text-lg sm:text-xl font-bold text-slate-400 font-mono">
            {formatNumber(scores.D)}
          </span>
        </div>
      </div>
    </div>
  );
};

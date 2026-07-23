import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { BoardState, Player, WinningLineIndex } from '../types';

interface ChalkGridProps {
  board: BoardState;
  currentPlayer: Player;
  gameOver: boolean;
  winningLine: WinningLineIndex | null;
  onCellClick: (index: number) => void;
  isAiThinking?: boolean;
}

const CELL_CENTERS = [
  [50, 50],   [150, 50],   [250, 50],
  [50, 150],  [150, 150],  [250, 150],
  [50, 250],  [150, 250],  [250, 250]
];

export const ChalkGrid: React.FC<ChalkGridProps> = ({
  board,
  currentPlayer,
  gameOver,
  winningLine,
  onCellClick,
  isAiThinking = false
}) => {
  // Calculate SVG line path for winning line
  const winLinePath = useMemo(() => {
    if (!winningLine || winningLine.length < 3) return null;
    const [a, , c] = winningLine;
    const [x1, y1] = CELL_CENTERS[a];
    const [x2, y2] = CELL_CENTERS[c];
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }, [winningLine]);

  return (
    <div className="relative w-full aspect-square max-w-[420px] mx-auto p-3 sm:p-4 bg-white/5 backdrop-blur-2xl border border-white/20 rounded-[32px] sm:rounded-[40px] shadow-[0_32px_64px_rgba(0,0,0,0.4)] my-2">
      {/* 3x3 Frosted Grid */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 w-full h-full relative z-10" id="frosted-cell-grid">
        {board.map((value, idx) => {
          const row = Math.floor(idx / 3) + 1;
          const col = (idx % 3) + 1;
          const isWinningCell = winningLine?.includes(idx);

          return (
            <button
              key={idx}
              id={`cell-${idx}`}
              onClick={() => onCellClick(idx)}
              disabled={gameOver || value !== null || isAiThinking}
              aria-label={`Row ${row} column ${col}, ${value ? `marked ${value}` : 'empty'}`}
              className={`
                group relative flex items-center justify-center bg-white/5 border rounded-2xl cursor-pointer
                transition-all duration-200 select-none
                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0e14]
                ${
                  isWinningCell
                    ? value === 'X'
                      ? 'bg-blue-500/20 border-blue-400 shadow-[0_0_20px_rgba(96,165,250,0.5)]'
                      : 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.5)]'
                    : 'border-white/10 hover:border-white/20 hover:bg-white/10'
                }
                ${value === null && !gameOver && !isAiThinking ? 'active:scale-95' : ''}
              `}
            >
              {/* Mark X */}
              {value === 'X' && (
                <motion.svg
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                  className="w-12 h-12 sm:w-16 sm:h-16 text-blue-400 drop-shadow-[0_0_15px_rgba(96,165,250,0.6)]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <motion.path
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25 }}
                    d="M18 6L6 18M6 6l12 12"
                  />
                </motion.svg>
              )}

              {/* Mark O */}
              {value === 'O' && (
                <motion.svg
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                  className="w-12 h-12 sm:w-16 sm:h-16 text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.6)]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <motion.circle
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25 }}
                    cx="12"
                    cy="12"
                    r="9"
                  />
                </motion.svg>
              )}

              {/* Empty Placeholder / Hover Plus Hint */}
              {value === null && !gameOver && !isAiThinking && (
                <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full border-2 border-dashed border-white/10 group-hover:border-white/30 flex items-center justify-center text-white/10 group-hover:text-white/40 font-bold transition-all text-sm sm:text-lg">
                  +
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Winning Line Laser Overlay */}
      {winLinePath && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-20 p-3 sm:p-4"
          viewBox="0 0 300 300"
          id="win-line-overlay-svg"
        >
          <motion.path
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            d={winLinePath}
            className={`
              fill-none stroke-linecap-round
              ${
                board[winningLine![0]] === 'X'
                  ? 'stroke-blue-400 drop-shadow-[0_0_12px_rgba(96,165,250,0.8)]'
                  : 'stroke-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.8)]'
              }
            `}
            style={{ strokeWidth: 8 }}
          />
        </svg>
      )}
    </div>
  );
};

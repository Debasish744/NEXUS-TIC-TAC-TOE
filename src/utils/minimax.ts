import { BoardState, Difficulty, Player, WinningLineIndex, WinResult } from '../types';

export const WINNING_LINES: WinningLineIndex[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]            // Diagonals
];

export function checkWinner(board: BoardState): WinResult | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line, draw: false };
    }
  }

  if (board.every((cell) => cell !== null)) {
    return { player: null, line: null, draw: true };
  }

  return null;
}

export function getEmptyIndices(board: BoardState): number[] {
  const indices: number[] = [];
  board.forEach((val, idx) => {
    if (val === null) indices.push(idx);
  });
  return indices;
}

interface MinimaxResult {
  score: number;
  move?: number;
}

function minimax(
  board: BoardState,
  depth: number,
  isMaximizing: boolean,
  aiPlayer: Player,
  humanPlayer: Player
): MinimaxResult {
  const result = checkWinner(board);

  if (result) {
    if (result.player === aiPlayer) {
      return { score: 10 - depth };
    } else if (result.player === humanPlayer) {
      return { score: depth - 10 };
    } else if (result.draw) {
      return { score: 0 };
    }
  }

  const emptyIndices = getEmptyIndices(board);
  if (emptyIndices.length === 0) {
    return { score: 0 };
  }

  if (isMaximizing) {
    let bestScore = -Infinity;
    const movesWithScores: { move: number; score: number }[] = [];

    for (const idx of emptyIndices) {
      board[idx] = aiPlayer;
      const evaluation = minimax(board, depth + 1, false, aiPlayer, humanPlayer);
      board[idx] = null;

      movesWithScores.push({ move: idx, score: evaluation.score });
      if (evaluation.score > bestScore) {
        bestScore = evaluation.score;
      }
    }

    // Filter top moves that match bestScore to add natural variety
    const topMoves = movesWithScores.filter((m) => m.score === bestScore);
    const chosen = topMoves[Math.floor(Math.random() * topMoves.length)];

    return { score: bestScore, move: chosen ? chosen.move : emptyIndices[0] };
  } else {
    let bestScore = Infinity;
    const movesWithScores: { move: number; score: number }[] = [];

    for (const idx of emptyIndices) {
      board[idx] = humanPlayer;
      const evaluation = minimax(board, depth + 1, true, aiPlayer, humanPlayer);
      board[idx] = null;

      movesWithScores.push({ move: idx, score: evaluation.score });
      if (evaluation.score < bestScore) {
        bestScore = evaluation.score;
      }
    }

    const topMoves = movesWithScores.filter((m) => m.score === bestScore);
    const chosen = topMoves[Math.floor(Math.random() * topMoves.length)];

    return { score: bestScore, move: chosen ? chosen.move : emptyIndices[0] };
  }
}

/**
 * Calculates the best computer move according to difficulty level.
 */
export function getComputerMove(
  board: BoardState,
  aiPlayer: Player,
  difficulty: Difficulty
): number | null {
  const emptyIndices = getEmptyIndices(board);
  if (emptyIndices.length === 0) return null;

  const humanPlayer: Player = aiPlayer === 'X' ? 'O' : 'X';

  // Easy difficulty:
  // First check if AI can win immediately or needs to block immediate win.
  if (difficulty === 'easy') {
    // Check immediate AI win
    for (const idx of emptyIndices) {
      board[idx] = aiPlayer;
      if (checkWinner(board)?.player === aiPlayer) {
        board[idx] = null;
        return idx;
      }
      board[idx] = null;
    }
    // Check immediate block
    for (const idx of emptyIndices) {
      board[idx] = humanPlayer;
      if (checkWinner(board)?.player === humanPlayer) {
        board[idx] = null;
        return idx;
      }
      board[idx] = null;
    }

    // 80% random move, 20% optimal
    if (Math.random() < 0.8) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
  }

  // Medium difficulty: 70% optimal, 30% random
  if (difficulty === 'medium') {
    if (Math.random() < 0.3) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
  }

  // Impossible difficulty (and optimal branch for Medium/Easy): Full Minimax
  const result = minimax(board, 0, true, aiPlayer, humanPlayer);
  if (result.move !== undefined) {
    return result.move;
  }

  return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
}

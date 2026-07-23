export type Player = 'X' | 'O';
export type CellValue = Player | null;
export type BoardState = CellValue[];

export type GameMode = 'pvp' | 'ai' | 'online';
export type Difficulty = 'impossible' | 'medium' | 'easy';

export interface ScoreState {
  X: number;
  O: number;
  D: number;
}

export type WinningLineIndex = number[]; // [a, b, c] line indices

export interface WinResult {
  player: Player | null;
  line: WinningLineIndex | null;
  draw: boolean;
}

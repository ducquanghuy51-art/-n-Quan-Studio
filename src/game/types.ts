export type PlayerId = 1 | 2;

export type ScreenDirection = 'left' | 'right';

/**
 * Ring step on the 12-cell board:
 * 0 = Quan Trái (Left Mandarin)
 * 1..5 = Player 1's 5 Dân pits (left to right on bottom row)
 * 6 = Quan Phải (Right Mandarin)
 * 7..11 = Player 2's 5 Dân pits (right to left on top row; so 11 is top-left, 7 is top-right)
 *
 * Step +1 moves counter-clockwise: 0 -> 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8 -> 9 -> 10 -> 11 -> 0
 * Step -1 moves clockwise:         0 -> 11 -> 10 -> 9 -> 8 -> 7 -> 6 -> 5 -> 4 -> 3 -> 2 -> 1 -> 0
 */
export type RingStep = 1 | -1;

export type GameMode = 'ai' | 'pvp';
export type AIDifficulty = 'easy' | 'medium' | 'hard';
export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type CameraMode = 'isometric' | 'topdown';
export type AnimationSpeed = 'slow' | 'normal' | 'fast';

export type ThemeId = 'heritage-wood' | 'imperial-jade' | 'terracotta' | 'cyberpunk';

export interface BoardCell {
  index: number;
  isMandarin: boolean;
  stones: number;
  hasMandarin: boolean;
}

export interface PlayerState {
  id: PlayerId;
  capturedStones: number;
  capturedMandarins: number;
  /** Stones borrowed from opponent's captured reserve (paid back to opponent at endgame) */
  debtToOpponent: number;
  /** Stones borrowed on credit if opponent also lacked stones (deducted from borrower only) */
  debtToBank: number;
}

export interface GameRules {
  mandarinValue: 10 | 5;
  /** Cấm ăn Quan non: cannot capture a Mandarin during first 2 turns or if Quan pit has 0 extra Dân stones */
  noEarlyMandarin: boolean;
}

export interface GameState {
  board: BoardCell[];
  players: Record<PlayerId, PlayerState>;
  currentPlayer: PlayerId;
  turnCount: number;
  rules: GameRules;
  isGameOver: boolean;
  winner: PlayerId | 'draw' | null;
  finalScores: { 1: number; 2: number } | null;
}

export interface PlayerMove {
  pitIndex: number;
  direction: ScreenDirection;
}

export type MoveStepType =
  | 'pickup'
  | 'drop'
  | 'capture'
  | 'stop'
  | 'mandarin-blocked'
  | 'refill'
  | 'endgame-collect';

export interface MoveStep {
  type: MoveStepType;
  fromIndex?: number;
  toIndex?: number;
  pitIndex: number;
  player: PlayerId;
  stonesCount: number;
  capturedMandarin?: boolean;
  pointsGained?: number;
  comboCount?: number;
  borrowedCount?: number;
  /** Resulting board cell counts after this atomic step (for synced animation) */
  boardAfter: BoardCell[];
}

export interface MoveOutcome {
  move: PlayerMove;
  player: PlayerId;
  steps: MoveStep[];
  nextState: GameState;
  totalPointsCaptured: number;
  capturedStonesCount: number;
  capturedMandarinIndices: number[];
  maxCombo: number;
  blockedEarlyMandarin: boolean;
  nextPlayerRefill: {
    player: PlayerId;
    fromOwn: number;
    borrowed: number;
  } | null;
  summaryText: string;
}

export interface MovePreview {
  pitIndex: number;
  direction: ScreenDirection;
  pathIndices: number[];
  landingIndex: number;
  willContinue: boolean;
  willCaptureIndices: number[];
  expectedPoints: number;
  blockedEarlyMandarin: boolean;
}

export interface HistoryEntry {
  id: string;
  turnNumber: number;
  timestamp: string;
  player: PlayerId | null;
  pitLabel: string;
  directionLabel: string;
  resultText: string;
  isMandarinCapture: boolean;
  comboCount: number;
  isRefillEvent: boolean;
  snapshot: GameState;
}

export interface CustomPalette {
  p1Color: string;
  p2Color: string;
  mandarinColor: string;
}

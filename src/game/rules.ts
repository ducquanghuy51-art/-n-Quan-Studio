import type {
  BoardCell,
  GameRules,
  GameState,
  MoveOutcome,
  MovePreview,
  MoveStep,
  PlayerId,
  PlayerMove,
  PlayerState,
  RingStep,
  ScreenDirection,
} from './types';

export const LEFT_MANDARIN = 0;
export const RIGHT_MANDARIN = 6;
export const P1_PITS = [1, 2, 3, 4, 5] as const;
export const P2_PITS = [7, 8, 9, 10, 11] as const;

export const DEFAULT_RULES: GameRules = {
  mandarinValue: 10,
  noEarlyMandarin: false,
};

export function cloneBoard(board: BoardCell[]): BoardCell[] {
  return board.map((cell) => ({ ...cell }));
}

export function cloneState(state: GameState): GameState {
  return {
    board: cloneBoard(state.board),
    players: {
      1: { ...state.players[1] },
      2: { ...state.players[2] },
    },
    currentPlayer: state.currentPlayer,
    turnCount: state.turnCount,
    rules: { ...state.rules },
    isGameOver: state.isGameOver,
    winner: state.winner,
    finalScores: state.finalScores ? { ...state.finalScores } : null,
  };
}

export function getPlayerPits(player: PlayerId): readonly number[] {
  return player === 1 ? P1_PITS : P2_PITS;
}

export function getOpponent(player: PlayerId): PlayerId {
  return player === 1 ? 2 : 1;
}

export function isMandarinIndex(index: number): boolean {
  return index === LEFT_MANDARIN || index === RIGHT_MANDARIN;
}

/**
 * Converts intuitive on-screen direction ('left' | 'right') into ring step (+1 or -1).
 * For Player 1 (bottom row 1..5 left-to-right): 'right' = +1, 'left' = -1.
 * For Player 2 (top row 11..7 left-to-right): 'right' = -1, 'left' = +1.
 */
export function directionToStep(player: PlayerId, direction: ScreenDirection): RingStep {
  if (player === 1) {
    return direction === 'right' ? 1 : -1;
  }
  return direction === 'right' ? -1 : 1;
}

export function stepToDirection(player: PlayerId, step: RingStep): ScreenDirection {
  if (player === 1) {
    return step === 1 ? 'right' : 'left';
  }
  return step === -1 ? 'right' : 'left';
}

export function nextCellIndex(index: number, step: RingStep): number {
  return (index + step + 12) % 12;
}

export function isCellEmpty(cell: BoardCell): boolean {
  return cell.stones === 0 && !cell.hasMandarin;
}

export function getPitDisplayLabel(index: number): string {
  if (index === LEFT_MANDARIN) return 'Quan Trái';
  if (index === RIGHT_MANDARIN) return 'Quan Phải';
  if (index >= 1 && index <= 5) return `Ô ${index}`;
  // Top row displayed left-to-right as Ô 1..Ô 5 for Player 2 (11 -> Ô 1, 7 -> Ô 5)
  return `Ô ${12 - index}`;
}

export function createInitialState(rules: Partial<GameRules> = {}): GameState {
  const mergedRules: GameRules = {
    ...DEFAULT_RULES,
    ...rules,
  };

  const board: BoardCell[] = Array.from({ length: 12 }, (_, index) => {
    const isMandarin = isMandarinIndex(index);
    return {
      index,
      isMandarin,
      stones: isMandarin ? 0 : 5,
      hasMandarin: isMandarin,
    };
  });

  return {
    board,
    players: {
      1: { id: 1, capturedStones: 0, capturedMandarins: 0, debtToOpponent: 0, debtToBank: 0 },
      2: { id: 2, capturedStones: 0, capturedMandarins: 0, debtToOpponent: 0, debtToBank: 0 },
    },
    currentPlayer: 1,
    turnCount: 0,
    rules: mergedRules,
    isGameOver: false,
    winner: null,
    finalScores: null,
  };
}

export function getRawCapturedPoints(player: PlayerState, mandarinValue: number): number {
  return player.capturedStones + player.capturedMandarins * mandarinValue;
}

/**
 * Net score taking into account loans owed to/from opponent and bank credit.
 * Total net score across both players + all remaining board points ALWAYS equals initial total points.
 */
export function getNetPlayerScore(state: GameState, playerId: PlayerId): number {
  const me = state.players[playerId];
  const opp = state.players[getOpponent(playerId)];
  const mv = state.rules.mandarinValue;
  const raw = getRawCapturedPoints(me, mv);
  return raw - me.debtToOpponent - me.debtToBank + opp.debtToOpponent;
}

export function areBothMandarinsEmpty(board: BoardCell[]): boolean {
  return isCellEmpty(board[LEFT_MANDARIN]) && isCellEmpty(board[RIGHT_MANDARIN]);
}

export function isPlayerRowEmpty(board: BoardCell[], player: PlayerId): boolean {
  return getPlayerPits(player).every((idx) => board[idx].stones === 0);
}

export function getValidMoves(state: GameState): PlayerMove[] {
  if (state.isGameOver) return [];
  const pits = getPlayerPits(state.currentPlayer);
  const moves: PlayerMove[] = [];
  for (const pitIndex of pits) {
    if (state.board[pitIndex].stones > 0) {
      moves.push({ pitIndex, direction: 'left' });
      moves.push({ pitIndex, direction: 'right' });
    }
  }
  return moves;
}

/**
 * Deducts `needed` physical stones from a player's captured reserve, breaking a captured Mandarin
 * into Dân stones if required. Returns the actual number of stones deducted.
 */
function withdrawFromReserve(player: PlayerState, needed: number, mandarinValue: number): number {
  let withdrawn = 0;
  while (withdrawn < needed) {
    if (player.capturedStones > 0) {
      const take = Math.min(player.capturedStones, needed - withdrawn);
      player.capturedStones -= take;
      withdrawn += take;
    } else if (player.capturedMandarins > 0) {
      player.capturedMandarins -= 1;
      player.capturedStones += mandarinValue;
    } else {
      break;
    }
  }
  return withdrawn;
}

/**
 * Applies the traditional Vietnamese "Hết Dân — Rải lại / Vay quân" rule when a player's 5 pits
 * are completely empty at the start of their turn.
 */
export function applyRefillIfNeeded(
  state: GameState,
  playerId: PlayerId,
  steps?: MoveStep[],
): { fromOwn: number; borrowed: number } | null {
  if (areBothMandarinsEmpty(state.board)) return null;
  if (!isPlayerRowEmpty(state.board, playerId)) return null;

  const me = state.players[playerId];
  const opp = state.players[getOpponent(playerId)];
  const mv = state.rules.mandarinValue;
  const needed = 5;

  const fromOwn = withdrawFromReserve(me, needed, mv);
  const stillNeeded = needed - fromOwn;
  let borrowed = 0;

  if (stillNeeded > 0) {
    const fromOpp = withdrawFromReserve(opp, stillNeeded, mv);
    me.debtToOpponent += fromOpp;
    const fromBank = stillNeeded - fromOpp;
    me.debtToBank += fromBank;
    borrowed = stillNeeded;
  }

  for (const pitIdx of getPlayerPits(playerId)) {
    state.board[pitIdx].stones += 1;
  }

  if (steps) {
    steps.push({
      type: 'refill',
      pitIndex: getPlayerPits(playerId)[2],
      player: playerId,
      stonesCount: 5,
      borrowedCount: borrowed,
      boardAfter: cloneBoard(state.board),
    });
  }

  return { fromOwn, borrowed };
}

function finalizeEndgame(state: GameState, steps: MoveStep[]): void {
  // "Hết quan, tàn dân, thu quân, bán ruộng"
  for (const pid of [1, 2] as PlayerId[]) {
    let collected = 0;
    for (const pitIdx of getPlayerPits(pid)) {
      collected += state.board[pitIdx].stones;
      state.board[pitIdx].stones = 0;
    }
    if (collected > 0) {
      state.players[pid].capturedStones += collected;
      steps.push({
        type: 'endgame-collect',
        pitIndex: getPlayerPits(pid)[2],
        player: pid,
        stonesCount: collected,
        pointsGained: collected,
        boardAfter: cloneBoard(state.board),
      });
    }
  }

  state.isGameOver = true;
  const s1 = getNetPlayerScore(state, 1);
  const s2 = getNetPlayerScore(state, 2);
  state.finalScores = { 1: s1, 2: s2 };
  if (s1 > s2) state.winner = 1;
  else if (s2 > s1) state.winner = 2;
  else state.winner = 'draw';
}

function isEarlyMandarinBlocked(state: GameState, targetIndex: number): boolean {
  if (!state.rules.noEarlyMandarin) return false;
  if (!isMandarinIndex(targetIndex)) return false;
  const cell = state.board[targetIndex];
  if (!cell.hasMandarin) return false;
  // Blocked during first 2 turns (turnCount 0 or 1) OR when Quan pit has no extra Dân stones
  return state.turnCount < 2 || cell.stones === 0;
}

/**
 * Executes a full move according to traditional Vietnamese Ô Ăn Quan rules and returns both
 * the final resulting GameState and the granular step-by-step animation timeline.
 */
export function simulateMove(currentState: GameState, move: PlayerMove): MoveOutcome {
  if (currentState.isGameOver) {
    throw new Error('Cannot make a move after game over');
  }

  const player = currentState.currentPlayer;
  const ownPits = getPlayerPits(player);
  if (!ownPits.includes(move.pitIndex)) {
    throw new Error(`Pit ${move.pitIndex} does not belong to player ${player}`);
  }
  if (currentState.board[move.pitIndex].stones <= 0) {
    throw new Error(`Pit ${move.pitIndex} is empty`);
  }

  const nextState = cloneState(currentState);
  const step = directionToStep(player, move.direction);
  const steps: MoveStep[] = [];
  const mv = nextState.rules.mandarinValue;

  let cursor = move.pitIndex;
  let hand = nextState.board[cursor].stones;
  nextState.board[cursor].stones = 0;

  steps.push({
    type: 'pickup',
    pitIndex: cursor,
    player,
    stonesCount: hand,
    boardAfter: cloneBoard(nextState.board),
  });

  let totalPointsCaptured = 0;
  let capturedStonesCount = 0;
  const capturedMandarinIndices: number[] = [];
  let maxCombo = 0;
  let blockedEarlyMandarin = false;

  // Safety guard against degenerate loops
  let safetyCounter = 0;
  const MAX_SOW_LOOPS = 300;

  while (safetyCounter++ < MAX_SOW_LOOPS) {
    // 1. Sow all stones in hand one by one
    while (hand > 0) {
      const fromIdx = cursor;
      cursor = nextCellIndex(cursor, step);
      nextState.board[cursor].stones += 1;
      hand -= 1;

      steps.push({
        type: 'drop',
        fromIndex: fromIdx,
        toIndex: cursor,
        pitIndex: cursor,
        player,
        stonesCount: hand,
        boardAfter: cloneBoard(nextState.board),
      });
    }

    // 2. Inspect next cell after the last drop
    const nextIdx = nextCellIndex(cursor, step);
    const nextCell = nextState.board[nextIdx];

    if (!isCellEmpty(nextCell)) {
      if (nextCell.isMandarin) {
        // Cannot pick up a Mandarin pit -> turn ends
        steps.push({
          type: 'stop',
          pitIndex: nextIdx,
          player,
          stonesCount: 0,
          boardAfter: cloneBoard(nextState.board),
        });
        break;
      }

      // Continue sowing from nextIdx!
      cursor = nextIdx;
      hand = nextState.board[cursor].stones;
      nextState.board[cursor].stones = 0;

      steps.push({
        type: 'pickup',
        pitIndex: cursor,
        player,
        stonesCount: hand,
        boardAfter: cloneBoard(nextState.board),
      });
      continue;
    }

    // 3. nextCell IS empty -> Check capture & multi-capture chain!
    let combo = 0;
    let checkEmptyIdx = nextIdx;

    while (isCellEmpty(nextState.board[checkEmptyIdx])) {
      const captureIdx = nextCellIndex(checkEmptyIdx, step);
      const captureCell = nextState.board[captureIdx];

      if (isCellEmpty(captureCell)) {
        // Two consecutive empty cells -> turn ends
        if (combo === 0) {
          steps.push({
            type: 'stop',
            pitIndex: captureIdx,
            player,
            stonesCount: 0,
            boardAfter: cloneBoard(nextState.board),
          });
        }
        break;
      }

      if (isEarlyMandarinBlocked(nextState, captureIdx)) {
        blockedEarlyMandarin = true;
        steps.push({
          type: 'mandarin-blocked',
          pitIndex: captureIdx,
          player,
          stonesCount: 0,
          boardAfter: cloneBoard(nextState.board),
        });
        break;
      }

      // Capture everything in captureCell!
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      const gotStones = captureCell.stones;
      const gotMandarin = captureCell.hasMandarin;
      const gainedPoints = gotStones + (gotMandarin ? mv : 0);

      captureCell.stones = 0;
      captureCell.hasMandarin = false;

      nextState.players[player].capturedStones += gotStones;
      if (gotMandarin) {
        nextState.players[player].capturedMandarins += 1;
        capturedMandarinIndices.push(captureIdx);
      }

      totalPointsCaptured += gainedPoints;
      capturedStonesCount += gotStones;

      steps.push({
        type: 'capture',
        pitIndex: captureIdx,
        player,
        stonesCount: gotStones,
        capturedMandarin: gotMandarin,
        pointsGained: gainedPoints,
        comboCount: combo,
        boardAfter: cloneBoard(nextState.board),
      });

      // Advance past captured cell to check for chained combo capture
      checkEmptyIdx = nextCellIndex(captureIdx, step);
    }

    break;
  }

  nextState.turnCount += 1;
  let nextPlayerRefill: MoveOutcome['nextPlayerRefill'] = null;

  // 4. Check Endgame (both Quan pits completely empty)
  if (areBothMandarinsEmpty(nextState.board)) {
    finalizeEndgame(nextState, steps);
  } else {
    // 5. Switch turn & check if next player needs refill ("Hết Dân")
    const upcomingPlayer = getOpponent(player);
    nextState.currentPlayer = upcomingPlayer;
    const refill = applyRefillIfNeeded(nextState, upcomingPlayer, steps);
    if (refill) {
      nextPlayerRefill = {
        player: upcomingPlayer,
        fromOwn: refill.fromOwn,
        borrowed: refill.borrowed,
      };
    }
  }

  // Build concise Vietnamese result summary
  const summaryParts: string[] = [];
  if (capturedMandarinIndices.length > 0) {
    const quanNames = capturedMandarinIndices
      .map((i) => (i === LEFT_MANDARIN ? 'Quan Trái' : 'Quan Phải'))
      .join(' & ');
    summaryParts.push(`Ăn ${quanNames} (+${totalPointsCaptured} điểm)`);
    if (maxCombo >= 2) summaryParts.push(`Liên hoàn x${maxCombo}`);
  } else if (totalPointsCaptured > 0) {
    if (maxCombo >= 2) {
      summaryParts.push(`Ăn liên hoàn x${maxCombo} (+${totalPointsCaptured} Dân)`);
    } else {
      summaryParts.push(`Ăn ${totalPointsCaptured} Dân`);
    }
  } else if (blockedEarlyMandarin) {
    summaryParts.push('Quan non chưa được ăn (Mất lượt)');
  } else {
    summaryParts.push('Mất lượt');
  }

  if (nextPlayerRefill) {
    const targetName = nextPlayerRefill.player === 1 ? 'Bên 1' : 'Bên 2';
    if (nextPlayerRefill.borrowed > 0) {
      summaryParts.push(
        `${targetName} hết dân → Rải 5 quân (vay ${nextPlayerRefill.borrowed})`,
      );
    } else {
      summaryParts.push(`${targetName} hết dân → Rải lại 5 quân`);
    }
  }

  if (nextState.isGameOver) {
    summaryParts.push('Hết Quan — Tàn cuộc!');
  }

  return {
    move,
    player,
    steps,
    nextState,
    totalPointsCaptured,
    capturedStonesCount,
    capturedMandarinIndices,
    maxCombo,
    blockedEarlyMandarin,
    nextPlayerRefill,
    summaryText: summaryParts.join(' · '),
  };
}

/**
 * Lightweight hover preview showing the first sowing arc landing cell and final capture outcome.
 */
export function previewMove(state: GameState, move: PlayerMove): MovePreview | null {
  if (state.isGameOver) return null;
  const ownPits = getPlayerPits(state.currentPlayer);
  if (!ownPits.includes(move.pitIndex)) return null;
  if (state.board[move.pitIndex].stones <= 0) return null;

  const outcome = simulateMove(state, move);
  const step = directionToStep(state.currentPlayer, move.direction);
  const initialCount = state.board[move.pitIndex].stones;

  // Immediate first-pass sowing path (up to 12 hops for clean visual trail)
  const pathIndices: number[] = [];
  let cursor = move.pitIndex;
  for (let i = 0; i < Math.min(initialCount, 12); i++) {
    cursor = nextCellIndex(cursor, step);
    pathIndices.push(cursor);
  }

  // Last drop index across the full move
  let landingIndex = move.pitIndex;
  let pickupsCount = 0;
  const willCaptureIndices: number[] = [];

  for (const s of outcome.steps) {
    if (s.type === 'pickup') pickupsCount++;
    if (s.type === 'drop') landingIndex = s.pitIndex;
    if (s.type === 'capture') willCaptureIndices.push(s.pitIndex);
  }

  return {
    pitIndex: move.pitIndex,
    direction: move.direction,
    pathIndices,
    landingIndex,
    willContinue: pickupsCount > 1,
    willCaptureIndices,
    expectedPoints: outcome.totalPointsCaptured,
    blockedEarlyMandarin: outcome.blockedEarlyMandarin,
  };
}

import {
  getNetPlayerScore,
  getOpponent,
  getPlayerPits,
  getValidMoves,
  LEFT_MANDARIN,
  RIGHT_MANDARIN,
  simulateMove,
} from './rules';
import type { AIDifficulty, GameState, PlayerId, PlayerMove } from './types';

function evaluateState(state: GameState, aiPlayer: PlayerId): number {
  const opp = getOpponent(aiPlayer);
  const aiScore = getNetPlayerScore(state, aiPlayer);
  const oppScore = getNetPlayerScore(state, opp);

  if (state.isGameOver) {
    const diff = aiScore - oppScore;
    if (diff > 0) return 10000 + diff * 50;
    if (diff < 0) return -10000 + diff * 50;
    return 0;
  }

  // Score difference is the primary driver
  let score = (aiScore - oppScore) * 18;

  // Territory stone control (important for endgame "thu quân, bán ruộng" & avoiding Hết Dân)
  const aiRowStones = getPlayerPits(aiPlayer).reduce(
    (sum, idx) => sum + state.board[idx].stones,
    0,
  );
  const oppRowStones = getPlayerPits(opp).reduce(
    (sum, idx) => sum + state.board[idx].stones,
    0,
  );
  score += (aiRowStones - oppRowStones) * 2.2;

  // Penalty for having very few non-empty pits (risk of Hết Dân)
  const aiActivePits = getPlayerPits(aiPlayer).filter((idx) => state.board[idx].stones > 0).length;
  const oppActivePits = getPlayerPits(opp).filter((idx) => state.board[idx].stones > 0).length;
  score += (aiActivePits - oppActivePits) * 3.5;

  // Immediate threat check: reward positions where opponent does NOT have an easy Quan capture
  // (Light tactical heuristic on Mandarin adjacency)
  for (const quanIdx of [LEFT_MANDARIN, RIGHT_MANDARIN]) {
    const q = state.board[quanIdx];
    if (q.hasMandarin || q.stones > 0) {
      const qValue = (q.hasMandarin ? state.rules.mandarinValue : 0) + q.stones;
      // Check if adjacent pits are empty (exposed Quan)
      const leftAdj = (quanIdx + 11) % 12;
      const rightAdj = (quanIdx + 1) % 12;
      const exposed = state.board[leftAdj].stones === 0 || state.board[rightAdj].stones === 0;
      if (exposed) {
        if (state.currentPlayer === aiPlayer) {
          score += qValue * 0.6;
        } else {
          score -= qValue * 0.9;
        }
      }
    }
  }

  return score;
}

function orderMoves(state: GameState, moves: PlayerMove[]) {
  return moves
    .map((move) => {
      const outcome = simulateMove(state, move);
      const priority =
        outcome.capturedMandarinIndices.length * 100 +
        outcome.totalPointsCaptured * 10 +
        outcome.maxCombo * 6;
      return { move, outcome, priority };
    })
    .sort((a, b) => b.priority - a.priority);
}

function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  aiPlayer: PlayerId,
): number {
  if (depth === 0 || state.isGameOver) {
    return evaluateState(state, aiPlayer);
  }

  const moves = getValidMoves(state);
  if (moves.length === 0) {
    return evaluateState(state, aiPlayer);
  }

  const ordered = orderMoves(state, moves);

  if (maximizing) {
    let maxEval = -Infinity;
    for (const { outcome } of ordered) {
      const val = minimax(outcome.nextState, depth - 1, alpha, beta, false, aiPlayer);
      if (val > maxEval) maxEval = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const { outcome } of ordered) {
      const val = minimax(outcome.nextState, depth - 1, alpha, beta, true, aiPlayer);
      if (val < minEval) minEval = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function chooseAIMove(
  state: GameState,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): PlayerMove | null {
  const moves = getValidMoves(state);
  if (moves.length === 0) return null;

  const aiPlayer = state.currentPlayer;

  if (difficulty === 'easy') {
    // Easy: 45% picks among top 2 immediate greedy moves, 55% random legal move
    const ordered = orderMoves(state, moves);
    if (rng() < 0.45 && ordered.length > 0) {
      const topPool = ordered.slice(0, Math.min(2, ordered.length));
      return topPool[Math.floor(rng() * topPool.length)].move;
    }
    return moves[Math.floor(rng() * moves.length)];
  }

  const depth = difficulty === 'medium' ? 3 : 5;
  const ordered = orderMoves(state, moves);

  let bestScore = -Infinity;
  let bestMoves: PlayerMove[] = [ordered[0].move];

  let alpha = -Infinity;
  const beta = Infinity;

  for (const { move, outcome } of ordered) {
    const score = minimax(outcome.nextState, depth - 1, alpha, beta, false, aiPlayer);
    if (score > bestScore + 1e-6) {
      bestScore = score;
      bestMoves = [move];
    } else if (Math.abs(score - bestScore) <= 1e-6) {
      bestMoves.push(move);
    }
    if (score > alpha) alpha = score;
  }

  // Tie-break naturally among equal best moves
  return bestMoves[Math.floor(rng() * bestMoves.length)];
}

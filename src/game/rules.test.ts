import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState,
  getNetPlayerScore,
  getValidMoves,
  LEFT_MANDARIN,
  previewMove,
  RIGHT_MANDARIN,
  simulateMove,
} from './rules';
import { chooseAIMove } from './ai';
import type { GameState } from './types';

function totalUniversePoints(state: GameState): number {
  const mv = state.rules.mandarinValue;
  const boardPoints = state.board.reduce(
    (sum, cell) => sum + cell.stones + (cell.hasMandarin ? mv : 0),
    0,
  );
  return boardPoints + getNetPlayerScore(state, 1) + getNetPlayerScore(state, 2);
}

test('initial state has 10 dân pits of 5 stones and 2 mandarin pits', () => {
  const state = createInitialState();
  assert.equal(state.board.length, 12);
  assert.equal(state.board[LEFT_MANDARIN].hasMandarin, true);
  assert.equal(state.board[LEFT_MANDARIN].stones, 0);
  assert.equal(state.board[RIGHT_MANDARIN].hasMandarin, true);
  assert.equal(state.board[RIGHT_MANDARIN].stones, 0);
  for (const idx of [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]) {
    assert.equal(state.board[idx].stones, 5);
    assert.equal(state.board[idx].hasMandarin, false);
  }
  assert.equal(totalUniversePoints(state), 70);
  assert.equal(getValidMoves(state).length, 10);
});

test('opening move sows, continues on non-empty pit, and conserves total points', () => {
  const state = createInitialState();
  // Player 1 picks pit 1 going right (+1): drops 5 stones into 2,3,4,5,6(Quan Phải).
  // Next cell after 6 is 7 (non-empty, 5 stones) -> picks up 7 and drops into 8,9,10,11,0(Quan Trái).
  // Next cell after 0 is 1 (now empty!), cell after 1 is 2 (6 stones!) -> captures pit 2!
  const outcome = simulateMove(state, { pitIndex: 1, direction: 'right' });
  assert.equal(outcome.totalPointsCaptured, 6);
  assert.equal(outcome.nextState.board[2].stones, 0);
  assert.equal(outcome.nextState.players[1].capturedStones, 6);
  assert.equal(outcome.nextState.currentPlayer, 2);
  assert.equal(totalUniversePoints(outcome.nextState), 70);
});

test('sowing stops when landing right before a non-empty Mandarin pit', () => {
  const state = createInitialState();
  // Put 2 stones in pit 4 going right (+1): drops on 5, stops? No: 4->5(1), 6(Quan Phải)(2)? Wait: 1 stone in pit 5 stops before 6?
  // Put 1 stone in pit 4 -> drops on 5 (Wait pit 5 has 5 stones). Put 1 stone in pit 4 and empty pit 5? No, put 2 stones in pit 3, drop at 4,5 -> next is 6 (Quan Phải, hasMandarin=true) -> Mất lượt!
  state.board[3].stones = 2;
  const outcome = simulateMove(state, { pitIndex: 3, direction: 'right' });
  assert.equal(outcome.totalPointsCaptured, 0);
  assert.equal(outcome.steps[outcome.steps.length - 1].type, 'stop');
  assert.equal(outcome.steps[outcome.steps.length - 1].pitIndex, RIGHT_MANDARIN);
});

test('multi-capture combo captures chained alternating empty-filled cells including Mandarin', () => {
  const state = createInitialState();
  // Clear all pits first
  for (const c of state.board) {
    c.stones = 0;
    c.hasMandarin = false;
  }
  state.board[LEFT_MANDARIN].hasMandarin = true;
  state.board[RIGHT_MANDARIN].hasMandarin = true;
  state.board[RIGHT_MANDARIN].stones = 2; // 12 points

  // Player 1 sows 1 stone from pit 3 to the right -> lands on pit 4.
  // Pit 5 is empty -> captures pit 6 (Quan Phải: 12 pts) -> pit 7 is empty -> captures pit 8 (4 stones) -> pit 9 is empty -> pit 10 is empty (stop!)
  state.board[3].stones = 1;
  state.board[8].stones = 4;
  // Keep one stone in P2 pit 11 so P2 doesn't trigger refill
  state.board[11].stones = 2;

  const outcome = simulateMove(state, { pitIndex: 3, direction: 'right' });
  assert.equal(outcome.maxCombo, 2);
  assert.deepEqual(outcome.capturedMandarinIndices, [RIGHT_MANDARIN]);
  assert.equal(outcome.totalPointsCaptured, 16); // 10 + 2 + 4
  assert.equal(outcome.nextState.board[RIGHT_MANDARIN].hasMandarin, false);
  assert.equal(outcome.nextState.board[RIGHT_MANDARIN].stones, 0);
  assert.equal(outcome.nextState.board[8].stones, 0);
});

test('noEarlyMandarin house rule blocks capturing Mandarin in first 2 turns or when no extra dân stones', () => {
  const state = createInitialState({ noEarlyMandarin: true });
  for (const c of state.board) {
    c.stones = 0;
    c.hasMandarin = false;
  }
  state.board[LEFT_MANDARIN].hasMandarin = true;
  state.board[RIGHT_MANDARIN].hasMandarin = true;
  state.board[3].stones = 1; // lands on 4, 5 empty, 6 is Quan Phải (0 extra stones, turnCount=0)
  state.board[9].stones = 3;

  const blockedOutcome = simulateMove(state, { pitIndex: 3, direction: 'right' });
  assert.equal(blockedOutcome.blockedEarlyMandarin, true);
  assert.equal(blockedOutcome.totalPointsCaptured, 0);
  assert.equal(blockedOutcome.nextState.board[RIGHT_MANDARIN].hasMandarin, true);

  // Now advance turnCount to 2 and add 1 extra dân stone to Quan Phải -> capture succeeds!
  state.turnCount = 2;
  state.board[RIGHT_MANDARIN].stones = 1;
  const allowedOutcome = simulateMove(state, { pitIndex: 3, direction: 'right' });
  assert.equal(allowedOutcome.blockedEarlyMandarin, false);
  assert.equal(allowedOutcome.totalPointsCaptured, 11);
  assert.equal(allowedOutcome.nextState.board[RIGHT_MANDARIN].hasMandarin, false);
});

test('Hết Dân rule refills 5 stones from own reserve or borrows with exact debt accounting', () => {
  const state = createInitialState();
  for (const c of state.board) {
    c.stones = 0;
    c.hasMandarin = false;
  }
  state.board[LEFT_MANDARIN].hasMandarin = true;
  state.board[RIGHT_MANDARIN].hasMandarin = true;
  state.board[1].stones = 1; // P1 drops on 2, 3 & 4 empty -> stop.
  // All P2 pits (7..11) are empty! P2 only has 2 captured stones, P1 has 47 captured stones.
  state.players[1].capturedStones = 47;
  state.players[2].capturedStones = 2;
  const initialTotal = totalUniversePoints(state);

  const outcome = simulateMove(state, { pitIndex: 1, direction: 'right' });
  assert.ok(outcome.nextPlayerRefill);
  assert.equal(outcome.nextPlayerRefill.player, 2);
  assert.equal(outcome.nextPlayerRefill.fromOwn, 2);
  assert.equal(outcome.nextPlayerRefill.borrowed, 3);
  assert.equal(outcome.nextState.players[2].debtToOpponent, 3);
  assert.equal(outcome.nextState.players[1].capturedStones, 44); // lent 3 physical stones
  for (const idx of [7, 8, 9, 10, 11]) {
    assert.equal(outcome.nextState.board[idx].stones, 1);
  }
  assert.equal(totalUniversePoints(outcome.nextState), initialTotal);
});

test('endgame triggers when both Mandarins are empty and distributes remaining row stones', () => {
  const state = createInitialState();
  for (const c of state.board) {
    c.stones = 0;
    c.hasMandarin = false;
  }
  // Only RIGHT_MANDARIN remains with 1 Mandarin
  state.board[RIGHT_MANDARIN].hasMandarin = true;
  state.board[1].stones = 4; // remains for P1
  state.board[3].stones = 1; // P1 sows right -> lands on 4, 5 empty -> captures RIGHT_MANDARIN (10 pts)
  state.board[9].stones = 7; // remains for P2

  const outcome = simulateMove(state, { pitIndex: 3, direction: 'right' });
  assert.equal(outcome.nextState.isGameOver, true);
  // P1 gets 10 (Quan) + 4 (pit 1) + 1 (pit 4) = 15; P2 gets 7 (pit 9)
  assert.equal(outcome.nextState.finalScores?.[1], 15);
  assert.equal(outcome.nextState.finalScores?.[2], 7);
  assert.equal(outcome.nextState.winner, 1);
});

test('previewMove accurately forecasts captures and landing cell', () => {
  const state = createInitialState();
  const prev = previewMove(state, { pitIndex: 1, direction: 'right' });
  assert.ok(prev);
  assert.equal(prev.willContinue, true);
  assert.equal(prev.expectedPoints, 6);
  assert.deepEqual(prev.willCaptureIndices, [2]);
});

test('AI chooses legal move and immediately grabs an exposed Mandarin on medium/hard', () => {
  const state = createInitialState();
  for (const c of state.board) {
    c.stones = 0;
    c.hasMandarin = false;
  }
  state.currentPlayer = 2;
  state.board[LEFT_MANDARIN].hasMandarin = true;
  state.board[RIGHT_MANDARIN].hasMandarin = true;
  // P2 pit 9 has 1 stone: going left (+1) lands on 10, 11 is empty -> captures LEFT_MANDARIN (10 pts)!
  state.board[9].stones = 1;
  state.board[7].stones = 2;
  state.board[2].stones = 5;

  const move = chooseAIMove(state, 'hard', () => 0.1);
  assert.ok(move);
  assert.equal(move.pitIndex, 9);
  assert.equal(move.direction, 'left');
});

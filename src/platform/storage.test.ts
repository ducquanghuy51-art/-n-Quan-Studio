import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../game/rules';
import { readMatch, writeMatch, readRecords, recordResult, type SavedMatch } from './storage';

const data = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => { data.set(key, value); },
} });

function match(): SavedMatch {
  const state = createInitialState();
  return {
    id: 'test-match', state, mode: 'ai', difficulty: 'medium', rules: state.rules, historyIndex: 0,
    history: [{ id: 'initial', turnNumber: 0, timestamp: '', player: null, pitLabel: '',
      directionLabel: '', resultText: '', isMandarinCapture: false, comboCount: 0,
      isRefillEvent: false, snapshot: state }],
  };
}

test('committed match round trips and invalid data is ignored', () => {
  data.clear();
  const m = match();
  assert.equal(writeMatch(m), true);
  assert.deepEqual(readMatch(), m);
  for (const key of data.keys()) data.set(key, '{"state":null}');
  assert.equal(readMatch(), null);
});

test('finished matches are recorded once', () => {
  data.clear();
  const m = match();
  m.state.isGameOver = true;
  m.state.winner = 1;
  m.state.finalScores = { 1: 30, 2: 20 };
  assert.equal(recordResult(m).length, 1);
  assert.equal(recordResult(m).length, 1);
  assert.deepEqual(readRecords()[0].scores, [30, 20]);
});

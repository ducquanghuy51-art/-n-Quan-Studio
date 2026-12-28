import type { AIDifficulty, GameMode, GameRules, GameState, HistoryEntry } from '../game/types';
import { getNetPlayerScore } from '../game/rules';

const MATCH_KEY = 'o_an_quan_studio_match_v1';
const RECORDS_KEY = 'o_an_quan_studio_records_v1';

export interface SavedMatch {
  id: string;
  state: GameState;
  history: HistoryEntry[];
  historyIndex: number;
  mode: GameMode;
  difficulty: AIDifficulty;
  rules: GameRules;
}

export interface MatchRecord {
  id: string;
  date: string;
  mode: GameMode;
  difficulty: AIDifficulty;
  scores: [number, number];
  winner: GameState['winner'];
}

export function makeMatchId(): string {
  return globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

function validState(s: GameState | undefined): s is GameState {
  return !!s && Array.isArray(s.board) && s.board.length === 12 &&
    s.board.every((c, i) => c.index === i && Number.isFinite(c.stones) && c.stones >= 0) &&
    !!s.players?.[1] && !!s.players?.[2] && (s.currentPlayer === 1 || s.currentPlayer === 2) &&
    !!s.rules && typeof s.isGameOver === 'boolean';
}

export function readMatch(): SavedMatch | null {
  try {
    const raw = localStorage.getItem(MATCH_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw) as SavedMatch;
    if (!m.id || !validState(m.state) || !Array.isArray(m.history) ||
      !m.history.length || !m.history.every(h => validState(h.snapshot)) ||
      !Number.isInteger(m.historyIndex) || m.historyIndex < 0 || m.historyIndex >= m.history.length ||
      !['ai', 'pvp'].includes(m.mode) || !['easy', 'medium', 'hard'].includes(m.difficulty) || !m.rules) return null;
    return m;
  } catch { return null; }
}

export function writeMatch(match: SavedMatch): boolean {
  try {
    const history = match.history.slice(0, match.historyIndex + 1).slice(-150);
    localStorage.setItem(MATCH_KEY, JSON.stringify({ ...match, history, historyIndex: history.length - 1 }));
    return true;
  } catch { return false; }
}

export function readRecords(): MatchRecord[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECORDS_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter(r => r && typeof r.id === 'string' &&
      Array.isArray(r.scores) && r.scores.length === 2).slice(0, 100) : [];
  } catch { return []; }
}

export function recordResult(match: SavedMatch): MatchRecord[] {
  const records = readRecords();
  if (!match.state.isGameOver || records.some(r => r.id === match.id)) return records;
  const state = match.state;
  const next: MatchRecord[] = [{
    id: match.id, date: new Date().toISOString(), mode: match.mode, difficulty: match.difficulty,
    scores: [state.finalScores?.[1] ?? getNetPlayerScore(state, 1), state.finalScores?.[2] ?? getNetPlayerScore(state, 2)] as [number, number],
    winner: state.winner,
  }, ...records].slice(0, 100);
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(next)); } catch { /* Storage unavailable. */ }
  return next;
}

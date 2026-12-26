import { chooseAIMove } from './ai';
import type { AIDifficulty, GameState, PlayerMove } from './types';

export interface AIWorkerRequest {
  requestId: number;
  state: GameState;
  difficulty: AIDifficulty;
}

export interface AIWorkerResponse {
  requestId: number;
  move: PlayerMove | null;
}

self.onmessage = (event: MessageEvent<AIWorkerRequest>) => {
  const { requestId, state, difficulty } = event.data;
  const move = chooseAIMove(state, difficulty);
  const response: AIWorkerResponse = { requestId, move };
  self.postMessage(response);
};

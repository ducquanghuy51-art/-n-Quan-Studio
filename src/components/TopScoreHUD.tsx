import type { CustomPalette, GameMode, GameState, ThemeId } from '../game/types';
import { getNetPlayerScore } from '../game/rules';
import { THEMES } from '../themes/themes';

interface Props {
  gameState: GameState; mode: GameMode; themeId: ThemeId; palette: CustomPalette;
  isAnimating: boolean; isAIThinking: boolean; paused: boolean;
}

export function PlayerStatusStrip({ gameState, mode, themeId, palette, isAnimating, isAIThinking, paused }: Props) {
  const theme = THEMES[themeId];
  const turn = paused ? 'Tạm dừng' : isAIThinking ? 'AI đang tính' : isAnimating ? 'Đang rải quân'
    : 'Lượt Bên ' + gameState.currentPlayer;
  const player = (id: 1 | 2) => {
    const p = gameState.players[id];
    const debt = p.debtToOpponent + p.debtToBank;
    const color = id === 1 ? palette.p1Color : palette.p2Color;
    return <div className={'studio-player ' + (gameState.currentPlayer === id ? 'is-current' : '')}>
      <span className="studio-player-mark" style={{ background: color }} aria-hidden="true" />
      <div className="studio-player-details">
        <span>{id === 2 && mode === 'ai' ? 'AI · Bên 2' : 'Bên ' + id}</span>
        {(p.capturedMandarins > 0 || debt > 0) && <small>
          {p.capturedMandarins > 0 && p.capturedMandarins + ' Quan'}{p.capturedMandarins > 0 && debt > 0 && ' · '}{debt > 0 && 'Nợ ' + debt}
        </small>}
      </div>
      <strong className="studio-player-score" data-testid={'p' + id + '-score'}>{getNetPlayerScore(gameState, id)}</strong>
    </div>;
  };
  return <div className="studio-player-strip" style={{ background: theme.ui.surface, borderColor: theme.ui.border, color: theme.ui.textPrimary }}>
    {player(1)}
    <div className="studio-turn-status" aria-live="polite">
      <strong data-testid="turn-indicator">{turn}</strong><small>Lượt {gameState.turnCount + 1}</small>
    </div>
    {player(2)}
  </div>;
}

export function TopScoreHUD(p: Props) {
  return <header data-studio-hud className="studio-centered-hud"><PlayerStatusStrip {...p} /></header>;
}

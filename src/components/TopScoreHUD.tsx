import { HelpCircle, Pause, Volume2, VolumeX } from 'lucide-react';
import type { CustomPalette, GameMode, GameState, ThemeId } from '../game/types';
import { getNetPlayerScore } from '../game/rules';
import { THEMES } from '../themes/themes';

interface TopScoreHUDProps {
  gameState: GameState;
  mode: GameMode;
  themeId: ThemeId;
  palette: CustomPalette;
  isAnimating: boolean;
  isAIThinking: boolean;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onOpenRules: () => void;
  onPause: () => void;
}

export function TopScoreHUD({
  gameState,
  mode,
  themeId,
  palette,
  isAnimating,
  isAIThinking,
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onOpenRules,
  onPause,
}: TopScoreHUDProps) {
  const theme = THEMES[themeId];
  const p1Score = getNetPlayerScore(gameState, 1);
  const p2Score = getNetPlayerScore(gameState, 2);
  const p1 = gameState.players[1];
  const p2 = gameState.players[2];
  const p1Debt = p1.debtToOpponent + p1.debtToBank;
  const p2Debt = p2.debtToOpponent + p2.debtToBank;

  const p2Label = mode === 'ai' ? 'AI (Bên 2)' : 'Bên 2';
  const activeTurnLabel = isAIThinking
    ? 'AI đang tính nước...'
    : isAnimating
      ? 'Đang rải quân...'
      : gameState.currentPlayer === 1
        ? 'Lượt Bên 1'
        : `Lượt ${p2Label}`;

  return (
    <div data-studio-hud className="fixed top-3 left-3 right-3 z-20 flex items-start justify-between gap-3 pointer-events-none">
      {/* Compact Unified Scoreboard Strip (Top Left-Center) */}
      <div
        className="flex flex-wrap items-center gap-3 sm:gap-5 px-4 py-2.5 rounded-xl border shadow-lg pointer-events-auto"
        style={{
          backgroundColor: theme.ui.surface,
          borderColor: theme.ui.border,
          color: theme.ui.textPrimary,
        }}
      >
        {/* Player 1 */}
        <div
          className="flex items-center gap-2.5 pr-3 sm:pr-4 border-r"
          style={{
            borderColor: theme.ui.border,
            opacity: gameState.currentPlayer === 1 ? 1 : 0.72,
          }}
        >
          <span
            className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/30"
            style={{ backgroundColor: palette.p1Color }}
            aria-hidden="true"
          />
          <div className="leading-tight">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: theme.ui.textMuted }}>
              <span>Bên 1</span>
              {p1.capturedMandarins > 0 && (
                <span>· {p1.capturedMandarins} Quan</span>
              )}
              {p1Debt > 0 && (
                <span className={theme.isDark ? 'text-amber-400 font-semibold' : 'text-amber-700 font-semibold'}>
                  · Nợ {p1Debt}
                </span>
              )}
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold leading-none mt-0.5" data-testid="p1-score">
              {p1Score}
            </div>
          </div>
        </div>

        {/* Turn Status Indicator (Clean typography, zero pulsing dots) */}
        <div className="flex flex-col items-center min-w-[106px] text-center">
          <span className="text-[11px] font-medium" style={{ color: theme.ui.textMuted }}>
            Lượt {gameState.turnCount + 1}
          </span>
          <span
            className="text-xs sm:text-sm font-bold whitespace-nowrap"
            style={{
              color:
                gameState.currentPlayer === 1 ? palette.p1Color : palette.p2Color,
            }}
            data-testid="turn-indicator"
          >
            {activeTurnLabel}
          </span>
        </div>

        {/* Player 2 */}
        <div
          className="flex items-center gap-2.5 pl-3 sm:pl-4 border-l"
          style={{
            borderColor: theme.ui.border,
            opacity: gameState.currentPlayer === 2 ? 1 : 0.72,
          }}
        >
          <div className="leading-tight text-right">
            <div className="flex items-center justify-end gap-1.5 text-[11px] font-semibold" style={{ color: theme.ui.textMuted }}>
              {p2Debt > 0 && (
                <span className={theme.isDark ? 'text-amber-400 font-semibold' : 'text-amber-700 font-semibold'}>
                  Nợ {p2Debt} ·
                </span>
              )}
              {p2.capturedMandarins > 0 && (
                <span>{p2.capturedMandarins} Quan ·</span>
              )}
              <span>{p2Label}</span>
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold leading-none mt-0.5" data-testid="p2-score">
              {p2Score}
            </div>
          </div>
          <span
            className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/30"
            style={{ backgroundColor: palette.p2Color }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Top-Right Compact Utility Controls */}
      <div
        className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border shadow-lg pointer-events-auto"
        style={{
          backgroundColor: theme.ui.surface,
          borderColor: theme.ui.border,
          color: theme.ui.textPrimary,
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenRules();
          }}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
          aria-label="Mở bảng hướng dẫn luật chơi"
        >
          <HelpCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Luật chơi</span>
        </button>

        <div className="flex items-center gap-1.5 px-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="Âm lượng hiệu ứng"
            className="hidden md:block w-16 accent-amber-500 cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Tạm dừng trò chơi"
          title="Tạm dừng (Esc / P)"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

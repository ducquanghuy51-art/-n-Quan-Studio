import { motion } from 'framer-motion';
import { Home, Play, RotateCcw, Trophy } from 'lucide-react';
import type { CustomPalette, GameMode, GameState, ThemeId } from '../game/types';
import { getNetPlayerScore } from '../game/rules';
import { THEMES } from '../themes/themes';

interface PauseModalProps {
  themeId: ThemeId;
  onResume: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
}

export function PauseModal({
  themeId,
  onResume,
  onRestart,
  onBackToTitle,
}: PauseModalProps) {
  const theme = THEMES[themeId];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 5, 4, 0.74)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Tạm dừng ván đấu"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        className="w-full max-w-sm rounded-2xl border p-6 shadow-2xl text-center flex flex-col gap-4"
        style={{
          backgroundColor: theme.ui.surfaceElevated,
          borderColor: theme.ui.border,
          color: theme.ui.textPrimary,
        }}
      >
        <h2 className="font-display font-bold text-2xl">Tạm Dừng</h2>
        <p className="text-xs" style={{ color: theme.ui.textMuted }}>
          Trận đấu được giữ nguyên trạng thái. Nhấn Esc hoặc Tiếp tục để quay lại bàn cờ.
        </p>

        <div className="flex flex-col gap-2.5 mt-1">
          <button
            type="button"
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-bold cursor-pointer"
            style={{ backgroundColor: theme.ui.accent, color: theme.ui.accentText }}
          >
            <Play className="w-4 h-4" />
            <span>Tiếp tục chơi</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer"
            style={{ borderColor: theme.ui.border }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi ván mới</span>
          </button>

          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer"
            style={{ borderColor: theme.ui.border, color: theme.ui.textMuted }}
          >
            <Home className="w-4 h-4" />
            <span>Màn hình chính</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

interface GameOverModalProps {
  gameState: GameState;
  mode: GameMode;
  themeId: ThemeId;
  palette: CustomPalette;
  onPlayAgain: () => void;
  onBackToTitle: () => void;
}

export function GameOverModal({
  gameState,
  mode,
  themeId,
  palette,
  onPlayAgain,
  onBackToTitle,
}: GameOverModalProps) {
  const theme = THEMES[themeId];
  const s1 = gameState.finalScores?.[1] ?? getNetPlayerScore(gameState, 1);
  const s2 = gameState.finalScores?.[2] ?? getNetPlayerScore(gameState, 2);
  const p1 = gameState.players[1];
  const p2 = gameState.players[2];
  const mv = gameState.rules.mandarinValue;
  const p2Name = mode === 'ai' ? 'AI (Bên 2)' : 'Bên 2';

  const headline =
    gameState.winner === 'draw'
      ? 'Hòa Nhau Kịch Tính!'
      : gameState.winner === 1
        ? mode === 'ai'
          ? 'Chiến Thắng Rực Rỡ!'
          : 'Bên 1 Chiến Thắng!'
        : mode === 'ai'
          ? 'AI Giành Chiến Thắng!'
          : 'Bên 2 Chiến Thắng!';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 5, 4, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Tổng kết ván đấu"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl border p-6 shadow-2xl flex flex-col gap-5"
        style={{
          backgroundColor: theme.ui.surfaceElevated,
          borderColor: theme.ui.accent,
          color: theme.ui.textPrimary,
        }}
      >
        <div className="text-center flex flex-col items-center gap-1.5">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center border"
            style={{ borderColor: theme.ui.accent, backgroundColor: 'rgba(229,169,60,0.16)' }}
          >
            <Trophy className="w-6 h-6" style={{ color: theme.ui.accent }} />
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">{headline}</h2>
          <p className="text-xs" style={{ color: theme.ui.textMuted }}>
            Hết Quan, tàn dân, thu quân · Tổng {gameState.turnCount} lượt đi
          </p>
        </div>

        {/* Score Breakdown Table */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: 1 as const, label: 'Bên 1', score: s1, p: p1, color: palette.p1Color },
            { id: 2 as const, label: p2Name, score: s2, p: p2, color: palette.p2Color },
          ].map((row) => {
            const isWin = gameState.winner === row.id;
            const debt = row.p.debtToOpponent + row.p.debtToBank;
            return (
              <div
                key={row.id}
                className="p-3.5 rounded-xl border flex flex-col gap-1.5"
                style={{
                  borderColor: isWin ? theme.ui.accent : theme.ui.border,
                  backgroundColor: isWin ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.14)',
                }}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span
                    className="w-3 h-3 rounded-xs shrink-0"
                    style={{ backgroundColor: row.color }}
                  />
                  <span>{row.label}</span>
                </div>
                <div className="font-mono-num text-3xl font-bold">{row.score}</div>
                <div className="text-[11px] flex flex-col gap-0.5" style={{ color: theme.ui.textMuted }}>
                  <span>Quân Dân: {row.p.capturedStones}đ</span>
                  <span>
                    Quân Quan: {row.p.capturedMandarins} ({row.p.capturedMandarins * mv}đ)
                  </span>
                  {debt > 0 && <span className="text-amber-400">Trừ nợ vay: -{debt}đ</span>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-bold cursor-pointer"
            style={{ backgroundColor: theme.ui.accent, color: theme.ui.accentText }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi lại</span>
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer"
            style={{ borderColor: theme.ui.border }}
          >
            <Home className="w-4 h-4" />
            <span>Trang chủ</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FastForward, Redo2, Rewind, Undo2, X } from 'lucide-react';
import type { CustomPalette, HistoryEntry, ThemeId } from '../game/types';
import { THEMES } from '../themes/themes';

interface HistoryDrawerProps {
  themeId: ThemeId;
  palette: CustomPalette;
  history: HistoryEntry[];
  currentIndex: number;
  onJumpTo: (index: number) => void;
  onUndoOne: () => void;
  onUndoTwo: () => void;
  onRedoOne: () => void;
  onClose: () => void;
}

export function HistoryDrawer({
  themeId,
  palette,
  history,
  currentIndex,
  onJumpTo,
  onUndoOne,
  onUndoTwo,
  onRedoOne,
  onClose,
}: HistoryDrawerProps) {
  const theme = THEMES[themeId];
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!list || !current) return;
    const top = current.offsetTop;
    if (top < list.scrollTop) list.scrollTo({ top, behavior: 'smooth' });
    else if (top + current.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: top + current.offsetHeight - list.clientHeight, behavior: 'smooth' });
    }
  }, [history.length, currentIndex]);

  return (
    <motion.aside
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -8 }}
      transition={{ duration: 0.2 }}
      className="studio-history-panel"
      style={{
        backgroundColor: theme.ui.surfaceElevated,
        borderColor: theme.ui.border,
        color: theme.ui.textPrimary,
      }}
      aria-label="Lịch sử nước đi và tua thời gian"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: theme.ui.border }}
      >
        <div>
          <h2 className="font-display font-bold text-base">Lịch Sử Nước Đi</h2>
          <p className="text-[11px]" style={{ color: theme.ui.textMuted }}>
            Chọn một mốc để xem lại ván
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          aria-label="Đóng bảng lịch sử"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Time-Travel Toolbar */}
      <div
        className="grid grid-cols-3 gap-1.5 px-3 py-2.5 border-b"
        style={{ borderColor: theme.ui.border }}
      >
        <button
          type="button"
          disabled={currentIndex < 2}
          onClick={onUndoTwo}
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border text-xs font-semibold disabled:opacity-35 hover:bg-white/10 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          style={{ borderColor: theme.ui.border }}
          title="Lùi 2 lượt (cả 2 bên)"
        >
          <Rewind className="w-3.5 h-3.5" />
          <span>Lùi 2 bên</span>
        </button>
        <button
          type="button"
          disabled={currentIndex < 1}
          onClick={onUndoOne}
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border text-xs font-semibold disabled:opacity-35 hover:bg-white/10 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          style={{ borderColor: theme.ui.border }}
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span>Đi lại</span>
        </button>
        <button
          type="button"
          disabled={currentIndex >= history.length - 1}
          onClick={onRedoOne}
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border text-xs font-semibold disabled:opacity-35 hover:bg-white/10 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          style={{ borderColor: theme.ui.border }}
        >
          <Redo2 className="w-3.5 h-3.5" />
          <span>Đi tiếp</span>
        </button>
      </div>

      {/* Timeline List */}
      <div ref={listRef} className="studio-history-list studio-scroll">
        {history.map((entry, idx) => {
          const isCurrent = idx === currentIndex;
          const isFuture = idx > currentIndex;
          const playerColor =
            entry.player === 1
              ? palette.p1Color
              : entry.player === 2
                ? palette.p2Color
                : theme.ui.accent;

          return (
            <button
              key={entry.id}
              type="button"
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => onJumpTo(idx)}
              className="w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer"
              style={{
                borderColor: isCurrent ? theme.ui.accent : theme.ui.border,
                backgroundColor: isCurrent
                  ? 'rgba(255,255,255,0.12)'
                  : 'rgba(0,0,0,0.12)',
                opacity: isFuture ? 0.48 : 1,
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: playerColor }}
                  />
                  <span>
                    {entry.turnNumber === 0
                      ? 'Khởi tạo bàn cờ'
                      : `Lượt ${entry.turnNumber} · Bên ${entry.player}`}
                  </span>
                </div>
                <span className="font-mono-num opacity-70">{entry.timestamp}</span>
              </div>

              {entry.turnNumber > 0 ? (
                <div className="text-xs leading-snug">
                  <span className="font-semibold">
                    Rải {entry.pitLabel} ({entry.directionLabel})
                  </span>
                  <span style={{ color: theme.ui.textMuted }}> → </span>
                  <span
                    className={
                      entry.isMandarinCapture
                        ? theme.isDark
                          ? 'font-bold text-amber-300'
                          : 'font-bold text-amber-700'
                        : entry.comboCount >= 2
                          ? theme.isDark
                            ? 'font-bold text-orange-300'
                            : 'font-bold text-orange-700'
                          : ''
                    }
                  >
                    {entry.resultText}
                  </span>
                </div>
              ) : (
                <div className="text-xs" style={{ color: theme.ui.textMuted }}>
                  {entry.resultText}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Status Footer */}
      {currentIndex < history.length - 1 && (
        <div
          className="px-3 py-2 border-t flex items-center justify-between text-[11px]"
          style={{ borderColor: theme.ui.border, color: theme.ui.textMuted }}
        >
          <span>Đang xem lại quá khứ (Mốc {currentIndex}/{history.length - 1})</span>
          <button
            type="button"
            onClick={() => onJumpTo(history.length - 1)}
            className="flex items-center gap-1 font-semibold underline cursor-pointer"
            style={{ color: theme.ui.accent }}
          >
            <FastForward className="w-3 h-3" />
            <span>Hiện tại</span>
          </button>
        </div>
      )}
    </motion.aside>
  );
}

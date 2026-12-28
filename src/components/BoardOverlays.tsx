import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type {
  BoardCell,
  CustomPalette,
  GameMode,
  MovePreview,
  PlayerId,
  ScreenDirection,
  ThemeId,
} from '../game/types';
import { getPitDisplayLabel, getPlayerPits } from '../game/rules';
import type { ProjectedCellCoord } from '../scene/BoardScene3D';
import { THEMES } from '../themes/themes';

export interface DramaBanner {
  id: number;
  title: string;
  subtitle: string;
  tone: 'mandarin' | 'combo' | 'warning' | 'info';
}

interface BoardOverlaysProps {
  board: BoardCell[];
  coords: ProjectedCellCoord[];
  currentPlayer: PlayerId;
  mode: GameMode;
  themeId: ThemeId;
  palette: CustomPalette;
  mandarinValue: number;
  isAnimating: boolean;
  isAIThinking: boolean;
  selectedPit: number | null;
  previewEnabled: boolean;
  activePreview: MovePreview | null;
  banner: DramaBanner | null;
  onSelectPit: (pitIndex: number) => void;
  onHoverDirection: (dir: ScreenDirection | null) => void;
  onExecuteMove: (pitIndex: number, dir: ScreenDirection) => void;
  onCancelSelection: () => void;
}

export function BoardOverlays({
  board,
  coords,
  currentPlayer,
  mode,
  themeId,
  palette,
  mandarinValue,
  isAnimating,
  isAIThinking,
  selectedPit,
  previewEnabled,
  activePreview,
  banner,
  onSelectPit,
  onHoverDirection,
  onExecuteMove,
  onCancelSelection,
}: BoardOverlaysProps) {
  const theme = THEMES[themeId];
  const humanCanInteract =
    !isAnimating && !isAIThinking && (mode === 'pvp' || currentPlayer === 1);
  const validPits = humanCanInteract ? getPlayerPits(currentPlayer) : [];

  const selectedCoord =
    selectedPit !== null ? coords.find((c) => c.index === selectedPit) : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {/* Projected Stone Count Badges & Accessible Pit Triggers */}
      {coords.map((pt) => {
        if (!pt.visible) return null;
        const cell = board[pt.index];
        if (!cell) return null;

        const isSelectable = validPits.includes(cell.index) && cell.stones > 0;
        const isSelected = selectedPit === cell.index;
        const totalDisplay = cell.isMandarin
          ? cell.stones + (cell.hasMandarin ? mandarinValue : 0)
          : cell.stones;

        const pitAccent =
          cell.index >= 1 && cell.index <= 5
            ? palette.p1Color
            : cell.index >= 7 && cell.index <= 11
              ? palette.p2Color
              : palette.mandarinColor;

        // Offset badge slightly below/above pit center so 3D stones remain clearly visible
        const offsetY = cell.isMandarin ? 50 : cell.index <= 5 ? 42 : -40;

        return (
          <div
            key={cell.index}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${pt.x}px`,
              top: `${pt.y + offsetY}px`,
            }}
          >
            {isSelectable ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPit(cell.index);
                }}
                data-studio-pit
                aria-label={`Chọn ${getPitDisplayLabel(cell.index)} (${cell.stones} quân)`}
                className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono-num text-xs font-bold shadow-md transition-transform hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: isSelected ? pitAccent : theme.ui.badgeBg,
                  color: isSelected ? '#ffffff' : theme.ui.badgeText,
                  borderColor: isSelected ? '#ffffff' : pitAccent,
                }}
              >
                <span className="text-[10px] opacity-80 font-sans">
                  {getPitDisplayLabel(cell.index)}
                </span>
                <span>{cell.stones}</span>
              </button>
            ) : (
              <div
                className="flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono-num text-xs font-bold shadow"
                style={{
                  backgroundColor: theme.ui.badgeBg,
                  color: cell.isMandarin && cell.hasMandarin ? '#fcd34d' : theme.ui.badgeText,
                  borderColor: cell.isMandarin ? palette.mandarinColor : 'rgba(255,255,255,0.16)',
                  opacity: totalDisplay === 0 ? 0.52 : 0.94,
                }}
              >
                {cell.isMandarin && (
                  <span className="text-[10px] font-sans opacity-85">
                    {cell.index === 0 ? 'Quan T' : 'Quan P'}
                  </span>
                )}
                <span>{totalDisplay}</span>
              </div>
            )}
          </div>
        );
      })}

      {/* Left / Right Sow Direction Selector anchored above selected pit */}
      <AnimatePresence>
        {selectedPit !== null && selectedCoord && humanCanInteract && (
          <motion.div
            key={`dir-${selectedPit}`}
            initial={{ opacity: 0, scale: 0.9, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 6 }}
            transition={{ duration: 0.16 }}
            className="absolute -translate-x-1/2 -translate-y-full pointer-events-auto flex flex-col items-center gap-1.5"
            style={{
              left: `${Math.max(150, Math.min(window.innerWidth - 150, selectedCoord.x))}px`,
              top: `${Math.max(130, selectedCoord.y - 24)}px`,
            }}
          >
            <div
              className="flex items-center gap-1.5 p-1.5 rounded-xl border shadow-2xl"
              style={{
                backgroundColor: theme.ui.surfaceElevated,
                borderColor: theme.ui.accent,
                color: theme.ui.textPrimary,
              }}
            >
              <button
                type="button"
                onMouseEnter={() => onHoverDirection('left')}
                onMouseLeave={() => onHoverDirection(null)}
                onClick={() => onExecuteMove(selectedPit, 'left')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-transform hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: theme.ui.accent,
                  color: theme.ui.accentText,
                }}
                aria-label={`Rải ${getPitDisplayLabel(selectedPit)} sang Trái`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Trái</span>
              </button>

              <button
                type="button"
                onClick={onCancelSelection}
                className="px-2 py-2 text-[11px] font-semibold opacity-75 hover:opacity-100 cursor-pointer"
                aria-label="Hủy chọn ô"
              >
                {getPitDisplayLabel(selectedPit)}
              </button>

              <button
                type="button"
                onMouseEnter={() => onHoverDirection('right')}
                onMouseLeave={() => onHoverDirection(null)}
                onClick={() => onExecuteMove(selectedPit, 'right')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-transform hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: theme.ui.accent,
                  color: theme.ui.accentText,
                }}
                aria-label={`Rải ${getPitDisplayLabel(selectedPit)} sang Phải`}
              >
                <span>Phải</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Live Hover Preview Tooltip */}
            {previewEnabled && activePreview && (
              <div
                className="px-3 py-1 rounded-lg border text-[11px] font-medium shadow-lg whitespace-nowrap"
                style={{
                  backgroundColor: theme.ui.badgeBg,
                  borderColor: theme.ui.border,
                  color: theme.ui.badgeText,
                }}
              >
                Dừng ở {getPitDisplayLabel(activePreview.landingIndex)}
                {activePreview.expectedPoints > 0
                  ? ` · Dự kiến ăn +${activePreview.expectedPoints} điểm`
                  : activePreview.blockedEarlyMandarin
                    ? ' · Quan non chưa được ăn'
                    : ' · Mất lượt'}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dramatic Calligraphy Event Banner ("ĂN QUAN!", "ĂN KÉP x2!", "HẾT DÂN!") */}
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, scale: 0.72, y: -18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.06, y: -12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center"
            role="status"
            aria-live="polite"
          >
            <div
              className="px-7 py-3.5 rounded-2xl border-2 shadow-2xl"
              style={{
                backgroundColor:
                  banner.tone === 'mandarin'
                    ? 'rgba(116, 22, 16, 0.96)'
                    : banner.tone === 'combo'
                      ? 'rgba(110, 46, 14, 0.96)'
                      : banner.tone === 'warning'
                        ? 'rgba(120, 53, 15, 0.96)'
                        : theme.ui.surfaceElevated,
                borderColor:
                  banner.tone === 'mandarin'
                    ? '#fbbf24'
                    : banner.tone === 'combo'
                      ? '#fb923c'
                      : banner.tone === 'warning'
                        ? '#f59e0b'
                        : theme.ui.accent,
              }}
            >
              <div
                className="font-display font-extrabold text-2xl sm:text-4xl tracking-wide text-stroke-dark whitespace-nowrap"
                style={{
                  color:
                    banner.tone === 'mandarin'
                      ? '#fde047'
                      : banner.tone === 'combo'
                        ? '#fed7aa'
                        : '#fef3c7',
                }}
              >
                {banner.title}
              </div>
              {banner.subtitle && (
                <div className="text-xs sm:text-sm font-semibold mt-0.5 text-amber-100/95">
                  {banner.subtitle}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

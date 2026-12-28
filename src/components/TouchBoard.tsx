import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, History, Pause, Play, RotateCcw, Volume2, VolumeX, Palette, Eye, EyeOff, Undo2 } from 'lucide-react';
import type { BoardCell, CustomPalette, GameMode, GameState, ScreenDirection, ThemeId } from '../game/types';
import { getNetPlayerScore, getPlayerPits, getPitDisplayLabel, previewMove } from '../game/rules';
import { THEMES, THEME_LIST } from '../themes/themes';

const compactQuery = '(max-width: 700px), (max-height: 500px) and (max-width: 1000px)';
export function useCompactLayout(): boolean {
  const [compact, setCompact] = useState(() => window.matchMedia(compactQuery).matches);
  useEffect(() => {
    const media = window.matchMedia(compactQuery);
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return compact;
}

interface Props {
  board: BoardCell[]; gameState: GameState; mode: GameMode; themeId: ThemeId; palette: CustomPalette;
  selectedPit: number | null; isAnimating: boolean; isAIThinking: boolean; muted: boolean;
  paused: boolean; canUndo: boolean; previewEnabled: boolean;
  onSelectPit: (index: number) => void; onMove: (index: number, direction: ScreenDirection) => void;
  onCancel: () => void; onPause: () => void; onMute: () => void; onRules: () => void;
  onHistory: () => void; onUndo: () => void; onPalette: () => void;
  onTheme: (id: ThemeId) => void; onPreview: () => void;
}

export function TouchBoard(p: Props) {
  const theme = THEMES[p.themeId];
  const valid = !p.paused && !p.isAnimating && !p.isAIThinking &&
    (p.mode === 'pvp' || p.gameState.currentPlayer === 1) ? getPlayerPits(p.gameState.currentPlayer) : [];
  const positions = [
    { index: 0, col: 1, row: 1, span: 2 },
    { index: 6, col: 7, row: 1, span: 2 },
    ...[11, 10, 9, 8, 7].map((index, i) => ({ index, col: i + 2, row: 1, span: 1 })),
    ...[1, 2, 3, 4, 5].map((index, i) => ({ index, col: i + 2, row: 2, span: 1 })),
  ];
  const leftPreview = p.previewEnabled && p.selectedPit !== null ? previewMove(p.gameState, { pitIndex: p.selectedPit, direction: 'left' }) : null;
  const rightPreview = p.previewEnabled && p.selectedPit !== null ? previewMove(p.gameState, { pitIndex: p.selectedPit, direction: 'right' }) : null;
  const nextTheme = () => {
    const index = THEME_LIST.findIndex(t => t.id === p.themeId);
    p.onTheme(THEME_LIST[(index + 1) % THEME_LIST.length].id);
  };
  return (
    <section className="studio-touch-game" style={{ background: theme.bgColor, color: theme.ui.textPrimary }} aria-label="Bàn Ô Ăn Quan">
      <header className="studio-touch-header">
        <div className="studio-touch-score" style={{ borderColor: p.palette.p1Color }}>
          <span>Bên 1</span><strong>{getNetPlayerScore(p.gameState, 1)}</strong>
        </div>
        <div className="studio-touch-turn" aria-live="polite">
          <strong>{p.isAIThinking ? 'AI đang tính' : p.paused ? 'Tạm dừng' : 'Lượt Bên ' + p.gameState.currentPlayer}</strong>
          <small>Ván · {p.gameState.turnCount}</small>
        </div>
        <div className="studio-touch-score" style={{ borderColor: p.palette.p2Color }}>
          <span>Bên 2</span><strong>{getNetPlayerScore(p.gameState, 2)}</strong>
        </div>
      </header>
      <div className="studio-touch-center">
        <div className="studio-touch-grid" aria-label="Các ô trên bàn cờ">
          {positions.map(({ index, col, row, span }) => {
            const cell = p.board[index];
            const selectable = valid.includes(index) && cell.stones > 0;
            const selected = p.selectedPit === index;
            const color = cell.isMandarin ? p.palette.mandarinColor : index <= 5 ? p.palette.p1Color : p.palette.p2Color;
            return <button key={index} type="button" disabled={!selectable}
              aria-pressed={selected} aria-label={getPitDisplayLabel(index) + ', ' + cell.stones + ' quân' + (cell.hasMandarin ? ', có Quan' : '')}
              onClick={() => p.onSelectPit(index)}
              className={'studio-touch-pit' + (cell.isMandarin ? ' is-mandarin' : '') + (selected ? ' is-selected' : '')}
              style={{ gridColumn: col, gridRow: row + ' / span ' + span, borderColor: color, color: theme.ui.textPrimary,
                background: selected ? color + '55' : theme.ui.surfaceElevated }}>
              <small>{cell.isMandarin ? (index === 0 ? 'Quan trái' : 'Quan phải') : getPitDisplayLabel(index)}</small>
              <strong>{cell.stones}</strong>
              {cell.hasMandarin && <span className="studio-mandarin-mark" aria-hidden="true">◆</span>}
            </button>;
          })}
        </div>
        <div className="studio-touch-directions" aria-live="polite">
          {p.selectedPit !== null && !p.paused ? <>
            <button type="button" onClick={() => p.onMove(p.selectedPit!, 'left')}><ArrowLeft size={18} /> Trái {leftPreview && <small>+{leftPreview.expectedPoints}</small>}</button>
            <button type="button" onClick={p.onCancel} className="studio-touch-cancel">Hủy</button>
            <button type="button" onClick={() => p.onMove(p.selectedPit!, 'right')}>Phải {rightPreview && <small>+{rightPreview.expectedPoints}</small>} <ArrowRight size={18} /></button>
          </> : <p>{p.isAnimating ? 'Đang rải quân…' : p.isAIThinking ? 'Chờ AI đi quân' : 'Chọn một ô có quân để rải'}</p>}
        </div>
      </div>
      <nav className="studio-touch-tools" aria-label="Điều khiển ván">
        <button type="button" onClick={p.onPause} aria-label={p.paused ? 'Tiếp tục' : 'Tạm dừng'} title={p.paused ? 'Tiếp tục' : 'Tạm dừng'}>{p.paused ? <Play /> : <Pause />}</button>
        <button type="button" onClick={p.onMute} aria-label={p.muted ? 'Bật âm thanh' : 'Tắt âm thanh'} title="Âm thanh">{p.muted ? <VolumeX /> : <Volume2 />}</button>
        <button type="button" onClick={p.onUndo} disabled={!p.canUndo} aria-label="Hoàn tác" title="Hoàn tác"><Undo2 /></button>
        <button type="button" onClick={p.onHistory} aria-label="Lịch sử" title="Lịch sử"><History /></button>
        <button type="button" onClick={p.onPalette} aria-label="Phối màu" title="Phối màu"><Palette /></button>
        <button type="button" onClick={nextTheme} aria-label="Đổi giao diện" title="Đổi giao diện"><RotateCcw /></button>
        <button type="button" onClick={p.onPreview} aria-label="Bật hoặc tắt dự đoán" title="Dự đoán">{p.previewEnabled ? <Eye /> : <EyeOff />}</button>
        <button type="button" onClick={p.onRules} aria-label="Luật chơi" title="Luật chơi"><BookOpen /></button>
      </nav>
    </section>
  );
}

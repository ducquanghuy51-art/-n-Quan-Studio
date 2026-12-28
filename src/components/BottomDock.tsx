import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Gauge,
  History,
  Palette,
  Redo2,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import type { AnimationSpeed, CameraMode, ThemeId } from '../game/types';
import { THEME_LIST, THEMES } from '../themes/themes';

interface BottomDockProps {
  collapsed: boolean;
  themeId: ThemeId;
  cameraMode: CameraMode;
  animSpeed: AnimationSpeed;
  previewEnabled: boolean;
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
  activeDrawer: 'none' | 'history' | 'palette';
  onToggleCollapse: () => void;
  onThemeChange: (id: ThemeId) => void;
  onCameraModeChange: (mode: CameraMode) => void;
  onSpeedChange: (speed: AnimationSpeed) => void;
  onTogglePreview: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onRestart: () => void;
  onToggleDrawer: (drawer: 'history' | 'palette') => void;
}

export function BottomDock({
  collapsed,
  themeId,
  cameraMode,
  animSpeed,
  previewEnabled,
  canUndo,
  canRedo,
  historyCount,
  activeDrawer,
  onToggleCollapse,
  onThemeChange,
  onCameraModeChange,
  onSpeedChange,
  onTogglePreview,
  onUndo,
  onRedo,
  onRestart,
  onToggleDrawer,
}: BottomDockProps) {
  const theme = THEMES[themeId];

  const cycleSpeed = () => {
    const next: AnimationSpeed =
      animSpeed === 'slow' ? 'normal' : animSpeed === 'normal' ? 'fast' : 'slow';
    onSpeedChange(next);
  };

  const speedLabel =
    animSpeed === 'slow' ? 'Chậm' : animSpeed === 'fast' ? 'Nhanh' : 'Vừa';

  return (
    <div data-studio-dock className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-max max-w-[96vw] pointer-events-none">
      {/* Collapse / Expand Cinema Toggle */}
      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleCollapse();
        }}
        className="pointer-events-auto mb-1.5 flex items-center gap-1 px-3 py-1 rounded-lg border text-[11px] font-semibold shadow transition-colors cursor-pointer whitespace-nowrap"
        style={{
          backgroundColor: theme.ui.surface,
          borderColor: theme.ui.border,
          color: theme.ui.textMuted,
        }}
        aria-label={collapsed ? 'Mở bảng điều khiển' : 'Ẩn bảng điều khiển'}
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Mở điều khiển (H)' : 'Ẩn điều khiển (H)'}</span>
      </button>

      {/* Main Horizontal Control Dock */}
      {!collapsed && (
        <div
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl border shadow-2xl"
          style={{
            backgroundColor: theme.ui.surface,
            borderColor: theme.ui.border,
            color: theme.ui.textPrimary,
          }}
        >
          {/* 4-Theme Selector */}
          <div
            className="flex items-center gap-1 p-0.5 rounded-lg border"
            style={{ borderColor: theme.ui.border, backgroundColor: 'rgba(0,0,0,0.18)' }}
            role="group"
            aria-label="Chọn chủ đề bàn cờ"
          >
            {THEME_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onThemeChange(t.id);
                }}
                className="px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: themeId === t.id ? theme.ui.accent : 'transparent',
                  color: themeId === t.id ? theme.ui.accentText : theme.ui.textMuted,
                }}
              >
                {t.id === 'heritage-wood'
                  ? 'Gỗ Hương'
                  : t.id === 'imperial-jade'
                    ? 'Ngọc Bích'
                    : t.id === 'terracotta'
                      ? 'Sân Gạch'
                      : 'Cyberpunk'}
              </button>
            ))}
          </div>

          <div className="hidden sm:block w-px h-5 opacity-25 bg-current" />

          {/* Camera Toggle: 3D Isometric vs 2D Top-Down */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCameraModeChange(cameraMode === 'isometric' ? 'topdown' : 'isometric');
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            style={{ borderColor: theme.ui.border }}
            aria-label="Chuyển góc nhìn 3D và 2D"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{cameraMode === 'isometric' ? '3D Điện ảnh' : '2D Trên xuống'}</span>
          </button>

          {/* Sowing Speed */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              cycleSpeed();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            style={{ borderColor: theme.ui.border }}
            aria-label="Đổi tốc độ rải quân"
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Rải: {speedLabel}</span>
          </button>

          {/* Hover Preview Toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePreview();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            style={{
              borderColor: previewEnabled ? theme.ui.accent : theme.ui.border,
              backgroundColor: previewEnabled ? 'rgba(255,255,255,0.1)' : 'transparent',
            }}
            aria-label="Bật hoặc tắt xem trước ô dừng"
          >
            {previewEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Gợi ý</span>
          </button>

          <div className="hidden sm:block w-px h-5 opacity-25 bg-current" />

          {/* Quick Undo / Redo / Restart */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canUndo}
              onClick={(e) => {
                e.currentTarget.blur();
                onUndo();
              }}
              className="p-1.5 rounded-lg border disabled:opacity-35 hover:bg-white/10 transition-colors cursor-pointer disabled:cursor-not-allowed"
              style={{ borderColor: theme.ui.border }}
              aria-label="Đi lại một lượt"
              title="Đi lại (Undo)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={(e) => {
                e.currentTarget.blur();
                onRedo();
              }}
              className="p-1.5 rounded-lg border disabled:opacity-35 hover:bg-white/10 transition-colors cursor-pointer disabled:cursor-not-allowed"
              style={{ borderColor: theme.ui.border }}
              aria-label="Đi tiếp một lượt"
              title="Đi tiếp (Redo)"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="p-1.5 rounded-lg border hover:bg-white/10 transition-colors cursor-pointer"
              style={{ borderColor: theme.ui.border }}
              aria-label="Chơi lại ván mới"
              title="Ván mới"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden sm:block w-px h-5 opacity-25 bg-current" />

          {/* Drawer Triggers: Palette Studio & Time-Travel History */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleDrawer('palette');
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            style={{
              borderColor: activeDrawer === 'palette' ? theme.ui.accent : theme.ui.border,
              backgroundColor: activeDrawer === 'palette' ? theme.ui.accent : 'transparent',
              color: activeDrawer === 'palette' ? theme.ui.accentText : theme.ui.textPrimary,
            }}
            aria-label="Mở bảng phối màu quân cờ"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Màu quân</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleDrawer('history');
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            style={{
              borderColor: activeDrawer === 'history' ? theme.ui.accent : theme.ui.border,
              backgroundColor: activeDrawer === 'history' ? theme.ui.accent : 'transparent',
              color: activeDrawer === 'history' ? theme.ui.accentText : theme.ui.textPrimary,
            }}
            aria-label="Mở lịch sử nước đi"
          >
            <History className="w-3.5 h-3.5" />
            <span>Lịch sử ({Math.max(0, historyCount - 1)})</span>
          </button>
        </div>
      )}
    </div>
  );
}

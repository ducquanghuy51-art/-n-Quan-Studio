import {
  BookOpen, BrickWall, Camera, Check, Cpu, Eye, EyeOff, FilePlus2, Gauge, Gem,
  History, House, Palette, Pause, Play, Redo2, SlidersHorizontal, Trees, Undo2,
  Volume2, VolumeX, X,
} from 'lucide-react';
import type { AnimationSpeed, CameraMode, ThemeId } from '../game/types';
import { THEME_LIST, THEMES } from '../themes/themes';

const themeIcons = {
  'heritage-wood': Trees, 'imperial-jade': Gem, 'terracotta': BrickWall, 'cyberpunk': Cpu,
};

interface Props {
  themeId: ThemeId; paused: boolean; hasProgress: boolean; compact: boolean;
  controlsOpen: boolean; confirmNew: boolean; muted: boolean; volume: number; cameraMode: CameraMode;
  animSpeed: AnimationSpeed; previewEnabled: boolean; canUndo: boolean; canRedo: boolean;
  onTheme: (id: ThemeId) => void; onPause: () => void; onHome: () => void; onNew: () => void;
  onControls: (open: boolean) => void; onConfirmNew: (open: boolean) => void; onMute: () => void; onVolume: (volume: number) => void;
  onCamera: (mode: CameraMode) => void; onSpeed: (speed: AnimationSpeed) => void;
  onPreview: () => void; onUndo: () => void; onRedo: () => void;
  onDrawer: (drawer: 'history' | 'palette') => void; onRules: () => void;
}

export function StudioControls(p: Props) {
  const theme = THEMES[p.themeId];
  const surface = { backgroundColor: theme.ui.surface, borderColor: theme.ui.border, color: theme.ui.textPrimary };
  const close = () => { p.onControls(false); p.onConfirmNew(false); };
  const openDrawer = (drawer: 'history' | 'palette') => { close(); p.onDrawer(drawer); };
  const cycleSpeed = () => p.onSpeed(p.animSpeed === 'slow' ? 'normal' : p.animSpeed === 'normal' ? 'fast' : 'slow');
  const speedName = p.animSpeed === 'slow' ? 'Chậm' : p.animSpeed === 'fast' ? 'Nhanh' : 'Vừa';
  return <>
    <nav className="studio-theme-rail" aria-label="Giao diện bàn cờ" style={surface}>
      {THEME_LIST.map(t => {
        const Icon = themeIcons[t.id];
        return <button key={t.id} type="button" aria-label={t.name} title={t.name}
          aria-pressed={p.themeId === t.id} onClick={() => p.onTheme(t.id)}
          style={p.themeId === t.id ? { backgroundColor: theme.ui.accent, color: theme.ui.accentText } : undefined}>
          <Icon size={20} aria-hidden="true" />
        </button>;
      })}
    </nav>
    <nav className="studio-action-rail" aria-label="Điều khiển ván" style={surface}>
      <button type="button" onClick={() => { close(); p.onPause(); }}
        aria-label={p.paused ? 'Tiếp tục' : 'Tạm dừng'} title={p.paused ? 'Tiếp tục' : 'Tạm dừng'} aria-pressed={p.paused}>
        {p.paused ? <Play size={20} /> : <Pause size={20} />}
      </button>
      <button type="button" onClick={() => { close(); p.onHome(); }} aria-label="Màn hình chính" title="Màn hình chính"><House size={20} /></button>
      <button type="button" onClick={() => { p.onControls(false); if (p.hasProgress) p.onConfirmNew(true); else p.onNew(); }}
        aria-label="Chơi ván mới" title="Chơi ván mới"><FilePlus2 size={20} /></button>
    </nav>
    {(p.controlsOpen || p.confirmNew) && <button className="studio-controls-scrim" type="button" aria-label="Đóng bảng điều khiển" onClick={close} />}
    {p.confirmNew && <section className="studio-new-confirm" role="dialog" aria-label="Xác nhận ván mới" style={surface}>
      <strong>Chơi ván mới?</strong>
      <p>Ván đang chơi sẽ được thay thế.</p>
      <div><button type="button" onClick={close}><X size={16} /> Hủy</button>
        <button type="button" onClick={() => { close(); p.onNew(); }}><Check size={16} /> Bắt đầu</button></div>
    </section>}
    <button type="button" className="studio-controls-trigger" style={surface} aria-expanded={p.controlsOpen}
      onClick={() => { p.onConfirmNew(false); p.onControls(!p.controlsOpen); }}>
      <SlidersHorizontal size={17} /> Điều khiển
    </button>
    {p.controlsOpen && <section className="studio-controls-panel" aria-label="Bảng điều khiển" style={surface}>
      <header><strong>Điều khiển</strong><button type="button" onClick={close} aria-label="Đóng bảng điều khiển"><X size={18} /></button></header>
      <div className="studio-controls-grid">
        {!p.compact && <button type="button" onClick={() => p.onCamera(p.cameraMode === 'isometric' ? 'topdown' : 'isometric')}>
          <Camera size={18} /><span>Góc nhìn</span><small>{p.cameraMode === 'isometric' ? '3D' : 'Trên xuống'}</small></button>}
        <button type="button" onClick={cycleSpeed}><Gauge size={18} /><span>Tốc độ</span><small>{speedName}</small></button>
        <button type="button" onClick={p.onPreview} aria-pressed={p.previewEnabled}>
          {p.previewEnabled ? <Eye size={18} /> : <EyeOff size={18} />}<span>Gợi ý</span><small>{p.previewEnabled ? 'Bật' : 'Tắt'}</small></button>
        <button type="button" onClick={p.onUndo} disabled={!p.canUndo}><Undo2 size={18} /><span>Hoàn tác</span></button>
        <button type="button" onClick={p.onRedo} disabled={!p.canRedo}><Redo2 size={18} /><span>Đi tiếp</span></button>
        <button type="button" onClick={() => openDrawer('history')}><History size={18} /><span>Lịch sử</span></button>
        <button type="button" onClick={() => openDrawer('palette')}><Palette size={18} /><span>Màu quân</span></button>
        <button type="button" onClick={p.onMute} aria-pressed={!p.muted}>
          {p.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}<span>Âm thanh</span><small>{p.muted ? 'Tắt' : 'Bật'}</small></button>
        <button type="button" onClick={() => { close(); p.onRules(); }}><BookOpen size={18} /><span>Luật chơi</span></button>
      </div>
      <label className="studio-volume">Âm lượng
        <input type="range" min="0" max="1" step=".05" value={p.muted ? 0 : p.volume}
          onChange={e => p.onVolume(Number(e.target.value))} />
      </label>
    </section>}
  </>;
}

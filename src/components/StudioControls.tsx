import type { ReactNode } from 'react';
import {
  BookOpen, BrickWall, Camera, Check, Cpu, FilePlus2, Gauge, Gem, History, House,
  Lightbulb, LightbulbOff, Palette, Pause, Play, Redo2, Settings2, Trees, Undo2,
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
  onControls: (open: boolean) => void; onConfirmNew: (open: boolean) => void;
  onMute: () => void; onVolume: (volume: number) => void;
  onCamera: (mode: CameraMode) => void; onSpeed: (speed: AnimationSpeed) => void;
  onPreview: () => void; onUndo: () => void; onRedo: () => void;
  onDrawer: (drawer: 'history' | 'palette') => void; onRules: () => void;
}

function IconButton({ label, children, onClick, pressed, disabled }: {
  label: string; children: ReactNode; onClick: () => void; pressed?: boolean; disabled?: boolean;
}) {
  return <button type="button" className="studio-icon-button" aria-label={label} data-tip={label}
    aria-pressed={pressed} disabled={disabled} onClick={onClick}>{children}</button>;
}

export function StudioControls(p: Props) {
  const theme = THEMES[p.themeId];
  const surface = { backgroundColor: theme.ui.surface, borderColor: theme.ui.border, color: theme.ui.textPrimary };
  const close = () => { p.onControls(false); p.onConfirmNew(false); };
  const drawer = (kind: 'history' | 'palette') => { close(); p.onDrawer(kind); };
  const speedName = p.animSpeed === 'slow' ? 'Chậm' : p.animSpeed === 'fast' ? 'Nhanh' : 'Vừa';
  const cycleSpeed = () => p.onSpeed(p.animSpeed === 'slow' ? 'normal' : p.animSpeed === 'normal' ? 'fast' : 'slow');
  return <>
    <nav className="studio-theme-rail" aria-label="Giao diện và màu quân" style={surface}>
      <div className="studio-rail-group" role="group" aria-label="Giao diện bàn cờ">
        {THEME_LIST.map(t => {
          const Icon = themeIcons[t.id];
          return <IconButton key={t.id} label={t.name} pressed={p.themeId === t.id} onClick={() => p.onTheme(t.id)}>
            <Icon size={20} aria-hidden="true" />
          </IconButton>;
        })}
      </div>
      <div className="studio-rail-group" role="group" aria-label="Màu quân">
        <IconButton label="Chọn màu quân" onClick={() => drawer('palette')}><Palette size={20} /></IconButton>
      </div>
    </nav>
    <nav className="studio-action-rail" aria-label="Điều khiển ván" style={surface}>
      <div className="studio-action-main">
        <div className="studio-rail-group" role="group" aria-label="Ván chơi">
          <IconButton label={p.paused ? 'Tiếp tục' : 'Tạm dừng'} pressed={p.paused}
            onClick={() => { close(); p.onPause(); }}>{p.paused ? <Play size={20} /> : <Pause size={20} />}</IconButton>
          <IconButton label="Màn hình chính" onClick={() => { close(); p.onHome(); }}><House size={20} /></IconButton>
          <IconButton label="Chơi ván mới" onClick={() => {
            p.onControls(false);
            if (p.hasProgress) p.onConfirmNew(true); else { close(); p.onNew(); }
          }}><FilePlus2 size={20} /></IconButton>
        </div>
        <div className="studio-rail-group studio-more-group" role="group" aria-label="Tùy chọn nâng cao">
          <IconButton label="Tùy chọn nâng cao" pressed={p.controlsOpen} onClick={() => {
            p.onConfirmNew(false); p.onControls(!p.controlsOpen);
          }}><Settings2 size={20} /></IconButton>
        </div>
      </div>
      <div className="studio-rail-group studio-utility-group" role="group" aria-label="Tiện ích">
        <IconButton label={p.muted ? 'Bật âm thanh' : 'Tắt âm thanh'} onClick={() => { close(); p.onMute(); }}>
          {p.muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </IconButton>
        <IconButton label="Lịch sử nước đi" onClick={() => drawer('history')}><History size={20} /></IconButton>
        <IconButton label="Luật chơi" onClick={() => { close(); p.onRules(); }}><BookOpen size={20} /></IconButton>
        <IconButton label={p.previewEnabled ? 'Tắt gợi ý' : 'Bật gợi ý'} pressed={p.previewEnabled}
          onClick={() => { close(); p.onPreview(); }}>{p.previewEnabled ? <Lightbulb size={20} /> : <LightbulbOff size={20} />}</IconButton>
      </div>
    </nav>
    {(p.controlsOpen || p.confirmNew) && <button className="studio-controls-scrim" type="button" aria-label="Đóng tùy chọn" onClick={close} />}
    {p.confirmNew && <section className="studio-new-confirm" role="dialog" aria-label="Xác nhận ván mới" style={surface}>
      <strong>Chơi ván mới?</strong><p>Ván đang chơi sẽ được thay thế.</p>
      <div><IconButton label="Hủy" onClick={close}><X size={18} /></IconButton>
        <IconButton label="Xác nhận bắt đầu" onClick={() => { close(); p.onNew(); }}><Check size={18} /></IconButton></div>
    </section>}
    {p.controlsOpen && <section className="studio-controls-panel" aria-label="Tùy chọn nâng cao" style={surface}>
      {!p.compact && <IconButton label={p.cameraMode === 'isometric' ? 'Chuyển sang nhìn từ trên' : 'Chuyển sang 3D'}
        onClick={() => p.onCamera(p.cameraMode === 'isometric' ? 'topdown' : 'isometric')}><Camera size={20} /></IconButton>}
      <IconButton label={'Tốc độ rải: ' + speedName} onClick={cycleSpeed}><Gauge size={20} /></IconButton>
      <IconButton label="Hoàn tác" disabled={!p.canUndo} onClick={p.onUndo}><Undo2 size={20} /></IconButton>
      <IconButton label="Đi tiếp" disabled={!p.canRedo} onClick={p.onRedo}><Redo2 size={20} /></IconButton>
      <label className="studio-volume" title="Âm lượng"><Volume2 size={18} aria-hidden="true" />
        <input type="range" min="0" max="1" step=".05" aria-label="Âm lượng"
          value={p.muted ? 0 : p.volume} onChange={e => p.onVolume(Number(e.target.value))} />
      </label>
      <IconButton label="Đóng tùy chọn nâng cao" onClick={close}><X size={18} /></IconButton>
    </section>}
  </>;
}

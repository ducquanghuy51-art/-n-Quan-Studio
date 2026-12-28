import { useEffect, useRef, type ReactNode } from 'react';
import {
  Box, BookOpen, BrickWall, Check, Cpu, FilePlus2, Gauge, Gem, History, House,
  Layers2, Lightbulb, LightbulbOff, Palette, Pause, Play, Trees, Volume2, VolumeX, X,
} from 'lucide-react';
import type { AnimationSpeed, ThemeId } from '../game/types';
import { THEME_LIST, THEMES } from '../themes/themes';

const themeIcons = {
  'heritage-wood': Trees, 'imperial-jade': Gem, 'terracotta': BrickWall, 'cyberpunk': Cpu,
};

interface Props {
  themeId: ThemeId; paused: boolean; hasProgress: boolean; view: '2d' | '3d'; canUse3d: boolean; viewBusy: boolean;
  soundOpen: boolean; historyOpen: boolean; confirmNew: boolean; muted: boolean; volume: number;
  animSpeed: AnimationSpeed; previewEnabled: boolean;
  onTheme: (id: ThemeId) => void; onPause: () => void; onHome: () => void; onNew: () => void;
  onSoundOpen: (open: boolean) => void; onConfirmNew: (open: boolean) => void;
  onMute: () => void; onVolume: (volume: number) => void; onView: () => void;
  onSpeed: (speed: AnimationSpeed) => void; onPreview: () => void;
  onDrawer: (drawer: 'history' | 'palette') => void; onRules: () => void;
}

function IconButton({ label, children, onClick, pressed, expanded, disabled }: {
  label: string; children: ReactNode; onClick: () => void; pressed?: boolean; expanded?: boolean; disabled?: boolean;
}) {
  return <button type="button" className="studio-icon-button" aria-label={label} data-tip={label}
    aria-pressed={pressed} aria-expanded={expanded} disabled={disabled} onClick={onClick}>{children}</button>;
}

export function StudioControls(p: Props) {
  const theme = THEMES[p.themeId];
  const surface = { backgroundColor: theme.ui.surface, borderColor: theme.ui.border, color: theme.ui.textPrimary };
  const close = () => { p.onSoundOpen(false); p.onConfirmNew(false); };
  const drawer = (kind: 'history' | 'palette') => { close(); p.onDrawer(kind); };
  const soundRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!p.soundOpen) return;
    soundRef.current?.querySelector('button')?.focus();
  }, [p.soundOpen]);
  const speedName = p.animSpeed === 'slow' ? 'Chậm' : p.animSpeed === 'fast' ? 'Nhanh' : 'Vừa';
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
            p.onSoundOpen(false);
            if (p.hasProgress) p.onConfirmNew(true); else { close(); p.onNew(); }
          }}><FilePlus2 size={20} /></IconButton>
        </div>
        <div className="studio-rail-group studio-more-group" role="group" aria-label="Hiển thị">
          <IconButton label={p.canUse3d ? (p.view === '2d' ? 'Chuyển sang 3D' : 'Chuyển sang 2D') : '3D không khả dụng'}
            disabled={p.viewBusy || (!p.canUse3d && p.view === '2d')} pressed={p.view === '3d'}
            onClick={() => { close(); p.onView(); }}>{p.view === '3d' ? <Box size={20} /> : <Layers2 size={20} />}</IconButton>
        </div>
      </div>
      <div className="studio-rail-group studio-utility-group" role="group" aria-label="Tiện ích">
        <IconButton label="Âm thanh" expanded={p.soundOpen} onClick={() => {
          p.onConfirmNew(false); p.onSoundOpen(!p.soundOpen);
        }}>{p.muted || p.volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}</IconButton>
        <IconButton label="Lịch sử nước đi" pressed={p.historyOpen} onClick={() => drawer('history')}><History size={20} /></IconButton>
        <IconButton label="Luật chơi" onClick={() => { close(); p.onRules(); }}><BookOpen size={20} /></IconButton>
        <IconButton label={p.previewEnabled ? 'Tắt gợi ý' : 'Bật gợi ý'} pressed={p.previewEnabled}
          onClick={() => { close(); p.onPreview(); }}>{p.previewEnabled ? <Lightbulb size={20} /> : <LightbulbOff size={20} />}</IconButton>
        <IconButton label={'Tốc độ rải: ' + speedName} onClick={() => {
          close(); p.onSpeed(p.animSpeed === 'slow' ? 'normal' : p.animSpeed === 'normal' ? 'fast' : 'slow');
        }}><Gauge size={20} /></IconButton>
      </div>
    </nav>
    {(p.soundOpen || p.confirmNew) && <button className="studio-controls-scrim" type="button" aria-label="Đóng tùy chọn" onClick={close} />}
    {p.confirmNew && <section className="studio-new-confirm" role="dialog" aria-label="Xác nhận ván mới" style={surface}>
      <strong>Chơi ván mới?</strong><p>Ván đang chơi sẽ được thay thế.</p>
      <div><IconButton label="Hủy" onClick={close}><X size={18} /></IconButton>
        <IconButton label="Xác nhận bắt đầu" onClick={() => { close(); p.onNew(); }}><Check size={18} /></IconButton></div>
    </section>}
    {p.soundOpen && <div ref={soundRef} className="studio-sound-panel" role="group" aria-label="Điều chỉnh âm thanh" style={surface}>
      <IconButton label={p.muted || p.volume === 0 ? 'Bật âm thanh' : 'Tắt âm thanh'} pressed={!p.muted && p.volume > 0} onClick={p.onMute}>
        {p.muted || p.volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </IconButton>
      <label className="studio-sound-level"><span>Âm lượng <b>{Math.round((p.muted ? 0 : p.volume) * 100)}%</b></span>
        <input type="range" min="0" max="1" step=".05" aria-label="Âm lượng"
          value={p.muted ? 0 : p.volume} onChange={e => p.onVolume(Number(e.target.value))} />
      </label>
      <IconButton label="Đóng âm thanh" onClick={close}><X size={18} /></IconButton>
    </div>}
  </>;
}

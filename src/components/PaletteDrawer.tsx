import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import type { CustomPalette, ThemeId } from '../game/types';
import { CURATED_SWATCHES, hexToHsl, hslToHex, THEMES } from '../themes/themes';

interface Props {
  themeId: ThemeId; palette: CustomPalette; onChange: (next: CustomPalette) => void;
  onResetThemeDefault: () => void; onClose: () => void;
}
type Slot = 'p1Color' | 'p2Color' | 'mandarinColor';
const slots: { key: Slot; label: string }[] = [
  { key: 'p1Color', label: 'Bên 1' }, { key: 'p2Color', label: 'Bên 2' }, { key: 'mandarinColor', label: 'Quân Quan' },
];

export function PaletteDrawer({ themeId, palette, onChange, onResetThemeDefault, onClose }: Props) {
  const theme = THEMES[themeId];
  const [slot, setSlot] = useState<Slot>('p1Color');
  const panel = useRef<HTMLDivElement>(null);
  const activeHex = palette[slot];
  const hsl = hexToHsl(activeHex);
  const setColor = (hex: string) => onChange({ ...palette, [slot]: hex });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
    return () => {
      requestAnimationFrame(() => {
        if (previous?.isConnected) previous.focus();
        else document.querySelector<HTMLElement>('[aria-label="Chọn màu quân"]')?.focus();
      });
    };
  }, []);
  const onDialogKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return; }
    if (e.key !== 'Tab') return;
    const items = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), input:not(:disabled)') ?? []);
    if (!items.length) return;
    if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items[items.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === items[items.length - 1]) { e.preventDefault(); items[0].focus(); }
  };
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = e.key === 'ArrowRight' ? (index + 1) % slots.length
      : e.key === 'ArrowLeft' ? (index + slots.length - 1) % slots.length
      : e.key === 'Home' ? 0 : e.key === 'End' ? slots.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault(); setSlot(slots[next].key);
    panel.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };
  return <div className="studio-palette-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div ref={panel} className="studio-palette" role="dialog" aria-modal="true" aria-labelledby="palette-title"
      onKeyDown={onDialogKey} style={{ background: theme.ui.surfaceElevated, borderColor: theme.ui.border, color: theme.ui.textPrimary }}>
      <header className="studio-palette-header">
        <div><h2 id="palette-title">Phổ màu quân cờ</h2><p style={{ color: theme.ui.textMuted }}>Chọn màu cho từng nhóm quân</p></div>
        <button className="studio-icon-button" type="button" aria-label="Đóng bảng phối màu" onClick={onClose}><X size={20} /></button>
      </header>
      <div className="studio-palette-tabs" role="tablist" aria-label="Nhóm quân">
        {slots.map((s, i) => <button key={s.key} type="button" role="tab" id={'palette-tab-' + s.key}
          aria-selected={slot === s.key} aria-controls="palette-panel" tabIndex={slot === s.key ? 0 : -1}
          onKeyDown={e => onTabKey(e, i)} onClick={() => setSlot(s.key)}>
          <span className="studio-color-dot" style={{ background: palette[s.key] }} /><span>{s.label}</span>
        </button>)}
      </div>
      <div className="studio-palette-body studio-scroll" role="tabpanel" id="palette-panel" aria-labelledby={'palette-tab-' + slot}>
        <section>
          <h3>Màu tuyển chọn</h3>
          <div className="studio-swatch-grid">
            {CURATED_SWATCHES.map(sw => {
              const selected = activeHex.toLowerCase() === sw.hex.toLowerCase();
              return <button key={sw.hex} type="button" aria-pressed={selected} onClick={() => setColor(sw.hex)}>
                <span className="studio-color-dot" style={{ background: sw.hex }}>{selected && <Check size={14} />}</span>
                <span>{sw.name}</span>
              </button>;
            })}
          </div>
        </section>
        <section className="studio-palette-custom" style={{ borderColor: theme.ui.border }}>
          <div className="studio-palette-custom-heading"><h3>Tùy chỉnh</h3><output>{activeHex.toUpperCase()}</output></div>
          <label className="studio-color-slider"><span>Sắc độ <b>{hsl.h}°</b></span>
            <input type="range" min={0} max={359} value={hsl.h} className="studio-hue"
              onChange={e => setColor(hslToHex(Number(e.target.value), hsl.s, hsl.l))} /></label>
          <label className="studio-color-slider"><span>Độ bão hòa <b>{hsl.s}%</b></span>
            <input type="range" min={0} max={100} value={hsl.s}
              onChange={e => setColor(hslToHex(hsl.h, Number(e.target.value), hsl.l))} /></label>
          <label className="studio-color-slider"><span>Độ sáng <b>{hsl.l}%</b></span>
            <input type="range" min={10} max={92} value={hsl.l}
              onChange={e => setColor(hslToHex(hsl.h, hsl.s, Number(e.target.value)))} /></label>
        </section>
      </div>
      <footer style={{ borderColor: theme.ui.border }}>
        <button type="button" onClick={onResetThemeDefault}><RotateCcw size={16} /> Khôi phục màu chủ đề</button>
      </footer>
    </div>
  </div>;
}

import { useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import type { CustomPalette, ThemeId } from '../game/types';
import { CURATED_SWATCHES, hexToHsl, hslToHex, THEMES } from '../themes/themes';

interface PaletteDrawerProps {
  themeId: ThemeId;
  palette: CustomPalette;
  onChange: (next: CustomPalette) => void;
  onResetThemeDefault: () => void;
  onClose: () => void;
}

type TargetSlot = 'p1Color' | 'p2Color' | 'mandarinColor';

export function PaletteDrawer({
  themeId,
  palette,
  onChange,
  onResetThemeDefault,
  onClose,
}: PaletteDrawerProps) {
  const theme = THEMES[themeId];
  const [slot, setSlot] = useState<TargetSlot>('p1Color');

  const activeHex = palette[slot];
  const hsl = hexToHsl(activeHex);

  const setSlotColor = (hex: string) => {
    onChange({ ...palette, [slot]: hex });
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.2 }}
      className="fixed top-20 right-3 bottom-24 z-30 w-80 max-w-[92vw] rounded-xl border shadow-2xl flex flex-col overflow-hidden"
      style={{
        backgroundColor: theme.ui.surfaceElevated,
        borderColor: theme.ui.border,
        color: theme.ui.textPrimary,
      }}
      aria-label="Phổ màu quân cờ tùy chỉnh"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: theme.ui.border }}
      >
        <div>
          <h2 className="font-display font-bold text-base">Phổ Màu Quân Cờ</h2>
          <p className="text-[11px]" style={{ color: theme.ui.textMuted }}>
            Tự cân chỉnh độ bóng &amp; ánh sáng viền 3D
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          aria-label="Đóng bảng phối màu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Target Selector Tabs */}
      <div className="px-4 pt-3">
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-lg border"
          style={{ borderColor: theme.ui.border, backgroundColor: 'rgba(0,0,0,0.2)' }}
        >
          {(
            [
              ['p1Color', 'Bên 1'],
              ['p2Color', 'Bên 2'],
              ['mandarinColor', 'Quân Quan'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSlot(key)}
              className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: slot === key ? theme.ui.accent : 'transparent',
                color: slot === key ? theme.ui.accentText : theme.ui.textMuted,
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: palette[key] }}
              />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 flex flex-col gap-4">
        {/* Curated Swatches */}
        <div>
          <div className="text-xs font-semibold mb-2" style={{ color: theme.ui.textMuted }}>
            Bảng màu tuyển chọn
          </div>
          <div className="grid grid-cols-2 gap-2">
            {CURATED_SWATCHES.map((sw) => {
              const selected = activeHex.toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => setSlotColor(sw.hex)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-transform active:scale-95 cursor-pointer"
                  style={{
                    borderColor: selected ? theme.ui.accent : theme.ui.border,
                    backgroundColor: selected ? 'rgba(255,255,255,0.12)' : 'transparent',
                  }}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span className="text-xs font-medium whitespace-nowrap">{sw.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Full-Spectrum HSL Color Picker */}
        <div
          className="pt-3 border-t flex flex-col gap-3"
          style={{ borderColor: theme.ui.border }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: theme.ui.textMuted }}>
              Bộ chọn toàn phổ HSL
            </span>
            <span className="font-mono-num text-xs font-bold uppercase">{activeHex}</span>
          </div>

          {/* Hue */}
          <label className="flex flex-col gap-1 text-xs">
            <div className="flex justify-between">
              <span>Sắc độ (Hue)</span>
              <span className="font-mono-num">{hsl.h}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={359}
              value={hsl.h}
              onChange={(e) => setSlotColor(hslToHex(Number(e.target.value), hsl.s, hsl.l))}
              className="w-full h-2.5 rounded-lg appearance-none cursor-pointer"
              style={{
                background:
                  'linear-gradient(to right, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)',
              }}
            />
          </label>

          {/* Saturation */}
          <label className="flex flex-col gap-1 text-xs">
            <div className="flex justify-between">
              <span>Độ bão hòa (Saturation)</span>
              <span className="font-mono-num">{hsl.s}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={hsl.s}
              onChange={(e) => setSlotColor(hslToHex(hsl.h, Number(e.target.value), hsl.l))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </label>

          {/* Lightness */}
          <label className="flex flex-col gap-1 text-xs">
            <div className="flex justify-between">
              <span>Độ sáng (Lightness)</span>
              <span className="font-mono-num">{hsl.l}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={92}
              value={hsl.l}
              onChange={(e) => setSlotColor(hslToHex(hsl.h, hsl.s, Number(e.target.value)))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Footer Reset */}
      <div className="px-4 py-2.5 border-t" style={{ borderColor: theme.ui.border }}>
        <button
          type="button"
          onClick={onResetThemeDefault}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold hover:bg-white/10 transition-colors cursor-pointer"
          style={{ borderColor: theme.ui.border }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Khôi phục màu chuẩn chủ đề</span>
        </button>
      </div>
    </motion.aside>
  );
}

import { motion } from 'framer-motion';
import type { AIDifficulty, GameMode, GameRules, ThemeId } from '../game/types';
import { THEME_LIST, THEMES } from '../themes/themes';

interface TitleOverlayProps {
  themeId: ThemeId;
  mode: GameMode;
  difficulty: AIDifficulty;
  rules: GameRules;
  onModeChange: (mode: GameMode) => void;
  onDifficultyChange: (diff: AIDifficulty) => void;
  onRulesChange: (rules: GameRules) => void;
  onThemeChange: (id: ThemeId) => void;
  onStart: () => void;
  onResume?: () => void;
  onRecords: () => void;
  onOpenRules: () => void;
}

export function TitleOverlay({
  themeId,
  mode,
  difficulty,
  rules,
  onModeChange,
  onDifficultyChange,
  onRulesChange,
  onThemeChange,
  onStart,
  onResume,
  onRecords,
  onOpenRules,
}: TitleOverlayProps) {
  const theme = THEMES[themeId];

  return (
    <div
      data-title-overlay
      className="fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-8 pointer-events-none"
      style={{
        background:
          'radial-gradient(ellipse at 50% 56%, rgba(8,6,4,0.12) 0%, rgba(8,6,4,0.68) 72%, rgba(6,5,4,0.88) 100%)',
      }}
    >
      {/* Top Heritage Emblem & Title Lockup (sits cleanly over upper negative space) */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center pt-1 sm:pt-3 pointer-events-auto"
      >
        <div className="flex items-center gap-3 mb-2">
          {/* Custom Inline SVG Heritage Mandarin Crest */}
          <svg
            width="44"
            height="44"
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="6"
              y="12"
              width="36"
              height="24"
              rx="12"
              stroke={theme.ui.accent}
              strokeWidth="2.4"
              fill="rgba(20,14,10,0.68)"
            />
            <line x1="16" y1="12" x2="16" y2="36" stroke={theme.ui.accent} strokeWidth="1.6" strokeOpacity="0.7" />
            <line x1="32" y1="12" x2="32" y2="36" stroke={theme.ui.accent} strokeWidth="1.6" strokeOpacity="0.7" />
            <line x1="16" y1="24" x2="32" y2="24" stroke={theme.ui.accent} strokeWidth="1.6" strokeOpacity="0.7" />
            <ellipse cx="11" cy="24" rx="2.6" ry="4.2" fill={theme.ui.accent} />
            <ellipse cx="37" cy="24" rx="2.6" ry="4.2" fill={theme.ui.accent} />
            <circle cx="21" cy="18.5" r="1.8" fill="#f7eedb" />
            <circle cx="27" cy="18.5" r="1.8" fill="#f7eedb" />
            <circle cx="21" cy="29.5" r="1.8" fill="#f7eedb" />
            <circle cx="27" cy="29.5" r="1.8" fill="#f7eedb" />
          </svg>
          <h1
            className="font-display font-bold tracking-tight text-3xl sm:text-5xl text-stroke-dark"
            style={{ color: '#fbf4e6', textWrap: 'balance' }}
          >
            Ô Ăn Quan 3D Studio
          </h1>
        </div>
        <p className="text-xs sm:text-sm font-medium tracking-wide" style={{ color: '#dfd2be' }}>
          Mandarin Square Capturing · Luật truyền thống Việt Nam · Đồ họa 3D thủ công
        </p>
      </motion.div>

      {/* Bottom Compact Setup Strip & Primary Start CTA (keeps center 3D board visible!) */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl mx-auto flex flex-col gap-3 pointer-events-auto"
      >
        <div
          className="rounded-xl p-4 sm:p-5 border shadow-2xl grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
          style={{
            backgroundColor: theme.ui.surface,
            borderColor: theme.ui.border,
            color: theme.ui.textPrimary,
          }}
        >
          {/* Mode & AI Difficulty */}
          <div className="md:col-span-4 flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold whitespace-nowrap" style={{ color: theme.ui.textMuted }}>
                Chế độ
              </span>
              <div
                className="flex flex-1 p-0.5 rounded-lg border"
                style={{ borderColor: theme.ui.border, backgroundColor: 'rgba(0,0,0,0.22)' }}
              >
                <button
                  type="button"
                  onClick={() => onModeChange('ai')}
                  className="flex-1 py-1.5 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: mode === 'ai' ? theme.ui.accent : 'transparent',
                    color: mode === 'ai' ? theme.ui.accentText : theme.ui.textMuted,
                  }}
                >
                  Đấu với AI
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('pvp')}
                  className="flex-1 py-1.5 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: mode === 'pvp' ? theme.ui.accent : 'transparent',
                    color: mode === 'pvp' ? theme.ui.accentText : theme.ui.textMuted,
                  }}
                >
                  2 Người chơi
                </button>
              </div>
            </div>

            {mode === 'ai' ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold whitespace-nowrap" style={{ color: theme.ui.textMuted }}>
                  Độ khó
                </span>
                <div
                  className="flex flex-1 p-0.5 rounded-lg border"
                  style={{ borderColor: theme.ui.border, backgroundColor: 'rgba(0,0,0,0.22)' }}
                >
                  {(
                    [
                      ['easy', 'Dễ'],
                      ['medium', 'Trung bình'],
                      ['hard', 'Cao thủ'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onDifficultyChange(val)}
                      className="flex-1 py-1 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: difficulty === val ? theme.ui.accent : 'transparent',
                        color: difficulty === val ? theme.ui.accentText : theme.ui.textMuted,
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs py-1" style={{ color: theme.ui.textMuted }}>
                Chơi đối kháng trực tiếp 2 bên trên cùng thiết bị (Pass &amp; Play).
              </div>
            )}
          </div>

          {/* House Rules & Theme Preview */}
          <div className="md:col-span-5 flex flex-col gap-2.5 md:border-l md:pl-4" style={{ borderColor: theme.ui.border }}>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={rules.noEarlyMandarin}
                  onChange={(e) =>
                    onRulesChange({ ...rules, noEarlyMandarin: e.target.checked })
                  }
                  className="accent-amber-500 w-3.5 h-3.5"
                />
                <span>Cấm ăn Quan non</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  onRulesChange({
                    ...rules,
                    mandarinValue: rules.mandarinValue === 10 ? 5 : 10,
                  })
                }
                className="text-xs font-semibold px-2.5 py-1 rounded-md border whitespace-nowrap cursor-pointer"
                style={{ borderColor: theme.ui.border, color: theme.ui.textPrimary }}
                title="Đổi giá trị quy đổi của 1 Quân Quan"
              >
                Quan = {rules.mandarinValue}đ
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {THEME_LIST.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onThemeChange(t.id)}
                  className="py-1.5 px-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    borderColor: themeId === t.id ? theme.ui.accent : theme.ui.border,
                    backgroundColor:
                      themeId === t.id ? theme.ui.accent : 'transparent',
                    color: themeId === t.id ? theme.ui.accentText : theme.ui.textPrimary,
                  }}
                  title={t.name}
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
          </div>

          {/* Primary Start CTA + Rules button */}
          <div className="md:col-span-3 flex flex-col gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="w-full py-3 px-5 rounded-lg font-display font-bold text-base tracking-wide shadow-lg transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: theme.ui.accent,
                color: theme.ui.accentText,
              }}
            >
              Bắt đầu ván đấu
            </button>
            {onResume && <button type="button" className="studio-title-secondary" onClick={onResume}>Tiếp tục ván</button>}
            <button type="button" className="studio-title-secondary" onClick={onRecords}>Kỷ lục &amp; lịch sử</button>
            <button
              type="button"
              onClick={onOpenRules}
              className="w-full py-1.5 px-3 rounded-md text-xs font-medium border transition-colors hover:opacity-90 whitespace-nowrap"
              style={{ borderColor: theme.ui.border, color: theme.ui.textMuted }}
            >
              ? Xem nhanh luật chơi (30s)
            </button>
          </div>
        </div>

        {/* Clean single-line control hint */}
        <p className="text-center text-xs" style={{ color: 'rgba(235, 226, 210, 0.72)' }}>
          Nhấn Enter hoặc Space để bắt đầu · Kéo chuột xoay góc nhìn 3D · Phím 1–5 chọn ô, mũi tên Trái/Phải rải quân
        </p>
      </motion.div>
    </div>
  );
}

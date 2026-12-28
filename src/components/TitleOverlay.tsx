import { BookOpen, BrickWall, Cpu, Gem, History, Play, Settings2, Trees } from 'lucide-react';
import type { AIDifficulty, GameMode, GameRules, ThemeId } from '../game/types';
import { THEME_LIST, THEMES } from '../themes/themes';

interface Props {
  themeId: ThemeId; mode: GameMode; difficulty: AIDifficulty; rules: GameRules;
  onModeChange: (mode: GameMode) => void; onDifficultyChange: (diff: AIDifficulty) => void;
  onRulesChange: (rules: GameRules) => void; onThemeChange: (id: ThemeId) => void;
  onStart: () => void; onResume?: () => void; onRecords: () => void; onOpenRules: () => void;
}
const icons = { 'heritage-wood': Trees, 'imperial-jade': Gem, terracotta: BrickWall, cyberpunk: Cpu };

export function TitleOverlay(p: Props) {
  const theme = THEMES[p.themeId];
  const selected = (active: boolean) => ({
    background: active ? theme.ui.accent : 'transparent',
    color: active ? theme.ui.accentText : theme.ui.textPrimary,
    borderColor: active ? theme.ui.accent : theme.ui.border,
  });
  return <div data-title-overlay className="studio-home">
    <div className="studio-home-hero">
      <svg className="studio-home-crest" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="3" y="15" width="58" height="34" rx="17" stroke="currentColor" strokeWidth="2" />
        <path d="M17 16v32M47 16v32M17 32h30" stroke="currentColor" strokeWidth="1.5" opacity=".75" />
        <g fill="currentColor"><ellipse cx="10" cy="32" rx="3" ry="6" /><ellipse cx="54" cy="32" rx="3" ry="6" />
          <circle cx="25" cy="24" r="3" /><circle cx="39" cy="24" r="3" /><circle cx="25" cy="40" r="3" /><circle cx="39" cy="40" r="3" /></g>
      </svg>
      <div><h1>Ô Ăn Quan Studio</h1><p>Trò chơi dân gian Việt Nam</p></div>
    </div>
    <div className="studio-home-card" style={{ background: theme.ui.surface, borderColor: theme.ui.border, color: theme.ui.textPrimary }}>
      <div className="studio-home-options">
        <section><h2>Chế độ chơi</h2><div className="studio-home-segments">
          {([['ai', 'Đấu với AI'], ['pvp', 'Hai người']] as const).map(([id, label]) =>
            <button type="button" key={id} aria-pressed={p.mode === id} style={selected(p.mode === id)} onClick={() => p.onModeChange(id)}>{label}</button>)}
        </div></section>
        {p.mode === 'ai' && <section><h2>Độ khó</h2><div className="studio-home-segments">
          {([['easy', 'Dễ'], ['medium', 'Vừa'], ['hard', 'Cao thủ']] as const).map(([id, label]) =>
            <button type="button" key={id} aria-pressed={p.difficulty === id} style={selected(p.difficulty === id)} onClick={() => p.onDifficultyChange(id)}>{label}</button>)}
        </div></section>}
        <section><h2>Giao diện</h2><div className="studio-home-themes">
          {THEME_LIST.map(t => { const Icon = icons[t.id]; return <button key={t.id} type="button"
            aria-label={t.name} title={t.name} aria-pressed={p.themeId === t.id} style={selected(p.themeId === t.id)}
            onClick={() => p.onThemeChange(t.id)}><Icon size={20} aria-hidden="true" /></button>; })}
        </div></section>
        <details className="studio-home-rules">
          <summary><Settings2 size={16} /> Tùy chọn luật</summary>
          <div><label><input type="checkbox" checked={p.rules.noEarlyMandarin}
            onChange={e => p.onRulesChange({ ...p.rules, noEarlyMandarin: e.target.checked })} /> Cấm ăn Quan non</label>
            <button type="button" style={selected(false)} onClick={() => p.onRulesChange({ ...p.rules, mandarinValue: p.rules.mandarinValue === 10 ? 5 : 10 })}>
              Quan = {p.rules.mandarinValue}đ
            </button></div>
        </details>
      </div>
      <div className="studio-home-actions">
        <button type="button" className="studio-home-start" data-start="true" style={selected(true)} onClick={p.onStart}><Play size={18} fill="currentColor" /> Bắt đầu ván đấu</button>
        {p.onResume && <button type="button" style={selected(false)} onClick={p.onResume}>Tiếp tục ván</button>}
        <div className="studio-home-links">
          <button type="button" style={selected(false)} onClick={p.onRecords}><History size={17} /> Kỷ lục</button>
          <button type="button" style={selected(false)} onClick={p.onOpenRules}><BookOpen size={17} /> Luật chơi</button>
        </div>
      </div>
    </div>
  </div>;
}

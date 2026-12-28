import { X, Trophy } from 'lucide-react';
import type { ThemeId } from '../game/types';
import type { MatchRecord } from '../platform/storage';
import { THEMES } from '../themes/themes';

export function RecordsModal({ records, themeId, onClose }: { records: MatchRecord[]; themeId: ThemeId; onClose: () => void }) {
  const theme = THEMES[themeId];
  const best = records.length ? Math.max(...records.map(r => Math.max(...r.scores))) : null;
  return <div className="studio-records-backdrop" role="presentation" onClick={onClose}>
    <section className="studio-records-panel" role="dialog" aria-modal="true" aria-label="Kỷ lục và lịch sử"
      onClick={e => e.stopPropagation()} style={{ background: theme.ui.surfaceElevated, color: theme.ui.textPrimary, borderColor: theme.ui.border }}>
      <header><h2><Trophy size={20} /> Kỷ lục &amp; lịch sử</h2><button type="button" onClick={onClose} aria-label="Đóng"><X size={20} /></button></header>
      <p>{best === null ? 'Chưa có ván hoàn thành.' : 'Điểm cao nhất: ' + best}</p>
      <div className="studio-records-list">
        {records.map(r => <article key={r.id}>
          <strong>{r.scores[0]} – {r.scores[1]}</strong>
          <span>{r.mode === 'ai' ? 'Đấu AI' : 'Hai người'} · {new Date(r.date).toLocaleDateString('vi-VN')}</span>
        </article>)}
      </div>
    </section>
  </div>;
}

import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ThemeId } from '../game/types';
import { THEMES } from '../themes/themes';

interface RulesModalProps {
  themeId: ThemeId;
  mandarinValue: number;
  onClose: () => void;
}

export function RulesModal({ themeId, mandarinValue, onClose }: RulesModalProps) {
  const theme = THEMES[themeId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 5, 4, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn nhanh luật chơi Ô Ăn Quan"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: theme.ui.surfaceElevated,
          borderColor: theme.ui.border,
          color: theme.ui.textPrimary,
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: theme.ui.border }}
        >
          <div>
            <h2 className="font-display font-bold text-xl">Luật Chơi Ô Ăn Quan (30 Giây)</h2>
            <p className="text-xs mt-0.5" style={{ color: theme.ui.textMuted }}>
              Chuẩn luật dân gian Việt Nam — dễ nhớ, trực quan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="Đóng bảng hướng dẫn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto studio-scroll flex flex-col gap-5 text-sm leading-relaxed">
          {/* Illustrated Inline SVG Board Diagram */}
          <div
            className="rounded-xl p-4 border flex flex-col items-center"
            style={{ borderColor: theme.ui.border, backgroundColor: 'rgba(0,0,0,0.2)' }}
          >
            <svg viewBox="0 0 520 155" className="w-full max-w-lg h-auto" aria-label="Sơ đồ bàn cờ Ô Ăn Quan">
              {/* Left Quan Semicircle */}
              <path
                d="M 85 20 A 55 55 0 0 0 85 130 L 85 20 Z"
                fill="rgba(229,169,60,0.22)"
                stroke={theme.ui.accent}
                strokeWidth="2.2"
              />
              <ellipse cx="62" cy="75" rx="11" ry="18" fill="#e5a93c" />
              <text x="62" y="146" textAnchor="middle" fill={theme.ui.textPrimary} fontSize="11" fontWeight="600">
                Quan ({mandarinValue}đ)
              </text>

              {/* Right Quan Semicircle */}
              <path
                d="M 435 20 A 55 55 0 0 1 435 130 L 435 20 Z"
                fill="rgba(229,169,60,0.22)"
                stroke={theme.ui.accent}
                strokeWidth="2.2"
              />
              <ellipse cx="458" cy="75" rx="11" ry="18" fill="#e5a93c" />
              <text x="458" y="146" textAnchor="middle" fill={theme.ui.textPrimary} fontSize="11" fontWeight="600">
                Quan ({mandarinValue}đ)
              </text>

              {/* 10 Dân Pits */}
              {[0, 1, 2, 3, 4].map((col) => {
                const x = 85 + col * 70;
                return (
                  <g key={col}>
                    {/* Top Row (Player 2) */}
                    <rect
                      x={x}
                      y={20}
                      width={70}
                      height={55}
                      fill="rgba(43,138,120,0.16)"
                      stroke={theme.ui.accent}
                      strokeWidth="1.6"
                    />
                    <text x={x + 35} y={52} textAnchor="middle" fill={theme.ui.textPrimary} fontSize="13" fontWeight="700">
                      5
                    </text>
                    {/* Bottom Row (Player 1) */}
                    <rect
                      x={x}
                      y={75}
                      width={70}
                      height={55}
                      fill="rgba(214,69,58,0.18)"
                      stroke={theme.ui.accent}
                      strokeWidth="1.6"
                    />
                    <text x={x + 35} y={107} textAnchor="middle" fill={theme.ui.textPrimary} fontSize="13" fontWeight="700">
                      5
                    </text>
                  </g>
                );
              })}

              {/* Sow direction arrow illustration */}
              <path
                d="M 190 116 Q 260 144 330 116"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeDasharray="5 4"
              />
              <polygon points="334,114 324,112 328,122" fill="#38bdf8" />
              <text x="260" y="14" textAnchor="middle" fill={theme.ui.textMuted} fontSize="11" fontWeight="600">
                5 Ô Dân Bên 2 (trên) · 5 Ô Dân Bên 1 (dưới)
              </text>
            </svg>
          </div>

          {/* 5 Concise Rules */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl border" style={{ borderColor: theme.ui.border }}>
              <div className="font-bold text-xs mb-1" style={{ color: theme.ui.accent }}>
                01. Rải quân &amp; Đi tiếp
              </div>
              <p className="text-xs" style={{ color: theme.ui.textMuted }}>
                Chọn 1 ô Dân có quân bên mình và chọn hướng <strong>Trái</strong> hoặc{' '}
                <strong>Phải</strong>. Rải lần lượt từng viên vào ô kế tiếp. Nếu ô ngay sau viên
                cuối có quân (và không phải ô Quan), bốc tiếp ô đó rải tiếp cùng chiều.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border" style={{ borderColor: theme.ui.border }}>
              <div className="font-bold text-xs mb-1" style={{ color: theme.ui.accent }}>
                02. Ăn quân &amp; Ăn liên hoàn
              </div>
              <p className="text-xs" style={{ color: theme.ui.textMuted }}>
                Nếu sau viên cuối là <strong>1 ô trống</strong> rồi đến <strong>1 ô có quân</strong>{' '}
                (kể cả ô Quan) → Ăn toàn bộ ô đó! Nếu sau ô vừa ăn tiếp tục là 1 ô trống rồi ô có
                quân → <strong>Ăn liên hoàn x2, x3!</strong>
              </p>
            </div>

            <div className="p-3.5 rounded-xl border" style={{ borderColor: theme.ui.border }}>
              <div className="font-bold text-xs mb-1" style={{ color: theme.ui.accent }}>
                03. Khi nào mất lượt?
              </div>
              <p className="text-xs" style={{ color: theme.ui.textMuted }}>
                Lượt đi kết thúc khi gặp <strong>2 ô trống liên tiếp</strong>, hoặc ô tiếp theo là{' '}
                <strong>ô Quan đang có quân</strong> (không được bốc ô Quan để rải tiếp).
              </p>
            </div>

            <div className="p-3.5 rounded-xl border" style={{ borderColor: theme.ui.border }}>
              <div className="font-bold text-xs mb-1" style={{ color: theme.ui.accent }}>
                04. Hết Dân (Rải lại / Vay quân)
              </div>
              <p className="text-xs" style={{ color: theme.ui.textMuted }}>
                Đến lượt ai mà cả 5 ô Dân đều trống, bên đó lấy <strong>5 quân</strong> trong khay
                điểm rải mỗi ô 1 quân. Nếu thiếu sẽ tự động <strong>vay đối thủ</strong> và trừ nợ
                khi tổng kết.
              </p>
            </div>
          </div>

          <div
            className="p-3.5 rounded-xl border text-xs"
            style={{ borderColor: theme.ui.border, backgroundColor: 'rgba(0,0,0,0.16)' }}
          >
            <strong style={{ color: theme.ui.accent }}>05. Hết Quan, Tàn Dân, Thu Quân:</strong> Khi{' '}
            <strong>cả 2 ô Quan đều đã bị ăn hết</strong>, ván đấu kết thúc. Toàn bộ quân Dân còn
            lại trên 5 ô bên nào thuộc về bên đó. Tính tổng điểm (1 Dân = 1đ, 1 Quan ={' '}
            {mandarinValue}đ, trừ nợ vay nếu có) để phân thắng bại!
          </div>
        </div>

        <div className="px-5 py-3 border-t flex justify-end" style={{ borderColor: theme.ui.border }}>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
            style={{ backgroundColor: theme.ui.accent, color: theme.ui.accentText }}
          >
            Đã hiểu, vào chơi ngay
          </button>
        </div>
      </motion.div>
    </div>
  );
}

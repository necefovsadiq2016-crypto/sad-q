import { useState } from 'react';
import { Crown, X } from 'lucide-react';
import {
  BANNER_EMBLEMS,
  BANNER_PATTERNS,
  BANNER_PRIMARY_COLORS,
  BANNER_SECONDARY_COLORS,
} from '../game/constants';
import { BannerConfig } from '../game/types';
import { BannerPreview } from './BannerPreview';

interface BannerCreatorModalProps {
  banner: BannerConfig;
  onSave: (next: BannerConfig) => void;
  onClose: () => void;
}

export function BannerCreatorModal({ banner, onSave, onClose }: BannerCreatorModalProps) {
  const [name, setName] = useState(banner.kingdomName);
  const [primaryHex, setPrimaryHex] = useState(banner.primaryHex);
  const [secondaryHex, setSecondaryHex] = useState(banner.secondaryHex);
  const [pattern, setPattern] = useState(banner.pattern ?? 'chevron');
  const [emblem, setEmblem] = useState(banner.emblem);

  const handleConfirm = () => {
    const cleanName = name.trim() || 'Sancak Birliği';
    onSave({
      kingdomName: cleanName.slice(0, 28),
      primaryHex,
      secondaryHex,
      pattern,
      emblem,
      founded: true,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090705]/82 p-3 sm:p-4">
      <div className="panel-surface rounded-xl w-[min(680px,96vw)] max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#caa460]/20 px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#f0c766]" />
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#f6eee0]">
              Krallık İsmi &amp; Sancak Tasarımı
            </h2>
          </div>
          <button
            onClick={onClose}
            className="btn-iron p-1.5 rounded cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-5 items-start">
          {/* Live Heraldic Flag Preview */}
          <div className="flex flex-col items-center justify-center gap-3 py-5 px-3 rounded-lg bg-[#1a1510] border border-[#caa460]/25 sm:sticky sm:top-0">
            <BannerPreview
              banner={{ primaryHex, secondaryHex, pattern, emblem }}
              size={112}
              className="drop-shadow-[0_8px_18px_rgba(0,0,0,0.7)]"
            />
            <div className="text-center">
              <div className="font-display text-xs font-bold text-[#f3e1b4] break-words max-w-[140px]">
                {name.trim() || 'Sancak Birliği'}
              </div>
              <div className="text-[10px] text-[#a99b82] mt-0.5">
                {BANNER_PATTERNS.find((p) => p.id === pattern)?.label} ·{' '}
                {BANNER_EMBLEMS.find((e) => e.id === emblem)?.label}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-3.5 min-w-0">
            <div>
              <label className="block text-xs font-semibold text-[#e6d5b3] mb-1">
                Krallık İsmi
              </label>
              <input
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: Anadolu Sultanlığı"
                className="w-full px-3 py-2 rounded-lg bg-[#1b1611] border border-[#caa460]/35 text-sm text-[#faf2e3] focus:outline-none focus:border-[#f0c766]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#e6d5b3] mb-1.5">
                Sancak Deseni ({BANNER_PATTERNS.length})
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {BANNER_PATTERNS.map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setPattern(pt.id)}
                    className={`px-2 py-1.5 rounded text-[11px] font-medium cursor-pointer border transition-colors ${
                      pattern === pt.id
                        ? 'bg-[#b98f46] text-[#120e09] border-[#f0cf88]'
                        : 'bg-[#1c1712] text-[#dfd2bc] border-[#caa460]/20 hover:border-[#caa460]/50'
                    }`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#e6d5b3] mb-1.5">
                Ana Zemin Rengi ({BANNER_PRIMARY_COLORS.length})
              </span>
              <div className="grid grid-cols-8 gap-1.5">
                {BANNER_PRIMARY_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setPrimaryHex(c.hex)}
                    title={c.label}
                    className={`w-full aspect-square max-w-[34px] rounded cursor-pointer border-2 transition-transform ${
                      primaryHex === c.hex
                        ? 'scale-110 border-[#f7dc92] shadow-md'
                        : 'border-[#2c251e] hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#e6d5b3] mb-1.5">
                Arma &amp; Şerit Rengi ({BANNER_SECONDARY_COLORS.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {BANNER_SECONDARY_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setSecondaryHex(c.hex)}
                    title={c.label}
                    className={`w-7 h-7 rounded cursor-pointer border-2 transition-transform ${
                      secondaryHex === c.hex
                        ? 'scale-110 border-white shadow-md'
                        : 'border-[#2c251e] hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#e6d5b3] mb-1.5">
                Arma Sembolü ({BANNER_EMBLEMS.length})
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {BANNER_EMBLEMS.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => setEmblem(em.id)}
                    className={`px-2 py-1.5 rounded text-[11px] font-medium cursor-pointer border transition-colors truncate ${
                      emblem === em.id
                        ? 'bg-[#b98f46] text-[#120e09] border-[#f0cf88]'
                        : 'bg-[#1c1712] text-[#dfd2bc] border-[#caa460]/20 hover:border-[#caa460]/50'
                    }`}
                  >
                    {em.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3 border-t border-[#caa460]/20 shrink-0 bg-[#120f0b]">
          <button
            onClick={onClose}
            className="btn-iron px-4 py-2 rounded-lg text-xs font-medium cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            onClick={handleConfirm}
            className="btn-gold px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            Krallığı ve Sancağı Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  Castle,
  Crown,
  Keyboard,
  Map,
  Play,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ASSETS } from '../game/constants';
import { BannerConfig, CampaignState } from '../game/types';
import { BannerPreview } from './BannerPreview';
import { BannerCreatorModal } from './BannerCreatorModal';

interface MainMenuProps {
  campaign: CampaignState;
  muted: boolean;
  onContinueCampaign: () => void;
  onNewCampaign: () => void;
  onQuickValley: () => void;
  onQuickSiege: () => void;
  onSaveBanner: (banner: BannerConfig) => void;
  onToggleMute: () => void;
}

const CONTROL_ITEMS: Array<{ key: string; label: string }> = [
  { key: 'WASD', label: 'Hareket / At sürme' },
  { key: 'Shift', label: 'Dörtnala / Koşma' },
  { key: 'Space', label: 'Zıplama' },
  { key: 'Sol Tık', label: 'Saldır / Yay ger ve bırak' },
  { key: 'Sağ Tık', label: 'Kalkanla savunma' },
  { key: 'E', label: 'Ata bin / Attan in' },
  { key: '1 / 2 / 3 / Q', label: 'Kılıç, Kargı, Yay geçişi' },
  { key: 'V', label: '1. / 3. şahıs kamera' },
  { key: 'F1 – F4', label: 'Birlik seç (Piyade / Okçu / Süvari / Tümü)' },
  { key: 'G / H / J / K', label: 'Hücum / Takip Et / Pozisyon Al / Geri Çekil' },
  { key: 'Esc / P', label: 'Duraklatma menüsü' },
  { key: 'M', label: 'Sesi aç / kapat' },
];

export function MainMenu({
  campaign,
  muted,
  onContinueCampaign,
  onNewCampaign,
  onQuickValley,
  onQuickSiege,
  onSaveBanner,
  onToggleMute,
}: MainMenuProps) {
  const [bannerOpen, setBannerOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const totalArmy = campaign.army.infantry + campaign.army.archer + campaign.army.cavalry;
  const capturedCount = campaign.settlements.filter((s) => s.captured).length;
  const hasProgress =
    campaign.day > 1 ||
    campaign.victories > 0 ||
    campaign.defeats > 0 ||
    totalArmy > 0 ||
    campaign.banner.founded ||
    campaign.gold !== 200;

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-between p-5 sm:p-10 pointer-events-none select-none">
      {/* Dramatic vignette framing the live 3D battlefield vista */}
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            'linear-gradient(95deg, rgba(12,9,6,0.92) 0%, rgba(12,9,6,0.68) 38%, rgba(12,9,6,0.18) 74%, rgba(12,9,6,0.45) 100%)',
        }}
      />
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,8,5,0.45) 0%, transparent 25%, transparent 78%, rgba(10,8,5,0.78) 100%)',
        }}
      />

      {/* Top Strip: Mute & Realm Status */}
      <div className="flex items-center justify-between gap-4 pointer-events-auto">
        <div className="flex items-center gap-2.5 text-xs tracking-[0.22em] text-[#d9be83] font-medium uppercase">
          <span className="w-6 h-px bg-[#caa460]/60" />
          <span>{campaign.banner.founded ? campaign.banner.kingdomName : 'Kalradya Seferi'}</span>
        </div>

        <button
          onClick={onToggleMute}
          className="btn-iron px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer"
          title={muted ? 'Sesi Aç' : 'Sesi Kapat'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#e0938c]" /> : <Volume2 className="w-4 h-4 text-[#f0c766]" />}
          <span className="hidden sm:inline">{muted ? 'Ses Kapalı' : 'Ses Açık'}</span>
        </button>
      </div>

      {/* Main Left Vertical Bannerlord Menu Column */}
      <div className="w-full max-w-sm flex flex-col gap-5 pointer-events-auto my-auto">
        {/* Heraldic Brand Header */}
        <div className="flex items-center gap-4">
          {campaign.banner.founded ? (
            <BannerPreview
              banner={campaign.banner}
              size={66}
              className="drop-shadow-[0_8px_18px_rgba(0,0,0,0.8)]"
            />
          ) : (
            <img
              src={ASSETS.warEmblem}
              alt="Kılıç ve Sancak arması"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-lg object-cover border border-[#caa460]/55 shadow-2xl"
            />
          )}
          <div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#faf2e3] leading-[1.05] tracking-wide drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]">
              Kılıç ve
              <br />
              Sancak
            </h1>
          </div>
        </div>

        <div className="h-px w-full bg-gradient-to-r from-[#caa460]/65 via-[#caa460]/25 to-transparent" />

        {/* Vertical Action Menu */}
        <nav className="flex flex-col gap-2" aria-label="Ana Menü">
          <button
            onClick={onContinueCampaign}
            className="btn-gold w-full px-5 py-3 rounded-lg text-sm font-bold flex items-center justify-between cursor-pointer group"
          >
            <span className="flex items-center gap-2.5">
              {hasProgress ? <Play className="w-4 h-4" /> : <Map className="w-4 h-4" />}
              <span>{hasProgress ? 'Sefere Devam Et' : 'Yeni Sefere Başla'}</span>
            </span>
            <span className="text-[11px] font-semibold opacity-80 tabular-nums">
              {hasProgress ? `Gün ${campaign.day}` : '200 D'}
            </span>
          </button>

          {hasProgress && (
            <button
              onClick={() => setConfirmReset(true)}
              className="btn-iron w-full px-4 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <RotateCcw className="w-4 h-4 text-[#d8b66c]" />
                <span>Yeni Sefer (Sıfırla)</span>
              </span>
              <span className="text-[11px] text-[#b8a88c]">200 D</span>
            </button>
          )}

          <button
            onClick={() => setBannerOpen(true)}
            className="btn-iron w-full px-4 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Crown className="w-4 h-4 text-[#f0c766]" />
              <span>Sancak &amp; Krallık Kur</span>
            </span>
            <span className="text-[11px] text-[#b8a88c] truncate max-w-[110px]">
              {campaign.banner.founded ? campaign.banner.kingdomName : 'Tasarla'}
            </span>
          </button>

          <button
            onClick={onQuickValley}
            className="btn-iron w-full px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer"
          >
            <Swords className="w-4 h-4 text-[#e8b666]" />
            <span>Özel Meydan Savaşı</span>
          </button>

          <button
            onClick={onQuickSiege}
            className="btn-iron w-full px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer"
          >
            <Castle className="w-4 h-4 text-[#e8b666]" />
            <span>Şehir Kuşatması</span>
          </button>

          <button
            onClick={() => setControlsOpen(true)}
            className="btn-iron w-full px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer"
          >
            <Keyboard className="w-4 h-4 text-[#c9bda6]" />
            <span>Kontroller &amp; Rehber</span>
          </button>
        </nav>
      </div>

      {/* Bottom Compact Save Snapshot */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#dfd2bc]/90 tabular-nums pointer-events-auto">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Dinar <strong className="text-[#f0c766]">{campaign.gold}</strong>
          </span>
          <span className="text-[#caa460]/35" aria-hidden="true">·</span>
          <span>
            Ordu <strong className="text-[#faf2e3]">{totalArmy === 0 ? 'Tek Başına' : `${totalArmy} Asker`}</strong>
          </span>
          <span className="text-[#caa460]/35" aria-hidden="true">·</span>
          <span>
            Mülk <strong className="text-[#faf2e3]">{capturedCount}/{campaign.settlements.length}</strong>
          </span>
          <span className="text-[#caa460]/35 hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">
            Zafer <strong className="text-[#faf2e3]">{campaign.victories}</strong>
          </span>
        </div>

        <span className="text-[11px] text-[#c7b99e]/80 hidden md:inline">
          Köprübaşı Kalesi · 7 Şehir · 10 Kale · 7 Lord
        </span>
      </div>

      {/* Custom Banner Modal */}
      {bannerOpen && (
        <BannerCreatorModal
          banner={campaign.banner}
          onSave={onSaveBanner}
          onClose={() => setBannerOpen(false)}
        />
      )}

      {/* Controls Overlay */}
      {controlsOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090705]/82 p-4 pointer-events-auto">
          <div className="panel-surface rounded-xl w-[min(540px,95vw)] p-5 sm:p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#caa460]/20 pb-3">
              <div className="flex items-center gap-2">
                <Keyboard className="w-5 h-5 text-[#f0c766]" />
                <h2 className="font-display text-lg font-bold text-[#f6eee0]">
                  Savaş Kontrolleri
                </h2>
              </div>
              <button
                onClick={() => setControlsOpen(false)}
                className="btn-iron p-1.5 rounded cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CONTROL_ITEMS.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1a1510] border border-[#caa460]/16 text-xs"
                >
                  <span className="font-semibold text-[#f0cf88] shrink-0">{item.key}</span>
                  <span className="text-[#dcd0bb] text-right">{item.label}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setControlsOpen(false)}
                className="btn-gold px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
              >
                Anlaşıldı
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Campaign Reset Confirmation */}
      {confirmReset && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090705]/82 p-4 pointer-events-auto">
          <div className="panel-surface rounded-xl w-[min(400px,94vw)] p-6 flex flex-col gap-4 text-center">
            <h2 className="font-display text-xl font-bold text-[#f6eee0]">
              Yeni Sefer Başlatılsın mı?
            </h2>
            <p className="text-xs text-[#d6cab4] leading-relaxed">
              Mevcut ilerlemen sıfırlanacak; Köprübaşı Kalesinden tek başına ve 200 dinar ile yeniden yola çıkacaksın.
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                onClick={() => setConfirmReset(false)}
                className="btn-iron px-4 py-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                onClick={() => {
                  setConfirmReset(false);
                  onNewCampaign();
                }}
                className="btn-gold px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
              >
                Evet, Sıfırla ve Başla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

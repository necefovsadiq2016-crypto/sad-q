import { Crown, Map, RotateCcw, Skull } from 'lucide-react';
import { BattleResult } from '../game/types';

interface BattleResultOverlayProps {
  result: BattleResult;
  onRematch: () => void;
  onOpenCampaign: () => void;
  onReturnTitle: () => void;
}

export function BattleResultOverlay({
  result,
  onRematch,
  onOpenCampaign,
  onReturnTitle,
}: BattleResultOverlayProps) {
  const totalLosses =
    result.allyLosses.infantry + result.allyLosses.archer + result.allyLosses.cavalry;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0a0806]/78 p-4">
      <div className="panel-surface rounded-xl p-7 w-[min(460px,95vw)] flex flex-col items-center gap-5 text-center">
        <div
          className={`w-14 h-14 rounded-full flex items-center justify-center border ${
            result.victory
              ? 'bg-[#332612] border-[#e8bf67] text-[#f5d27b]'
              : 'bg-[#2a1312] border-[#b8443d] text-[#e07069]'
          }`}
        >
          {result.victory ? <Crown className="w-7 h-7" /> : <Skull className="w-7 h-7" />}
        </div>

        <div>
          <p className="text-xs font-medium tracking-wider text-[#caa460]">
            {result.settlementName}
          </p>
          <h2 className="font-display text-3xl font-bold mt-1 text-[#f6eee0]">
            {result.victory ? 'Büyük Zafer!' : 'Yenilgi'}
          </h2>
        </div>

        <div className="w-full grid grid-cols-2 gap-3 text-sm border-y border-[#caa460]/20 py-4 tabular-nums">
          <div className="flex flex-col items-center">
            <span className="text-[11px] text-[#b8ab96]">Bireysel Leş</span>
            <span className="font-display text-xl font-bold text-[#f5d27b]">
              {result.playerKills}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[11px] text-[#b8ab96]">Düşman Kaybı</span>
            <span className="font-display text-xl font-bold text-[#e6edf5]">
              {result.enemyDefeated}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[11px] text-[#b8ab96]">Müttefik Kaybı</span>
            <span className="font-display text-xl font-bold text-[#de756e]">{totalLosses}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[11px] text-[#b8ab96]">Kazanılan Dinar</span>
            <span className="font-display text-xl font-bold text-[#f0c766]">
              +{result.goldEarned}
            </span>
          </div>
        </div>

        <div className="text-xs text-[#cbbda4] tabular-nums flex flex-col gap-1">
          <span>Nam +{result.renownEarned} · Süre: {result.durationSec} sn</span>
          {result.victory && result.rescuedTroops ? (
            <span className="text-[#8cd195] font-semibold">
              {result.isLordBattle
                ? `Lordun esirlerinden +${result.rescuedTroops} piyade orduna katıldı!`
                : `Haydutlardan +${result.rescuedTroops} esir piyade kurtarıldı ve orduna katıldı!`}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5 w-full">
          {result.isCampaign ? (
            <button
              onClick={onOpenCampaign}
              className="btn-gold w-full py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Map className="w-4 h-4" />
              <span>Sefer Haritasına Dön</span>
            </button>
          ) : (
            <button
              onClick={onRematch}
              className="btn-gold w-full py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tekrar Savaş</span>
            </button>
          )}

          <div className="flex gap-2.5">
            {!result.isCampaign && (
              <button
                onClick={onOpenCampaign}
                className="btn-iron flex-1 py-2.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                Sefer Haritası
              </button>
            )}
            <button
              onClick={onReturnTitle}
              className="btn-iron flex-1 py-2.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              Ana Menü
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

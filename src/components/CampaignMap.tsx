import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Castle,
  Coins,
  Crown,
  MapPin,
  Maximize2,
  MessageSquare,
  Minus,
  Navigation,
  Plus,
  ScrollText,
  Shield,
  Skull,
  Swords,
  Users,
} from 'lucide-react';
import {
  ASSETS,
  FACTION_INFO,
  FACTION_ORDER,
  TROOP_INFO,
  UPGRADE_INFO,
} from '../game/constants';
import {
  ActiveQuest,
  BanditParty,
  BannerConfig,
  CampaignState,
  FactionId,
  LordEntity,
  PlayerUpgrades,
  Settlement,
  TroopType,
} from '../game/types';
import { BannerPreview } from './BannerPreview';
import { BannerCreatorModal } from './BannerCreatorModal';
import { LordDialogueModal } from './LordDialogueModal';

interface CampaignMapProps {
  campaign: CampaignState;
  onRecruit: (type: TroopType, qty?: number, costOverride?: number) => void;
  onUpgrade: (key: keyof PlayerUpgrades) => void;
  onTravel: (settlementId: string) => void;
  onCollectTaxes: () => void;
  onAttackSettlement: (settlement: Settlement) => void;
  onAttackBandit: (bandit: BanditParty) => void;
  onAttackLord: (lord: LordEntity) => void;
  onSaveBanner: (banner: BannerConfig) => void;
  onAcceptQuest: (lord: LordEntity, bandit: BanditParty) => void;
  onClaimQuestReward: () => void;
  onSendGift: (lordId: string) => void;
  onToggleWar: (lordId: string) => void;
  onRecruitFollower: (lordId: string) => void;
  onResetCampaign: () => void;
  onBackToTitle: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.6;

export function CampaignMap({
  campaign,
  onRecruit,
  onUpgrade,
  onTravel,
  onCollectTaxes,
  onAttackSettlement,
  onAttackBandit,
  onAttackLord,
  onSaveBanner,
  onAcceptQuest,
  onClaimQuestReward,
  onSendGift,
  onToggleWar,
  onRecruitFollower,
  onResetCampaign,
  onBackToTitle,
}: CampaignMapProps) {
  const [selectedId, setSelectedId] = useState<string>('river-fort');
  const [selectedBanditId, setSelectedBanditId] = useState<string | null>(null);
  const [talkingLordId, setTalkingLordId] = useState<string | null>(null);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [factionFilter, setFactionFilter] = useState<Exclude<FactionId, 'bandit'> | 'all'>('all');
  const [cityTab, setCityTab] = useState<'tavern' | 'market'>('tavern');

  // Calradia-scale pan & zoom viewport
  const [zoom, setZoom] = useState(1.22);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const clampPan = (nx: number, ny: number, z: number) => {
    const vp = viewportRef.current;
    const w = vp?.clientWidth ?? 900;
    const h = vp?.clientHeight ?? 540;
    const maxX = Math.max(0, (w * z - w) * 0.54 + 40);
    const maxY = Math.max(0, (h * z - h) * 0.54 + 40);
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  };

  const applyZoom = (nextZoom: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    setPan((prev) => clampPan(prev.x, prev.y, clamped));
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.16 : -0.16;
    applyZoom(zoom + delta);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) {
      dragRef.current.moved = true;
    }
    setPan(clampPan(dragRef.current.originX + dx, dragRef.current.originY + dy, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setDragging(false);
  };

  const selectedSettlement =
    campaign.settlements.find((s) => s.id === selectedId) || campaign.settlements[0];
  const selectedBandit = selectedBanditId
    ? campaign.bandits.find((b) => b.id === selectedBanditId && !b.defeated) || null
    : null;
  const talkingLord = talkingLordId
    ? campaign.lords.find((l) => l.id === talkingLordId) || null
    : null;

  const currentLoc =
    campaign.settlements.find((s) => s.id === campaign.currentSettlementId) ||
    campaign.settlements[0];

  const capturedList = campaign.settlements.filter((s) => s.captured);
  const dailyIncome = capturedList.reduce((acc, s) => acc + s.income, 0);
  const totalArmy = campaign.army.infantry + campaign.army.archer + campaign.army.cavalry;
  const activeBandits = campaign.bandits.filter((b) => !b.defeated);
  const availableQuestBandit = activeBandits[0] || null;
  const allConquered = capturedList.length === campaign.settlements.length;

  const getFactionDisplay = (fid: Exclude<FactionId, 'bandit'>) => {
    if (fid === 'empire' && campaign.banner.founded) {
      return {
        ...FACTION_INFO.empire,
        name: campaign.banner.kingdomName,
        shortName: campaign.banner.kingdomName,
        primaryHex: campaign.banner.primaryHex,
        secondaryHex: campaign.banner.secondaryHex,
      };
    }
    return FACTION_INFO[fid];
  };

  const kingdomStats = FACTION_ORDER.map((fid) => {
    const owned = campaign.settlements.filter((s) =>
      fid === 'empire' ? s.captured : !s.captured && s.faction === fid
    );
    return {
      id: fid,
      info: getFactionDisplay(fid),
      cities: owned.filter((s) => s.kind === 'city').length,
      castles: owned.filter((s) => s.kind === 'castle').length,
    };
  });

  const targetCoords = selectedBandit
    ? { x: selectedBandit.x, y: selectedBandit.y }
    : { x: selectedSettlement.x, y: selectedSettlement.y };
  const isHere = !selectedBandit && selectedSettlement.id === currentLoc.id;
  const selectedFaction = getFactionDisplay(
    selectedSettlement.captured ? 'empire' : selectedSettlement.faction
  );
  const garrisonTotal =
    selectedSettlement.garrison.infantry +
    selectedSettlement.garrison.archer +
    selectedSettlement.garrison.cavalry;

  const activeQuest: ActiveQuest | null = campaign.activeQuest;
  // Slightly soften pin growth when zoomed way in so markers feel like a crisp strategy atlas
  const markerInvScale = 1 / Math.pow(zoom, 0.45);

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0e0c0a] text-[#f3ece0] overflow-hidden">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 border-b border-[#caa460]/25 bg-[#120f0c]">
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onBackToTitle}
            className="flex items-center gap-1.5 text-xs sm:text-sm text-[#dfd2bc] hover:text-[#f0cf88] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Ana Menü</span>
          </button>

          {/* Custom Kingdom & Banner Creator Button */}
          <button
            onClick={() => setBannerModalOpen(true)}
            className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#1d1711] border border-[#caa460]/40 hover:border-[#f0c766] transition-colors cursor-pointer whitespace-nowrap"
            title="Kendi krallık ismini ve sancağını tasarla"
          >
            <BannerPreview banner={campaign.banner} size={18} />
            <span className="font-display text-xs font-semibold text-[#f5db98]">
              {campaign.banner.founded ? campaign.banner.kingdomName : 'Sancak & Krallık Kur'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm tabular-nums whitespace-nowrap overflow-x-auto">
          <span>
            Gün <strong className="text-[#f3ece0]">{campaign.day}</strong>
          </span>
          <span className="text-[#caa460]/35" aria-hidden="true">·</span>
          <span>
            Dinar <strong className="text-[#f0c766]">{campaign.gold}</strong>
          </span>
          <span className="text-[#caa460]/35" aria-hidden="true">·</span>
          <span>
            Ordu{' '}
            <strong className="text-[#f3ece0]">
              {totalArmy === 0 ? 'Tek' : `${totalArmy} Asker`}
            </strong>
          </span>
          <span className="text-[#caa460]/35 hidden md:inline" aria-hidden="true">·</span>
          <span className="hidden md:inline">
            Nam <strong className="text-[#f3ece0]">{campaign.renown}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onCollectTaxes}
            title={`Günlük vergi topla (+${dailyIncome} dinar)`}
            className="btn-iron px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Coins className="w-3.5 h-3.5 text-[#f0c766]" />
            <span>+{dailyIncome}</span>
          </button>
          <button
            onClick={onResetCampaign}
            className="btn-iron px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap hidden sm:inline-flex"
          >
            Sıfırla
          </button>
        </div>
      </header>

      {/* Main Split: Sprawling Calradia Map + Sidebar */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Realm Map Area */}
        <div className="relative flex-1 bg-[#14100b] overflow-hidden flex flex-col p-2.5 sm:p-3 gap-2 min-h-0">
          {/* Kingdom Filter & Quest Banner */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 z-10">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setFactionFilter('all')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  factionFilter === 'all'
                    ? 'bg-[#b98f46] text-[#120e09]'
                    : 'bg-[#1f1913] text-[#d8cbb6] hover:bg-[#2c231a]'
                }`}
              >
                Tümü ({campaign.settlements.length})
              </button>
              {kingdomStats.map((k) => (
                <button
                  key={k.id}
                  onClick={() => setFactionFilter(k.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap flex items-center gap-1.5 border ${
                    factionFilter === k.id
                      ? 'bg-[#282018] border-[#f0c766] text-white'
                      : 'bg-[#191510] border-[#caa460]/18 text-[#d8cbb6] hover:border-[#caa460]/45'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: k.info.primaryHex }}
                  />
                  <span className="truncate max-w-[96px]">{k.info.shortName}</span>
                  <span className="text-[#a89a84] tabular-nums">
                    {k.cities}Ş·{k.castles}K
                  </span>
                </button>
              ))}
            </div>

            {activeQuest && (
              <div className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded bg-[#2a2112] border border-[#f0c766]/45 text-[#f6d98a]">
                <ScrollText className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {activeQuest.completed
                    ? `Görev Tamam! ${activeQuest.lordName} ile konuş`
                    : `Görev: ${activeQuest.targetBanditName} (${activeQuest.rewardGold} D)`}
                </span>
              </div>
            )}
          </div>

          {/* Interactive Pannable & Zoomable Calradia Atlas */}
          <div
            ref={viewportRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`relative flex-1 w-full min-h-[300px] rounded-lg overflow-hidden border border-[#caa460]/40 shadow-2xl bg-[#1a140e] select-none touch-none ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* Zoomable World Plane */}
            <div
              className="w-full h-full flex items-center justify-center"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: 'center center',
                transition: dragging ? 'none' : 'transform 120ms ease-out',
              }}
            >
              <div className="relative w-full h-full min-w-full aspect-[16/9]">
                <img
                  src={ASSETS.campaignMap}
                  alt="Kalradya boyutunda krallıklar, şehirler, kaleler, haydutlar ve lordlar haritası"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-cover pointer-events-none"
                />

                {/* Soft territory glow beneath settlements */}
                {campaign.settlements.map((s) => {
                  const ownerKey = s.captured ? 'empire' : s.faction;
                  const f = getFactionDisplay(ownerKey);
                  const radius = s.kind === 'city' ? 116 : 76;
                  const dimmed = factionFilter !== 'all' && ownerKey !== factionFilter;
                  return (
                    <div
                      key={`glow-${s.id}`}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
                      style={{
                        left: `${s.x}%`,
                        top: `${s.y}%`,
                        width: `${radius}px`,
                        height: `${radius}px`,
                        opacity: dimmed ? 0.06 : s.kind === 'city' ? 0.34 : 0.2,
                        background: `radial-gradient(circle, ${f.primaryHex} 0%, transparent 72%)`,
                      }}
                    />
                  );
                })}

                {/* Travel route dotted line */}
                {!isHere && (
                  <svg
                    className="pointer-events-none absolute inset-0 w-full h-full"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                  >
                    <line
                      x1={currentLoc.x}
                      y1={currentLoc.y}
                      x2={targetCoords.x}
                      y2={targetCoords.y}
                      stroke="#f7dc92"
                      strokeWidth="0.38"
                      strokeDasharray="1.2 1.0"
                      opacity="0.92"
                    />
                  </svg>
                )}

                {/* Subtle edge vignette */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'radial-gradient(circle, transparent 62%, rgba(14,10,6,0.42) 100%)',
                  }}
                />

                {/* City & Castle Markers (17 Settlements) */}
                {campaign.settlements.map((s) => {
                  const ownerKey = s.captured ? 'empire' : s.faction;
                  const faction = getFactionDisplay(ownerKey);
                  const isSelected = !selectedBandit && s.id === selectedSettlement.id;
                  const isCurrent = s.id === currentLoc.id;
                  const gSize = s.garrison.infantry + s.garrison.archer + s.garrison.cavalry;
                  const dimmed = factionFilter !== 'all' && ownerKey !== factionFilter;
                  const isCity = s.kind === 'city';

                  return (
                    <button
                      key={s.id}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        if (dragRef.current.moved) return;
                        setSelectedBanditId(null);
                        setSelectedId(s.id);
                      }}
                      style={{
                        left: `${s.x}%`,
                        top: `${s.y}%`,
                        transform: `translate(-50%, -50%) scale(${markerInvScale})`,
                      }}
                      className={`absolute group cursor-pointer flex flex-col items-center focus:outline-none ${
                        dimmed ? 'opacity-30' : 'opacity-100'
                      } ${isSelected ? 'z-30' : 'z-10'}`}
                    >
                      {isCurrent && (
                        <div className="mb-0.5 flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#14100c] border border-[#f0c766] shadow">
                          <BannerPreview banner={campaign.banner} size={11} />
                          <span className="text-[8px] font-bold text-[#f7dc92] whitespace-nowrap">
                            Sen
                          </span>
                        </div>
                      )}

                      <div
                        className={`flex items-center justify-center border-2 transition-transform duration-150 ${
                          isCity ? 'w-7 h-7 rounded-md' : 'w-5.5 h-5.5 rounded-full'
                        } ${
                          isSelected
                            ? 'scale-125 border-[#f7dc92]'
                            : 'border-[#1d1710] group-hover:scale-110'
                        }`}
                        style={{
                          backgroundColor: faction.primaryHex,
                          boxShadow: '0 3px 9px rgba(0,0,0,0.75)',
                        }}
                      >
                        {s.captured ? (
                          <Crown className="w-3.5 h-3.5 text-[#f7dc92]" />
                        ) : isCity ? (
                          <Building2 className="w-3.5 h-3.5 text-white" />
                        ) : (
                          <Castle className="w-3 h-3 text-white" />
                        )}
                      </div>

                      <div
                        className={`mt-0.5 px-1.5 py-0.5 rounded text-[8.5px] font-semibold whitespace-nowrap shadow border ${
                          isSelected
                            ? 'bg-[#1a140e] border-[#f0c766] text-[#f8e2a6]'
                            : 'bg-[#14100c]/90 border-[#caa460]/30 text-[#f2e8d5]'
                        }`}
                      >
                        <span>{s.name.replace(/ Kalesi| Şehri/, '')}</span>
                        <span className="ml-1 text-[7.5px] text-[#cbb893]">
                          {isCity ? 'Ş' : 'K'}
                        </span>
                        {!s.captured && (
                          <span className="ml-1 text-[#e5be75] tabular-nums">{gSize}</span>
                        )}
                      </div>
                    </button>
                  );
                })}

                {/* Bandit Party Pins */}
                {activeBandits.map((b) => {
                  const count = b.troops.infantry + b.troops.archer + b.troops.cavalry;
                  const isSelected = selectedBandit?.id === b.id;
                  const isQuestTarget = activeQuest && activeQuest.targetBanditId === b.id;
                  return (
                    <button
                      key={b.id}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        if (dragRef.current.moved) return;
                        setSelectedBanditId(b.id);
                      }}
                      style={{
                        left: `${b.x}%`,
                        top: `${b.y}%`,
                        transform: `translate(-50%, -50%) scale(${markerInvScale})`,
                      }}
                      className={`absolute cursor-pointer flex flex-col items-center focus:outline-none ${
                        isSelected ? 'z-30' : 'z-15'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center border-[1.5px] transition-transform ${
                          isSelected
                            ? 'scale-125 border-[#f7dc92] bg-[#5c1e1b]'
                            : isQuestTarget
                            ? 'border-[#f5c75d] bg-[#6e241c]'
                            : 'border-[#181410] bg-[#3f3a30] hover:scale-110'
                        }`}
                        style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.75)' }}
                      >
                        <Skull className="w-3 h-3 text-[#f0d8a8]" />
                      </div>
                      <div
                        className={`mt-0.5 px-1 py-0.5 rounded text-[8px] font-semibold whitespace-nowrap border ${
                          isSelected || isQuestTarget
                            ? 'bg-[#2a1512] border-[#f0c766] text-[#fae09e]'
                            : 'bg-[#1c1814]/90 border-[#8f826b]/50 text-[#e0d4be]'
                        }`}
                      >
                        {b.name} · {count}
                      </div>
                    </button>
                  );
                })}

                {/* Fightable & Talkable Kingdom Lord Pins */}
                {campaign.lords.map((lord) => {
                  const lf = getFactionDisplay(lord.faction);
                  const dimmed = factionFilter !== 'all' && lord.faction !== factionFilter;
                  const armyCount = lord.troops.infantry + lord.troops.archer + lord.troops.cavalry + 1;
                  return (
                    <button
                      key={lord.id}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        if (dragRef.current.moved) return;
                        setTalkingLordId(lord.id);
                      }}
                      style={{
                        left: `${lord.x}%`,
                        top: `${lord.y}%`,
                        transform: `translate(-50%, -50%) scale(${markerInvScale})`,
                      }}
                      className={`absolute cursor-pointer flex flex-col items-center focus:outline-none z-20 ${
                        dimmed ? 'opacity-25' : lord.defeated ? 'opacity-55' : 'opacity-100'
                      }`}
                      title={`${lord.name} ile konuş veya ordusuna saldır`}
                    >
                      <div
                        className={`w-5.5 h-5.5 rounded-md flex items-center justify-center border hover:scale-115 transition-transform ${
                          lord.atWar ? 'border-[#ef7368]' : 'border-[#f5d582]'
                        }`}
                        style={{
                          backgroundColor: lf.primaryHex,
                          boxShadow: '0 2px 8px rgba(0,0,0,0.78)',
                        }}
                      >
                        {lord.atWar && !lord.defeated ? (
                          <Swords className="w-3 h-3 text-[#ffe0d9]" />
                        ) : (
                          <MessageSquare className="w-2.5 h-2.5 text-[#f8e4ad]" />
                        )}
                      </div>
                      <span className="mt-0.5 px-1 py-0.5 rounded text-[8px] font-medium bg-[#14100c]/92 border border-[#caa460]/35 text-[#f2e2b8] whitespace-nowrap">
                        {lord.name} {!lord.defeated ? `· ${armyCount}` : '(Mağlup)'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Zoom & Pan Floating Controls */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute bottom-3 right-3 z-30 flex items-center gap-1 p-1 rounded-lg bg-[#14100c]/90 border border-[#caa460]/35 shadow-lg"
            >
              <button
                onClick={() => applyZoom(zoom - 0.25)}
                className="btn-iron p-1.5 rounded cursor-pointer"
                title="Uzaklaştır"
                aria-label="Uzaklaştır"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[11px] font-semibold tabular-nums text-[#f0cf88]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => applyZoom(zoom + 0.25)}
                className="btn-iron p-1.5 rounded cursor-pointer"
                title="Yakınlaştır"
                aria-label="Yakınlaştır"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleResetView}
                className="btn-iron p-1.5 rounded cursor-pointer"
                title="Haritayı Sığdır"
                aria-label="Haritayı Sığdır"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Quiet Map Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#cbbca4]">
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-[#f0c766]" /> Şehir (Ş)
            </span>
            <span className="flex items-center gap-1">
              <Castle className="w-3.5 h-3.5 text-[#d4c4a8]" /> Kale (K)
            </span>
            <span className="flex items-center gap-1">
              <Skull className="w-3.5 h-3.5 text-[#e68a6e]" /> Haydutlar
            </span>
            <span className="flex items-center gap-1">
              <Swords className="w-3.5 h-3.5 text-[#f5d582]" /> Lordlar (Konuş / Savaş)
            </span>
            <span className="text-[#9e9079] hidden sm:inline">
              Sürükle: Kaydır · Tekerlek: Yakınlaştır
            </span>
          </div>
        </div>

        {/* Right Command Sidebar */}
        <aside className="w-full lg:w-[365px] border-t lg:border-t-0 lg:border-l border-[#caa460]/25 bg-[#14110d] p-4 sm:p-5 overflow-y-auto flex flex-col gap-4">
          {selectedBandit ? (
            <div className="flex flex-col gap-3 pb-4 border-b border-[#caa460]/20">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#e68a6e] flex items-center gap-1.5">
                  <Skull className="w-3.5 h-3.5" />
                  <span>Haydut Çetesi</span>
                </span>
                <span className="text-[#cbbca3] tabular-nums">
                  Ganimet: +{selectedBandit.lootGold} Dinar
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#f6eee0]">
                {selectedBandit.name}
              </h2>
              <p className="text-xs text-[#c7baa4] leading-relaxed">
                Bu çeteyi yenerek ganimet, nam ve kurtarılmış esir asker kazanabilirsin.
                {totalArmy === 0 ? ' Şu an tek başınasın — dilersen hemen saldırabilir veya önce asker toplayabilirsin!' : ''}
              </p>
              <div className="flex items-center justify-between text-xs text-[#d6cab4] tabular-nums">
                <span>Düşman Gücü</span>
                <span>
                  {selectedBandit.troops.infantry} Piyade · {selectedBandit.troops.archer} Okçu ·{' '}
                  {selectedBandit.troops.cavalry} Süvari
                </span>
              </div>
              <button
                onClick={() => onAttackBandit(selectedBandit)}
                className="btn-gold w-full py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>
                  {totalArmy === 0 ? 'Tek Başına Saldır!' : 'Haydutlara Saldır!'}
                </span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 pb-4 border-b border-[#caa460]/20">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className="font-semibold flex items-center gap-1.5"
                  style={{ color: selectedFaction.secondaryHex }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{ backgroundColor: selectedFaction.primaryHex }}
                  />
                  {selectedSettlement.captured
                    ? `${campaign.banner.founded ? campaign.banner.kingdomName : 'Senin Krallığın'}`
                    : selectedFaction.name}
                </span>
                <span className="text-[#cbbca3] font-medium">
                  {selectedSettlement.kind === 'city' ? 'Şehir' : 'Kale'}
                </span>
              </div>

              <h2 className="font-display text-2xl font-bold text-[#f6eee0]">
                {selectedSettlement.name}
              </h2>
              <p className="text-xs text-[#c7baa4] leading-relaxed">
                {selectedSettlement.description}
              </p>

              {selectedSettlement.captured ? (
                <div className="flex flex-col gap-2 pt-1">
                  <div className="flex items-center justify-between text-xs text-[#e0c482] tabular-nums">
                    <span>Günlük Vergi</span>
                    <span>+{selectedSettlement.income} dinar</span>
                  </div>
                  {!isHere && (
                    <button
                      onClick={() => onTravel(selectedSettlement.id)}
                      className="btn-iron w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#f0c766]" />
                      <span>Buraya İlerle (+1 Gün)</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 pt-2">
                  <div className="flex items-center justify-between text-xs text-[#d6cab4] tabular-nums">
                    <span>Garnizon</span>
                    <span>
                      {selectedSettlement.garrison.infantry} Piyade ·{' '}
                      {selectedSettlement.garrison.archer} Okçu ·{' '}
                      {selectedSettlement.garrison.cavalry} Süvari
                    </span>
                  </div>
                  <button
                    onClick={() => onAttackSettlement(selectedSettlement)}
                    className="btn-gold w-full py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Swords className="w-4 h-4" />
                    <span>
                      {selectedSettlement.kind === 'city'
                        ? `Şehri Kuşat (${garrisonTotal})`
                        : `Kaleyi Kuşat (${garrisonTotal})`}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {allConquered && (
            <div className="rounded-lg p-3.5 border border-[#f0c766]/50 bg-[#2a2112] text-center">
              <p className="font-display text-base font-bold text-[#f5d582]">
                {campaign.banner.kingdomName} Hükümdarı!
              </p>
              <p className="text-xs text-[#e2d1aa] mt-1">
                Tüm şehir ve kaleler sancağın altında toplandı.
              </p>
            </div>
          )}

          {/* Recruit & Market */}
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#1c1712] border border-[#caa460]/18">
              <button
                onClick={() => setCityTab('tavern')}
                className={`py-1.5 rounded text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 ${
                  cityTab === 'tavern'
                    ? 'bg-[#b98f46] text-[#120e09]'
                    : 'text-[#d8ccb8] hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Asker Topla</span>
              </button>
              <button
                onClick={() => setCityTab('market')}
                className={`py-1.5 rounded text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 ${
                  cityTab === 'market'
                    ? 'bg-[#b98f46] text-[#120e09]'
                    : 'text-[#d8ccb8] hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Demirci &amp; Pazar</span>
              </button>
            </div>

            {cityTab === 'tavern' ? (
              <div className="flex flex-col gap-2">
                {(['infantry', 'archer', 'cavalry'] as TroopType[]).map((type) => {
                  const info = TROOP_INFO[type];
                  const canAfford = campaign.gold >= info.cost && totalArmy < 38;
                  return (
                    <div
                      key={type}
                      className="flex items-center justify-between gap-2 py-2 px-3 rounded-lg bg-[#1b1712] border border-[#caa460]/15"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f3ece0]">
                          {info.name}{' '}
                          <span className="text-[#c9b48a] tabular-nums">({campaign.army[type]})</span>
                        </div>
                        <div className="text-[11px] text-[#a99c87] truncate">{info.shortDesc}</div>
                      </div>
                      <button
                        disabled={!canAfford}
                        onClick={() => onRecruit(type, 1)}
                        className="btn-iron px-2.5 py-1.5 rounded text-xs font-semibold tabular-nums shrink-0 cursor-pointer disabled:opacity-40"
                      >
                        +1 · {info.cost} D
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {(['weaponTier', 'armorTier', 'horseTier'] as Array<keyof PlayerUpgrades>).map(
                  (key) => {
                    const info = UPGRADE_INFO[key];
                    const tier = campaign.upgrades[key];
                    const isMax = tier >= 4;
                    const nextCost = isMax ? 0 : info.costs[tier];
                    const canAfford = !isMax && campaign.gold >= nextCost;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-2 py-2 px-3 rounded-lg bg-[#1b1712] border border-[#caa460]/15"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f3ece0]">{info.name}</div>
                          <div className="text-[11px] text-[#c9b48a] truncate">
                            Sv.{tier} · {info.labels[tier - 1]}
                          </div>
                        </div>
                        <button
                          disabled={!canAfford}
                          onClick={() => onUpgrade(key)}
                          className="btn-iron px-2.5 py-1.5 rounded text-xs font-semibold tabular-nums shrink-0 cursor-pointer disabled:opacity-40"
                        >
                          {isMax ? 'Azami' : `${nextCost} D`}
                        </button>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </div>

          {/* Quick Lords List (Talk or Fight) */}
          <div className="flex flex-col gap-2 pt-3 border-t border-[#caa460]/20">
            <h3 className="font-display text-xs font-semibold tracking-wider text-[#e6c278] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>Diyardaki Lordlar ({campaign.lords.length})</span>
            </h3>
            <div className="flex flex-col gap-1.5">
              {campaign.lords.map((l) => {
                const lf = getFactionDisplay(l.faction);
                const armyCount = l.troops.infantry + l.troops.archer + l.troops.cavalry + 1;
                return (
                  <button
                    key={l.id}
                    onClick={() => setTalkingLordId(l.id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded bg-[#1a1510] border text-xs cursor-pointer transition-colors ${
                      l.defeated
                        ? 'border-[#caa460]/10 opacity-60'
                        : l.atWar
                        ? 'border-[#d95b50]/50 hover:border-[#f07b70]'
                        : 'border-[#caa460]/16 hover:border-[#f0c766]/55'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: lf.primaryHex }}
                      />
                      <span className="text-[#f2e8d5] font-medium truncate">{l.name}</span>
                    </span>
                    <span className="text-[10px] text-[#cbb893] tabular-nums shrink-0 flex items-center gap-1.5">
                      {l.defeated ? (
                        <span className="text-[#c99b72]">Mağlup</span>
                      ) : (
                        <>
                          <span>{armyCount} Asker</span>
                          <Swords className="w-3 h-3 text-[#e87066]" />
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Custom Kingdom & Banner Creator Modal */}
      {bannerModalOpen && (
        <BannerCreatorModal
          banner={campaign.banner}
          onSave={onSaveBanner}
          onClose={() => setBannerModalOpen(false)}
        />
      )}

      {/* Lord Diplomacy & Battle Modal */}
      {talkingLord && (
        <LordDialogueModal
          lord={talkingLord}
          gold={campaign.gold}
          renown={campaign.renown}
          activeQuest={activeQuest}
          availableBandit={availableQuestBandit}
          onAcceptQuest={onAcceptQuest}
          onClaimQuestReward={onClaimQuestReward}
          onSendGift={onSendGift}
          onToggleWar={onToggleWar}
          onRecruitFollower={onRecruitFollower}
          onAttackLord={onAttackLord}
          onClose={() => setTalkingLordId(null)}
        />
      )}
    </div>
  );
}

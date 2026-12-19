import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Map,
  Pause,
  Play,
  Shield,
  Sword,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BattleHUDState, OrderGroup, OrderType, WeaponSlot } from '../game/types';
import { WEAPON_NAMES } from '../game/constants';

interface BattleHUDProps {
  hud: BattleHUDState;
  muted: boolean;
  onSelectGroup: (group: OrderGroup) => void;
  onIssueOrder: (order: OrderType) => void;
  onSelectWeapon: (slot: WeaponSlot) => void;
  onToggleMount: () => void;
  onToggleCamera: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onResumeBattle: () => void;
  onOpenMap: () => void;
  onRetreatToMenu: () => void;
}

const GROUPS: Array<{ id: OrderGroup; key: string; label: string }> = [
  { id: 'all', key: 'F4', label: 'Tümü' },
  { id: 'infantry', key: 'F1', label: 'Piyade' },
  { id: 'archer', key: 'F2', label: 'Okçu' },
  { id: 'cavalry', key: 'F3', label: 'Süvari' },
];

const ORDERS: Array<{ id: OrderType; key: string; label: string }> = [
  { id: 'charge', key: 'G', label: 'Hücum' },
  { id: 'follow', key: 'H', label: 'Takip Et' },
  { id: 'hold', key: 'J', label: 'Kalkan Duvarı' },
  { id: 'retreat', key: 'K', label: 'Geri Çekil' },
];

export function BattleHUD({
  hud,
  muted,
  onSelectGroup,
  onIssueOrder,
  onSelectWeapon,
  onToggleMount,
  onToggleCamera,
  onTogglePause,
  onToggleMute,
  onResumeBattle,
  onOpenMap,
  onRetreatToMenu,
}: BattleHUDProps) {
  const [dockOpen, setDockOpen] = useState(true);

  const totalAlive = Math.max(1, hud.allyAlive + hud.enemyAlive);
  const allyShare = (hud.allyAlive / totalAlive) * 100;
  const hpRatio = Math.max(0, Math.min(100, (hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100));
  const horseRatio = Math.max(0, Math.min(100, (hud.horseHp / Math.max(1, hud.horseMaxHp)) * 100));

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Hit / damage red edge vignette */}
      {hud.hitFlash > 0.02 && (
        <div
          className="absolute inset-0 transition-opacity duration-75"
          style={{
            opacity: hud.hitFlash * 0.55,
            background: 'radial-gradient(circle, transparent 52%, rgba(168, 22, 18, 0.85) 100%)',
          }}
        />
      )}

      {/* Shield block metallic flash */}
      {hud.damageIndicator > 0.02 && (
        <div
          className="absolute inset-0 transition-opacity duration-75"
          style={{
            opacity: hud.damageIndicator * 0.3,
            background: 'radial-gradient(circle, transparent 60%, rgba(212, 190, 130, 0.65) 100%)',
          }}
        />
      )}

      {/* Top-Center: Battle Strength Bar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
        <div className="panel-surface flex items-center gap-4 px-4 py-2 rounded-lg">
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-semibold tracking-wider text-[#d9a857]">MÜTTEFİK</span>
            <span className="font-display text-lg font-bold tabular-nums text-[#f6eee0]">
              {hud.allyAlive}
            </span>
          </div>

          <div className="w-40 sm:w-56 h-2.5 rounded-sm overflow-hidden bg-[#1e354d] border border-[#caa460]/30">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${allyShare}%`,
                background: 'linear-gradient(90deg, #8b201c 0%, #c93b34 100%)',
              }}
            />
          </div>

          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-bold tabular-nums text-[#dce6f2]">
              {hud.enemyAlive}
            </span>
            <span className="text-[11px] font-semibold tracking-wider text-[#8ab1d6]">DÜŞMAN</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#e6dac4]/80 tabular-nums drop-shadow">
          <span>{formatTime(hud.battleElapsed)}</span>
          <span aria-hidden="true">·</span>
          <span>Leş: {hud.playerKills}</span>
          {!hud.pointerLocked && !hud.paused && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#f0c76f]">Fareyi kilitlemek için alana tıkla</span>
            </>
          )}
        </div>
      </div>

      {/* Top-Left: Compact Tactical Minimap */}
      <div className="absolute top-4 left-4 hidden sm:block">
        <div className="panel-surface w-28 h-28 rounded-full relative overflow-hidden">
          <div className="absolute inset-0 opacity-20">
            <div className="w-full h-px bg-[#caa460] absolute top-1/2" />
            <div className="h-full w-px bg-[#caa460] absolute left-1/2" />
          </div>
          {hud.minimapUnits.map((u, idx) => {
            const mx = 50 + (u.x / 92) * 44;
            const mz = 50 + (u.z / 92) * 44;
            const size = u.team === 'player' ? 7 : u.type === 'cavalry' ? 4.5 : 3.5;
            const bg =
              u.team === 'player' ? '#f5c75d' : u.team === 'ally' ? '#cc3730' : '#5596d6';
            return (
              <div
                key={idx}
                className="absolute rounded-full"
                style={{
                  left: `${mx}%`,
                  top: `${mz}%`,
                  width: `${size}px`,
                  height: `${size}px`,
                  backgroundColor: bg,
                  transform: 'translate(-50%, -50%)',
                }}
              />
            );
          })}
          <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-semibold text-[#caa460]/80">
            K
          </span>
        </div>
      </div>

      {/* Top-Right: Actions & Kill Feed */}
      <div
        data-hud-interactive="true"
        className="pointer-events-auto absolute top-4 right-4 flex flex-col items-end gap-2"
      >
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenMap}
            className="btn-iron px-3 py-2 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Map className="w-3.5 h-3.5 text-[#f0c766]" />
            <span>Harita</span>
          </button>
          <button
            onClick={onToggleMute}
            title={muted ? 'Sesi Aç (M)' : 'Sesi Kapat (M)'}
            className="btn-iron p-2 rounded-md cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={onTogglePause}
            className="btn-iron px-3 py-2 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Duraklat</span>
          </button>
        </div>

        <div className="pointer-events-none flex flex-col items-end gap-1 mt-1">
          {hud.killFeed.map((item) => (
            <div
              key={item.id}
              className="px-2.5 py-1 rounded text-[11px] font-medium bg-[#100d0a]/75 border border-[#caa460]/15 text-[#efe6d5]"
            >
              <span className={item.killerIsAlly ? 'text-[#e05b52]' : 'text-[#7db3e8]'}>
                {item.killer}
              </span>
              <span className="text-[#b8ab96] mx-1.5">[{item.weapon}]</span>
              <span className={item.killerIsAlly ? 'text-[#89b9e8]' : 'text-[#e06a62]'}>
                {item.victim}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Center Reticle (dynamic bow draw reticle or crisp melee dot) */}
      {!hud.paused && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
          {hud.weaponSlot === 2 ? (
            <div
              className="rounded-full border transition-all duration-75"
              style={{
                width: `${40 - hud.bowCharge * 26}px`,
                height: `${40 - hud.bowCharge * 26}px`,
                borderColor: hud.bowCharge > 0.8 ? '#f5c75d' : 'rgba(245, 232, 200, 0.78)',
              }}
            >
              <div className="w-1 h-1 rounded-full bg-[#f5c75d] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <div
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: hud.blocking ? '#f5c75d' : 'rgba(250, 240, 215, 0.8)',
                  boxShadow: '0 0 4px rgba(0,0,0,0.8)',
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Center Tactical Banner Announcement */}
      {hud.bannerMessage && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 px-5 py-2 rounded panel-surface">
          <p className="font-display text-sm sm:text-base font-semibold tracking-wide text-[#f0d08a] whitespace-nowrap">
            {hud.bannerMessage}
          </p>
        </div>
      )}

      {/* Floating Damage Callout */}
      {hud.lastDamage && (
        <div className="absolute top-[56%] left-1/2 -translate-x-1/2 flex flex-col items-center">
          <span
            className="font-display text-2xl font-bold tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
            style={{ color: hud.lastDamage.color }}
          >
            {hud.lastDamage.amount}
          </span>
          {hud.lastDamage.label && (
            <span className="text-xs font-semibold text-[#f7cf68] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
              {hud.lastDamage.label}
            </span>
          )}
        </div>
      )}

      {/* Mount Prompt when dismounted near warhorse */}
      {hud.nearHorse && !hud.mounted && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 panel-subtle px-3.5 py-1.5 rounded text-xs font-medium text-[#f5d58c]">
          Atına binmek için <strong className="text-white">[E]</strong> tuşuna bas
        </div>
      )}

      {/* Bottom-Left: Player & Horse Vitals + Weapon Slot */}
      <div className="absolute bottom-5 left-4 flex flex-col gap-2 w-56">
        <div className="panel-surface rounded-lg p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#efe6d5]">Can</span>
            <span className="tabular-nums text-[#d8ccb8]">
              {hud.playerHp} / {hud.playerMaxHp}
            </span>
          </div>
          <div className="h-2 rounded-sm bg-[#2a1d19] overflow-hidden">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${hpRatio}%`,
                background: hpRatio > 35 ? 'linear-gradient(90deg, #8e2420, #cf4038)' : '#e64c3d',
              }}
            />
          </div>

          {hud.mounted && (
            <>
              <div className="flex items-center justify-between text-[11px] text-[#cbbca3] pt-0.5">
                <span>Savaş Atı</span>
                <span className="tabular-nums">{hud.speedKmh} km/s</span>
              </div>
              <div className="h-1.5 rounded-sm bg-[#231f19] overflow-hidden">
                <div
                  className="h-full bg-[#c99e52] transition-all duration-150"
                  style={{ width: `${horseRatio}%` }}
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-between pt-1 border-t border-[#caa460]/15 text-xs">
            <span className="text-[#f0cf88] font-medium truncate">{WEAPON_NAMES[hud.weaponSlot]}</span>
            {hud.weaponSlot === 2 && (
              <span className="tabular-nums text-[#d6cbb7] shrink-0">Ok: {hud.arrowsLeft}</span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom-Center: Collapsible Tactical Command Dock */}
      <div
        data-hud-interactive="true"
        className="pointer-events-auto fixed bottom-4 left-1/2 -translate-x-1/2 max-w-[min(940px,94vw)] flex flex-col items-center"
      >
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="panel-subtle px-3 py-1 rounded-t-md border-b-0 text-[11px] font-medium text-[#e5d5b5] flex items-center gap-1 cursor-pointer hover:text-white"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Emir Panelini Gizle' : 'Emir ve Silah Paneli'}</span>
        </button>

        {dockOpen && (
          <div className="panel-surface rounded-lg px-3 py-2 flex flex-wrap items-center justify-center gap-2">
            {/* Group Selection */}
            <div className="flex items-center gap-1 pr-2 border-r border-[#caa460]/20">
              {GROUPS.map((g) => {
                const active = hud.selectedGroup === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => onSelectGroup(g.id)}
                    className={`px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#b98f46] text-[#120e09]'
                        : 'bg-[#1c1712] text-[#ded2bd] hover:bg-[#2a221b]'
                    }`}
                  >
                    <span className="opacity-70 mr-1 text-[10px]">{g.key}</span>
                    {g.label}
                  </button>
                );
              })}
            </div>

            {/* Tactical Orders */}
            <div className="flex items-center gap-1 pr-2 border-r border-[#caa460]/20">
              {ORDERS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => onIssueOrder(o.id)}
                  className="btn-iron px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span className="text-[#d4ad62] mr-1 text-[10px]">{o.key}</span>
                  {o.label}
                </button>
              ))}
            </div>

            {/* Weapon Slots */}
            <div className="flex items-center gap-1 pr-2 border-r border-[#caa460]/20">
              <button
                onClick={() => onSelectWeapon(0)}
                title="Kılıç ve Kalkan (1)"
                className={`p-1.5 rounded cursor-pointer flex items-center gap-1 text-xs ${
                  hud.weaponSlot === 0 ? 'bg-[#8e2420] text-white' : 'btn-iron'
                }`}
              >
                <Sword className="w-3.5 h-3.5" />
                <span className="hidden md:inline">1</span>
              </button>
              <button
                onClick={() => onSelectWeapon(1)}
                title="Savaş Kargısı (2)"
                className={`p-1.5 rounded cursor-pointer flex items-center gap-1 text-xs ${
                  hud.weaponSlot === 1 ? 'bg-[#8e2420] text-white' : 'btn-iron'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden md:inline">2</span>
              </button>
              <button
                onClick={() => onSelectWeapon(2)}
                title="Yay ve Ok (3)"
                className={`p-1.5 rounded cursor-pointer flex items-center gap-1 text-xs ${
                  hud.weaponSlot === 2 ? 'bg-[#8e2420] text-white' : 'btn-iron'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span className="hidden md:inline">3</span>
              </button>
            </div>

            {/* Mount & Camera */}
            <div className="flex items-center gap-1">
              <button
                onClick={onToggleMount}
                className="btn-iron px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                {hud.mounted ? 'İn [E]' : 'Bin [E]'}
              </button>
              <button
                onClick={onToggleCamera}
                title="Kamera Değiştir (V)"
                className="btn-iron px-2 py-1.5 rounded text-xs cursor-pointer flex items-center gap-1"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{hud.cameraMode === 'first' ? '1.' : '3.'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Pause Modal */}
      {hud.paused && (
        <div
          data-hud-interactive="true"
          className="pointer-events-auto fixed inset-0 bg-[#0b0907]/72 flex items-center justify-center z-30"
        >
          <div className="panel-surface rounded-xl p-7 w-[min(380px,92vw)] flex flex-col items-center gap-5">
            <h2 className="font-display text-2xl font-bold text-[#f0cf88]">Oyun Duraklatıldı</h2>
            <div className="w-full text-xs text-[#d6cab4] grid grid-cols-2 gap-y-2 gap-x-4 border-y border-[#caa460]/20 py-4">
              <span>Hareket / Sürüş</span>
              <span className="text-right text-white">WASD · Shift</span>
              <span>Saldırı / Yay Ger</span>
              <span className="text-right text-white">Sol Tık</span>
              <span>Kalkan Blok</span>
              <span className="text-right text-white">Sağ Tık</span>
              <span>Ata Bin / İn</span>
              <span className="text-right text-white">E</span>
              <span>Silah Değiştir</span>
              <span className="text-right text-white">1 / 2 / 3 · Q</span>
              <span>Kamera Açısı</span>
              <span className="text-right text-white">V</span>
              <span>Ordu Emirleri</span>
              <span className="text-right text-white">F1–F4 · G/H/J/K</span>
            </div>
            <div className="flex flex-col gap-2.5 w-full">
              <button
                onClick={onResumeBattle}
                className="btn-gold w-full py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Savaşa Devam Et</span>
              </button>
              <button
                onClick={onOpenMap}
                className="btn-iron w-full py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Map className="w-4 h-4 text-[#f0c766]" />
                <span>Sefer Haritasına Dön</span>
              </button>
              <button
                onClick={onRetreatToMenu}
                className="btn-iron w-full py-2.5 rounded-lg font-medium text-sm cursor-pointer"
              >
                Ana Menüye Dön
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

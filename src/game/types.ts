export type GameScreen = 'title' | 'campaign' | 'battle' | 'result';

export type BattleMapId = 'valley' | 'steppe' | 'siege';

export type FactionId = 'empire' | 'north' | 'steppe' | 'west' | 'desert' | 'bandit';

export type SettlementKind = 'city' | 'castle';

export type TroopType = 'infantry' | 'archer' | 'cavalry';

export type OrderGroup = 'all' | TroopType;

export type OrderType = 'charge' | 'follow' | 'hold' | 'retreat';

export type WeaponSlot = 0 | 1 | 2;

export type CameraMode = 'third' | 'first';

export type BannerEmblemId =
  | 'lion'
  | 'eagle'
  | 'doubleEagle'
  | 'swords'
  | 'crown'
  | 'crescent'
  | 'shield'
  | 'wolf'
  | 'sun'
  | 'fleur'
  | 'cross'
  | 'axe'
  | 'star'
  | 'anchor';

export type BannerPatternId =
  | 'solid'
  | 'splitV'
  | 'splitH'
  | 'quarter'
  | 'chevron'
  | 'saltire'
  | 'crossField'
  | 'stripes';

export interface BannerConfig {
  kingdomName: string;
  primaryHex: string;
  secondaryHex: string;
  emblem: BannerEmblemId;
  pattern: BannerPatternId;
  founded: boolean;
}

export interface TroopCounts {
  infantry: number;
  archer: number;
  cavalry: number;
}

export interface Settlement {
  id: string;
  name: string;
  kind: SettlementKind;
  faction: Exclude<FactionId, 'bandit'>;
  x: number;
  y: number;
  mapType: BattleMapId;
  garrison: TroopCounts;
  income: number;
  captured: boolean;
  description: string;
}

export interface BanditParty {
  id: string;
  name: string;
  x: number;
  y: number;
  mapType: BattleMapId;
  troops: TroopCounts;
  lootGold: number;
  prisoners: number;
  defeated: boolean;
}

export interface LordEntity {
  id: string;
  name: string;
  title: string;
  faction: Exclude<FactionId, 'bandit'>;
  x: number;
  y: number;
  mapType: BattleMapId;
  troops: TroopCounts;
  lootGold: number;
  relation: number;
  greeting: string;
  atWar: boolean;
  defeated: boolean;
  questReward: number;
}

export interface ActiveQuest {
  lordId: string;
  lordName: string;
  targetBanditId: string;
  targetBanditName: string;
  rewardGold: number;
  rewardRenown: number;
  completed: boolean;
}

export interface PlayerUpgrades {
  weaponTier: number;
  armorTier: number;
  horseTier: number;
}

export interface CampaignState {
  gold: number;
  renown: number;
  day: number;
  victories: number;
  defeats: number;
  totalKills: number;
  army: TroopCounts;
  upgrades: PlayerUpgrades;
  currentSettlementId: string;
  banner: BannerConfig;
  settlements: Settlement[];
  bandits: BanditParty[];
  lords: LordEntity[];
  activeQuest: ActiveQuest | null;
}

export interface BattleConfig {
  mapId: BattleMapId;
  settlementId: string | null;
  banditId?: string | null;
  lordId?: string | null;
  settlementName: string;
  settlementKind?: SettlementKind;
  enemyFaction: FactionId;
  playerArmy: TroopCounts;
  enemyArmy: TroopCounts;
  upgrades: PlayerUpgrades;
  banner: BannerConfig;
  isCampaign: boolean;
  isBanditBattle?: boolean;
  isLordBattle?: boolean;
}

export interface KillFeedItem {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  killerIsAlly: boolean;
  timestamp: number;
}

export interface DamageCallout {
  id: number;
  amount: number;
  label: string;
  color: string;
  timestamp: number;
}

export interface BattleHUDState {
  allyAlive: number;
  allyTotal: number;
  enemyAlive: number;
  enemyTotal: number;
  allyCounts: TroopCounts;
  enemyCounts: TroopCounts;
  playerHp: number;
  playerMaxHp: number;
  horseHp: number;
  horseMaxHp: number;
  mounted: boolean;
  nearHorse: boolean;
  speedKmh: number;
  weaponSlot: WeaponSlot;
  arrowsLeft: number;
  bowCharge: number;
  blocking: boolean;
  attackCooldownRatio: number;
  cameraMode: CameraMode;
  selectedGroup: OrderGroup;
  currentOrders: Record<TroopType, OrderType>;
  playerKills: number;
  pointerLocked: boolean;
  paused: boolean;
  bannerMessage: string | null;
  killFeed: KillFeedItem[];
  lastDamage: DamageCallout | null;
  hitFlash: number;
  damageIndicator: number;
  battleElapsed: number;
  minimapUnits: Array<{ x: number; z: number; team: 'ally' | 'enemy' | 'player'; type: TroopType }>;
  playerPos: { x: number; z: number; yaw: number };
}

export interface BattleResult {
  victory: boolean;
  settlementId: string | null;
  banditId?: string | null;
  lordId?: string | null;
  settlementName: string;
  isCampaign: boolean;
  isBanditBattle?: boolean;
  isLordBattle?: boolean;
  playerKills: number;
  allyLosses: TroopCounts;
  enemyDefeated: number;
  goldEarned: number;
  renownEarned: number;
  rescuedTroops?: number;
  durationSec: number;
}

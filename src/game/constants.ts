import {
  BanditParty,
  BannerConfig,
  BannerEmblemId,
  BannerPatternId,
  CampaignState,
  FactionId,
  LordEntity,
  Settlement,
  TroopType,
} from './types';

export const ASSETS = {
  battleBackdrop: '/src/assets/images/bannerlord_battle_backdrop_1797701281569.jpg',
  campaignMap: '/src/assets/images/calradia_campaign_map_1797701282050.jpg',
  warEmblem: '/src/assets/images/heraldic_war_emblem_1797701283596.jpg',
};

export const BANNER_PRIMARY_COLORS = [
  { hex: '#9e2622', label: 'Kızıl' },
  { hex: '#6e1b24', label: 'Bordo' },
  { hex: '#23517c', label: 'Lacivert' },
  { hex: '#2b6f9b', label: 'Gökmavi' },
  { hex: '#245e43', label: 'Zümrüt' },
  { hex: '#3e542a', label: 'Orman' },
  { hex: '#8b5a1e', label: 'Bronz' },
  { hex: '#b88628', label: 'Amber' },
  { hex: '#48346e', label: 'Kraliyet Moru' },
  { hex: '#6e2e5c', label: 'Erguvan' },
  { hex: '#1e646e', label: 'Turkuaz' },
  { hex: '#222429', label: 'Obsidyen' },
  { hex: '#484d54', label: 'Çelik Gri' },
  { hex: '#8b3e22', label: 'Terracotta' },
  { hex: '#9b8352', label: 'Kum Altını' },
  { hex: '#d8ceb8', label: 'Parşömen' },
] as const;

export const BANNER_SECONDARY_COLORS = [
  { hex: '#e5b95c', label: 'Altın' },
  { hex: '#dce2ea', label: 'Gümüş' },
  { hex: '#f5ebd8', label: 'Fildişi' },
  { hex: '#c83e32', label: 'Al' },
  { hex: '#d27c36', label: 'Bakır' },
  { hex: '#316a9e', label: 'Mavi' },
  { hex: '#2d7d57', label: 'Yeşil' },
  { hex: '#181512', label: 'Kömür' },
  { hex: '#6b3880', label: 'Mor' },
  { hex: '#9e2622', label: 'Kızıl' },
] as const;

export const BANNER_PATTERNS: Array<{ id: BannerPatternId; label: string }> = [
  { id: 'solid', label: 'Düz' },
  { id: 'splitV', label: 'Dikey İki Renk' },
  { id: 'splitH', label: 'Yatay İki Renk' },
  { id: 'quarter', label: 'Dörtlü' },
  { id: 'chevron', label: 'Şevron' },
  { id: 'saltire', label: 'Çapraz Haç' },
  { id: 'crossField', label: 'Haç' },
  { id: 'stripes', label: 'Şeritli' },
];

export const BANNER_EMBLEMS: Array<{ id: BannerEmblemId; label: string }> = [
  { id: 'lion', label: 'Aslan' },
  { id: 'doubleEagle', label: 'Çift Başlı Kartal' },
  { id: 'eagle', label: 'Kartal' },
  { id: 'swords', label: 'Çapraz Kılıç' },
  { id: 'crown', label: 'Taç' },
  { id: 'crescent', label: 'Hilal' },
  { id: 'wolf', label: 'Kurt' },
  { id: 'sun', label: 'Güneş' },
  { id: 'fleur', label: 'Zambak' },
  { id: 'cross', label: 'Kızıl Haç' },
  { id: 'axe', label: 'Savaş Baltası' },
  { id: 'star', label: 'Yıldız' },
  { id: 'anchor', label: 'Çapa' },
  { id: 'shield', label: 'Kalkan' },
];

export const DEFAULT_BANNER: BannerConfig = {
  kingdomName: 'Sancak Birliği',
  primaryHex: '#9e2622',
  secondaryHex: '#e5b95c',
  emblem: 'doubleEagle',
  pattern: 'chevron',
  founded: false,
};

export const FACTION_INFO: Record<
  FactionId,
  {
    name: string;
    shortName: string;
    primaryHex: string;
    secondaryHex: string;
    primaryColor: number;
    secondaryColor: number;
    crestColor: number;
    motto: string;
  }
> = {
  empire: {
    name: 'Kızıl İmparatorluk',
    shortName: 'İmparatorluk',
    primaryHex: '#9e2622',
    secondaryHex: '#d4a64a',
    primaryColor: 0x9e2622,
    secondaryColor: 0xd4a64a,
    crestColor: 0xc2342e,
    motto: 'Disiplin ve düzenin varisi',
  },
  north: {
    name: 'Kuzey Krallığı',
    shortName: 'Kuzey',
    primaryHex: '#23517c',
    secondaryHex: '#cbd5e1',
    primaryColor: 0x23517c,
    secondaryColor: 0xcbd5e1,
    crestColor: 0x2d69a0,
    motto: 'Kalkan duvarı ustaları',
  },
  steppe: {
    name: 'Bozkır Hanlığı',
    shortName: 'Bozkır',
    primaryHex: '#2c6b4e',
    secondaryHex: '#d9a441',
    primaryColor: 0x2c6b4e,
    secondaryColor: 0xd9a441,
    crestColor: 0x388561,
    motto: 'Hızlı süvari ve atlı okçular',
  },
  west: {
    name: 'Batı Şövalyeleri',
    shortName: 'Batı',
    primaryHex: '#8b5a1e',
    secondaryHex: '#f1c971',
    primaryColor: 0x8b5a1e,
    secondaryColor: 0xf1c971,
    crestColor: 0xb57526,
    motto: 'Ağır zırhlı mızraklı süvariler',
  },
  desert: {
    name: 'Çöl Sultanlığı',
    shortName: 'Sultanlık',
    primaryHex: '#a34a28',
    secondaryHex: '#f2d38a',
    primaryColor: 0xa34a28,
    secondaryColor: 0xf2d38a,
    crestColor: 0xc95f34,
    motto: 'Güneşin ve kervanların efendisi',
  },
  bandit: {
    name: 'Haydut Çetesi',
    shortName: 'Haydut',
    primaryHex: '#4b473b',
    secondaryHex: '#9e8f6e',
    primaryColor: 0x4b473b,
    secondaryColor: 0x9e8f6e,
    crestColor: 0x6b624d,
    motto: 'Yol kesen başıbozuklar',
  },
};

export const FACTION_ORDER: Array<Exclude<FactionId, 'bandit'>> = [
  'empire',
  'north',
  'west',
  'steppe',
  'desert',
];

export const TROOP_INFO: Record<
  TroopType,
  {
    name: string;
    cost: number;
    hp: number;
    damage: number;
    speed: number;
    range: number;
    attackCooldown: number;
    shortDesc: string;
  }
> = {
  infantry: {
    name: 'Piyade',
    cost: 40,
    hp: 115,
    damage: 20,
    speed: 4.5,
    range: 2.3,
    attackCooldown: 1.05,
    shortDesc: 'Kalkan duvarı ve yakın dövüş',
  },
  archer: {
    name: 'Okçu',
    cost: 55,
    hp: 75,
    damage: 19,
    speed: 4.2,
    range: 48,
    attackCooldown: 2.35,
    shortDesc: 'Uzun menzilli yay ateşi',
  },
  cavalry: {
    name: 'Süvari',
    cost: 90,
    hp: 140,
    damage: 28,
    speed: 9.8,
    range: 2.9,
    attackCooldown: 1.15,
    shortDesc: 'Hızlı hücum ve kargı darbesi',
  },
};

export const WEAPON_NAMES = ['Kılıç ve Kalkan', 'Savaş Kargısı', 'Yay ve Ok'] as const;

export const UPGRADE_INFO = {
  weaponTier: {
    name: 'Silah Ustalığı',
    costs: [0, 180, 380, 680],
    labels: ['Acemi Kılıcı', 'İyi Dövülmüş Kılıç', 'Usta İşi Kılıç', 'Efsanevi Şam Çeliği'],
  },
  armorTier: {
    name: 'Zırh Kalitesi',
    costs: [0, 200, 420, 720],
    labels: ['Zincir Zırh', 'Pullu Zırh', 'Şövalye Zırhı', 'İmparatorluk Plaka'],
  },
  horseTier: {
    name: 'Savaş Atı',
    costs: [0, 220, 440, 760],
    labels: ['Bozkır Atı', 'Binek Atı', 'Zırhlı Destrier', 'Kraliyet Küheylanı'],
  },
};

// Sprawling Calradia-scale Realm: 17 Settlements (7 Cities + 10 Castles)
export const INITIAL_SETTLEMENTS: Settlement[] = [
  // Başlangıç
  {
    id: 'river-fort',
    name: 'Köprübaşı Kalesi',
    kind: 'castle',
    faction: 'empire',
    x: 49,
    y: 47,
    mapType: 'valley',
    garrison: { infantry: 0, archer: 0, cavalry: 0 },
    income: 95,
    captured: true,
    description: 'Maceranın başladığı sınır kalesi. Tek başına buradan yola çıktın.',
  },
  // İmparatorluk (Merkez)
  {
    id: 'imperial-capital',
    name: 'Oros Şehri',
    kind: 'city',
    faction: 'empire',
    x: 64,
    y: 53,
    mapType: 'siege',
    garrison: { infantry: 8, archer: 5, cavalry: 3 },
    income: 220,
    captured: false,
    description: 'İmparatorluk nehir kavşağındaki büyük ticaret ve siyaset merkezi.',
  },
  {
    id: 'epicrotea',
    name: 'Epikrotea Kalesi',
    kind: 'castle',
    faction: 'empire',
    x: 46,
    y: 34,
    mapType: 'siege',
    garrison: { infantry: 6, archer: 4, cavalry: 2 },
    income: 130,
    captured: false,
    description: 'Kuzey dağ geçitlerini gözeten eski taş garnizon.',
  },
  {
    id: 'lycaron',
    name: 'Likaron Şehri',
    kind: 'city',
    faction: 'empire',
    x: 56,
    y: 62,
    mapType: 'siege',
    garrison: { infantry: 9, archer: 5, cavalry: 3 },
    income: 230,
    captured: false,
    description: 'Güney köprülerini koruyan görkemli imparatorluk şehri.',
  },

  // Batı Şövalyeleri (Vlandia)
  {
    id: 'west-city',
    name: 'Sargot Şehri',
    kind: 'city',
    faction: 'west',
    x: 15,
    y: 41,
    mapType: 'siege',
    garrison: { infantry: 10, archer: 5, cavalry: 4 },
    income: 245,
    captured: false,
    description: 'Batı Şövalyelerinin yüksek surlu zengin turnuva şehri.',
  },
  {
    id: 'west-pass',
    name: 'Demirtepe Kalesi',
    kind: 'castle',
    faction: 'west',
    x: 25,
    y: 57,
    mapType: 'siege',
    garrison: { infantry: 6, archer: 3, cavalry: 2 },
    income: 120,
    captured: false,
    description: 'Vadi girişini tutan sınır kalesi.',
  },
  {
    id: 'pravend',
    name: 'Pravend Kalesi',
    kind: 'castle',
    faction: 'west',
    x: 29,
    y: 36,
    mapType: 'siege',
    garrison: { infantry: 7, archer: 4, cavalry: 3 },
    income: 145,
    captured: false,
    description: 'Şövalye birliklerinin konakladığı batı sınır hisarı.',
  },

  // Kuzey Krallığı (Sturgia)
  {
    id: 'north-watch',
    name: 'Kuzey Gözetleme Kalesi',
    kind: 'castle',
    faction: 'north',
    x: 17,
    y: 12,
    mapType: 'siege',
    garrison: { infantry: 8, archer: 4, cavalry: 3 },
    income: 150,
    captured: false,
    description: 'Çam ormanlarının eteğindeki soğuk taş gözetleme kalesi.',
  },
  {
    id: 'balgard',
    name: 'Balgard Kalesi',
    kind: 'castle',
    faction: 'north',
    x: 37,
    y: 17,
    mapType: 'siege',
    garrison: { infantry: 7, archer: 4, cavalry: 2 },
    income: 140,
    captured: false,
    description: 'Karlı zirvelerin güney yamacını tutan kalkan duvarı kalesi.',
  },
  {
    id: 'harbor-citadel',
    name: 'Revyl Liman Şehri',
    kind: 'city',
    faction: 'north',
    x: 85,
    y: 62,
    mapType: 'siege',
    garrison: { infantry: 11, archer: 6, cavalry: 4 },
    income: 280,
    captured: false,
    description: 'Kuzey Krallığının deniz kıyısındaki müstahkem liman şehri.',
  },

  // Bozkır Hanlığı (Khuzait)
  {
    id: 'east-banner',
    name: 'Doğu Sancak Kalesi',
    kind: 'castle',
    faction: 'steppe',
    x: 80,
    y: 28,
    mapType: 'steppe',
    garrison: { infantry: 6, archer: 5, cavalry: 5 },
    income: 165,
    captured: false,
    description: 'Doğu yaylalarını koruyan atlı akıncı kalesi.',
  },
  {
    id: 'steppe-city',
    name: 'Ortongard Şehri',
    kind: 'city',
    faction: 'steppe',
    x: 74,
    y: 41,
    mapType: 'steppe',
    garrison: { infantry: 8, archer: 6, cavalry: 5 },
    income: 255,
    captured: false,
    description: 'Bozkır Hanlığının kervan ve süvari eğitim şehri.',
  },
  {
    id: 'chaikand',
    name: 'Çaykand Kalesi',
    kind: 'castle',
    faction: 'steppe',
    x: 91,
    y: 35,
    mapType: 'steppe',
    garrison: { infantry: 6, archer: 6, cavalry: 4 },
    income: 155,
    captured: false,
    description: 'Uzak doğu bozkırını gözetleyen göçebe kalesi.',
  },

  // Çöl Sultanlığı (Aserai)
  {
    id: 'south-gate',
    name: 'Bozkır Kapısı Kalesi',
    kind: 'castle',
    faction: 'desert',
    x: 62,
    y: 83,
    mapType: 'steppe',
    garrison: { infantry: 6, archer: 5, cavalry: 4 },
    income: 145,
    captured: false,
    description: 'Güney geçidini tutan güneş yanığı sınır kalesi.',
  },
  {
    id: 'desert-city',
    name: 'Kuyaz Şehri',
    kind: 'city',
    faction: 'desert',
    x: 19,
    y: 72,
    mapType: 'steppe',
    garrison: { infantry: 8, archer: 6, cavalry: 5 },
    income: 265,
    captured: false,
    description: 'Çöl Sultanlığının baharat ve altın dolu batı vahası.',
  },
  {
    id: 'askar',
    name: 'Askar Şehri',
    kind: 'city',
    faction: 'desert',
    x: 41,
    y: 86,
    mapType: 'steppe',
    garrison: { infantry: 9, archer: 6, cavalry: 5 },
    income: 270,
    captured: false,
    description: 'Kervan yollarının kesiştiği görkemli çöl başkenti.',
  },
  {
    id: 'husn-fulq',
    name: 'Hüsnü Fulk Kalesi',
    kind: 'castle',
    faction: 'desert',
    x: 75,
    y: 78,
    mapType: 'steppe',
    garrison: { infantry: 7, archer: 5, cavalry: 4 },
    income: 150,
    captured: false,
    description: 'Güney kıyısına hâkim taş çöl kalesi.',
  },
];

export const INITIAL_BANDITS: BanditParty[] = [
  {
    id: 'bandit-looters',
    name: 'Yağmacı Çetesi',
    x: 42,
    y: 54,
    mapType: 'valley',
    troops: { infantry: 3, archer: 0, cavalry: 0 },
    lootGold: 115,
    prisoners: 1,
    defeated: false,
  },
  {
    id: 'bandit-forest',
    name: 'Orman Haydutları',
    x: 34,
    y: 26,
    mapType: 'valley',
    troops: { infantry: 2, archer: 2, cavalry: 0 },
    lootGold: 150,
    prisoners: 2,
    defeated: false,
  },
  {
    id: 'bandit-raiders',
    name: 'Bozkır Eşkiyaları',
    x: 68,
    y: 66,
    mapType: 'steppe',
    troops: { infantry: 2, archer: 1, cavalry: 2 },
    lootGold: 195,
    prisoners: 2,
    defeated: false,
  },
  {
    id: 'bandit-desert',
    name: 'Çöl Haramileri',
    x: 31,
    y: 75,
    mapType: 'steppe',
    troops: { infantry: 3, archer: 2, cavalry: 1 },
    lootGold: 225,
    prisoners: 2,
    defeated: false,
  },
  {
    id: 'bandit-north',
    name: 'Dağ Akıncıları',
    x: 56,
    y: 21,
    mapType: 'valley',
    troops: { infantry: 4, archer: 2, cavalry: 1 },
    lootGold: 260,
    prisoners: 3,
    defeated: false,
  },
  {
    id: 'bandit-river',
    name: 'Nehir Kaçakçıları',
    x: 56,
    y: 41,
    mapType: 'valley',
    troops: { infantry: 3, archer: 1, cavalry: 1 },
    lootGold: 165,
    prisoners: 1,
    defeated: false,
  },
  {
    id: 'bandit-sea',
    name: 'Deniz Akıncıları',
    x: 89,
    y: 49,
    mapType: 'valley',
    troops: { infantry: 4, archer: 2, cavalry: 1 },
    lootGold: 240,
    prisoners: 2,
    defeated: false,
  },
];

export const INITIAL_LORDS: LordEntity[] = [
  {
    id: 'lord-derthert',
    name: 'Lord Alparslan',
    title: 'Batı Komutanı',
    faction: 'west',
    x: 21,
    y: 48,
    mapType: 'valley',
    troops: { infantry: 5, archer: 3, cavalry: 3 },
    lootGold: 320,
    relation: 10,
    greeting:
      'Kaleden tek başına çıkmış cesur bir askersin. İster görevimi al, ister kılıcını çekip ordumla çarpış!',
    atWar: false,
    defeated: false,
    questReward: 180,
  },
  {
    id: 'lord-ragnar',
    name: 'Kral Ragnar',
    title: 'Kuzey Hükümdarı',
    faction: 'north',
    x: 27,
    y: 19,
    mapType: 'valley',
    troops: { infantry: 7, archer: 3, cavalry: 2 },
    lootGold: 380,
    relation: 0,
    greeting:
      'Kuzeyin kalkan duvarı sabırlıdır. Cesaretin varsa benimle meydan savaşında yüzleş!',
    atWar: false,
    defeated: false,
    questReward: 210,
  },
  {
    id: 'lord-monchug',
    name: 'Han Timur',
    title: 'Bozkır Hanı',
    faction: 'steppe',
    x: 71,
    y: 26,
    mapType: 'steppe',
    troops: { infantry: 3, archer: 4, cavalry: 5 },
    lootGold: 360,
    relation: 5,
    greeting:
      'At sırtında doğmayan bozkırda hükmedemez. Haydutları temizle ya da yaylamda beni alt et!',
    atWar: false,
    defeated: false,
    questReward: 195,
  },
  {
    id: 'lord-unqid',
    name: 'Sultan Tarık',
    title: 'Çöl Sultanı',
    faction: 'desert',
    x: 49,
    y: 78,
    mapType: 'steppe',
    troops: { infantry: 5, archer: 4, cavalry: 4 },
    lootGold: 390,
    relation: 15,
    greeting:
      'Kervanlarımızı haramilerden koruyan her savaşçı dostumuzdur; ama düşman olana çöl acımasızdır.',
    atWar: false,
    defeated: false,
    questReward: 225,
  },
  {
    id: 'lord-lucon',
    name: 'Senatör Korvus',
    title: 'İmparatorluk Valisi',
    faction: 'empire',
    x: 59,
    y: 45,
    mapType: 'valley',
    troops: { infantry: 6, archer: 3, cavalry: 2 },
    lootGold: 300,
    relation: 25,
    greeting:
      'Köprübaşı Kalesinden çıktın demek... Sancağını yükselt, istersen dost olalım istersen düello edelim!',
    atWar: false,
    defeated: false,
    questReward: 165,
  },
  {
    id: 'lord-harlaus',
    name: 'Kont Kael',
    title: 'Zırhlı Şövalye',
    faction: 'west',
    x: 34,
    y: 49,
    mapType: 'valley',
    troops: { infantry: 4, archer: 2, cavalry: 4 },
    lootGold: 290,
    relation: -5,
    greeting:
      'Köylü askeri kılıcımla boy ölçüşmeye mi geldin? Atını sür de görelim!',
    atWar: false,
    defeated: false,
    questReward: 175,
  },
  {
    id: 'lord-urik',
    name: 'Boyar Urik',
    title: 'Kuzey Sınır Beyi',
    faction: 'north',
    x: 68,
    y: 16,
    mapType: 'valley',
    troops: { infantry: 5, archer: 4, cavalry: 2 },
    lootGold: 310,
    relation: 0,
    greeting:
      'Dağ geçitleri benim hükmümdedir. Haydutları avla ya da ordumu yenip nam kazan.',
    atWar: false,
    defeated: false,
    questReward: 190,
  },
];

export const INITIAL_CAMPAIGN: CampaignState = {
  gold: 200,
  renown: 0,
  day: 1,
  victories: 0,
  defeats: 0,
  totalKills: 0,
  army: { infantry: 0, archer: 0, cavalry: 0 },
  upgrades: { weaponTier: 1, armorTier: 1, horseTier: 1 },
  currentSettlementId: 'river-fort',
  banner: { ...DEFAULT_BANNER },
  settlements: INITIAL_SETTLEMENTS.map((s) => ({ ...s, garrison: { ...s.garrison } })),
  bandits: INITIAL_BANDITS.map((b) => ({ ...b, troops: { ...b.troops } })),
  lords: INITIAL_LORDS.map((l) => ({ ...l, troops: { ...l.troops } })),
  activeQuest: null,
};

export const STORAGE_KEY = 'kilic-ve-sancak-save-v4';

export function loadCampaignState(): CampaignState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_CAMPAIGN);
    const parsed = JSON.parse(raw) as CampaignState;
    if (
      !parsed ||
      !parsed.banner ||
      !parsed.banner.pattern ||
      !Array.isArray(parsed.settlements) ||
      parsed.settlements.length < 15 ||
      !Array.isArray(parsed.bandits) ||
      !Array.isArray(parsed.lords) ||
      !parsed.lords[0]?.troops
    ) {
      return structuredClone(INITIAL_CAMPAIGN);
    }
    return parsed;
  } catch {
    return structuredClone(INITIAL_CAMPAIGN);
  }
}

export function saveCampaignState(state: CampaignState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

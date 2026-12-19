import { useEffect, useRef, useState } from 'react';
import { BattleEngine } from './game/BattleEngine';
import { audioEngine } from './game/audio';
import {
  INITIAL_CAMPAIGN,
  loadCampaignState,
  saveCampaignState,
  TROOP_INFO,
  UPGRADE_INFO,
} from './game/constants';
import {
  BanditParty,
  BannerConfig,
  BattleConfig,
  BattleHUDState,
  BattleResult,
  CampaignState,
  GameScreen,
  LordEntity,
  OrderGroup,
  OrderType,
  PlayerUpgrades,
  Settlement,
  TroopType,
  WeaponSlot,
} from './game/types';
import { BattleHUD } from './components/BattleHUD';
import { CampaignMap } from './components/CampaignMap';
import { BattleResultOverlay } from './components/BattleResultOverlay';
import { MainMenu } from './components/MainMenu';

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BattleEngine | null>(null);

  const [screen, setScreen] = useState<GameScreen>('title');
  const [hud, setHud] = useState<BattleHUDState | null>(null);
  const [result, setResult] = useState<BattleResult | null>(null);
  const [lastBattleConfig, setLastBattleConfig] = useState<BattleConfig | null>(null);
  const [campaign, setCampaign] = useState<CampaignState>(() => loadCampaignState());
  const [muted, setMuted] = useState(false);

  // Persist campaign changes to localStorage
  useEffect(() => {
    saveCampaignState(campaign);
  }, [campaign]);

  // Mount Three.js engine once cleanly
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new BattleEngine(host, {
      onHUDUpdate: (state) => {
        setHud(state);
      },
      onBattleEnd: (res) => {
        setResult(res);
        setScreen('result');
        setCampaign((prev) => {
          const rescued =
            res.victory && (res.isBanditBattle || res.isLordBattle)
              ? res.rescuedTroops ?? 1
              : 0;
          const nextArmy = {
            infantry: Math.max(0, prev.army.infantry - res.allyLosses.infantry) + rescued,
            archer: Math.max(0, prev.army.archer - res.allyLosses.archer),
            cavalry: Math.max(0, prev.army.cavalry - res.allyLosses.cavalry),
          };
          let bonusIncome = 0;
          let nextLoc = prev.currentSettlementId;
          const nextSettlements = prev.settlements.map((s) => {
            if (res.isCampaign && res.victory && s.id === res.settlementId) {
              bonusIncome = s.income;
              nextLoc = s.id;
              return { ...s, captured: true, faction: 'empire' as const };
            }
            return s;
          });

          const nextBandits = prev.bandits.map((b) => {
            if (res.isBanditBattle && res.victory && b.id === res.banditId) {
              bonusIncome += b.lootGold;
              return { ...b, defeated: true };
            }
            return b;
          });

          const nextLords = prev.lords.map((l) => {
            if (res.isLordBattle && l.id === res.lordId) {
              if (res.victory) {
                bonusIncome += l.lootGold;
                return {
                  ...l,
                  defeated: true,
                  atWar: true,
                  relation: Math.max(-100, l.relation - 30),
                };
              }
              return {
                ...l,
                atWar: true,
                relation: Math.max(-100, l.relation - 20),
              };
            }
            return l;
          });

          let nextQuest = prev.activeQuest;
          if (
            res.isBanditBattle &&
            res.victory &&
            prev.activeQuest &&
            prev.activeQuest.targetBanditId === res.banditId
          ) {
            nextQuest = { ...prev.activeQuest, completed: true };
          }

          return {
            ...prev,
            gold: prev.gold + res.goldEarned + bonusIncome,
            renown: prev.renown + res.renownEarned + (res.isLordBattle && res.victory ? 15 : 0),
            day: prev.day + (res.isCampaign ? 1 : 0),
            victories: prev.victories + (res.victory ? 1 : 0),
            defeats: prev.defeats + (res.victory ? 0 : 1),
            totalKills: prev.totalKills + res.playerKills,
            army: res.isCampaign ? nextArmy : prev.army,
            currentSettlementId: nextLoc,
            settlements: nextSettlements,
            bandits: nextBandits,
            lords: nextLords,
            activeQuest: nextQuest,
          };
        });
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const launchBattle = (config: BattleConfig) => {
    setLastBattleConfig(config);
    setResult(null);
    setScreen('battle');
    engineRef.current?.startBattle(config);
  };

  const handleOpenMap = () => {
    engineRef.current?.returnToAttract();
    setResult(null);
    setScreen('campaign');
  };

  const handleQuickValley = () => {
    launchBattle({
      mapId: 'valley',
      settlementId: null,
      settlementName: 'Kızıl Vadi Çarpışması',
      settlementKind: 'castle',
      enemyFaction: 'west',
      playerArmy: { infantry: 8, archer: 4, cavalry: 3 },
      enemyArmy: { infantry: 8, archer: 4, cavalry: 3 },
      upgrades: campaign.upgrades,
      banner: campaign.banner,
      isCampaign: false,
    });
  };

  const handleQuickSiege = () => {
    launchBattle({
      mapId: 'siege',
      settlementId: null,
      settlementName: 'Sargot Şehri Kuşatması',
      settlementKind: 'city',
      enemyFaction: 'north',
      playerArmy: { infantry: 10, archer: 5, cavalry: 3 },
      enemyArmy: { infantry: 9, archer: 6, cavalry: 2 },
      upgrades: campaign.upgrades,
      banner: campaign.banner,
      isCampaign: false,
    });
  };

  const handleAttackSettlement = (settlement: Settlement) => {
    launchBattle({
      mapId: settlement.mapType,
      settlementId: settlement.id,
      settlementName: settlement.name,
      settlementKind: settlement.kind,
      enemyFaction: settlement.faction,
      playerArmy: { ...campaign.army },
      enemyArmy: { ...settlement.garrison },
      upgrades: { ...campaign.upgrades },
      banner: { ...campaign.banner },
      isCampaign: true,
    });
  };

  const handleAttackBandit = (bandit: BanditParty) => {
    launchBattle({
      mapId: bandit.mapType,
      settlementId: null,
      banditId: bandit.id,
      settlementName: bandit.name,
      enemyFaction: 'bandit',
      playerArmy: { ...campaign.army },
      enemyArmy: { ...bandit.troops },
      upgrades: { ...campaign.upgrades },
      banner: { ...campaign.banner },
      isCampaign: true,
      isBanditBattle: true,
    });
  };

  const handleAttackLord = (lord: LordEntity) => {
    launchBattle({
      mapId: lord.mapType,
      settlementId: null,
      lordId: lord.id,
      settlementName: lord.name,
      enemyFaction: lord.faction,
      playerArmy: { ...campaign.army },
      enemyArmy: { ...lord.troops },
      upgrades: { ...campaign.upgrades },
      banner: { ...campaign.banner },
      isCampaign: true,
      isLordBattle: true,
    });
  };

  const handleRecruit = (type: TroopType, qty = 1, costOverride?: number) => {
    const cost = costOverride ?? TROOP_INFO[type].cost * qty;
    setCampaign((prev) => {
      const total = prev.army.infantry + prev.army.archer + prev.army.cavalry;
      if (prev.gold < cost || total + qty > 38) return prev;
      return {
        ...prev,
        gold: prev.gold - cost,
        army: { ...prev.army, [type]: prev.army[type] + qty },
      };
    });
  };

  const handleTravel = (settlementId: string) => {
    setCampaign((prev) => {
      if (prev.currentSettlementId === settlementId) return prev;
      const income = prev.settlements
        .filter((s) => s.captured)
        .reduce((acc, s) => acc + s.income, 0);
      return {
        ...prev,
        currentSettlementId: settlementId,
        day: prev.day + 1,
        gold: prev.gold + Math.round(income * 0.5),
      };
    });
  };

  const handleCollectTaxes = () => {
    setCampaign((prev) => {
      const income = prev.settlements
        .filter((s) => s.captured)
        .reduce((acc, s) => acc + s.income, 0);
      return {
        ...prev,
        day: prev.day + 1,
        gold: prev.gold + income,
      };
    });
  };

  const handleUpgrade = (key: keyof PlayerUpgrades) => {
    setCampaign((prev) => {
      const tier = prev.upgrades[key];
      if (tier >= 4) return prev;
      const cost = UPGRADE_INFO[key].costs[tier];
      if (prev.gold < cost) return prev;
      return {
        ...prev,
        gold: prev.gold - cost,
        upgrades: { ...prev.upgrades, [key]: tier + 1 },
      };
    });
  };

  const handleSaveBanner = (banner: BannerConfig) => {
    setCampaign((prev) => ({
      ...prev,
      banner,
    }));
  };

  const handleAcceptQuest = (lord: LordEntity, bandit: BanditParty) => {
    setCampaign((prev) => ({
      ...prev,
      activeQuest: {
        lordId: lord.id,
        lordName: lord.name,
        targetBanditId: bandit.id,
        targetBanditName: bandit.name,
        rewardGold: lord.questReward,
        rewardRenown: 20,
        completed: false,
      },
    }));
  };

  const handleClaimQuestReward = () => {
    setCampaign((prev) => {
      if (!prev.activeQuest || !prev.activeQuest.completed) return prev;
      const q = prev.activeQuest;
      return {
        ...prev,
        gold: prev.gold + q.rewardGold,
        renown: prev.renown + q.rewardRenown,
        activeQuest: null,
        lords: prev.lords.map((l) =>
          l.id === q.lordId ? { ...l, relation: Math.min(100, l.relation + 20) } : l
        ),
      };
    });
  };

  const handleSendGift = (lordId: string) => {
    setCampaign((prev) => {
      if (prev.gold < 80) return prev;
      return {
        ...prev,
        gold: prev.gold - 80,
        lords: prev.lords.map((l) =>
          l.id === lordId ? { ...l, relation: Math.min(100, l.relation + 15) } : l
        ),
      };
    });
  };

  const handleToggleWar = (lordId: string) => {
    setCampaign((prev) => ({
      ...prev,
      lords: prev.lords.map((l) =>
        l.id === lordId
          ? { ...l, atWar: !l.atWar, relation: l.atWar ? Math.max(-20, l.relation + 10) : Math.max(-100, l.relation - 35) }
          : l
      ),
    }));
  };

  const handleRecruitFollower = (lordId: string) => {
    setCampaign((prev) => {
      const lord = prev.lords.find((l) => l.id === lordId);
      if (!lord || lord.relation < 25 || prev.renown < 10 || prev.gold < 50) return prev;
      return {
        ...prev,
        gold: prev.gold - 50,
        army: { ...prev.army, infantry: prev.army.infantry + 2 },
        lords: prev.lords.map((l) =>
          l.id === lordId ? { ...l, relation: Math.max(-100, l.relation - 10) } : l
        ),
      };
    });
  };

  const handleResetCampaign = () => {
    setCampaign(structuredClone(INITIAL_CAMPAIGN));
  };

  const handleNewCampaign = () => {
    setCampaign(structuredClone(INITIAL_CAMPAIGN));
    setResult(null);
    setScreen('campaign');
  };

  const handleReturnTitle = () => {
    setScreen('title');
    setResult(null);
    engineRef.current?.returnToAttract();
  };

  const handleToggleMute = () => {
    setMuted(audioEngine.toggleMute());
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0e0c0a]">
      {/* Dedicated WebGL Mount Container (never unmounted on screen transitions) */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* Main Menu */}
      {screen === 'title' && (
        <MainMenu
          campaign={campaign}
          muted={muted}
          onContinueCampaign={handleOpenMap}
          onNewCampaign={handleNewCampaign}
          onQuickValley={handleQuickValley}
          onQuickSiege={handleQuickSiege}
          onSaveBanner={handleSaveBanner}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Campaign Overworld Map */}
      {screen === 'campaign' && (
        <CampaignMap
          campaign={campaign}
          onRecruit={handleRecruit}
          onUpgrade={handleUpgrade}
          onTravel={handleTravel}
          onCollectTaxes={handleCollectTaxes}
          onAttackSettlement={handleAttackSettlement}
          onAttackBandit={handleAttackBandit}
          onAttackLord={handleAttackLord}
          onSaveBanner={handleSaveBanner}
          onAcceptQuest={handleAcceptQuest}
          onClaimQuestReward={handleClaimQuestReward}
          onSendGift={handleSendGift}
          onToggleWar={handleToggleWar}
          onRecruitFollower={handleRecruitFollower}
          onResetCampaign={handleResetCampaign}
          onBackToTitle={handleReturnTitle}
        />
      )}

      {/* Active Battle HUD */}
      {screen === 'battle' && hud && (
        <BattleHUD
          hud={hud}
          muted={muted}
          onSelectGroup={(g: OrderGroup) => engineRef.current?.selectGroup(g)}
          onIssueOrder={(o: OrderType) => engineRef.current?.issueOrder(o)}
          onSelectWeapon={(w: WeaponSlot) => engineRef.current?.setWeaponSlot(w)}
          onToggleMount={() => engineRef.current?.toggleMount()}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={handleToggleMute}
          onResumeBattle={() => engineRef.current?.togglePause()}
          onOpenMap={handleOpenMap}
          onRetreatToMenu={handleReturnTitle}
        />
      )}

      {/* Battle Result Screen */}
      {screen === 'result' && result && (
        <BattleResultOverlay
          result={result}
          onRematch={() => lastBattleConfig && launchBattle(lastBattleConfig)}
          onOpenCampaign={handleOpenMap}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </div>
  );
}

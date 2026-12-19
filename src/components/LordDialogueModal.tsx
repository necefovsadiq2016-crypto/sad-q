import { useState } from 'react';
import { Coins, Crown, Handshake, MessageSquare, ScrollText, ShieldAlert, Swords, X } from 'lucide-react';
import { FACTION_INFO } from '../game/constants';
import { ActiveQuest, BanditParty, LordEntity } from '../game/types';

interface LordDialogueModalProps {
  lord: LordEntity;
  gold: number;
  renown: number;
  activeQuest: ActiveQuest | null;
  availableBandit: BanditParty | null;
  onAcceptQuest: (lord: LordEntity, bandit: BanditParty) => void;
  onClaimQuestReward: () => void;
  onSendGift: (lordId: string) => void;
  onToggleWar: (lordId: string) => void;
  onRecruitFollower: (lordId: string) => void;
  onAttackLord: (lord: LordEntity) => void;
  onClose: () => void;
}

export function LordDialogueModal({
  lord,
  gold,
  renown,
  activeQuest,
  availableBandit,
  onAcceptQuest,
  onClaimQuestReward,
  onSendGift,
  onToggleWar,
  onRecruitFollower,
  onAttackLord,
  onClose,
}: LordDialogueModalProps) {
  const fInfo = FACTION_INFO[lord.faction];
  const [reply, setReply] = useState(
    lord.defeated
      ? 'Beni meydanda alt ettin, komutan. Şimdilik ordumu toparlamaya çalışıyorum.'
      : lord.greeting
  );

  const isMyQuest = activeQuest && activeQuest.lordId === lord.id;
  const canClaim = Boolean(isMyQuest && activeQuest?.completed);
  const lordArmyTotal = lord.troops.infantry + lord.troops.archer + lord.troops.cavalry + 1;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090705]/80 p-4">
      <div className="panel-surface rounded-xl w-[min(540px,95vw)] p-6 flex flex-col gap-4 max-h-[92vh] overflow-y-auto">
        {/* Lord Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#caa460]/20 pb-3.5">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-lg flex items-center justify-center border border-[#caa460]/45 shadow-md"
              style={{ backgroundColor: fInfo.primaryHex }}
            >
              <Crown className="w-6 h-6" style={{ color: fInfo.secondaryHex }} />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f6eee0]">{lord.name}</h2>
              <div className="flex items-center gap-2 text-xs text-[#c9b99c]">
                <span>{lord.title}</span>
                <span aria-hidden="true">·</span>
                <span>{fInfo.name}</span>
              </div>
            </div>
          </div>

          <button onClick={onClose} className="btn-iron p-1.5 rounded cursor-pointer" aria-label="Kapat">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Relation, Army & Status */}
        <div className="grid grid-cols-3 gap-2 text-xs px-3 py-2.5 rounded-lg bg-[#1a1510] border border-[#caa460]/18 tabular-nums">
          <div>
            <span className="text-[#b6a68d] block text-[10px]">İlişki</span>
            <strong className={lord.relation >= 20 ? 'text-[#89d68e]' : lord.relation < 0 ? 'text-[#e87066]' : 'text-[#f0cf88]'}>
              {lord.relation > 0 ? `+${lord.relation}` : lord.relation}
            </strong>
          </div>
          <div>
            <span className="text-[#b6a68d] block text-[10px]">Lord Ordusu</span>
            <strong className="text-[#f3e5c7]">
              {lord.defeated ? 'Dağıldı' : `${lordArmyTotal} Asker`}
            </strong>
          </div>
          <div className="text-right">
            <span className="text-[#b6a68d] block text-[10px]">Durum</span>
            <strong className={lord.defeated ? 'text-[#c99b72]' : lord.atWar ? 'text-[#ef7368]' : 'text-[#8cd195]'}>
              {lord.defeated ? 'Mağlup' : lord.atWar ? 'Savaşta' : 'Barışta'}
            </strong>
          </div>
        </div>

        {!lord.defeated && (
          <div className="flex items-center justify-between text-[11px] px-3 py-1.5 rounded bg-[#15110d] border border-[#caa460]/14 text-[#cbbda4] tabular-nums">
            <span>
              {lord.troops.infantry} Piyade · {lord.troops.archer} Okçu · {lord.troops.cavalry} Süvari + Komutan
            </span>
            <span className="text-[#f0c766] font-semibold">Ganimet: +{lord.lootGold} D</span>
          </div>
        )}

        {/* Dialogue Bubble */}
        <div className="p-4 rounded-lg bg-[#18130f] border border-[#caa460]/22 text-sm text-[#efe4d0] leading-relaxed flex gap-3">
          <MessageSquare className="w-4 h-4 text-[#d4ad62] shrink-0 mt-1" />
          <p>{reply}</p>
        </div>

        {/* Combat & Dialogue Actions */}
        <div className="flex flex-col gap-2">
          {!lord.defeated ? (
            <button
              onClick={() => {
                onClose();
                onAttackLord(lord);
              }}
              className="w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer border border-[#e37368]/70 bg-gradient-to-b from-[#912a24] to-[#631a16] text-[#fff0eb] hover:brightness-110 transition-all shadow-md"
            >
              <Swords className="w-4 h-4" />
              <span>
                Ordusuna Saldır / Meydan Düellosu (+{lord.lootGold} Dinar)
              </span>
            </button>
          ) : (
            <div className="w-full py-2 px-3 rounded-lg text-xs text-[#cbb89a] bg-[#211a14] border border-[#caa460]/20 flex items-center justify-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#d9a441]" />
              <span>Bu lord meydan savaşında yenildi; birlikleri geri çekildi.</span>
            </div>
          )}

          {canClaim && (
            <button
              onClick={() => {
                onClaimQuestReward();
                setReply(`Sözünü tuttun! İşte hak ettiğin ${activeQuest!.rewardGold} dinar ve şanın.`);
              }}
              className="btn-gold w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Coins className="w-4 h-4" />
              <span>Ödülü Teslim Al (+{activeQuest!.rewardGold} Dinar, +{activeQuest!.rewardRenown} Nam)</span>
            </button>
          )}

          {!activeQuest && availableBandit && !lord.atWar && !lord.defeated && (
            <button
              onClick={() => {
                onAcceptQuest(lord, availableBandit);
                setReply(
                  `Harika! Haritadaki "${availableBandit.name}" çetesini yok edip bana dön. Ödülün ${lord.questReward} dinar olacak.`
                );
              }}
              className="btn-gold w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ScrollText className="w-4 h-4" />
              <span>
                Görev Al: {availableBandit.name} Çetesini Temizle ({lord.questReward} Dinar)
              </span>
            </button>
          )}

          <button
            onClick={() => {
              setReply(
                `${fInfo.name} topraklarında şöhret kazanmak kolay değil. ${fInfo.motto}. Önce haydutlardan ganimet topla, asker kirala ve kendi sancağını yükselt!`
              );
            }}
            className="btn-iron w-full py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#e6c278]" />
            <span>Diyar Hakkında Bilgi Al</span>
          </button>

          <button
            disabled={gold < 80}
            onClick={() => {
              onSendGift(lord.id);
              setReply('Cömert hediyen için teşekkür ederim, komutan. Dostluğumuz güçlendi.');
            }}
            className="btn-iron w-full py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            <Handshake className="w-3.5 h-3.5 text-[#8cd195]" />
            <span>80 Dinar Hediye Sun (+15 İlişki)</span>
          </button>

          <button
            disabled={lord.relation < 25 || renown < 10 || gold < 50 || lord.defeated}
            onClick={() => {
              onRecruitFollower(lord.id);
              setReply('Sadakatin ve namın beni etkiledi. Sana bağlı 2 seçkin piyade emrine verildi!');
            }}
            className="btn-iron w-full py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            <Crown className="w-3.5 h-3.5 text-[#f0c766]" />
            <span>Destek İste: 2 Piyade Ver (25+ İlişki, 10+ Nam, 50 Dinar)</span>
          </button>

          {!lord.defeated && (
            <button
              onClick={() => {
                onToggleWar(lord.id);
                setReply(
                  lord.atWar
                    ? 'Kılıçlarımızı kınına koyalım. Şimdilik ateşkes kabul ediyorum.'
                    : 'Madem kan dökmek istiyorsun, savaş meydanında görüşürüz!'
                );
              }}
              className="btn-iron w-full py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5 text-[#e87066]" />
              <span>{lord.atWar ? 'Barış Teklif Et' : 'Savaş İlan Et'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

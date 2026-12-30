import React, {useState} from 'react';
import {Check, Coins, Lock} from 'lucide-react';
import {FAMILY_IDS, FAMILY_LABELS, MONSTERS} from '../data/monsters';
import {getTranslations, type AppLanguage} from '../i18n/translations';
import type {MonsterFamilyId, PlayerSave} from '../types/game';
import {MonsterPreview} from './MonsterPreview';

interface CollectionViewProps {
  save: PlayerSave;
  language?: AppLanguage;
  onSelectMonster: (monsterId: string) => void;
  onUnlockMonster: (monsterId: string) => void;
}

export const CollectionView: React.FC<CollectionViewProps> = ({
  save,
  language = 'en',
  onSelectMonster,
  onUnlockMonster,
}) => {
  const [filter, setFilter] = useState<'all' | 'special' | MonsterFamilyId>('all');
  const t = getTranslations(language);

  const visibleMonsters = MONSTERS.filter((m) => {
    if (filter === 'all') return true;
    if (filter === 'special') return Boolean(m.isSpecial);
    return m.familyId === filter;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#2A1F3D] sm:text-3xl">
          {t.collection.title}
        </h1>
        <p className="mt-1 text-sm text-[#2A1F3D]/65 tabular-nums">
          {save.unlockedMonsterIds.length} / {MONSTERS.length} {t.collection.subtitle}
        </p>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-[#2A1F3D]/8">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`min-h-[40px] whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition ${
            filter === 'all' ? 'bg-[#2A1F3D] text-white' : 'text-[#2A1F3D]/70 hover:bg-[#2A1F3D]/6'
          }`}
        >
          {t.collection.all} ({MONSTERS.length})
        </button>
        {FAMILY_IDS.map((fid) => (
          <button
            key={fid}
            type="button"
            onClick={() => setFilter(fid)}
            className={`min-h-[40px] whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition ${
              filter === fid ? 'bg-[#2A1F3D] text-white' : 'text-[#2A1F3D]/70 hover:bg-[#2A1F3D]/6'
            }`}
          >
            {FAMILY_LABELS[fid]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilter('special')}
          className={`min-h-[40px] whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition ${
            filter === 'special' ? 'bg-[#FF4F7B] text-white' : 'text-[#2A1F3D]/70 hover:bg-[#2A1F3D]/6'
          }`}
        >
          {t.collection.special}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleMonsters.map((monster) => {
          const unlocked = save.unlockedMonsterIds.includes(monster.id);
          const isActive = save.activeMonsterId === monster.id;
          const canAfford = save.coins >= monster.unlockCostCoins;

          return (
            <div
              key={monster.id}
              className={`flex flex-col justify-between rounded-3xl bg-white p-5 shadow-sm ring-1 transition ${
                isActive ? 'ring-2 ring-[#FF4F7B]' : 'ring-[#2A1F3D]/8'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#2A1F3D]/60">
                  <span>
                    {monster.familyName} · {t.collection.stage} {monster.stage}
                  </span>
                  <span
                    className={`font-bold ${
                      monster.rarity === 'Epic'
                        ? 'text-[#7C3AED]'
                        : monster.rarity === 'Rare'
                          ? 'text-[#0284C7]'
                          : 'text-[#2A1F3D]/55'
                    }`}
                  >
                    {monster.rarity}
                  </span>
                </div>

                <div className="my-3 flex items-center gap-4">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-[#FFF8F1]">
                    <MonsterPreview monster={monster} size={84} locked={!unlocked} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display truncate text-lg font-extrabold text-[#2A1F3D]">
                      {monster.name}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#2A1F3D]/68">
                      {monster.description}
                    </p>
                    <p className="mt-2 text-[11px] font-semibold text-[#2A1F3D]/55 tabular-nums">
                      {t.collection.speed} +{Math.round(monster.baseSpeedBonus * 100)}% ·{' '}
                      {t.collection.growth} +{Math.round(monster.growthBonus * 100)}% ·{' '}
                      {t.collection.magnet} +{Math.round(monster.magnetBonus * 100)}%
                    </p>
                  </div>
                </div>
              </div>

              {unlocked ? (
                <button
                  type="button"
                  onClick={() => onSelectMonster(monster.id)}
                  disabled={isActive}
                  className={`mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#10B981]/12 text-[#047857]'
                      : 'bg-[#2A1F3D] text-white hover:bg-[#3A2C52]'
                  }`}
                >
                  {isActive ? (
                    <>
                      <Check className="h-4 w-4" />
                      {t.collection.selectedPartner}
                    </>
                  ) : (
                    t.collection.selectPartner
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onUnlockMonster(monster.id)}
                  disabled={!canAfford}
                  className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#FFB703] px-4 text-xs font-bold text-[#2A1F3D] transition hover:bg-[#F59E0B] disabled:cursor-not-allowed disabled:bg-[#2A1F3D]/10 disabled:text-[#2A1F3D]/45"
                >
                  {canAfford ? (
                    <>
                      <Coins className="h-4 w-4" />
                      {t.collection.unlock} · {monster.unlockCostCoins} {t.collection.coins}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      {monster.unlockCostCoins} {t.collection.coinsNeeded}
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

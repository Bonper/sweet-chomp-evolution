import React from 'react';
import {ArrowRight, Coins, Lock} from 'lucide-react';
import {FAMILY_IDS, FAMILY_LABELS, getFamilyLine, getSpecialMonsters} from '../data/monsters';
import {getTranslations, type AppLanguage} from '../i18n/translations';
import type {PlayerSave} from '../types/game';
import {MonsterPreview} from './MonsterPreview';

interface EvolutionViewProps {
  save: PlayerSave;
  language?: AppLanguage;
  onSelectMonster: (monsterId: string) => void;
  onUnlockMonster: (monsterId: string) => void;
}

export const EvolutionView: React.FC<EvolutionViewProps> = ({
  save,
  language = 'en',
  onSelectMonster,
  onUnlockMonster,
}) => {
  const specials = getSpecialMonsters();
  const t = getTranslations(language);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#2A1F3D] sm:text-3xl">
          {t.evolution.title}
        </h1>
        <p className="mt-1 text-sm text-[#2A1F3D]/65">{t.evolution.subtitle}</p>
      </div>

      <div className="space-y-4">
        {FAMILY_IDS.map((familyId) => {
          const line = getFamilyLine(familyId);
          return (
            <section
              key={familyId}
              className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-[#2A1F3D]/8 pb-3">
                <h2 className="font-display text-lg font-extrabold text-[#2A1F3D]">
                  {FAMILY_LABELS[familyId]}
                </h2>
                <span className="text-xs font-medium text-[#2A1F3D]/55 tabular-nums">
                  {line.filter((m) => save.discoveredMonsterIds.includes(m.id)).length} / 3{' '}
                  {t.evolution.discovered}
                </span>
              </div>

              <div className="mt-4 flex flex-col items-stretch gap-3 md:flex-row md:items-center">
                {line.map((monster, idx) => {
                  const unlocked = save.unlockedMonsterIds.includes(monster.id);
                  const active = save.activeMonsterId === monster.id;
                  const canAfford = save.coins >= monster.unlockCostCoins;

                  return (
                    <React.Fragment key={monster.id}>
                      <div
                        className={`flex flex-1 flex-col items-center rounded-2xl p-4 text-center ring-1 transition ${
                          active
                            ? 'bg-[#FFF0F4] ring-[#FF4F7B]'
                            : 'bg-[#FFF8F1]/60 ring-[#2A1F3D]/8'
                        }`}
                      >
                        <span className="text-[11px] font-bold text-[#2A1F3D]/55">
                          {t.collection.stage} {monster.stage} · {monster.rarity}
                        </span>
                        <div className="my-2">
                          <MonsterPreview monster={monster} size={78} locked={!unlocked} />
                        </div>
                        <p className="font-display text-base font-bold text-[#2A1F3D]">
                          {monster.name}
                        </p>
                        <p className="mt-1 text-[11px] text-[#2A1F3D]/60 tabular-nums">
                          +{Math.round(monster.baseSpeedBonus * 100)}% {t.collection.speed} · +
                          {Math.round(monster.growthBonus * 100)}% {t.collection.growth}
                        </p>
                        <div className="mt-3 w-full">
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => onSelectMonster(monster.id)}
                              disabled={active}
                              className={`min-h-[40px] w-full rounded-xl px-3 text-xs font-bold ${
                                active
                                  ? 'bg-[#10B981]/15 text-[#047857]'
                                  : 'bg-[#2A1F3D] text-white hover:bg-[#3A2C52]'
                              }`}
                            >
                              {active ? t.evolution.active : t.evolution.equip}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUnlockMonster(monster.id)}
                              disabled={!canAfford}
                              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl bg-[#FFB703] px-3 text-xs font-bold text-[#2A1F3D] hover:bg-[#F59E0B] disabled:bg-[#2A1F3D]/10 disabled:text-[#2A1F3D]/40"
                            >
                              {canAfford ? <Coins className="h-3.5 w-3.5" /> : <Lock className="h-3 w-3" />}
                              {monster.unlockCostCoins} {t.collection.coins}
                            </button>
                          )}
                        </div>
                      </div>

                      {idx < line.length - 1 && (
                        <div className="flex items-center justify-center text-[#2A1F3D]/30">
                          <ArrowRight className="h-5 w-5 rotate-90 md:rotate-0" />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Special Variants */}
        <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6">
          <div className="border-b border-[#2A1F3D]/8 pb-3">
            <h2 className="font-display text-lg font-extrabold text-[#2A1F3D]">
              {t.evolution.specialTitle}
            </h2>
            <p className="text-xs text-[#2A1F3D]/60">{t.evolution.specialSubtitle}</p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {specials.map((monster) => {
              const unlocked = save.unlockedMonsterIds.includes(monster.id);
              const active = save.activeMonsterId === monster.id;
              const canAfford = save.coins >= monster.unlockCostCoins;

              return (
                <div
                  key={monster.id}
                  className="flex flex-col items-center rounded-2xl bg-[#FFF8F1]/60 p-4 text-center ring-1 ring-[#2A1F3D]/8"
                >
                  <span className="text-[11px] font-bold text-[#7C3AED]">
                    {monster.rarity} · {t.collection.special}
                  </span>
                  <div className="my-2">
                    <MonsterPreview monster={monster} size={78} locked={!unlocked} />
                  </div>
                  <p className="font-display text-base font-bold text-[#2A1F3D]">{monster.name}</p>
                  <p className="mt-1 text-[11px] text-[#2A1F3D]/60">{monster.description}</p>
                  <div className="mt-3 w-full">
                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectMonster(monster.id)}
                        disabled={active}
                        className={`min-h-[40px] w-full rounded-xl px-3 text-xs font-bold ${
                          active
                            ? 'bg-[#10B981]/15 text-[#047857]'
                            : 'bg-[#2A1F3D] text-white hover:bg-[#3A2C52]'
                        }`}
                      >
                        {active ? t.evolution.active : t.evolution.equip}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUnlockMonster(monster.id)}
                        disabled={!canAfford}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl bg-[#FFB703] px-3 text-xs font-bold text-[#2A1F3D] hover:bg-[#F59E0B] disabled:bg-[#2A1F3D]/10 disabled:text-[#2A1F3D]/40"
                      >
                        {canAfford ? <Coins className="h-3.5 w-3.5" /> : <Lock className="h-3 w-3" />}
                        {monster.unlockCostCoins} {t.collection.coins}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

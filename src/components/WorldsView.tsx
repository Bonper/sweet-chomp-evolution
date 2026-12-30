import React, {useState} from 'react';
import {Lock, Play, Star} from 'lucide-react';
import {getLevelsForWorld} from '../data/levels';
import {WORLDS} from '../data/worlds';
import {getTranslations, type AppLanguage} from '../i18n/translations';
import {
  getTotalStars,
  isLevelUnlocked,
  isWorldUnlocked,
} from '../services/progressionService';
import type {LevelDefinition, PlayerSave, WorldId} from '../types/game';

interface WorldsViewProps {
  save: PlayerSave;
  language?: AppLanguage;
  onStartLevel: (level: LevelDefinition) => void;
}

export const WorldsView: React.FC<WorldsViewProps> = ({save, language = 'en', onStartLevel}) => {
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>('candy_garden');
  const t = getTranslations(language);
  const totalStars = getTotalStars(save);
  const selectedWorld = WORLDS.find((w) => w.id === selectedWorldId) ?? WORLDS[0];
  const levels = getLevelsForWorld(selectedWorld.id);
  const worldOpen = isWorldUnlocked(save, selectedWorld.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#2A1F3D] sm:text-3xl">
            {t.worlds.title}
          </h1>
          <p className="mt-1 text-sm text-[#2A1F3D]/65 tabular-nums">
            {t.worlds.subtitle} · {totalStars} / 60 {t.worlds.starsNeeded}
          </p>
        </div>
      </div>

      {/* World Selector Grid with Generated Diorama Artwork */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {WORLDS.map((world) => {
          const unlocked = isWorldUnlocked(save, world.id);
          const isSelected = world.id === selectedWorld.id;
          const worldStars = getLevelsForWorld(world.id).reduce(
            (sum, lvl) => sum + (save.levels[lvl.id]?.stars ?? 0),
            0,
          );

          return (
            <button
              key={world.id}
              type="button"
              onClick={() => setSelectedWorldId(world.id)}
              className={`group overflow-hidden rounded-2xl bg-white text-left transition active:scale-[0.98] ${
                isSelected
                  ? 'ring-3 ring-[#FF4F7B] shadow-md'
                  : 'ring-1 ring-[#2A1F3D]/10 hover:ring-[#2A1F3D]/25'
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FFF8F1]">
                <img
                  src={world.imagePath}
                  alt={world.name}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
                    unlocked ? '' : 'opacity-45 grayscale'
                  }`}
                />
                {!unlocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#2A1F3D]/30">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-[#2A1F3D]">
                      <Lock className="h-3 w-3" />
                      {world.unlockStarsRequired} {t.worlds.starsNeeded}
                    </span>
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="font-display truncate text-sm font-bold text-[#2A1F3D]">
                  {world.name}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#2A1F3D]/60 tabular-nums">
                  <Star className="h-3 w-3 fill-[#FFB703] text-[#FFB703]" />
                  {worldStars} / 12
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected World Level Cards */}
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A1F3D]/8 pb-4">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#2A1F3D]">
              {selectedWorld.name}
            </h2>
            <p className="text-xs text-[#2A1F3D]/60">{selectedWorld.tagline}</p>
          </div>
          {!worldOpen && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2A1F3D]/70">
              <Lock className="h-3.5 w-3.5" />
              {selectedWorld.unlockStarsRequired - totalStars} {t.worlds.earnMore}
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {levels.map((level) => {
            const progress = save.levels[level.id];
            const unlocked = isLevelUnlocked(save, level.id);
            const stars = progress?.stars ?? 0;

            return (
              <div
                key={level.id}
                className={`flex flex-col justify-between rounded-2xl p-4 ring-1 transition ${
                  unlocked
                    ? 'bg-[#FFF8F1]/60 ring-[#2A1F3D]/10'
                    : 'bg-[#2A1F3D]/[0.03] ring-[#2A1F3D]/8 opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#2A1F3D]/55 tabular-nums">
                      {t.worlds.level} {level.levelNumber}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= stars
                              ? 'fill-[#FFB703] text-[#FFB703]'
                              : 'text-[#2A1F3D]/18'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="font-display mt-1.5 text-base font-bold text-[#2A1F3D]">
                    {level.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#2A1F3D]/60 tabular-nums">
                    {t.worlds.goal} {level.targetScore.toLocaleString()} · {level.durationSec}s
                  </p>
                  {progress?.bestScore ? (
                    <p className="mt-1 text-xs font-semibold text-[#10B981] tabular-nums">
                      {t.worlds.best} {progress.bestScore.toLocaleString()}
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onStartLevel(level)}
                  className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF4F7B] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#E03662] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#2A1F3D]/15 disabled:text-[#2A1F3D]/45"
                >
                  {unlocked ? (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      {progress?.completed ? t.worlds.playAgain : t.worlds.play}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      {t.worlds.locked}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

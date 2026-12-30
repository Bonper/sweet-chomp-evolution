import React, {useState} from 'react';
import {Check, Coins, Gift, Star, Trophy} from 'lucide-react';
import {ACHIEVEMENTS, DAILY_LOGIN_REWARDS} from '../data/progression';
import {getTranslations, type AppLanguage} from '../i18n/translations';
import {adService} from '../services/adService';
import {
  canClaimDailyReward,
  getAchievementProgress,
  getNextDailyRewardDay,
} from '../services/progressionService';
import type {PlayerSave} from '../types/game';

interface RewardsMissionsViewProps {
  initialTab: 'rewards' | 'missions';
  save: PlayerSave;
  language?: AppLanguage;
  onClaimDaily: () => void;
  onClaimMission: (missionId: string) => void;
  onClaimAchievement: (achievementId: string) => void;
  onAwardAdBonus: (coins: number, label: string) => void;
}

export const RewardsMissionsView: React.FC<RewardsMissionsViewProps> = ({
  initialTab,
  save,
  language = 'en',
  onClaimDaily,
  onClaimMission,
  onClaimAchievement,
  onAwardAdBonus,
}) => {
  const [tab, setTab] = useState<'rewards' | 'missions' | 'achievements' | 'history'>(initialTab);
  const [adStatus, setAdStatus] = useState<string | null>(null);
  const t = getTranslations(language);

  const dailyAvailable = canClaimDailyReward(save);
  const nextDay = getNextDailyRewardDay(save);

  const handleBonusBoxAd = async () => {
    const res = await adService.showRewarded('rewarded_bonus_box');
    if (res.rewarded) {
      onAwardAdBonus(75, 'Verified Ad Bonus Box');
      setAdStatus(`+75 ${t.rewards.coins}`);
    } else {
      setAdStatus(res.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#2A1F3D] sm:text-3xl">
          {t.rewards.title}
        </h1>
        <p className="mt-1 text-sm text-[#2A1F3D]/65 tabular-nums">
          {t.rewards.subtitle} · {t.rewards.day} {save.dailyLoginStreak}
        </p>
      </div>

      {/* Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-[#2A1F3D]/8">
        {[
          {id: 'rewards', label: t.rewards.tabRewards},
          {id: 'missions', label: t.rewards.tabMissions},
          {id: 'achievements', label: t.rewards.tabAchievements},
          {id: 'history', label: t.rewards.tabHistory},
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`min-h-[40px] whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition ${
              tab === item.id ? 'bg-[#2A1F3D] text-white' : 'text-[#2A1F3D]/70 hover:bg-[#2A1F3D]/6'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'rewards' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {DAILY_LOGIN_REWARDS.map((item) => {
              const isToday = item.day === nextDay && dailyAvailable;
              const isClaimed =
                (dailyAvailable && item.day < nextDay) ||
                (!dailyAvailable && item.day <= save.dailyLoginStreak);

              return (
                <div
                  key={item.day}
                  className={`flex flex-col items-center justify-between rounded-2xl p-4 text-center ring-1 ${
                    isToday
                      ? 'bg-[#FFF0F4] ring-2 ring-[#FF4F7B]'
                      : isClaimed
                        ? 'bg-[#ECFDF5] ring-[#10B981]/30'
                        : 'bg-white ring-[#2A1F3D]/10'
                  }`}
                >
                  <span className="text-xs font-bold text-[#2A1F3D]/60">
                    {t.rewards.day} {item.day}
                  </span>
                  <div className="my-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-xs">
                    {isClaimed ? (
                      <Check className="h-5 w-5 text-[#10B981]" />
                    ) : (
                      <Gift className={`h-5 w-5 ${isToday ? 'text-[#FF4F7B]' : 'text-[#FFB703]'}`} />
                    )}
                  </div>
                  <p className="font-display text-sm font-extrabold text-[#2A1F3D] tabular-nums">
                    {item.coins} {t.rewards.coins}
                  </p>
                  <p className="text-[11px] font-medium text-[#2A1F3D]/55 tabular-nums">
                    +{item.xp} XP
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#2A1F3D]">
                {dailyAvailable ? `${t.rewards.day} ${nextDay} · ${t.rewards.dayReady}` : t.rewards.claimedTitle}
              </h2>
              <p className="text-xs text-[#2A1F3D]/60">{t.rewards.comeBackHint}</p>
            </div>
            <button
              type="button"
              disabled={!dailyAvailable}
              onClick={onClaimDaily}
              className="min-h-[48px] whitespace-nowrap rounded-2xl bg-[#FF4F7B] px-6 text-sm font-bold text-white transition hover:bg-[#E03662] disabled:cursor-not-allowed disabled:bg-[#2A1F3D]/12 disabled:text-[#2A1F3D]/45"
            >
              {dailyAvailable ? t.rewards.claimDaily : t.rewards.comeBackTomorrow}
            </button>
          </div>

          {/* Optional Rewarded Bonus Card */}
          <div className="flex flex-col gap-3 rounded-3xl bg-[#FFFBEB] p-5 ring-1 ring-[#FFB703]/40 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-extrabold text-[#78350F]">
                {t.rewards.bonusCrate}
              </h2>
              <p className="text-xs text-[#92400E]">
                {adService.getRewardedAvailabilityMessage()}
              </p>
              {adStatus && (
                <p className="mt-1 text-xs font-semibold text-[#78350F]">{adStatus}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleBonusBoxAd}
              className="min-h-[44px] whitespace-nowrap rounded-xl border border-[#D97706]/40 bg-white px-4 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7]"
            >
              {t.rewards.claimViaAd}
            </button>
          </div>
        </div>
      )}

      {tab === 'missions' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {save.dailyMissions.map((mission) => {
            const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
            const ready = !mission.claimed && mission.progress >= mission.target;

            return (
              <div
                key={mission.id}
                className="flex flex-col justify-between rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8"
              >
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#2A1F3D]">
                    {mission.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#2A1F3D]/65">{mission.description}</p>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#2A1F3D]/70 tabular-nums">
                      <span>{t.rewards.progress}</span>
                      <span>
                        {mission.progress} / {mission.target}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#2A1F3D]/10">
                      <div
                        className="h-full rounded-full bg-[#10B981] transition-all"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                  <p className="mt-3 flex items-center gap-2 text-xs font-bold text-[#D97706] tabular-nums">
                    <Coins className="h-3.5 w-3.5" />
                    +{mission.rewardCoins} {t.rewards.coins} · +{mission.rewardXp} XP
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => onClaimMission(mission.id)}
                  className={`mt-4 min-h-[44px] w-full rounded-xl text-xs font-bold transition ${
                    mission.claimed
                      ? 'bg-[#10B981]/12 text-[#047857]'
                      : ready
                        ? 'bg-[#FF4F7B] text-white hover:bg-[#E03662]'
                        : 'bg-[#2A1F3D]/8 text-[#2A1F3D]/45'
                  }`}
                >
                  {mission.claimed ? t.rewards.claimed : ready ? t.rewards.claimReward : t.rewards.inProgress}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'achievements' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {ACHIEVEMENTS.map((ach) => {
            const current = getAchievementProgress(save, ach);
            const claimed = save.claimedAchievementIds.includes(ach.id);
            const ready = !claimed && current >= ach.target;
            const pct = Math.min(100, Math.round((current / ach.target) * 100));

            return (
              <div
                key={ach.id}
                className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#2A1F3D]/8"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF8F1]">
                    <Trophy
                      className={`h-5 w-5 ${claimed || ready ? 'text-[#FFB703]' : 'text-[#2A1F3D]/30'}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-bold text-[#2A1F3D]">{ach.title}</h3>
                    <p className="text-xs text-[#2A1F3D]/60">{ach.description}</p>
                    <div className="mt-2 h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-[#2A1F3D]/10">
                      <div
                        className="h-full rounded-full bg-[#FFB703]"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-[#2A1F3D]/55 tabular-nums">
                      {Math.min(current, ach.target)} / {ach.target} · {ach.rewardCoins} {t.rewards.coins}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => onClaimAchievement(ach.id)}
                  className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold ${
                    claimed
                      ? 'bg-[#10B981]/12 text-[#047857]'
                      : ready
                        ? 'bg-[#FF4F7B] text-white hover:bg-[#E03662]'
                        : 'bg-[#2A1F3D]/8 text-[#2A1F3D]/40'
                  }`}
                >
                  {claimed ? t.rewards.done : ready ? t.rewards.claim : t.rewards.locked}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'history' && (
        <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8">
          <div className="mb-4 grid grid-cols-2 gap-3 border-b border-[#2A1F3D]/8 pb-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-semibold text-[#2A1F3D]/55">{t.rewards.levelsWon}</p>
              <p className="font-display text-xl font-extrabold text-[#2A1F3D] tabular-nums">
                {save.stats.levelsWon}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#2A1F3D]/55">{t.rewards.evolutions}</p>
              <p className="font-display text-xl font-extrabold text-[#2A1F3D] tabular-nums">
                {save.stats.totalEvolutions}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#2A1F3D]/55">{t.rewards.bestCombo}</p>
              <p className="font-display text-xl font-extrabold text-[#2A1F3D] tabular-nums">
                {save.stats.bestCombo}x
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#2A1F3D]/55">{t.rewards.totalCoins}</p>
              <p className="font-display text-xl font-extrabold text-[#D97706] tabular-nums">
                {save.stats.totalCoinsEarned.toLocaleString()}
              </p>
            </div>
          </div>

          {save.rewardHistory.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#2A1F3D]/55">{t.rewards.emptyHistory}</p>
          ) : (
            <ul className="divide-y divide-[#2A1F3D]/8">
              {save.rewardHistory.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#2A1F3D]">{entry.label}</p>
                    <p className="text-[11px] text-[#2A1F3D]/50">
                      {new Date(entry.timestamp).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs font-bold tabular-nums">
                    <span className={entry.coins >= 0 ? 'text-[#D97706]' : 'text-[#E11D48]'}>
                      {entry.coins >= 0 ? `+${entry.coins}` : entry.coins} {t.rewards.coins}
                    </span>
                    {entry.xp > 0 && (
                      <span className="ml-2 inline-flex items-center gap-0.5 text-[#10B981]">
                        <Star className="h-3 w-3" />+{entry.xp} XP
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

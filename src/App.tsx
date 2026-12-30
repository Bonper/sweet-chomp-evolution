import React, {useCallback, useEffect, useState} from 'react';
import {
  Coins,
  Compass,
  Gift,
  HelpCircle,
  Home,
  Play,
  Settings,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import {AndroidDownloadLanding} from './components/AndroidDownloadLanding';
import {GameHudView} from './components/GameHudView';
import {CollectionView} from './components/CollectionView';
import {EvolutionView} from './components/EvolutionView';
import {InstallAppButton, OfflineIndicator} from './components/InstallAppBanner';
import {MonsterPreview} from './components/MonsterPreview';
import {RewardsMissionsView} from './components/RewardsMissionsView';
import {SettingsView} from './components/SettingsView';
import {WorldsView} from './components/WorldsView';
import {getLevelById, LEVELS} from './data/levels';
import {HERO_BANNER_IMAGE} from './data/worlds';
import {getTranslations, type AppLanguage} from './i18n/translations';
import {adService} from './services/adService';
import {audioService} from './services/audioService';
import {getCurrentDeviceInfo} from './services/deviceService';
import {clearPlayerSave, loadPlayerSave, persistPlayerSave} from './services/persistence';
import {
  awardBonusCoinsFromVerifiedAd,
  canClaimDailyReward,
  claimAchievementReward,
  claimDailyReward,
  claimMissionReward,
  createDefaultSave,
  finalizeLevelResult,
  getActiveMonster,
  getCompletedLevelCount,
  getPlayerLevelFromXp,
  getTotalStars,
  isLevelUnlocked,
  unlockMonsterWithCoins,
} from './services/progressionService';
import type {
  AppScreen,
  FinalizedLevelOutcome,
  GameSettings,
  LevelDefinition,
  LevelResultPayload,
  PlayerSave,
} from './types/game';

export default function App() {
  const [device] = useState(() => getCurrentDeviceInfo());
  const [save, setSave] = useState<PlayerSave>(() => createDefaultSave());
  const [isLoaded, setIsLoaded] = useState(false);
  const [screen, setScreen] = useState<AppScreen>('HOME');
  const [activeLevel, setActiveLevel] = useState<LevelDefinition>(LEVELS[0]);
  const [toast, setToast] = useState<string | null>(null);

  const language: AppLanguage = save.settings.language === 'vn' ? 'vn' : 'en';
  const t = getTranslations(language);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'vn' ? 'vi' : 'en';
    }
  }, [language]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    let active = true;
    loadPlayerSave().then((loaded) => {
      if (!active) return;
      setSave(loaded);
      audioService.applySettings(loaded.settings);
      adService.setConsentStatus(loaded.settings.consentStatus);
      setIsLoaded(true);
      if (device.isNativeAndroid) {
        void adService.initializeForPlatform(device);
      }
    });
    return () => {
      active = false;
    };
  }, [device]);

  const commitSave = useCallback((next: PlayerSave) => {
    setSave(next);
    persistPlayerSave(next).catch(() => {});
  }, []);

  const navigate = (nextScreen: AppScreen) => {
    audioService.playClick();
    setScreen(nextScreen);
    window.scrollTo({top: 0, behavior: 'auto'});
  };

  const handleStartLevel = (level: LevelDefinition) => {
    audioService.playClick();
    setActiveLevel(level);
    setScreen('PLAYING');
  };

  const handleQuickPlay = () => {
    // Launch the highest unlocked uncompleted level, or Level 1 if starting fresh
    const nextUnfinished =
      LEVELS.find((lvl) => isLevelUnlocked(save, lvl.id) && !save.levels[lvl.id]?.completed) ??
      LEVELS[0];
    handleStartLevel(nextUnfinished);
  };

  const handleLevelComplete = useCallback(
    (payload: LevelResultPayload): FinalizedLevelOutcome => {
      const {nextSave, outcome} = finalizeLevelResult(save, payload);
      commitSave(nextSave);
      return outcome;
    },
    [save, commitSave],
  );

  const handleAwardAdBonus = useCallback(
    (coins: number, label: string) => {
      const next = awardBonusCoinsFromVerifiedAd(save, coins, label);
      commitSave(next);
      audioService.playReward();
    },
    [save, commitSave],
  );

  const handleSelectMonster = (monsterId: string) => {
    if (!save.unlockedMonsterIds.includes(monsterId)) return;
    audioService.playClick();
    commitSave({...save, activeMonsterId: monsterId});
    showToast(t.toasts.partnerUpdated);
  };

  const handleUnlockMonster = (monsterId: string) => {
    const res = unlockMonsterWithCoins(save, monsterId);
    if (res.success) {
      commitSave(res.nextSave);
      audioService.playReward();
      showToast(t.toasts.monsterUnlocked);
    } else if (res.reason) {
      showToast(res.reason);
    }
  };

  const handleClaimDaily = () => {
    const res = claimDailyReward(save);
    if (res.claimed) {
      commitSave(res.nextSave);
      audioService.playReward();
      showToast(`${t.toasts.dayClaimed} (${t.rewards.day} ${res.day}): +${res.coins} ${t.rewards.coins}`);
    }
  };

  const handleClaimMission = (missionId: string) => {
    const res = claimMissionReward(save, missionId);
    if (res.claimed) {
      commitSave(res.nextSave);
      audioService.playReward();
      showToast(t.toasts.missionClaimed);
    }
  };

  const handleClaimAchievement = (achievementId: string) => {
    const res = claimAchievementReward(save, achievementId);
    if (res.claimed) {
      commitSave(res.nextSave);
      audioService.playReward();
      showToast(t.toasts.achievementClaimed);
    }
  };

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    const nextSettings = {...save.settings, ...partial};
    audioService.applySettings(nextSettings);
    commitSave({...save, settings: nextSettings});
  };

  const handleChangeLanguage = (nextLang: AppLanguage) => {
    audioService.playClick();
    handleUpdateSettings({language: nextLang});
  };

  const handleResetProgress = async () => {
    const fresh = await clearPlayerSave();
    setSave(fresh);
    audioService.applySettings(fresh.settings);
    adService.setConsentStatus(fresh.settings.consentStatus);
    showToast(t.toasts.resetDone);
  };

  const activeMonster = getActiveMonster(save);
  const playerLevelInfo = getPlayerLevelFromXp(save.xp);
  const totalStars = getTotalStars(save);
  const dailyReady = canClaimDailyReward(save);

  // Android browsers & Android PWAs strictly show only the minimal EvoBites APK download landing page.
  // Installed native Android Capacitor APKs, iPhone/iPad Safari & PWAs, and Desktop run the full game.
  if (device.experience === 'android_download') {
    return <AndroidDownloadLanding language={language} />;
  }

  // Fullscreen gameplay mode hides outer navigation completely
  if (screen === 'PLAYING') {
    const nextLevelIdx = LEVELS.findIndex((l) => l.id === activeLevel.id) + 1;
    const nextLevel = LEVELS[nextLevelIdx];
    const hasNextLevel = Boolean(nextLevel);

    return (
      <>
        <GameHudView
          level={activeLevel}
          monster={activeMonster}
          controlMode={save.settings.controlMode}
          reducedMotion={save.settings.reducedMotion}
          soundEnabled={save.settings.soundEnabled}
          language={language}
          onToggleSound={() => handleUpdateSettings({soundEnabled: !save.settings.soundEnabled})}
          onLevelComplete={handleLevelComplete}
          onAwardAdBonus={handleAwardAdBonus}
          onExitToMenu={() => navigate('WORLDS')}
          onNextLevel={() => {
            if (nextLevel) {
              setActiveLevel(getLevelById(nextLevel.id));
            } else {
              navigate('WORLDS');
            }
          }}
          hasNextLevel={hasNextLevel}
        />
        <OfflineIndicator language={language} />
      </>
    );
  }

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-[#FFF8F1] text-[#2A1F3D]">
      {/* Clean 3-Zone Top Bar */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#2A1F3D]/8 bg-[#FFF8F1]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-6 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('HOME')}
            className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-[#2A1F3D]"
          >
            <img
              src="/pwa-192x192.png"
              alt="EvoBites mascot"
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-xl object-cover shadow-xs"
            />
            <span>{t.appName}</span>
          </button>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-[#2A1F3D]/70 md:flex">
            {[
              {id: 'WORLDS', label: t.nav.worlds},
              {id: 'COLLECTION', label: t.nav.collection},
              {id: 'EVOLUTION', label: t.nav.evolution},
              {id: 'REWARDS', label: t.nav.rewards},
              {id: 'SETTINGS', label: t.nav.settings},
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id as AppScreen)}
                className={`shrink-0 whitespace-nowrap transition hover:text-[#2A1F3D] ${
                  screen === item.id ? 'text-[#FF4F7B]' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2A1F3D] tabular-nums">
              <Coins className="h-4 w-4 text-[#FFB703]" />
              {save.coins.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={handleQuickPlay}
              className="hidden min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FF4F7B] px-4 text-xs font-bold text-white transition hover:bg-[#E03662] sm:inline-flex"
            >
              <Play className="h-3.5 w-3.5" />
              {t.nav.play}
            </button>
          </div>
        </div>
      </header>

      <main className="min-h-[calc(100dvh-4rem)]">
        {!isLoaded ? (
          <div className="flex h-80 flex-col items-center justify-center gap-3 text-sm font-semibold text-[#2A1F3D]/65">
            <img
              src="/assets/evobites-logo.png"
              alt="EvoBites"
              referrerPolicy="no-referrer"
              className="h-44 w-auto max-w-[240px] animate-float-gentle object-contain drop-shadow-[0_10px_24px_rgba(27,55,145,0.18)]"
            />
            <span>{t.loading}</span>
          </div>
        ) : screen === 'HOME' ? (
          <div className="mx-auto max-w-6xl space-y-8 px-4 pb-28 pt-5 sm:px-6 sm:pt-8">
            {/* Hero Split Showcase */}
            <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
              <div className="flex flex-col justify-center space-y-5 lg:col-span-6">
                <div>
                  <p className="text-xs font-bold text-[#FF4F7B]">{t.home.kicker}</p>
                  <h1
                    className="font-display mt-2 text-4xl leading-[1.06] font-extrabold tracking-tight text-[#2A1F3D] sm:text-5xl"
                    style={{textWrap: 'balance'}}
                  >
                    {t.home.headline}
                  </h1>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#2A1F3D]/72 sm:text-base">
                    {t.home.subtitle}
                  </p>
                </div>

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleQuickPlay}
                    className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#FF4F7B] px-7 text-base font-bold text-white shadow-md shadow-[#FF4F7B]/25 transition hover:bg-[#E03662] active:scale-[0.98]"
                  >
                    <Play className="h-5 w-5" />
                    {t.home.playNow}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('WORLDS')}
                    className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#2A1F3D]/15 bg-white px-5 text-sm font-bold text-[#2A1F3D] transition hover:border-[#2A1F3D]/30"
                  >
                    <Compass className="h-4 w-4 text-[#FF4F7B]" />
                    {t.home.chooseLevel}
                  </button>
                  <InstallAppButton compact language={language} />
                </div>

                {/* Active Partner Preview Strip */}
                <div className="flex items-center gap-4 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#2A1F3D]/8">
                  <div className="animate-float-gentle flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#FFF8F1]">
                    <MonsterPreview monster={activeMonster} size={58} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-[#2A1F3D]/55">
                      {t.home.currentPartner} · {t.home.playerLevel} {playerLevelInfo.level}
                    </p>
                    <p className="font-display truncate text-base font-extrabold text-[#2A1F3D]">
                      {activeMonster.name}
                    </p>
                    <p className="text-xs text-[#2A1F3D]/60 tabular-nums">
                      {totalStars} {t.home.stars} · {getCompletedLevelCount(save)} / 20{' '}
                      {t.home.levelsCleared}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('COLLECTION')}
                    className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-[#2A1F3D]/8 px-3.5 text-xs font-bold text-[#2A1F3D] hover:bg-[#2A1F3D]/14"
                  >
                    {t.home.change}
                  </button>
                </div>
              </div>

              {/* Generated Hero Art Card */}
              <div className="relative overflow-hidden rounded-3xl bg-[#E8F8EE] shadow-md ring-1 ring-[#2A1F3D]/8 lg:col-span-6">
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="EvoBites world key art"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/9] h-full w-full object-cover lg:aspect-auto"
                />
              </div>
            </section>

            {/* Quick Menu Grid (all main menu features wired) */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  id: 'COLLECTION' as AppScreen,
                  title: t.home.cards.collection,
                  subtitle: `${save.unlockedMonsterIds.length}/18 ${t.home.cards.monstersCount}`,
                  icon: Sparkles,
                },
                {
                  id: 'EVOLUTION' as AppScreen,
                  title: t.home.cards.evolution,
                  subtitle: t.home.cards.familyTrees,
                  icon: Star,
                },
                {
                  id: 'REWARDS' as AppScreen,
                  title: t.home.cards.dailyRewards,
                  subtitle: dailyReady
                    ? t.home.cards.claimReady
                    : `${t.home.cards.day} ${save.dailyLoginStreak}`,
                  icon: Gift,
                },
                {
                  id: 'MISSIONS' as AppScreen,
                  title: t.home.cards.missions,
                  subtitle: t.home.cards.dailyGoals,
                  icon: Target,
                },
                {
                  id: 'HOW_TO_PLAY' as AppScreen,
                  title: t.home.cards.howToPlay,
                  subtitle: t.home.cards.controlsTips,
                  icon: HelpCircle,
                },
                {
                  id: 'SETTINGS' as AppScreen,
                  title: t.home.cards.settings,
                  subtitle: t.home.cards.audioPrivacy,
                  icon: Settings,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => navigate(card.id)}
                    className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-[#2A1F3D]/8 transition hover:-translate-y-0.5 hover:ring-[#FF4F7B]/40 active:scale-[0.98]"
                  >
                    <Icon className="h-5 w-5 text-[#FF4F7B]" />
                    <div>
                      <p className="font-display text-sm font-extrabold text-[#2A1F3D]">
                        {card.title}
                      </p>
                      <p className="text-[11px] font-medium text-[#2A1F3D]/60 tabular-nums">
                        {card.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </section>
          </div>
        ) : screen === 'WORLDS' ? (
          <WorldsView save={save} language={language} onStartLevel={handleStartLevel} />
        ) : screen === 'COLLECTION' ? (
          <CollectionView
            save={save}
            language={language}
            onSelectMonster={handleSelectMonster}
            onUnlockMonster={handleUnlockMonster}
          />
        ) : screen === 'EVOLUTION' ? (
          <EvolutionView
            save={save}
            language={language}
            onSelectMonster={handleSelectMonster}
            onUnlockMonster={handleUnlockMonster}
          />
        ) : screen === 'REWARDS' ? (
          <RewardsMissionsView
            initialTab="rewards"
            save={save}
            language={language}
            onClaimDaily={handleClaimDaily}
            onClaimMission={handleClaimMission}
            onClaimAchievement={handleClaimAchievement}
            onAwardAdBonus={handleAwardAdBonus}
          />
        ) : screen === 'MISSIONS' ? (
          <RewardsMissionsView
            initialTab="missions"
            save={save}
            language={language}
            onClaimDaily={handleClaimDaily}
            onClaimMission={handleClaimMission}
            onClaimAchievement={handleClaimAchievement}
            onAwardAdBonus={handleAwardAdBonus}
          />
        ) : screen === 'HOW_TO_PLAY' ? (
          <SettingsView
            mode="how_to_play"
            settings={save.settings}
            language={language}
            onChangeLanguage={handleChangeLanguage}
            onUpdateSettings={handleUpdateSettings}
            onResetProgress={handleResetProgress}
          />
        ) : (
          <SettingsView
            mode="settings"
            settings={save.settings}
            language={language}
            onChangeLanguage={handleChangeLanguage}
            onUpdateSettings={handleUpdateSettings}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone Friendly, < 15% height) */}
      <nav
        aria-label="Primary mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[#2A1F3D]/10 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {[
            {id: 'HOME' as AppScreen, label: t.nav.home, icon: Home},
            {id: 'WORLDS' as AppScreen, label: t.nav.worlds, icon: Compass},
            {id: 'COLLECTION' as AppScreen, label: t.nav.monsters, icon: Sparkles},
            {id: 'REWARDS' as AppScreen, label: t.nav.rewards, icon: Gift},
            {id: 'SETTINGS' as AppScreen, label: t.nav.settings, icon: Settings},
          ].map((tab) => {
            const Icon = tab.icon;
            const active = screen === tab.id || (tab.id === 'REWARDS' && screen === 'MISSIONS');
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
                  active ? 'text-[#FF4F7B]' : 'text-[#2A1F3D]/55'
                }`}
              >
                <Icon className="h-5 w-5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#2A1F3D] px-4 py-2.5 text-xs font-bold text-white shadow-lg md:bottom-6">
          {toast}
        </div>
      )}

      <OfflineIndicator language={language} />
    </div>
  );
}

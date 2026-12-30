import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  Coins,
  Heart,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {getMonsterById} from '../data/monsters';
import {getWorldById} from '../data/worlds';
import {createSweetChompGame, type ActiveGameHandle} from '../game/createGame';
import {getTranslations, type AppLanguage} from '../i18n/translations';
import {adService} from '../services/adService';
import type {
  ControlMode,
  FinalizedLevelOutcome,
  HudSnapshot,
  LevelDefinition,
  LevelResultPayload,
  MonsterDefinition,
} from '../types/game';
import {MonsterPreview} from './MonsterPreview';

interface GameHudViewProps {
  level: LevelDefinition;
  monster: MonsterDefinition;
  controlMode: ControlMode;
  reducedMotion: boolean;
  soundEnabled: boolean;
  language?: AppLanguage;
  onToggleSound: () => void;
  onLevelComplete: (payload: LevelResultPayload) => FinalizedLevelOutcome;
  onAwardAdBonus: (coins: number, label: string) => void;
  onExitToMenu: () => void;
  onNextLevel: () => void;
  hasNextLevel: boolean;
}

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  coinsCollected: 0,
  sweetsEaten: 0,
  stage: 1,
  stageProgress: 0,
  timeLeftSec: 75,
  lives: 3,
  maxLives: 3,
  combo: 0,
  activePowerUp: null,
  powerUpTimeLeft: 0,
  monsterName: '',
  targetScore: 100,
  paused: false,
  sizeRatio: 1,
};

export const GameHudView: React.FC<GameHudViewProps> = ({
  level,
  monster,
  controlMode,
  reducedMotion,
  soundEnabled,
  language = 'en',
  onToggleSound,
  onLevelComplete,
  onAwardAdBonus,
  onExitToMenu,
  onNextLevel,
  hasNextLevel,
}) => {
  const t = getTranslations(language);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<ActiveGameHandle | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    ...INITIAL_HUD,
    stage: monster.stage,
    timeLeftSec: level.durationSec,
    monsterName: monster.name,
    targetScore: level.targetScore,
  });
  const [runKey, setRunKey] = useState(0);
  const [evoToast, setEvoToast] = useState<MonsterDefinition | null>(null);
  const [outcome, setOutcome] = useState<FinalizedLevelOutcome | null>(null);
  const [adMessage, setAdMessage] = useState<string | null>(null);
  const [adLoading, setAdLoading] = useState(false);
  const [bonusClaimed, setBonusClaimed] = useState(false);
  const [reviveUsedThisRun, setReviveUsedThisRun] = useState(false);
  const reviveGrantedRef = useRef(false);
  const transitionLockRef = useRef(false);
  const mountedRef = useRef(true);
  const runTokenRef = useRef(0);

  const world = getWorldById(level.worldId);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    runTokenRef.current += 1;
    setOutcome(null);
    setEvoToast(null);
    setAdMessage(null);
    setAdLoading(false);
    setBonusClaimed(false);
    setReviveUsedThisRun(false);
    reviveGrantedRef.current = false;
    transitionLockRef.current = false;

    const handle = createSweetChompGame(parent, {
      level,
      monster,
      controlMode,
      reducedMotion,
      callbacks: {
        onHudUpdate: (snap) => setHud(snap),
        onEvolution: (evolved) => {
          setEvoToast(evolved);
          window.setTimeout(() => {
            setEvoToast((prev) => (prev?.id === evolved.id ? null : prev));
          }, 2600);
        },
        onLevelComplete: (payload) => {
          const finalOutcome = onLevelComplete(payload);
          setOutcome(finalOutcome);
          if (payload.won) {
            adService.recordLevelCompleted();
          }
        },
      },
    });

    gameRef.current = handle;

    return () => {
      handle.destroy();
      gameRef.current = null;
    };
    // Intentionally recreate Phaser instance only when level, monster, or restart key changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id, monster.id, runKey]);

  const handleTogglePause = () => {
    const scene = gameRef.current?.getScene();
    if (!scene || outcome) return;
    scene.setPaused(!hud.paused);
  };

  const handleRestart = () => {
    setRunKey((k) => k + 1);
  };

  const handleExit = () => {
    onExitToMenu();
  };

  const handleNext = async () => {
    if (transitionLockRef.current || adLoading) return;
    const token = runTokenRef.current;
    transitionLockRef.current = true;
    setAdLoading(true);
    setAdMessage(null);
    let blockNavigation = false;
    let blockMessage: string | null = null;
    try {
      if (await adService.reconcileNativePresentation()) {
        blockNavigation = true;
        blockMessage = 'Please finish closing the ad, then tap Next Level again.';
        return;
      }
      const res = await adService.showInterstitialAtTransition('interstitial_level_end');
      if (adService.isNativeFullScreenAdOpen() || res.reason === 'in_progress') {
        blockNavigation = true;
        blockMessage =
          res.message || 'Please finish closing the ad, then tap Next Level again.';
      }
    } catch {
      if (adService.isNativeFullScreenAdOpen()) {
        blockNavigation = true;
        blockMessage = 'Please finish closing the ad, then tap Next Level again.';
      }
    } finally {
      if (mountedRef.current && runTokenRef.current === token) {
        setAdLoading(false);
        if (blockNavigation) {
          transitionLockRef.current = false;
          setAdMessage(blockMessage);
        } else {
          onNextLevel();
        }
      } else {
        transitionLockRef.current = false;
      }
    }
  };

  const handleRewardedDouble = async () => {
    if (!outcome || bonusClaimed || adLoading) return;
    const token = runTokenRef.current;
    setAdLoading(true);
    setAdMessage(null);
    try {
      const res = await adService.showRewarded('rewarded_double_coins');
      if (!mountedRef.current || runTokenRef.current !== token) return;
      if (res.rewarded) {
        setBonusClaimed(true);
        onAwardAdBonus(outcome.totalCoinsAwarded, `2x Level Bonus · Lvl ${level.levelNumber}`);
        setAdMessage(`Verified! +${outcome.totalCoinsAwarded} bonus coins added.`);
      } else {
        setAdMessage(res.message);
      }
    } catch {
      if (mountedRef.current && runTokenRef.current === token) {
        setAdMessage('No ad is available right now. Please try again later.');
      }
    } finally {
      if (mountedRef.current && runTokenRef.current === token) {
        setAdLoading(false);
      }
    }
  };

  const handleRewardedContinue = async () => {
    if (adLoading || reviveUsedThisRun || reviveGrantedRef.current) return;
    const token = runTokenRef.current;
    setAdLoading(true);
    setAdMessage(null);
    try {
      const res = await adService.showRewarded('rewarded_continue');
      if (!mountedRef.current || runTokenRef.current !== token) return;
      if (res.rewarded && !reviveGrantedRef.current) {
        reviveGrantedRef.current = true;
        setReviveUsedThisRun(true);
        setOutcome(null);
        setAdMessage(null);
        gameRef.current?.getScene()?.grantContinue();
      } else if (!res.rewarded) {
        setAdMessage(res.message);
      }
    } catch {
      if (mountedRef.current && runTokenRef.current === token) {
        setAdMessage('No ad is available right now. Please try again later.');
      }
    } finally {
      if (mountedRef.current && runTokenRef.current === token) {
        setAdLoading(false);
      }
    }
  };

  const goalPercent = Math.min(100, Math.round((hud.score / Math.max(1, hud.targetScore)) * 100));
  const minutes = Math.floor(hud.timeLeftSec / 60);
  const seconds = String(hud.timeLeftSec % 60).padStart(2, '0');

  return (
    <div className="game-canvas-lock relative h-[100dvh] w-screen overflow-hidden bg-[#E8F8EE]">
      {/* Live Phaser 3 Canvas Container */}
      <div ref={containerRef} className="h-full w-full" />

      {/* Minimal Top HUD (kept compact so mobile stays well below 15% height) */}
      <div className="pt-safe pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-3 py-2.5 sm:px-5">
        {/* Left: Score & Goal */}
        <div className="pointer-events-auto flex min-w-0 flex-1 flex-col gap-1.5 rounded-2xl bg-white/92 px-3 py-2 shadow-sm backdrop-blur-sm sm:max-w-xs">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-lg leading-none font-extrabold text-[#2A1F3D] tabular-nums sm:text-xl">
              {hud.score.toLocaleString()}
            </span>
            <span className="text-[11px] font-semibold text-[#2A1F3D]/60 tabular-nums">
              {t.hud.goal} {hud.targetScore.toLocaleString()}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#2A1F3D]/10">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{width: `${goalPercent}%`, backgroundColor: world.accentColor}}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#2A1F3D]/70">
            <span className="truncate">
              {t.hud.stage} {hud.stage} · {hud.monsterName || monster.name}
            </span>
            <span className="shrink-0 tabular-nums">
              {Math.round(hud.stageProgress * 100)}%
            </span>
          </div>
        </div>

        {/* Center/Right: Lives, Timer, Coins & Pause */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="hidden flex-col items-end rounded-2xl bg-white/92 px-3 py-1.5 shadow-sm backdrop-blur-sm sm:flex">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2A1F3D] tabular-nums">
              <Coins className="h-3.5 w-3.5 text-[#FFB703]" />
              {hud.coinsCollected}
            </span>
            <span className="text-[11px] font-semibold text-[#2A1F3D]/60 tabular-nums">
              {minutes}:{seconds}
            </span>
          </div>

          <div className="flex flex-col items-end rounded-2xl bg-white/92 px-2.5 py-1.5 shadow-sm backdrop-blur-sm sm:hidden">
            <span className="text-xs font-extrabold text-[#2A1F3D] tabular-nums">
              {minutes}:{seconds}
            </span>
            <div className="mt-0.5 flex items-center gap-0.5">
              {Array.from({length: hud.maxLives}).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-3 w-3 ${idx < hud.lives ? 'fill-[#FF4F7B] text-[#FF4F7B]' : 'text-[#2A1F3D]/20'}`}
                />
              ))}
            </div>
          </div>

          <div className="hidden items-center gap-1 rounded-2xl bg-white/92 px-2.5 py-2 shadow-sm backdrop-blur-sm sm:flex">
            {Array.from({length: hud.maxLives}).map((_, idx) => (
              <Heart
                key={idx}
                className={`h-4 w-4 ${idx < hud.lives ? 'fill-[#FF4F7B] text-[#FF4F7B]' : 'text-[#2A1F3D]/20'}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleTogglePause}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-white/92 text-[#2A1F3D] shadow-sm backdrop-blur-sm transition hover:bg-white active:scale-95"
            aria-label={hud.paused ? 'Resume game' : 'Pause game'}
          >
            {hud.paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Subtle Bottom-Left Status for Active Combo or Power-Up */}
      {(hud.combo >= 3 || hud.activePowerUp) && (
        <div className="pb-safe pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-2 sm:bottom-5 sm:left-5">
          {hud.combo >= 3 && (
            <div className="rounded-xl bg-[#FF4F7B] px-3 py-1.5 font-display text-sm font-extrabold text-white shadow-md tabular-nums">
              {hud.combo}x {t.hud.combo}
            </div>
          )}
          {hud.activePowerUp && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#2A1F3D] px-3 py-1.5 text-xs font-bold text-white shadow-md tabular-nums">
              <Zap className="h-3.5 w-3.5 text-[#FFB703]" />
              {hud.activePowerUp === 'magnet'
                ? t.hud.magnet
                : hud.activePowerUp === 'speed'
                  ? t.hud.speed
                  : hud.activePowerUp === 'shield'
                    ? t.hud.shield
                    : t.hud.doubleScore}{' '}
              · {hud.powerUpTimeLeft}s
            </div>
          )}
        </div>
      )}

      {/* Evolution Toast */}
      {evoToast && !outcome && (
        <div className="pointer-events-none absolute inset-x-0 top-24 z-30 flex justify-center px-4">
          <div className="animate-pop-in flex items-center gap-3 rounded-2xl bg-white px-4 py-2.5 shadow-xl ring-2 ring-[#FFB703]">
            <MonsterPreview monster={evoToast} size={46} />
            <div>
              <p className="text-[11px] font-bold text-[#10B981]">{t.hud.evolutionUnlocked}</p>
              <p className="font-display text-base font-extrabold text-[#2A1F3D]">{evoToast.name}</p>
            </div>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.paused && !outcome && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#2A1F3D]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div className="animate-pop-in w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl">
            <h2 id="pause-title" className="font-display text-2xl font-extrabold text-[#2A1F3D]">
              {t.hud.paused}
            </h2>
            <p className="mt-1 text-xs font-medium text-[#2A1F3D]/60">
              {t.worlds.level} {level.levelNumber} · {level.title}
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FF4F7B] font-semibold text-white hover:bg-[#E03662]"
              >
                <Play className="h-4 w-4" />
                {t.hud.resume}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2A1F3D]/8 font-semibold text-[#2A1F3D] hover:bg-[#2A1F3D]/14"
              >
                <RotateCcw className="h-4 w-4" />
                {t.hud.restartLevel}
              </button>
              <button
                type="button"
                onClick={onToggleSound}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2A1F3D]/8 font-semibold text-[#2A1F3D] hover:bg-[#2A1F3D]/14"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                {t.hud.sound}: {soundEnabled ? t.settings.on : t.settings.off}
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-[#2A1F3D]/70 hover:bg-[#2A1F3D]/5 hover:text-[#2A1F3D]"
              >
                <ArrowLeft className="h-4 w-4" />
                {t.hud.backToWorlds}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results / Game Over Screen */}
      {outcome && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#2A1F3D]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="result-title"
        >
          <div className="animate-pop-in w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF8F1]">
              {outcome.result.won ? (
                <Trophy className="h-6 w-6 text-[#FFB703]" />
              ) : (
                <Heart className="h-6 w-6 text-[#FF4F7B]" />
              )}
            </div>

            <h2 id="result-title" className="font-display mt-3 text-2xl font-extrabold text-[#2A1F3D]">
              {outcome.result.won
                ? t.hud.levelCleared
                : outcome.result.reason === 'time_up'
                  ? t.hud.timeUp
                  : t.hud.outOfLives}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#2A1F3D]/60">
              {t.worlds.level} {level.levelNumber} · {level.title}
            </p>

            {/* Star rating */}
            <div className="mt-4 flex items-center justify-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-8 w-8 ${
                    s <= outcome.starsEarned
                      ? 'fill-[#FFB703] text-[#FFB703]'
                      : 'text-[#2A1F3D]/15'
                  }`}
                />
              ))}
            </div>

            {/* Clean unboxed stat breakdown */}
            <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#2A1F3D]/10 py-3.5 text-center">
              <div>
                <p className="text-[11px] font-semibold text-[#2A1F3D]/55">{t.hud.score}</p>
                <p className="font-display text-lg font-extrabold text-[#2A1F3D] tabular-nums">
                  {outcome.result.score.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#2A1F3D]/55">{t.hud.coins}</p>
                <p className="font-display text-lg font-extrabold text-[#D97706] tabular-nums">
                  +{outcome.totalCoinsAwarded}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#2A1F3D]/55">{t.hud.xp}</p>
                <p className="font-display text-lg font-extrabold text-[#10B981] tabular-nums">
                  +{outcome.xpAwarded}
                </p>
              </div>
            </div>

            {outcome.isNewBest && (
              <p className="mt-2.5 text-xs font-bold text-[#FF4F7B]">{t.hud.newBest}</p>
            )}

            {outcome.newlyDiscoveredMonsters.length > 0 && (
              <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-[#FFF8F1] p-2.5 text-left">
                <MonsterPreview
                  monster={getMonsterById(outcome.newlyDiscoveredMonsters[0])}
                  size={44}
                />
                <div>
                  <p className="text-[11px] font-bold text-[#10B981]">{t.hud.newEvolution}</p>
                  <p className="text-sm font-bold text-[#2A1F3D]">
                    {getMonsterById(outcome.newlyDiscoveredMonsters[0]).name}
                  </p>
                </div>
              </div>
            )}

            {/* Optional Rewarded Ad Placement (strictly voluntary; standard Rewarded format only) */}
            <div className="mt-4">
              {outcome.result.won ? (
                <button
                  type="button"
                  onClick={handleRewardedDouble}
                  disabled={bonusClaimed || adLoading}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FFB703]/60 bg-[#FFFBEB] px-3 py-2 text-xs font-bold text-[#92400E] transition hover:bg-[#FEF3C7] disabled:opacity-55"
                >
                  {adLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {bonusClaimed
                    ? t.hud.doubleBonusApplied
                    : adLoading
                      ? t.hud.adLoading
                      : `${t.hud.optionalDouble} (+${outcome.totalCoinsAwarded})`}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleRewardedContinue}
                    disabled={adLoading || reviveUsedThisRun}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#38BDF8]/50 bg-[#F0F9FF] px-3 py-2 text-xs font-bold text-[#0369A1] transition hover:bg-[#E0F2FE] disabled:opacity-55"
                  >
                    {adLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {reviveUsedThisRun
                      ? t.hud.reviveUsed
                      : adLoading
                        ? t.hud.adLoading
                        : t.hud.optionalContinue}
                  </button>
                  {!reviveUsedThisRun && (
                    <p className="mt-1.5 text-[11px] leading-snug text-[#2A1F3D]/60">
                      {t.hud.optionalContinueHint}
                    </p>
                  )}
                </>
              )}
              {adMessage && (
                <p role="status" className="mt-1.5 text-[11px] font-medium text-[#2A1F3D]/70">
                  {adMessage}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-2">
              {outcome.result.won && hasNextLevel ? (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={adLoading}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FF4F7B] font-semibold text-white shadow-sm hover:bg-[#E03662] disabled:opacity-70"
                >
                  {adLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t.hud.nextLevel}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="min-h-[48px] w-full rounded-2xl bg-[#FF4F7B] font-semibold text-white shadow-sm hover:bg-[#E03662]"
                >
                  {outcome.result.won ? t.hud.playAgain : t.hud.tryAgain}
                </button>
              )}

              <button
                type="button"
                onClick={handleExit}
                className="min-h-[44px] w-full rounded-2xl bg-[#2A1F3D]/8 font-semibold text-[#2A1F3D] hover:bg-[#2A1F3D]/14"
              >
                {t.hud.worldsMenu}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

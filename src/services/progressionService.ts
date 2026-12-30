import {getLevelById, LEVELS} from '../data/levels';
import {getMonsterById, MONSTERS} from '../data/monsters';
import {
  ACHIEVEMENTS,
  DAILY_LOGIN_REWARDS,
  DAILY_MISSION_POOL,
} from '../data/progression';
import {WORLDS} from '../data/worlds';
import type {
  ActiveDailyMission,
  AchievementDef,
  FinalizedLevelOutcome,
  LevelResultPayload,
  PlayerSave,
  RewardHistoryEntry,
  WorldId,
} from '../types/game';

export const SAVE_VERSION = 1;
const MAX_HISTORY_ENTRIES = 30;

export function getTodayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayKey(date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getTodayKey(prev);
}

export function getPlayerLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
} {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp));
  let needed = 150;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = Math.round(150 + (level - 1) * 75);
  }

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progress: needed > 0 ? Math.min(1, remaining / needed) : 1,
  };
}

export function selectDailyMissions(dateKey: string): ActiveDailyMission[] {
  // Deterministic rotation by date string so missions stay stable all day without a server
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 100000;
  }

  const chosen: ActiveDailyMission[] = [];
  const used = new Set<number>();
  let cursor = hash;

  while (chosen.length < 3 && used.size < DAILY_MISSION_POOL.length) {
    const idx = cursor % DAILY_MISSION_POOL.length;
    if (!used.has(idx)) {
      used.add(idx);
      const def = DAILY_MISSION_POOL[idx];
      chosen.push({...def, progress: 0, claimed: false});
    }
    cursor += 2;
  }

  return chosen;
}

export function createDefaultSave(todayKey = getTodayKey()): PlayerSave {
  return {
    version: SAVE_VERSION,
    coins: 120,
    xp: 0,
    playerLevel: 1,
    highScore: 0,
    activeMonsterId: 'mochi_puff',
    unlockedMonsterIds: ['mochi_puff'],
    discoveredMonsterIds: ['mochi_puff'],
    levels: {},
    stats: {
      totalSweetsEaten: 0,
      totalEvolutions: 0,
      levelsWon: 0,
      levelsPlayed: 0,
      totalPowerUps: 0,
      bestCombo: 0,
      totalCoinsEarned: 120,
    },
    dailyLoginStreak: 0,
    lastDailyClaimDate: null,
    missionDate: todayKey,
    dailyMissions: selectDailyMissions(todayKey),
    claimedAchievementIds: [],
    rewardHistory: [],
    settings: {
      soundEnabled: true,
      musicVolume: 0.35,
      sfxVolume: 0.7,
      controlMode: 'drag',
      reducedMotion: false,
      consentStatus: 'unknown',
      language: 'en',
    },
  };
}

export function mergeSaveWithDefaults(
  raw: Partial<PlayerSave> | null | undefined,
  todayKey = getTodayKey(),
): PlayerSave {
  const base = createDefaultSave(todayKey);
  if (!raw || typeof raw !== 'object') return base;

  const merged: PlayerSave = {
    ...base,
    ...raw,
    stats: {
      ...base.stats,
      ...(raw.stats ?? {}),
    },
    settings: {
      ...base.settings,
      ...(raw.settings ?? {}),
    },
    levels: {
      ...(raw.levels ?? {}),
    },
    unlockedMonsterIds:
      Array.isArray(raw.unlockedMonsterIds) && raw.unlockedMonsterIds.length > 0
        ? Array.from(new Set(['mochi_puff', ...raw.unlockedMonsterIds]))
        : base.unlockedMonsterIds,
    discoveredMonsterIds:
      Array.isArray(raw.discoveredMonsterIds) && raw.discoveredMonsterIds.length > 0
        ? Array.from(new Set(['mochi_puff', ...raw.discoveredMonsterIds]))
        : base.discoveredMonsterIds,
    claimedAchievementIds: Array.isArray(raw.claimedAchievementIds)
      ? raw.claimedAchievementIds
      : [],
    rewardHistory: Array.isArray(raw.rewardHistory) ? raw.rewardHistory.slice(0, MAX_HISTORY_ENTRIES) : [],
  };

  // Ensure daily missions rotate when a new calendar day arrives
  if (merged.missionDate !== todayKey || !Array.isArray(merged.dailyMissions) || merged.dailyMissions.length === 0) {
    merged.missionDate = todayKey;
    merged.dailyMissions = selectDailyMissions(todayKey);
  }

  // Ensure active monster exists and is unlocked
  if (!merged.unlockedMonsterIds.includes(merged.activeMonsterId)) {
    merged.activeMonsterId = merged.unlockedMonsterIds[0] ?? 'mochi_puff';
  }

  merged.playerLevel = getPlayerLevelFromXp(merged.xp).level;
  return merged;
}

export function getTotalStars(save: PlayerSave): number {
  return Object.values(save.levels).reduce((sum, lvl) => sum + (lvl.stars ?? 0), 0);
}

export function getCompletedLevelCount(save: PlayerSave): number {
  return Object.values(save.levels).filter((lvl) => lvl.completed).length;
}

export function isWorldUnlocked(save: PlayerSave, worldId: WorldId): boolean {
  const world = WORLDS.find((w) => w.id === worldId);
  if (!world) return false;
  return getTotalStars(save) >= world.unlockStarsRequired;
}

export function isLevelUnlocked(save: PlayerSave, levelId: string): boolean {
  const level = getLevelById(levelId);
  if (!isWorldUnlocked(save, level.worldId)) return false;
  if (level.stageIndex === 1) return true;
  const prevLevel = LEVELS.find(
    (l) => l.worldId === level.worldId && l.stageIndex === level.stageIndex - 1,
  );
  if (!prevLevel) return true;
  return Boolean(save.levels[prevLevel.id]?.completed);
}

export function calculateStarsForScore(score: number, thresholds: [number, number, number]): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}

function pushRewardHistory(
  save: PlayerSave,
  entry: Omit<RewardHistoryEntry, 'id' | 'timestamp'>,
): RewardHistoryEntry[] {
  const full: RewardHistoryEntry = {
    ...entry,
    id: `rh_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  return [full, ...save.rewardHistory].slice(0, MAX_HISTORY_ENTRIES);
}

export function getAchievementProgress(save: PlayerSave, def: AchievementDef): number {
  switch (def.metric) {
    case 'total_sweets':
      return save.stats.totalSweetsEaten;
    case 'total_evolutions':
      return save.stats.totalEvolutions;
    case 'levels_won':
      return getCompletedLevelCount(save);
    case 'monsters_unlocked':
      return save.unlockedMonsterIds.length;
    case 'high_score':
      return save.highScore;
    case 'total_stars':
      return getTotalStars(save);
    case 'max_combo':
      return save.stats.bestCombo;
  }
}

export function finalizeLevelResult(
  save: PlayerSave,
  result: LevelResultPayload,
  todayKey = getTodayKey(),
): {nextSave: PlayerSave; outcome: FinalizedLevelOutcome} {
  const level = getLevelById(result.levelId);
  const prevProgress = save.levels[level.id] ?? {
    completed: false,
    stars: 0,
    bestScore: 0,
    plays: 0,
  };

  const starsEarned = result.won
    ? Math.max(1, calculateStarsForScore(result.score, level.starThresholds))
    : 0;
  const isNewBest = result.score > prevProgress.bestScore;

  const baseCoins = result.won
    ? Math.round(level.coinRewardBase * (0.8 + starsEarned * 0.2))
    : Math.round(level.coinRewardBase * 0.2);
  const bonusCoins = result.coinsCollected;
  const totalCoinsAwarded = baseCoins + bonusCoins;

  const xpAwarded = result.won
    ? Math.round(level.xpRewardBase + starsEarned * 25 + result.evolutionsTriggered * 20)
    : Math.round(result.sweetsEaten * 2 + result.evolutionsTriggered * 15);

  const prevLevel = getPlayerLevelFromXp(save.xp).level;
  const nextXp = save.xp + xpAwarded;
  const newPlayerLevel = getPlayerLevelFromXp(nextXp).level;

  const newlyDiscoveredMonsters = result.discoveredMonsterIds.filter(
    (id) => !save.discoveredMonsterIds.includes(id),
  );

  // Rotate daily missions if date rolled over
  const activeMissions =
    save.missionDate === todayKey ? save.dailyMissions : selectDailyMissions(todayKey);

  const updatedMissions = activeMissions.map((m) => {
    let delta = 0;
    if (m.metric === 'sweets_eaten') delta = result.sweetsEaten;
    if (m.metric === 'levels_won' && result.won) delta = 1;
    if (m.metric === 'evolutions') delta = result.evolutionsTriggered;
    if (m.metric === 'score_earned') delta = result.score;
    if (m.metric === 'powerups') delta = result.powerUpsCollected;

    if (m.metric === 'combo_peak') {
      return {
        ...m,
        progress: Math.min(m.target, Math.max(m.progress, result.maxCombo)),
      };
    }

    return {
      ...m,
      progress: Math.min(m.target, m.progress + delta),
    };
  });

  const nextLevels = {
    ...save.levels,
    [level.id]: {
      completed: prevProgress.completed || result.won,
      stars: Math.max(prevProgress.stars, starsEarned),
      bestScore: Math.max(prevProgress.bestScore, result.score),
      plays: prevProgress.plays + 1,
    },
  };

  let nextSave: PlayerSave = {
    ...save,
    coins: save.coins + totalCoinsAwarded,
    xp: nextXp,
    playerLevel: newPlayerLevel,
    highScore: Math.max(save.highScore, result.score),
    discoveredMonsterIds: Array.from(
      new Set([...save.discoveredMonsterIds, ...result.discoveredMonsterIds]),
    ),
    // Also auto-unlock evolved forms the player has discovered through gameplay!
    unlockedMonsterIds: Array.from(
      new Set([...save.unlockedMonsterIds, ...result.discoveredMonsterIds]),
    ),
    levels: nextLevels,
    stats: {
      totalSweetsEaten: save.stats.totalSweetsEaten + result.sweetsEaten,
      totalEvolutions: save.stats.totalEvolutions + result.evolutionsTriggered,
      levelsWon: Object.values(nextLevels).filter((l) => l.completed).length,
      levelsPlayed: save.stats.levelsPlayed + 1,
      totalPowerUps: save.stats.totalPowerUps + result.powerUpsCollected,
      bestCombo: Math.max(save.stats.bestCombo, result.maxCombo),
      totalCoinsEarned: save.stats.totalCoinsEarned + totalCoinsAwarded,
    },
    missionDate: todayKey,
    dailyMissions: updatedMissions,
  };

  nextSave = {
    ...nextSave,
    rewardHistory: pushRewardHistory(nextSave, {
      label: result.won ? `Cleared Level ${level.levelNumber}: ${level.title}` : `Played Level ${level.levelNumber}`,
      coins: totalCoinsAwarded,
      xp: xpAwarded,
      source: 'level',
    }),
  };

  const newlyUnlockedAchievements = ACHIEVEMENTS.filter(
    (ach) =>
      !nextSave.claimedAchievementIds.includes(ach.id) &&
      getAchievementProgress(nextSave, ach) >= ach.target,
  ).map((ach) => ach.id);

  return {
    nextSave,
    outcome: {
      result,
      starsEarned,
      isNewBest,
      baseCoins,
      bonusCoins,
      totalCoinsAwarded,
      xpAwarded,
      leveledUp: newPlayerLevel > prevLevel,
      newPlayerLevel,
      newlyDiscoveredMonsters,
      newlyUnlockedAchievements,
    },
  };
}

export function canClaimDailyReward(save: PlayerSave, todayKey = getTodayKey()): boolean {
  return save.lastDailyClaimDate !== todayKey;
}

export function getNextDailyRewardDay(save: PlayerSave, todayKey = getTodayKey()): number {
  if (save.lastDailyClaimDate === todayKey) {
    return ((Math.max(1, save.dailyLoginStreak) - 1) % DAILY_LOGIN_REWARDS.length) + 1;
  }
  const yesterdayKey = getYesterdayKey();
  if (save.lastDailyClaimDate === yesterdayKey) {
    return (save.dailyLoginStreak % DAILY_LOGIN_REWARDS.length) + 1;
  }
  return 1;
}

export function claimDailyReward(
  save: PlayerSave,
  todayKey = getTodayKey(),
): {nextSave: PlayerSave; claimed: boolean; coins: number; xp: number; day: number} {
  if (!canClaimDailyReward(save, todayKey)) {
    return {nextSave: save, claimed: false, coins: 0, xp: 0, day: getNextDailyRewardDay(save, todayKey)};
  }

  const day = getNextDailyRewardDay(save, todayKey);
  const reward = DAILY_LOGIN_REWARDS[day - 1] ?? DAILY_LOGIN_REWARDS[0];
  const nextXp = save.xp + reward.xp;

  const nextSave: PlayerSave = {
    ...save,
    coins: save.coins + reward.coins,
    xp: nextXp,
    playerLevel: getPlayerLevelFromXp(nextXp).level,
    dailyLoginStreak: day,
    lastDailyClaimDate: todayKey,
    stats: {
      ...save.stats,
      totalCoinsEarned: save.stats.totalCoinsEarned + reward.coins,
    },
    rewardHistory: pushRewardHistory(save, {
      label: `Daily Reward · Day ${day}`,
      coins: reward.coins,
      xp: reward.xp,
      source: 'daily',
    }),
  };

  return {nextSave, claimed: true, coins: reward.coins, xp: reward.xp, day};
}

export function claimMissionReward(
  save: PlayerSave,
  missionId: string,
): {nextSave: PlayerSave; claimed: boolean} {
  const mission = save.dailyMissions.find((m) => m.id === missionId);
  if (!mission || mission.claimed || mission.progress < mission.target) {
    return {nextSave: save, claimed: false};
  }

  const nextXp = save.xp + mission.rewardXp;
  const nextSave: PlayerSave = {
    ...save,
    coins: save.coins + mission.rewardCoins,
    xp: nextXp,
    playerLevel: getPlayerLevelFromXp(nextXp).level,
    dailyMissions: save.dailyMissions.map((m) =>
      m.id === missionId ? {...m, claimed: true} : m,
    ),
    stats: {
      ...save.stats,
      totalCoinsEarned: save.stats.totalCoinsEarned + mission.rewardCoins,
    },
    rewardHistory: pushRewardHistory(save, {
      label: `Mission: ${mission.title}`,
      coins: mission.rewardCoins,
      xp: mission.rewardXp,
      source: 'mission',
    }),
  };

  return {nextSave, claimed: true};
}

export function claimAchievementReward(
  save: PlayerSave,
  achievementId: string,
): {nextSave: PlayerSave; claimed: boolean} {
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def || save.claimedAchievementIds.includes(achievementId)) {
    return {nextSave: save, claimed: false};
  }
  if (getAchievementProgress(save, def) < def.target) {
    return {nextSave: save, claimed: false};
  }

  const nextXp = save.xp + def.rewardXp;
  const nextSave: PlayerSave = {
    ...save,
    coins: save.coins + def.rewardCoins,
    xp: nextXp,
    playerLevel: getPlayerLevelFromXp(nextXp).level,
    claimedAchievementIds: [...save.claimedAchievementIds, achievementId],
    stats: {
      ...save.stats,
      totalCoinsEarned: save.stats.totalCoinsEarned + def.rewardCoins,
    },
    rewardHistory: pushRewardHistory(save, {
      label: `Achievement: ${def.title}`,
      coins: def.rewardCoins,
      xp: def.rewardXp,
      source: 'achievement',
    }),
  };

  return {nextSave, claimed: true};
}

export function unlockMonsterWithCoins(
  save: PlayerSave,
  monsterId: string,
): {nextSave: PlayerSave; success: boolean; reason?: string} {
  const monster = MONSTERS.find((m) => m.id === monsterId);
  if (!monster) return {nextSave: save, success: false, reason: 'Monster not found.'};
  if (save.unlockedMonsterIds.includes(monsterId)) {
    return {nextSave: save, success: false, reason: 'Already unlocked.'};
  }
  if (save.coins < monster.unlockCostCoins) {
    return {nextSave: save, success: false, reason: 'Not enough coins yet.'};
  }

  const nextSave: PlayerSave = {
    ...save,
    coins: save.coins - monster.unlockCostCoins,
    unlockedMonsterIds: [...save.unlockedMonsterIds, monsterId],
    discoveredMonsterIds: Array.from(new Set([...save.discoveredMonsterIds, monsterId])),
    activeMonsterId: monsterId,
    rewardHistory: pushRewardHistory(save, {
      label: `Unlocked ${monster.name}`,
      coins: -monster.unlockCostCoins,
      xp: 0,
      source: 'bonus',
    }),
  };

  return {nextSave, success: true};
}

export function awardBonusCoinsFromVerifiedAd(
  save: PlayerSave,
  coins: number,
  label: string,
): PlayerSave {
  if (coins <= 0) return save;
  return {
    ...save,
    coins: save.coins + coins,
    stats: {
      ...save.stats,
      totalCoinsEarned: save.stats.totalCoinsEarned + coins,
    },
    rewardHistory: pushRewardHistory(save, {
      label,
      coins,
      xp: 0,
      source: 'bonus',
    }),
  };
}

export function getActiveMonster(save: PlayerSave) {
  return getMonsterById(save.activeMonsterId);
}

export type AppScreen =
  | 'HOME'
  | 'WORLDS'
  | 'COLLECTION'
  | 'EVOLUTION'
  | 'REWARDS'
  | 'MISSIONS'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'PLAYING';

export type MonsterFamilyId = 'mochi' | 'cocoa' | 'gummy' | 'fizz' | 'prism';
export type MonsterRarity = 'Common' | 'Rare' | 'Epic';
export type EvolutionStage = 1 | 2 | 3;

export type BodyArchetype = 'puff' | 'cub' | 'sprout' | 'fin' | 'sprite';
export type AccessoryType =
  | 'none'
  | 'leaf'
  | 'sprinkle_crown'
  | 'cocoa_horns'
  | 'wafer_halo'
  | 'jelly_cap'
  | 'dew_antennas'
  | 'bubble_crest'
  | 'coral_wings'
  | 'star_crown'
  | 'rainbow_aura'
  | 'gold_bow';

export interface MonsterPalette {
  body: string;
  bodyShade: string;
  belly: string;
  cheek: string;
  accent: string;
  outline: string;
}

export interface MonsterDefinition {
  id: string;
  name: string;
  familyId: MonsterFamilyId;
  familyName: string;
  stage: EvolutionStage;
  rarity: MonsterRarity;
  archetype: BodyArchetype;
  accessory: AccessoryType;
  palette: MonsterPalette;
  description: string;
  baseSpeedBonus: number; // multiplier offset, e.g., 0.05 = +5%
  growthBonus: number;
  magnetBonus: number;
  unlockCostCoins: number;
  unlockRequirementText: string;
  evolvesFrom?: string;
  evolvesTo?: string;
  isStarter?: boolean;
  isSpecial?: boolean;
}

export type WorldId =
  | 'candy_garden'
  | 'chocolate_valley'
  | 'jelly_forest'
  | 'sweet_ocean'
  | 'rainbow_kingdom';

export type TreatKind =
  | 'berry'
  | 'macaron'
  | 'lollipop'
  | 'truffle'
  | 'wafer'
  | 'marshmallow'
  | 'gummy_bear'
  | 'jelly_drop'
  | 'soda_pearl'
  | 'citrus_slice'
  | 'star_tart'
  | 'rainbow_gem';

export type HazardKind = 'sour_spike' | 'chili_drop' | 'sticky_blob' | 'whirl_bubble' | 'zap_prism';

export interface WorldDefinition {
  id: WorldId;
  order: number;
  name: string;
  tagline: string;
  imagePath: string;
  arenaBg: string;
  arenaGrid: string;
  arenaBorder: string;
  accentColor: string;
  unlockStarsRequired: number;
  treatKinds: TreatKind[];
  hazardKind: HazardKind;
  rivalFamily: MonsterFamilyId;
  musicMood: 'garden' | 'valley' | 'forest' | 'ocean' | 'kingdom';
}

export interface ObstacleLayout {
  xRatio: number; // 0..1 across arena width
  yRatio: number; // 0..1 across arena height
  radius: number;
  kind: 'bumper' | 'hazard';
}

export interface LevelDefinition {
  id: string;
  worldId: WorldId;
  levelNumber: number; // 1..20 overall
  stageIndex: number; // 1..4 inside world
  title: string;
  arenaWidth: number;
  arenaHeight: number;
  durationSec: number;
  targetScore: number;
  targetStage: EvolutionStage;
  starThresholds: [number, number, number];
  treatCount: number;
  rivalCount: number;
  rivalMinRatio: number;
  rivalMaxRatio: number;
  rivalSpeed: number;
  hazardCount: number;
  powerUpIntervalSec: number;
  coinRewardBase: number;
  xpRewardBase: number;
  obstacles: ObstacleLayout[];
}

export interface LevelProgress {
  completed: boolean;
  stars: number;
  bestScore: number;
  plays: number;
}

export interface DailyMissionDef {
  id: string;
  title: string;
  description: string;
  metric: 'sweets_eaten' | 'levels_won' | 'evolutions' | 'combo_peak' | 'score_earned' | 'powerups';
  target: number;
  rewardCoins: number;
  rewardXp: number;
}

export interface ActiveDailyMission extends DailyMissionDef {
  progress: number;
  claimed: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  metric:
    | 'total_sweets'
    | 'total_evolutions'
    | 'levels_won'
    | 'monsters_unlocked'
    | 'high_score'
    | 'total_stars'
    | 'max_combo';
  target: number;
}

export interface RewardHistoryEntry {
  id: string;
  label: string;
  coins: number;
  xp: number;
  source: 'level' | 'daily' | 'mission' | 'achievement' | 'bonus';
  timestamp: string;
}

export type ControlMode = 'drag' | 'joystick';
export type ConsentStatus = 'unknown' | 'accepted' | 'essential_only';

export interface GameSettings {
  soundEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  controlMode: ControlMode;
  reducedMotion: boolean;
  consentStatus: ConsentStatus;
  language?: 'en' | 'vn';
}

export interface PlayerStats {
  totalSweetsEaten: number;
  totalEvolutions: number;
  levelsWon: number;
  levelsPlayed: number;
  totalPowerUps: number;
  bestCombo: number;
  totalCoinsEarned: number;
}

export interface PlayerSave {
  version: number;
  coins: number;
  xp: number;
  playerLevel: number;
  highScore: number;
  activeMonsterId: string;
  unlockedMonsterIds: string[];
  discoveredMonsterIds: string[];
  levels: Record<string, LevelProgress>;
  stats: PlayerStats;
  dailyLoginStreak: number;
  lastDailyClaimDate: string | null;
  missionDate: string;
  dailyMissions: ActiveDailyMission[];
  claimedAchievementIds: string[];
  rewardHistory: RewardHistoryEntry[];
  settings: GameSettings;
}

export interface HudSnapshot {
  score: number;
  coinsCollected: number;
  sweetsEaten: number;
  stage: EvolutionStage;
  stageProgress: number; // 0..1
  timeLeftSec: number;
  lives: number;
  maxLives: number;
  combo: number;
  activePowerUp: 'magnet' | 'speed' | 'shield' | 'double' | null;
  powerUpTimeLeft: number;
  monsterName: string;
  targetScore: number;
  paused: boolean;
  sizeRatio: number;
}

export interface LevelResultPayload {
  levelId: string;
  won: boolean;
  reason: 'completed' | 'time_up' | 'out_of_lives';
  score: number;
  coinsCollected: number;
  sweetsEaten: number;
  maxCombo: number;
  evolutionsTriggered: number;
  finalStage: EvolutionStage;
  powerUpsCollected: number;
  discoveredMonsterIds: string[];
}

export interface FinalizedLevelOutcome {
  result: LevelResultPayload;
  starsEarned: number;
  isNewBest: boolean;
  baseCoins: number;
  bonusCoins: number;
  totalCoinsAwarded: number;
  xpAwarded: number;
  leveledUp: boolean;
  newPlayerLevel: number;
  newlyDiscoveredMonsters: string[];
  newlyUnlockedAchievements: string[];
}

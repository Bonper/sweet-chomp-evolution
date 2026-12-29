import type {AchievementDef, DailyMissionDef} from '../types/game';

export interface DailyLoginReward {
  day: number;
  coins: number;
  xp: number;
  label: string;
}

export const DAILY_LOGIN_REWARDS: DailyLoginReward[] = [
  {day: 1, coins: 60, xp: 80, label: 'Welcome Treat'},
  {day: 2, coins: 90, xp: 110, label: 'Berry Pouch'},
  {day: 3, coins: 120, xp: 140, label: 'Sugar Jar'},
  {day: 4, coins: 160, xp: 180, label: 'Caramel Chest'},
  {day: 5, coins: 210, xp: 220, label: 'Jelly Crate'},
  {day: 6, coins: 260, xp: 260, label: 'Star Satchel'},
  {day: 7, coins: 400, xp: 400, label: 'Rainbow Vault'},
];

export const DAILY_MISSION_POOL: DailyMissionDef[] = [
  {
    id: 'dm_eat_40',
    title: 'Sweet Snacker',
    description: 'Eat 40 sweets in any level',
    metric: 'sweets_eaten',
    target: 40,
    rewardCoins: 80,
    rewardXp: 100,
  },
  {
    id: 'dm_win_2',
    title: 'Double Victory',
    description: 'Complete 2 levels today',
    metric: 'levels_won',
    target: 2,
    rewardCoins: 110,
    rewardXp: 140,
  },
  {
    id: 'dm_evolve_3',
    title: 'Growth Spurt',
    description: 'Trigger 3 evolutions during play',
    metric: 'evolutions',
    target: 3,
    rewardCoins: 95,
    rewardXp: 120,
  },
  {
    id: 'dm_combo_6',
    title: 'Combo Chomp',
    description: 'Reach a 6x chomp combo',
    metric: 'combo_peak',
    target: 6,
    rewardCoins: 100,
    rewardXp: 110,
  },
  {
    id: 'dm_score_1200',
    title: 'High Roller',
    description: 'Earn 1,200 total score points today',
    metric: 'score_earned',
    target: 1200,
    rewardCoins: 125,
    rewardXp: 150,
  },
  {
    id: 'dm_powerups_3',
    title: 'Bonus Collector',
    description: 'Pick up 3 special bonuses',
    metric: 'powerups',
    target: 3,
    rewardCoins: 90,
    rewardXp: 100,
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_bite',
    title: 'First Feast',
    description: 'Eat 25 sweets across your adventures',
    metric: 'total_sweets',
    target: 25,
    rewardCoins: 60,
    rewardXp: 90,
  },
  {
    id: 'ach_sugar_rush',
    title: 'Sweet Tooth',
    description: 'Eat 250 sweets across all worlds',
    metric: 'total_sweets',
    target: 250,
    rewardCoins: 180,
    rewardXp: 240,
  },
  {
    id: 'ach_first_evo',
    title: 'First Evolution',
    description: 'Evolve a monster during gameplay',
    metric: 'total_evolutions',
    target: 1,
    rewardCoins: 75,
    rewardXp: 100,
  },
  {
    id: 'ach_evo_master',
    title: 'Evolution Master',
    description: 'Trigger 15 evolutions across runs',
    metric: 'total_evolutions',
    target: 15,
    rewardCoins: 240,
    rewardXp: 300,
  },
  {
    id: 'ach_explorer',
    title: 'World Explorer',
    description: 'Complete 5 different levels',
    metric: 'levels_won',
    target: 5,
    rewardCoins: 160,
    rewardXp: 220,
  },
  {
    id: 'ach_champion',
    title: 'Kingdom Champion',
    description: 'Complete all 20 levels',
    metric: 'levels_won',
    target: 20,
    rewardCoins: 600,
    rewardXp: 800,
  },
  {
    id: 'ach_collector',
    title: 'Monster Friend',
    description: 'Unlock 5 monsters in your collection',
    metric: 'monsters_unlocked',
    target: 5,
    rewardCoins: 220,
    rewardXp: 260,
  },
  {
    id: 'ach_star_hunter',
    title: 'Star Hunter',
    description: 'Collect 24 total level stars',
    metric: 'total_stars',
    target: 24,
    rewardCoins: 300,
    rewardXp: 360,
  },
  {
    id: 'ach_combo_pro',
    title: 'Chomp Rhythm',
    description: 'Reach a 10x combo streak',
    metric: 'max_combo',
    target: 10,
    rewardCoins: 170,
    rewardXp: 200,
  },
  {
    id: 'ach_score_star',
    title: 'Arcade Ace',
    description: 'Score 2,500 points in a single level',
    metric: 'high_score',
    target: 2500,
    rewardCoins: 260,
    rewardXp: 320,
  },
];

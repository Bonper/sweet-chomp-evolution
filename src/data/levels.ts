import type {EvolutionStage, LevelDefinition, ObstacleLayout, WorldId} from '../types/game';

interface LevelSeed {
  worldId: WorldId;
  stageIndex: number;
  title: string;
  durationSec: number;
  targetScore: number;
  targetStage: EvolutionStage;
  treatCount: number;
  rivalCount: number;
  hazardCount: number;
  obstacles: ObstacleLayout[];
}

const SEEDS: LevelSeed[] = [
  // World 1: Candy Garden
  {
    worldId: 'candy_garden',
    stageIndex: 1,
    title: 'Berry Meadow',
    durationSec: 75,
    targetScore: 420,
    targetStage: 2,
    treatCount: 42,
    rivalCount: 4,
    hazardCount: 2,
    obstacles: [
      {xRatio: 0.25, yRatio: 0.3, radius: 34, kind: 'bumper'},
      {xRatio: 0.75, yRatio: 0.7, radius: 34, kind: 'bumper'},
    ],
  },
  {
    worldId: 'candy_garden',
    stageIndex: 2,
    title: 'Peppermint Path',
    durationSec: 80,
    targetScore: 680,
    targetStage: 2,
    treatCount: 46,
    rivalCount: 5,
    hazardCount: 3,
    obstacles: [
      {xRatio: 0.3, yRatio: 0.5, radius: 36, kind: 'bumper'},
      {xRatio: 0.7, yRatio: 0.5, radius: 36, kind: 'bumper'},
    ],
  },
  {
    worldId: 'candy_garden',
    stageIndex: 3,
    title: 'Frosting Brook',
    durationSec: 85,
    targetScore: 950,
    targetStage: 3,
    treatCount: 50,
    rivalCount: 6,
    hazardCount: 4,
    obstacles: [
      {xRatio: 0.5, yRatio: 0.28, radius: 34, kind: 'bumper'},
      {xRatio: 0.28, yRatio: 0.72, radius: 34, kind: 'bumper'},
      {xRatio: 0.72, yRatio: 0.72, radius: 34, kind: 'bumper'},
    ],
  },
  {
    worldId: 'candy_garden',
    stageIndex: 4,
    title: 'Garden Feast',
    durationSec: 95,
    targetScore: 1250,
    targetStage: 3,
    treatCount: 54,
    rivalCount: 7,
    hazardCount: 5,
    obstacles: [
      {xRatio: 0.3, yRatio: 0.3, radius: 36, kind: 'bumper'},
      {xRatio: 0.7, yRatio: 0.3, radius: 36, kind: 'bumper'},
      {xRatio: 0.3, yRatio: 0.7, radius: 36, kind: 'bumper'},
      {xRatio: 0.7, yRatio: 0.7, radius: 36, kind: 'bumper'},
    ],
  },

  // World 2: Chocolate Valley
  {
    worldId: 'chocolate_valley',
    stageIndex: 1,
    title: 'Cocoa Crossing',
    durationSec: 85,
    targetScore: 1100,
    targetStage: 2,
    treatCount: 48,
    rivalCount: 6,
    hazardCount: 4,
    obstacles: [
      {xRatio: 0.5, yRatio: 0.5, radius: 42, kind: 'bumper'},
      {xRatio: 0.22, yRatio: 0.26, radius: 28, kind: 'hazard'},
      {xRatio: 0.78, yRatio: 0.74, radius: 28, kind: 'hazard'},
    ],
  },
  {
    worldId: 'chocolate_valley',
    stageIndex: 2,
    title: 'Caramel Rapids',
    durationSec: 90,
    targetScore: 1380,
    targetStage: 3,
    treatCount: 52,
    rivalCount: 7,
    hazardCount: 5,
    obstacles: [
      {xRatio: 0.32, yRatio: 0.35, radius: 38, kind: 'bumper'},
      {xRatio: 0.68, yRatio: 0.65, radius: 38, kind: 'bumper'},
      {xRatio: 0.68, yRatio: 0.25, radius: 28, kind: 'hazard'},
    ],
  },
  {
    worldId: 'chocolate_valley',
    stageIndex: 3,
    title: 'Wafer Bridges',
    durationSec: 95,
    targetScore: 1620,
    targetStage: 3,
    treatCount: 56,
    rivalCount: 8,
    hazardCount: 5,
    obstacles: [
      {xRatio: 0.25, yRatio: 0.5, radius: 38, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.25, radius: 34, kind: 'bumper'},
      {xRatio: 0.75, yRatio: 0.5, radius: 38, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.75, radius: 34, kind: 'bumper'},
    ],
  },
  {
    worldId: 'chocolate_valley',
    stageIndex: 4,
    title: 'Truffle Summit',
    durationSec: 100,
    targetScore: 1900,
    targetStage: 3,
    treatCount: 58,
    rivalCount: 9,
    hazardCount: 6,
    obstacles: [
      {xRatio: 0.5, yRatio: 0.5, radius: 44, kind: 'bumper'},
      {xRatio: 0.22, yRatio: 0.22, radius: 30, kind: 'hazard'},
      {xRatio: 0.78, yRatio: 0.22, radius: 30, kind: 'hazard'},
      {xRatio: 0.22, yRatio: 0.78, radius: 30, kind: 'hazard'},
      {xRatio: 0.78, yRatio: 0.78, radius: 30, kind: 'hazard'},
    ],
  },

  // World 3: Jelly Forest
  {
    worldId: 'jelly_forest',
    stageIndex: 1,
    title: 'Gummy Glade',
    durationSec: 90,
    targetScore: 1500,
    targetStage: 3,
    treatCount: 54,
    rivalCount: 7,
    hazardCount: 5,
    obstacles: [
      {xRatio: 0.35, yRatio: 0.3, radius: 36, kind: 'bumper'},
      {xRatio: 0.65, yRatio: 0.3, radius: 36, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.72, radius: 40, kind: 'bumper'},
    ],
  },
  {
    worldId: 'jelly_forest',
    stageIndex: 2,
    title: 'Bounce Thicket',
    durationSec: 95,
    targetScore: 1800,
    targetStage: 3,
    treatCount: 58,
    rivalCount: 8,
    hazardCount: 6,
    obstacles: [
      {xRatio: 0.24, yRatio: 0.5, radius: 40, kind: 'bumper'},
      {xRatio: 0.76, yRatio: 0.5, radius: 40, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.24, radius: 30, kind: 'hazard'},
      {xRatio: 0.5, yRatio: 0.76, radius: 30, kind: 'hazard'},
    ],
  },
  {
    worldId: 'jelly_forest',
    stageIndex: 3,
    title: 'Dewdrop Canopy',
    durationSec: 100,
    targetScore: 2100,
    targetStage: 3,
    treatCount: 62,
    rivalCount: 9,
    hazardCount: 7,
    obstacles: [
      {xRatio: 0.28, yRatio: 0.28, radius: 34, kind: 'bumper'},
      {xRatio: 0.72, yRatio: 0.28, radius: 34, kind: 'bumper'},
      {xRatio: 0.28, yRatio: 0.72, radius: 34, kind: 'bumper'},
      {xRatio: 0.72, yRatio: 0.72, radius: 34, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.5, radius: 30, kind: 'hazard'},
    ],
  },
  {
    worldId: 'jelly_forest',
    stageIndex: 4,
    title: 'Berry Hollow',
    durationSec: 105,
    targetScore: 2450,
    targetStage: 3,
    treatCount: 64,
    rivalCount: 10,
    hazardCount: 7,
    obstacles: [
      {xRatio: 0.5, yRatio: 0.22, radius: 36, kind: 'bumper'},
      {xRatio: 0.22, yRatio: 0.5, radius: 36, kind: 'bumper'},
      {xRatio: 0.78, yRatio: 0.5, radius: 36, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.78, radius: 36, kind: 'bumper'},
    ],
  },

  // World 4: Sweet Ocean
  {
    worldId: 'sweet_ocean',
    stageIndex: 1,
    title: 'Fizz Lagoon',
    durationSec: 95,
    targetScore: 2050,
    targetStage: 3,
    treatCount: 58,
    rivalCount: 8,
    hazardCount: 6,
    obstacles: [
      {xRatio: 0.3, yRatio: 0.4, radius: 36, kind: 'bumper'},
      {xRatio: 0.7, yRatio: 0.6, radius: 36, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.24, radius: 30, kind: 'hazard'},
      {xRatio: 0.5, yRatio: 0.76, radius: 30, kind: 'hazard'},
    ],
  },
  {
    worldId: 'sweet_ocean',
    stageIndex: 2,
    title: 'Citrus Cove',
    durationSec: 100,
    targetScore: 2400,
    targetStage: 3,
    treatCount: 62,
    rivalCount: 9,
    hazardCount: 7,
    obstacles: [
      {xRatio: 0.5, yRatio: 0.5, radius: 44, kind: 'bumper'},
      {xRatio: 0.2, yRatio: 0.3, radius: 28, kind: 'hazard'},
      {xRatio: 0.8, yRatio: 0.3, radius: 28, kind: 'hazard'},
      {xRatio: 0.5, yRatio: 0.8, radius: 28, kind: 'hazard'},
    ],
  },
  {
    worldId: 'sweet_ocean',
    stageIndex: 3,
    title: 'Coral Sugar Reef',
    durationSec: 105,
    targetScore: 2750,
    targetStage: 3,
    treatCount: 64,
    rivalCount: 10,
    hazardCount: 8,
    obstacles: [
      {xRatio: 0.26, yRatio: 0.26, radius: 34, kind: 'bumper'},
      {xRatio: 0.74, yRatio: 0.26, radius: 34, kind: 'bumper'},
      {xRatio: 0.26, yRatio: 0.74, radius: 34, kind: 'bumper'},
      {xRatio: 0.74, yRatio: 0.74, radius: 34, kind: 'bumper'},
    ],
  },
  {
    worldId: 'sweet_ocean',
    stageIndex: 4,
    title: 'Soda Cyclone',
    durationSec: 110,
    targetScore: 3150,
    targetStage: 3,
    treatCount: 68,
    rivalCount: 11,
    hazardCount: 8,
    obstacles: [
      {xRatio: 0.5, yRatio: 0.5, radius: 36, kind: 'hazard'},
      {xRatio: 0.25, yRatio: 0.5, radius: 38, kind: 'bumper'},
      {xRatio: 0.75, yRatio: 0.5, radius: 38, kind: 'bumper'},
    ],
  },

  // World 5: Rainbow Kingdom
  {
    worldId: 'rainbow_kingdom',
    stageIndex: 1,
    title: 'Macaron Terrace',
    durationSec: 100,
    targetScore: 2800,
    targetStage: 3,
    treatCount: 64,
    rivalCount: 10,
    hazardCount: 7,
    obstacles: [
      {xRatio: 0.3, yRatio: 0.32, radius: 36, kind: 'bumper'},
      {xRatio: 0.7, yRatio: 0.32, radius: 36, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.72, radius: 38, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.48, radius: 28, kind: 'hazard'},
    ],
  },
  {
    worldId: 'rainbow_kingdom',
    stageIndex: 2,
    title: 'Starlight Arch',
    durationSec: 105,
    targetScore: 3250,
    targetStage: 3,
    treatCount: 68,
    rivalCount: 11,
    hazardCount: 8,
    obstacles: [
      {xRatio: 0.24, yRatio: 0.5, radius: 38, kind: 'bumper'},
      {xRatio: 0.76, yRatio: 0.5, radius: 38, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.22, radius: 30, kind: 'hazard'},
      {xRatio: 0.5, yRatio: 0.78, radius: 30, kind: 'hazard'},
    ],
  },
  {
    worldId: 'rainbow_kingdom',
    stageIndex: 3,
    title: 'Cloud Spire',
    durationSec: 110,
    targetScore: 3700,
    targetStage: 3,
    treatCount: 70,
    rivalCount: 12,
    hazardCount: 9,
    obstacles: [
      {xRatio: 0.26, yRatio: 0.26, radius: 34, kind: 'bumper'},
      {xRatio: 0.74, yRatio: 0.26, radius: 34, kind: 'bumper'},
      {xRatio: 0.26, yRatio: 0.74, radius: 34, kind: 'bumper'},
      {xRatio: 0.74, yRatio: 0.74, radius: 34, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.5, radius: 34, kind: 'hazard'},
    ],
  },
  {
    worldId: 'rainbow_kingdom',
    stageIndex: 4,
    title: 'Royal Jubilee',
    durationSec: 120,
    targetScore: 4200,
    targetStage: 3,
    treatCount: 74,
    rivalCount: 13,
    hazardCount: 10,
    obstacles: [
      {xRatio: 0.5, yRatio: 0.2, radius: 36, kind: 'bumper'},
      {xRatio: 0.2, yRatio: 0.5, radius: 36, kind: 'bumper'},
      {xRatio: 0.8, yRatio: 0.5, radius: 36, kind: 'bumper'},
      {xRatio: 0.5, yRatio: 0.8, radius: 36, kind: 'bumper'},
      {xRatio: 0.36, yRatio: 0.36, radius: 26, kind: 'hazard'},
      {xRatio: 0.64, yRatio: 0.64, radius: 26, kind: 'hazard'},
    ],
  },
];

export const LEVELS: LevelDefinition[] = SEEDS.map((seed, idx) => {
  const levelNumber = idx + 1;
  const worldTier = Math.floor(idx / 4);
  const arenaWidth = 1500 + worldTier * 150;
  const arenaHeight = 1100 + worldTier * 120;
  const star1 = seed.targetScore;
  const star2 = Math.round(seed.targetScore * 1.32);
  const star3 = Math.round(seed.targetScore * 1.65);

  return {
    id: `level_${levelNumber}`,
    worldId: seed.worldId,
    levelNumber,
    stageIndex: seed.stageIndex,
    title: seed.title,
    arenaWidth,
    arenaHeight,
    durationSec: seed.durationSec,
    targetScore: seed.targetScore,
    targetStage: seed.targetStage,
    starThresholds: [star1, star2, star3],
    treatCount: seed.treatCount,
    rivalCount: seed.rivalCount,
    rivalMinRatio: 0.62,
    rivalMaxRatio: 1.4 + worldTier * 0.14,
    rivalSpeed: 90 + worldTier * 16 + seed.stageIndex * 6,
    hazardCount: seed.hazardCount,
    powerUpIntervalSec: Math.max(9, 13 - worldTier * 0.6),
    coinRewardBase: 45 + levelNumber * 12,
    xpRewardBase: 85 + levelNumber * 18,
    obstacles: seed.obstacles,
  };
});

export function getLevelById(id: string): LevelDefinition {
  return LEVELS.find((lvl) => lvl.id === id) ?? LEVELS[0];
}

export function getLevelsForWorld(worldId: WorldId): LevelDefinition[] {
  return LEVELS.filter((lvl) => lvl.worldId === worldId);
}

import type {WorldDefinition, WorldId} from '../types/game';

export const HERO_BANNER_IMAGE = '/src/assets/images/evobites_hero_banner_1798587801709.jpg';

export const WORLDS: WorldDefinition[] = [
  {
    id: 'candy_garden',
    order: 1,
    name: 'Candy Garden',
    tagline: 'Sunlit frosting meadows & peppermint paths',
    imagePath: '/src/assets/images/world_candy_garden_1798545950841.jpg',
    arenaBg: '#E8F8EE',
    arenaGrid: '#D1EEDB',
    arenaBorder: '#74C69D',
    accentColor: '#10B981',
    unlockStarsRequired: 0,
    treatKinds: ['berry', 'macaron', 'lollipop'],
    hazardKind: 'sour_spike',
    rivalFamily: 'mochi',
    musicMood: 'garden',
  },
  {
    id: 'chocolate_valley',
    order: 2,
    name: 'Chocolate Valley',
    tagline: 'Caramel rivers & toasted wafer bridges',
    imagePath: '/src/assets/images/world_chocolate_valley_1798545951140.jpg',
    arenaBg: '#F3E7DA',
    arenaGrid: '#E4D0BC',
    arenaBorder: '#B07D56',
    accentColor: '#C26D3A',
    unlockStarsRequired: 4,
    treatKinds: ['truffle', 'wafer', 'marshmallow'],
    hazardKind: 'chili_drop',
    rivalFamily: 'cocoa',
    musicMood: 'valley',
  },
  {
    id: 'jelly_forest',
    order: 3,
    name: 'Jelly Forest',
    tagline: 'Bouncy berry mushrooms & dewy vines',
    imagePath: '/src/assets/images/world_jelly_forest_1798545951779.jpg',
    arenaBg: '#F1E9FC',
    arenaGrid: '#E1D2F8',
    arenaBorder: '#9D7CEB',
    accentColor: '#7C5CE0',
    unlockStarsRequired: 10,
    treatKinds: ['gummy_bear', 'jelly_drop', 'berry'],
    hazardKind: 'sticky_blob',
    rivalFamily: 'gummy',
    musicMood: 'forest',
  },
  {
    id: 'sweet_ocean',
    order: 4,
    name: 'Sweet Ocean',
    tagline: 'Fizzy turquoise lagoons & citrus floats',
    imagePath: '/src/assets/images/world_sweet_ocean_1798545951484.jpg',
    arenaBg: '#E3F6FC',
    arenaGrid: '#C5EAF7',
    arenaBorder: '#38BDF8',
    accentColor: '#0284C7',
    unlockStarsRequired: 16,
    treatKinds: ['soda_pearl', 'citrus_slice', 'jelly_drop'],
    hazardKind: 'whirl_bubble',
    rivalFamily: 'fizz',
    musicMood: 'ocean',
  },
  {
    id: 'rainbow_kingdom',
    order: 5,
    name: 'Rainbow Kingdom',
    tagline: 'Cloud-top macaron spires & golden stars',
    imagePath: '/src/assets/images/world_rainbow_kingdom_1798545953027.jpg',
    arenaBg: '#FFF4E6',
    arenaGrid: '#FDE4C8',
    arenaBorder: '#FF7096',
    accentColor: '#FF4F7B',
    unlockStarsRequired: 24,
    treatKinds: ['star_tart', 'rainbow_gem', 'macaron'],
    hazardKind: 'zap_prism',
    rivalFamily: 'prism',
    musicMood: 'kingdom',
  },
];

export const WORLD_MAP: Record<WorldId, WorldDefinition> = Object.fromEntries(
  WORLDS.map((w) => [w.id, w]),
) as Record<WorldId, WorldDefinition>;

export function getWorldById(id: WorldId): WorldDefinition {
  return WORLD_MAP[id];
}

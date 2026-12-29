import Phaser from 'phaser';
import {ArenaScene, type ArenaLaunchConfig} from './ArenaScene';

export interface ActiveGameHandle {
  game: Phaser.Game;
  getScene: () => ArenaScene | null;
  destroy: () => void;
}

export function createSweetChompGame(
  parent: HTMLElement,
  config: ArenaLaunchConfig,
): ActiveGameHandle {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || window.innerWidth,
    height: parent.clientHeight || window.innerHeight,
    backgroundColor: '#E8F8EE',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: 'default',
    },
    scene: [],
  });

  game.scene.add('ArenaScene', ArenaScene, true, config);

  return {
    game,
    getScene: () => {
      const s = game.scene.getScene('ArenaScene');
      return s ? (s as ArenaScene) : null;
    },
    destroy: () => {
      try {
        const s = game.scene.getScene('ArenaScene') as ArenaScene | undefined;
        s?.shutdown();
      } catch {
        // ignore cleanup edge cases
      }
      game.destroy(true);
    },
  };
}

import Phaser from 'phaser';
import {getFamilyLine, getMonsterById} from '../data/monsters';
import {getWorldById} from '../data/worlds';
import {audioService} from '../services/audioService';
import type {
  ControlMode,
  EvolutionStage,
  HudSnapshot,
  LevelDefinition,
  LevelResultPayload,
  MonsterDefinition,
  TreatKind,
  WorldDefinition,
} from '../types/game';
import {drawMonsterOnGraphics} from './monsterRenderer';
import {drawBumper, drawHazard, drawPowerUp, drawTreat, type PowerUpKind} from './treatRenderer';

export interface ArenaSceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onEvolution: (monster: MonsterDefinition) => void;
  onLevelComplete: (payload: LevelResultPayload) => void;
}

export interface ArenaLaunchConfig {
  level: LevelDefinition;
  monster: MonsterDefinition;
  controlMode: ControlMode;
  reducedMotion: boolean;
  callbacks: ArenaSceneCallbacks;
}

interface TreatEntity {
  g: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  r: number;
  value: number;
  xpValue: number;
  coinValue: number;
  kind: TreatKind;
  phase: number;
}

interface RivalEntity {
  g: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  monster: MonsterDefinition;
  phase: number;
  dirTimer: number;
}

interface ObstacleEntity {
  g: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  r: number;
  kind: 'bumper' | 'hazard';
  vx: number;
  vy: number;
  phase: number;
}

interface PowerUpEntity {
  g: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  r: number;
  kind: PowerUpKind;
  life: number;
}

interface FloatingText {
  t: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface ParticleDot {
  g: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

export class ArenaScene extends Phaser.Scene {
  private cfg!: ArenaLaunchConfig;
  private world!: WorldDefinition;
  private level!: LevelDefinition;
  private familyLine: MonsterDefinition[] = [];
  private currentMonster!: MonsterDefinition;

  private playerG!: Phaser.GameObjects.Graphics;
  private playerX = 0;
  private playerY = 0;
  private playerVx = 0;
  private playerVy = 0;
  private playerRadius = 24;
  private baseRadius = 24;
  private lookX = 0;
  private lookY = 0;
  private mouthOpen = 0.22;
  private invulnTimer = 0;
  private blinkTimer = 0;

  private stage: EvolutionStage = 1;
  private score = 0;
  private stageXp = 0;
  private coinsCollected = 0;
  private sweetsEaten = 0;
  private lives = 3;
  private readonly maxLives = 3;
  private combo = 0;
  private comboTimer = 0;
  private maxCombo = 0;
  private evolutionsTriggered = 0;
  private powerUpsCollected = 0;
  private discoveredThisRun: Set<string> = new Set();

  private activePowerUp: PowerUpKind | null = null;
  private powerUpTimeLeft = 0;
  private powerUpSpawnTimer = 5;

  private timeLeftSec = 75;
  private elapsedSec = 0;
  private isPaused = false;
  private isEnded = false;
  private hudEmitAccum = 0;

  private treats: TreatEntity[] = [];
  private rivals: RivalEntity[] = [];
  private obstacles: ObstacleEntity[] = [];
  private powerUps: PowerUpEntity[] = [];
  private floatingTexts: FloatingText[] = [];
  private particles: ParticleDot[] = [];

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private pointerActive = false;
  private pointerWorldX = 0;
  private pointerWorldY = 0;

  // Virtual joystick state (when controlMode === 'joystick')
  private joyBaseG!: Phaser.GameObjects.Graphics;
  private joyKnobG!: Phaser.GameObjects.Graphics;
  private joyOriginX = 0;
  private joyOriginY = 0;
  private joyVecX = 0;
  private joyVecY = 0;
  private joyPointerId: number | null = null;

  constructor() {
    super('ArenaScene');
  }

  public init(data: ArenaLaunchConfig): void {
    this.cfg = data;
    this.level = data.level;
    this.world = getWorldById(data.level.worldId);
    this.familyLine = getFamilyLine(data.monster.familyId);
    this.currentMonster = data.monster;
    this.stage = data.monster.stage;
    this.discoveredThisRun = new Set([data.monster.id]);
    this.timeLeftSec = data.level.durationSec;
    this.elapsedSec = 0;
    this.score = 0;
    this.stageXp = 0;
    this.coinsCollected = 0;
    this.sweetsEaten = 0;
    this.lives = this.maxLives;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.evolutionsTriggered = 0;
    this.powerUpsCollected = 0;
    this.activePowerUp = null;
    this.powerUpTimeLeft = 0;
    this.powerUpSpawnTimer = 4.5;
    this.isPaused = false;
    this.isEnded = false;
    this.invulnTimer = 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.treats = [];
    this.rivals = [];
    this.obstacles = [];
    this.powerUps = [];
    this.floatingTexts = [];
    this.particles = [];
    this.baseRadius = 22 + (this.stage - 1) * 5;
    this.playerRadius = this.baseRadius;
  }

  public create(): void {
    const {arenaWidth, arenaHeight} = this.level;
    this.cameras.main.setBackgroundColor(this.world.arenaBg);
    this.cameras.main.setBounds(0, 0, arenaWidth, arenaHeight);

    this.drawArenaBackground();

    // Start player safely near arena center
    this.playerX = arenaWidth / 2;
    this.playerY = arenaHeight / 2;

    this.spawnObstacles();
    this.spawnInitialTreats();
    this.spawnInitialRivals();

    this.playerG = this.add.graphics();
    this.playerG.setDepth(20);
    this.redrawPlayer();

    this.cameras.main.startFollow(this.playerG, true, 0.12, 0.12);
    this.updateCameraZoom();

    // Virtual joystick overlay (screen-fixed)
    this.joyBaseG = this.add.graphics().setScrollFactor(0).setDepth(100);
    this.joyKnobG = this.add.graphics().setScrollFactor(0).setDepth(101);

    // Input wiring
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys('W,A,S,D') as Record<
        string,
        Phaser.Input.Keyboard.Key
      >;
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      audioService.unlock();
      if (this.isPaused || this.isEnded) return;
      if (this.cfg.controlMode === 'joystick') {
        this.joyPointerId = pointer.id;
        this.joyOriginX = pointer.x;
        this.joyOriginY = pointer.y;
        this.joyVecX = 0;
        this.joyVecY = 0;
        this.drawJoystick(pointer.x, pointer.y);
      } else {
        this.pointerActive = true;
        this.pointerWorldX = pointer.worldX;
        this.pointerWorldY = pointer.worldY;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isPaused || this.isEnded) return;
      if (this.cfg.controlMode === 'joystick') {
        if (this.joyPointerId === pointer.id) {
          const dx = pointer.x - this.joyOriginX;
          const dy = pointer.y - this.joyOriginY;
          const maxDist = 56;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.01) {
            const clamped = Math.min(dist, maxDist);
            this.joyVecX = (dx / dist) * (clamped / maxDist);
            this.joyVecY = (dy / dist) * (clamped / maxDist);
            this.drawJoystick(
              this.joyOriginX + (dx / dist) * clamped,
              this.joyOriginY + (dy / dist) * clamped,
            );
          }
        }
      } else if (pointer.isDown) {
        this.pointerActive = true;
        this.pointerWorldX = pointer.worldX;
        this.pointerWorldY = pointer.worldY;
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.cfg.controlMode === 'joystick' && this.joyPointerId === pointer.id) {
        this.joyPointerId = null;
        this.joyVecX = 0;
        this.joyVecY = 0;
        this.joyBaseG.clear();
        this.joyKnobG.clear();
      } else {
        this.pointerActive = false;
      }
    });

    audioService.startMusic(this.world.musicMood);
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.emitHud();
  }

  public grantContinue(): void {
    if (!this.isEnded) return;
    this.isEnded = false;
    this.isPaused = false;
    this.lives = Math.max(2, this.lives);
    this.timeLeftSec = Math.max(this.timeLeftSec, 25);
    this.invulnTimer = 2.5;
    this.emitHud();
  }

  public setControlMode(mode: ControlMode): void {
    this.cfg.controlMode = mode;
    this.pointerActive = false;
    this.joyPointerId = null;
    this.joyVecX = 0;
    this.joyVecY = 0;
    this.joyBaseG?.clear();
    this.joyKnobG?.clear();
  }

  private drawJoystick(knobX: number, knobY: number): void {
    this.joyBaseG.clear();
    this.joyKnobG.clear();
    this.joyBaseG.fillStyle(0x2a1f3d, 0.14);
    this.joyBaseG.lineStyle(2.5, 0xffffff, 0.72);
    this.joyBaseG.fillCircle(this.joyOriginX, this.joyOriginY, 56);
    this.joyBaseG.strokeCircle(this.joyOriginX, this.joyOriginY, 56);

    this.joyKnobG.fillStyle(0xff4f7b, 0.88);
    this.joyKnobG.lineStyle(3, 0xffffff, 0.95);
    this.joyKnobG.fillCircle(knobX, knobY, 24);
    this.joyKnobG.strokeCircle(knobX, knobY, 24);
  }

  private drawArenaBackground(): void {
    const {arenaWidth, arenaHeight} = this.level;
    const bg = this.add.graphics();
    bg.setDepth(0);

    // Soft pastel base
    const baseColor = Phaser.Display.Color.HexStringToColor(this.world.arenaBg).color;
    const gridColor = Phaser.Display.Color.HexStringToColor(this.world.arenaGrid).color;
    const borderColor = Phaser.Display.Color.HexStringToColor(this.world.arenaBorder).color;

    bg.fillStyle(baseColor, 1);
    bg.fillRoundedRect(0, 0, arenaWidth, arenaHeight, 44);

    // Subtle candy tile grid for motion feedback
    const cell = 100;
    bg.lineStyle(2, gridColor, 0.65);
    for (let x = cell; x < arenaWidth; x += cell) {
      bg.beginPath();
      bg.moveTo(x, 12);
      bg.lineTo(x, arenaHeight - 12);
      bg.strokePath();
    }
    for (let y = cell; y < arenaHeight; y += cell) {
      bg.beginPath();
      bg.moveTo(12, y);
      bg.lineTo(arenaWidth - 12, y);
      bg.strokePath();
    }

    // Scattered decorative sugar dots
    bg.fillStyle(0xffffff, 0.52);
    for (let i = 0; i < 60; i += 1) {
      const dx = Phaser.Math.Between(60, arenaWidth - 60);
      const dy = Phaser.Math.Between(60, arenaHeight - 60);
      const dr = Phaser.Math.Between(5, 13);
      bg.fillCircle(dx, dy, dr);
    }

    // Rounded thick sugar fence border
    bg.lineStyle(18, borderColor, 0.9);
    bg.strokeRoundedRect(9, 9, arenaWidth - 18, arenaHeight - 18, 40);
    bg.lineStyle(4, 0xffffff, 0.75);
    bg.strokeRoundedRect(18, 18, arenaWidth - 36, arenaHeight - 36, 34);
  }

  private spawnObstacles(): void {
    const {arenaWidth, arenaHeight} = this.level;
    for (const obs of this.level.obstacles) {
      const x = obs.xRatio * arenaWidth;
      const y = obs.yRatio * arenaHeight;
      const g = this.add.graphics();
      g.setPosition(x, y);
      g.setDepth(8);
      if (obs.kind === 'bumper') {
        drawBumper(g, obs.radius, this.world.accentColor);
      } else {
        drawHazard(g, this.world.hazardKind, obs.radius);
      }
      this.obstacles.push({
        g,
        x,
        y,
        r: obs.radius,
        kind: obs.kind,
        vx: 0,
        vy: 0,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Add roaming hazards according to level difficulty
    for (let i = 0; i < this.level.hazardCount; i += 1) {
      const pos = this.findSafeSpawn(260);
      const r = Phaser.Math.Between(22, 28);
      const g = this.add.graphics();
      g.setPosition(pos.x, pos.y);
      g.setDepth(12);
      drawHazard(g, this.world.hazardKind, r);
      const angle = Math.random() * Math.PI * 2;
      const speed = 42 + this.level.levelNumber * 3.5;
      this.obstacles.push({
        g,
        x: pos.x,
        y: pos.y,
        r,
        kind: 'hazard',
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnInitialTreats(): void {
    for (let i = 0; i < this.level.treatCount; i += 1) {
      this.spawnTreat();
    }
  }

  private spawnTreat(): void {
    const pos = this.findSafeSpawn(80);
    const kind = Phaser.Utils.Array.GetRandom(this.world.treatKinds);
    const tierRoll = Math.random();
    const isBig = tierRoll > 0.82;
    const isGolden = tierRoll > 0.94;
    const r = isGolden ? 20 : isBig ? 17 : 12.5;

    const g = this.add.graphics();
    g.setPosition(pos.x, pos.y);
    g.setDepth(6);
    drawTreat(g, kind, r);

    this.treats.push({
      g,
      x: pos.x,
      y: pos.y,
      r,
      kind,
      value: isGolden ? 40 : isBig ? 22 : 12,
      xpValue: isGolden ? 34 : isBig ? 20 : 12,
      coinValue: isGolden ? 6 : isBig ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
    });
  }

  private spawnInitialRivals(): void {
    for (let i = 0; i < this.level.rivalCount; i += 1) {
      this.spawnRival(i < Math.ceil(this.level.rivalCount * 0.6));
    }
  }

  private spawnRival(preferSmaller = false): void {
    const pos = this.findSafeSpawn(320);
    const rivalFamily = getFamilyLine(this.world.rivalFamily);
    const ratio = preferSmaller
      ? Phaser.Math.FloatBetween(this.level.rivalMinRatio, 0.88)
      : Phaser.Math.FloatBetween(0.75, this.level.rivalMaxRatio);
    const r = Phaser.Math.Clamp(this.playerRadius * ratio, 17, 56);
    const stageIdx = r > 38 ? 2 : r > 28 ? 1 : 0;
    const monster = rivalFamily[stageIdx] ?? getMonsterById('mochi_puff');

    const g = this.add.graphics();
    g.setPosition(pos.x, pos.y);
    g.setDepth(14);
    drawMonsterOnGraphics(g, monster, r, {isRival: true});

    const angle = Math.random() * Math.PI * 2;
    this.rivals.push({
      g,
      x: pos.x,
      y: pos.y,
      vx: Math.cos(angle) * this.level.rivalSpeed,
      vy: Math.sin(angle) * this.level.rivalSpeed,
      r,
      monster,
      phase: Math.random() * Math.PI * 2,
      dirTimer: Phaser.Math.FloatBetween(1.4, 3.2),
    });
  }

  private spawnPowerUp(): void {
    if (this.powerUps.length >= 2) return;
    const kinds: PowerUpKind[] = ['magnet', 'speed', 'shield', 'double'];
    const kind = Phaser.Utils.Array.GetRandom(kinds);
    const pos = this.findSafeSpawn(180);
    const g = this.add.graphics();
    g.setPosition(pos.x, pos.y);
    g.setDepth(11);
    drawPowerUp(g, kind, 20, 0);
    this.powerUps.push({g, x: pos.x, y: pos.y, r: 22, kind, life: 16});
  }

  private findSafeSpawn(minDistFromPlayer: number): {x: number; y: number} {
    const pad = 64;
    const {arenaWidth, arenaHeight} = this.level;
    for (let tries = 0; tries < 24; tries += 1) {
      const x = Phaser.Math.Between(pad, arenaWidth - pad);
      const y = Phaser.Math.Between(pad, arenaHeight - pad);
      if (Math.hypot(x - this.playerX, y - this.playerY) < minDistFromPlayer) continue;
      let hitBumper = false;
      for (const o of this.obstacles) {
        if (Math.hypot(x - o.x, y - o.y) < o.r + 36) {
          hitBumper = true;
          break;
        }
      }
      if (!hitBumper) return {x, y};
    }
    return {
      x: Phaser.Math.Between(pad, arenaWidth - pad),
      y: Phaser.Math.Between(pad, arenaHeight - pad),
    };
  }

  public update(_time: number, deltaMs: number): void {
    if (this.isPaused || this.isEnded) return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.elapsedSec += dt;
    this.timeLeftSec = Math.max(0, this.timeLeftSec - dt);

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.activePowerUp) {
      this.powerUpTimeLeft -= dt;
      if (this.powerUpTimeLeft <= 0) {
        this.activePowerUp = null;
        this.powerUpTimeLeft = 0;
      }
    }

    this.powerUpSpawnTimer -= dt;
    if (this.powerUpSpawnTimer <= 0) {
      this.spawnPowerUp();
      this.powerUpSpawnTimer = this.level.powerUpIntervalSec;
    }

    this.updatePlayerMovement(dt);
    this.updateTreats(dt);
    this.updatePowerUps(dt);
    this.updateObstacles(dt);
    this.updateRivals(dt);
    this.updateEffects(dt);

    // Maintain lush treat count
    if (this.treats.length < this.level.treatCount) {
      this.spawnTreat();
    }
    if (this.rivals.length < this.level.rivalCount) {
      this.spawnRival(Math.random() < 0.65);
    }

    // Check win/loss conditions
    if (this.score >= this.level.targetScore) {
      this.finishLevel(true, 'completed');
      return;
    }
    if (this.timeLeftSec <= 0) {
      this.finishLevel(false, 'time_up');
      return;
    }
    if (this.lives <= 0) {
      this.finishLevel(false, 'out_of_lives');
      return;
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updatePlayerMovement(dt: number): void {
    let dirX = 0;
    let dirY = 0;

    if (this.cursors) {
      if (this.cursors.left.isDown || this.wasd?.A?.isDown) dirX -= 1;
      if (this.cursors.right.isDown || this.wasd?.D?.isDown) dirX += 1;
      if (this.cursors.up.isDown || this.wasd?.W?.isDown) dirY -= 1;
      if (this.cursors.down.isDown || this.wasd?.S?.isDown) dirY += 1;
    }

    if (dirX === 0 && dirY === 0) {
      if (this.cfg.controlMode === 'joystick' && (Math.abs(this.joyVecX) > 0.05 || Math.abs(this.joyVecY) > 0.05)) {
        dirX = this.joyVecX;
        dirY = this.joyVecY;
      } else if (this.pointerActive) {
        const dx = this.pointerWorldX - this.playerX;
        const dy = this.pointerWorldY - this.playerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          dirX = dx / dist;
          dirY = dy / dist;
        }
      }
    } else {
      const mag = Math.hypot(dirX, dirY);
      if (mag > 1) {
        dirX /= mag;
        dirY /= mag;
      }
    }

    const speedBonus = 1 + this.currentMonster.baseSpeedBonus;
    const powerSpeed = this.activePowerUp === 'speed' ? 1.4 : 1;
    const maxSpeed = (290 - (this.playerRadius - 22) * 1.4) * speedBonus * powerSpeed;

    const targetVx = dirX * maxSpeed;
    const targetVy = dirY * maxSpeed;
    const accel = 11 * dt;
    this.playerVx = Phaser.Math.Linear(this.playerVx, targetVx, Math.min(1, accel));
    this.playerVy = Phaser.Math.Linear(this.playerVy, targetVy, Math.min(1, accel));

    this.playerX += this.playerVx * dt;
    this.playerY += this.playerVy * dt;

    const pad = this.playerRadius + 24;
    this.playerX = Phaser.Math.Clamp(this.playerX, pad, this.level.arenaWidth - pad);
    this.playerY = Phaser.Math.Clamp(this.playerY, pad, this.level.arenaHeight - pad);

    const speedNorm = Math.min(1, Math.hypot(this.playerVx, this.playerVy) / 240);
    if (speedNorm > 0.08) {
      this.lookX = Phaser.Math.Linear(this.lookX, this.playerVx / Math.max(1, Math.hypot(this.playerVx, this.playerVy)), 0.2);
      this.lookY = Phaser.Math.Linear(this.lookY, this.playerVy / Math.max(1, Math.hypot(this.playerVx, this.playerVy)), 0.2);
    }

    // Subtle open-mouth anticipation when close to a treat
    let nearFood = false;
    for (const tr of this.treats) {
      if (Math.hypot(tr.x - this.playerX, tr.y - this.playerY) < this.playerRadius + 62) {
        nearFood = true;
        break;
      }
    }
    this.mouthOpen = Phaser.Math.Linear(this.mouthOpen, nearFood ? 0.82 : 0.16, 0.24);

    // Blink occasionally
    this.blinkTimer += dt;
    this.redrawPlayer();

    // Gentle squash & stretch based on speed
    if (!this.cfg.reducedMotion) {
      const wobble = Math.sin(this.elapsedSec * 12) * 0.045 * speedNorm;
      this.playerG.setScale(1 + wobble, 1 - wobble);
    } else {
      this.playerG.setScale(1, 1);
    }

    this.playerG.setAlpha(
      this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0 ? 0.55 : 1,
    );
  }

  private redrawPlayer(): void {
    this.playerG.setPosition(this.playerX, this.playerY);
    const isBlinking = this.blinkTimer % 3.8 > 3.68;
    drawMonsterOnGraphics(this.playerG, this.currentMonster, this.playerRadius, {
      lookX: this.lookX,
      lookY: this.lookY,
      mouthOpen: this.mouthOpen,
      blink: isBlinking,
      hasShield: this.activePowerUp === 'shield',
      timeSec: this.elapsedSec,
    });
  }

  private updateTreats(dt: number): void {
    const magnetRange =
      this.playerRadius * 1.45 +
      this.currentMonster.magnetBonus * 140 +
      (this.activePowerUp === 'magnet' ? 210 : 0);

    for (let i = this.treats.length - 1; i >= 0; i -= 1) {
      const tr = this.treats[i];
      const dx = this.playerX - tr.x;
      const dy = this.playerY - tr.y;
      const dist = Math.hypot(dx, dy);

      // Gentle idle bob
      if (!this.cfg.reducedMotion) {
        tr.g.y = tr.y + Math.sin(this.elapsedSec * 3.5 + tr.phase) * 3;
      }

      if (dist < magnetRange && dist > 1) {
        const pull = (this.activePowerUp === 'magnet' ? 360 : 185) * dt;
        tr.x += (dx / dist) * pull;
        tr.y += (dy / dist) * pull;
        tr.g.x = tr.x;
      }

      if (dist < this.playerRadius + tr.r * 0.85) {
        this.consumeTreat(i);
      }
    }
  }

  private consumeTreat(index: number): void {
    const tr = this.treats[index];
    this.treats.splice(index, 1);
    tr.g.destroy();

    this.combo = Math.min(15, this.combo + 1);
    this.comboTimer = 2.6;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.sweetsEaten += 1;

    const doubleMul = this.activePowerUp === 'double' ? 2 : 1;
    const comboMul = 1 + Math.min(0.75, (this.combo - 1) * 0.08);
    const points = Math.round(tr.value * comboMul * doubleMul);
    this.score += points;
    this.coinsCollected += tr.coinValue;

    this.addGrowthXp(tr.xpValue * (1 + this.currentMonster.growthBonus));
    this.spawnParticles(tr.x, tr.y, 0xff4f7b, 6);
    this.spawnFloatingText(
      tr.x,
      tr.y - 14,
      this.combo >= 4 ? `+${points} (${this.combo}x)` : `+${points}`,
      this.combo >= 4 ? '#FF4F7B' : '#2A1F3D',
    );
    audioService.playEat(this.combo);
  }

  private updatePowerUps(dt: number): void {
    for (let i = this.powerUps.length - 1; i >= 0; i -= 1) {
      const pu = this.powerUps[i];
      pu.life -= dt;
      drawPowerUp(pu.g, pu.kind, 20, Math.sin(this.elapsedSec * 5));

      if (pu.life <= 0) {
        pu.g.destroy();
        this.powerUps.splice(i, 1);
        continue;
      }

      const dist = Math.hypot(this.playerX - pu.x, this.playerY - pu.y);
      if (dist < this.playerRadius + pu.r) {
        this.activePowerUp = pu.kind;
        this.powerUpTimeLeft = 8.5;
        this.powerUpsCollected += 1;
        this.coinsCollected += 5;
        const label =
          pu.kind === 'magnet'
            ? 'Magnet!'
            : pu.kind === 'speed'
              ? 'Zoom Boost!'
              : pu.kind === 'shield'
                ? 'Shield!'
                : '2x Score!';
        this.spawnFloatingText(pu.x, pu.y - 16, label, '#10B981');
        this.spawnParticles(pu.x, pu.y, 0xffb703, 12);
        audioService.playPowerUp();
        pu.g.destroy();
        this.powerUps.splice(i, 1);
      }
    }
  }

  private updateObstacles(dt: number): void {
    const pad = 42;
    for (const o of this.obstacles) {
      if (o.vx !== 0 || o.vy !== 0) {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (o.x < pad || o.x > this.level.arenaWidth - pad) o.vx *= -1;
        if (o.y < pad || o.y > this.level.arenaHeight - pad) o.vy *= -1;
        o.g.setPosition(o.x, o.y);
        if (!this.cfg.reducedMotion) {
          o.g.setRotation(Math.sin(this.elapsedSec * 2 + o.phase) * 0.2);
        }
      }

      const dx = this.playerX - o.x;
      const dy = this.playerY - o.y;
      const dist = Math.hypot(dx, dy);
      const minDist = this.playerRadius + o.r * 0.86;

      if (dist < minDist && dist > 0.01) {
        const nx = dx / dist;
        const ny = dy / dist;
        // Push player cleanly outside obstacle
        this.playerX = o.x + nx * minDist;
        this.playerY = o.y + ny * minDist;
        this.playerVx = nx * 240;
        this.playerVy = ny * 240;

        if (o.kind === 'hazard') {
          this.handlePlayerHit(o.x, o.y);
        }
      }
    }
  }

  private updateRivals(dt: number): void {
    const pad = 48;
    for (let i = this.rivals.length - 1; i >= 0; i -= 1) {
      const rv = this.rivals[i];
      rv.dirTimer -= dt;
      if (rv.dirTimer <= 0) {
        rv.dirTimer = Phaser.Math.FloatBetween(1.4, 3.0);
        const distToPlayer = Math.hypot(this.playerX - rv.x, this.playerY - rv.y);
        let angle = Math.random() * Math.PI * 2;
        if (distToPlayer < 260) {
          // Larger rivals mildly pursue; smaller rivals flee!
          angle =
            rv.r > this.playerRadius * 1.12
              ? Math.atan2(this.playerY - rv.y, this.playerX - rv.x)
              : Math.atan2(rv.y - this.playerY, rv.x - this.playerX);
        }
        const speed = this.level.rivalSpeed * (rv.r > this.playerRadius ? 0.92 : 1.06);
        rv.vx = Math.cos(angle) * speed;
        rv.vy = Math.sin(angle) * speed;
      }

      rv.x = Phaser.Math.Clamp(rv.x + rv.vx * dt, pad, this.level.arenaWidth - pad);
      rv.y = Phaser.Math.Clamp(rv.y + rv.vy * dt, pad, this.level.arenaHeight - pad);
      if (rv.x <= pad + 2 || rv.x >= this.level.arenaWidth - pad - 2) rv.vx *= -1;
      if (rv.y <= pad + 2 || rv.y >= this.level.arenaHeight - pad - 2) rv.vy *= -1;

      rv.g.setPosition(rv.x, rv.y);
      const vLen = Math.max(1, Math.hypot(rv.vx, rv.vy));
      drawMonsterOnGraphics(rv.g, rv.monster, rv.r, {
        lookX: rv.vx / vLen,
        lookY: rv.vy / vLen,
        isRival: rv.r > this.playerRadius * 1.08,
        timeSec: this.elapsedSec + rv.phase,
      });

      const dist = Math.hypot(this.playerX - rv.x, this.playerY - rv.y);
      if (dist < this.playerRadius + rv.r * 0.78) {
        if (this.playerRadius >= rv.r * 1.02) {
          // Chomp smaller rival!
          const points = Math.round(65 * (this.activePowerUp === 'double' ? 2 : 1));
          this.score += points;
          this.coinsCollected += 8;
          this.sweetsEaten += 2;
          this.combo = Math.min(15, this.combo + 2);
          this.comboTimer = 3.0;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          this.addGrowthXp(48);
          this.spawnParticles(rv.x, rv.y, 0xffb703, 14);
          this.spawnFloatingText(rv.x, rv.y - 18, `CHOMP +${points}`, '#FF4F7B');
          audioService.playGrow();
          rv.g.destroy();
          this.rivals.splice(i, 1);
        } else if (rv.r > this.playerRadius * 1.08) {
          const nx = (this.playerX - rv.x) / Math.max(1, dist);
          const ny = (this.playerY - rv.y) / Math.max(1, dist);
          this.playerVx = nx * 280;
          this.playerVy = ny * 280;
          this.handlePlayerHit(rv.x, rv.y);
        }
      }
    }
  }

  private handlePlayerHit(srcX: number, srcY: number): void {
    if (this.invulnTimer > 0) return;

    if (this.activePowerUp === 'shield') {
      this.activePowerUp = null;
      this.powerUpTimeLeft = 0;
      this.invulnTimer = 1.4;
      this.spawnFloatingText(this.playerX, this.playerY - 24, 'Blocked!', '#38BDF8');
      this.spawnParticles(srcX, srcY, 0x38bdf8, 10);
      audioService.playPowerUp();
      return;
    }

    this.lives = Math.max(0, this.lives - 1);
    this.combo = 0;
    this.invulnTimer = 1.8;
    audioService.playHit();
    this.spawnFloatingText(this.playerX, this.playerY - 22, 'Ouch!', '#E11D48');
    this.spawnParticles(this.playerX, this.playerY, 0xe11d48, 10);
    if (!this.cfg.reducedMotion) {
      this.cameras.main.shake(180, 0.009);
    }
    this.emitHud();
  }

  private getStageXpThreshold(): number {
    return this.stage === 1 ? 150 : 280;
  }

  private addGrowthXp(amount: number): void {
    // Grow visibly with every treat
    this.playerRadius = Math.min(54, this.playerRadius + amount * 0.032);
    this.stageXp += amount;

    if (this.stage < 3 && this.stageXp >= this.getStageXpThreshold()) {
      this.stageXp -= this.getStageXpThreshold();
      this.stage = (this.stage + 1) as EvolutionStage;
      this.evolutionsTriggered += 1;
      const evolved = this.familyLine[this.stage - 1];
      if (evolved) {
        this.currentMonster = evolved;
        this.discoveredThisRun.add(evolved.id);
      }
      this.baseRadius = 22 + (this.stage - 1) * 7;
      this.playerRadius = Math.max(this.playerRadius, this.baseRadius);
      this.coinsCollected += 20;
      this.score += 100;
      this.spawnParticles(this.playerX, this.playerY, 0xffb703, 22);
      this.spawnFloatingText(
        this.playerX,
        this.playerY - this.playerRadius - 14,
        `Evolved! ${this.currentMonster.name}`,
        '#10B981',
      );
      audioService.playEvolution();
      if (!this.cfg.reducedMotion) {
        this.cameras.main.flash(260, 255, 248, 225, false);
      }
      this.cfg.callbacks.onEvolution(this.currentMonster);
    }
    this.updateCameraZoom();
  }

  private updateCameraZoom(): void {
    const minDim = Math.min(this.scale.width || 800, this.scale.height || 600);
    const baseZoom = minDim < 500 ? 0.86 : 1.04;
    const growOffset = Math.max(0, (this.playerRadius - 22) / 140);
    this.cameras.main.setZoom(Math.max(0.66, baseZoom - growOffset));
  }

  private spawnParticles(x: number, y: number, color: number, count: number): void {
    if (this.cfg.reducedMotion) return;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Phaser.Math.Between(70, 220);
      const r = Phaser.Math.FloatBetween(3.5, 7.5);
      const g = this.add.graphics();
      g.fillStyle(color, 1);
      g.fillCircle(0, 0, r);
      g.setPosition(x, y);
      g.setDepth(30);
      this.particles.push({
        g,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color,
        stroke: '#FFFFFF',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(40);
    this.floatingTexts.push({t, vy: -52, life: 0.78, maxLife: 0.78});
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.g.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.g.setPosition(p.x, p.y);
      p.g.setAlpha(p.life / p.maxLife);
      p.g.setScale(p.life / p.maxLife);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.t.destroy();
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.t.y += ft.vy * dt;
      ft.t.setAlpha(ft.life / ft.maxLife);
    }
  }

  private finishLevel(won: boolean, reason: LevelResultPayload['reason']): void {
    if (this.isEnded) return;
    this.isEnded = true;
    audioService.stopMusic();
    if (won) audioService.playWin();
    else audioService.playLose();

    this.emitHud();
    this.cfg.callbacks.onLevelComplete({
      levelId: this.level.id,
      won,
      reason,
      score: this.score,
      coinsCollected: this.coinsCollected,
      sweetsEaten: this.sweetsEaten,
      maxCombo: this.maxCombo,
      evolutionsTriggered: this.evolutionsTriggered,
      finalStage: this.stage,
      powerUpsCollected: this.powerUpsCollected,
      discoveredMonsterIds: Array.from(this.discoveredThisRun),
    });
  }

  private emitHud(): void {
    const threshold = this.getStageXpThreshold();
    this.cfg.callbacks.onHudUpdate({
      score: this.score,
      coinsCollected: this.coinsCollected,
      sweetsEaten: this.sweetsEaten,
      stage: this.stage,
      stageProgress: this.stage >= 3 ? 1 : Math.min(1, this.stageXp / threshold),
      timeLeftSec: Math.ceil(this.timeLeftSec),
      lives: this.lives,
      maxLives: this.maxLives,
      combo: this.combo,
      activePowerUp: this.activePowerUp,
      powerUpTimeLeft: Math.ceil(this.powerUpTimeLeft),
      monsterName: this.currentMonster.name,
      targetScore: this.level.targetScore,
      paused: this.isPaused,
      sizeRatio: Math.round((this.playerRadius / 22) * 100) / 100,
    });
  }

  public shutdown(): void {
    audioService.stopMusic();
  }
}

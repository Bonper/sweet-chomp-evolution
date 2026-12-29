import Phaser from 'phaser';
import type {HazardKind, TreatKind} from '../types/game';

export type PowerUpKind = 'magnet' | 'speed' | 'shield' | 'double';

export function drawTreat(
  g: Phaser.GameObjects.Graphics,
  kind: TreatKind,
  r: number,
): void {
  g.clear();
  const lw = Math.max(1.8, r * 0.12);
  const outline = 0x2a1f3d;

  // Soft shadow
  g.fillStyle(0x2a1f3d, 0.14);
  g.fillEllipse(0, r * 0.85, r * 1.35, r * 0.45);

  switch (kind) {
    case 'berry':
      g.fillStyle(0xff4f7b, 1);
      g.lineStyle(lw, outline, 1);
      g.fillCircle(0, r * 0.08, r * 0.86);
      g.strokeCircle(0, r * 0.08, r * 0.86);
      g.fillStyle(0x10b981, 1);
      g.fillTriangle(-r * 0.38, -r * 0.62, 0, -r * 1.05, r * 0.38, -r * 0.62);
      g.fillStyle(0xffffff, 0.62);
      g.fillCircle(-r * 0.28, -r * 0.16, r * 0.22);
      break;

    case 'macaron':
      g.fillStyle(0xfff1f2, 1);
      g.lineStyle(lw, outline, 1);
      g.fillRoundedRect(-r * 0.9, -r * 0.14, r * 1.8, r * 0.34, r * 0.15);
      g.strokeRoundedRect(-r * 0.9, -r * 0.14, r * 1.8, r * 0.34, r * 0.15);
      g.fillStyle(0xf9a8d4, 1);
      g.fillEllipse(0, -r * 0.32, r * 1.8, r * 0.68);
      g.strokeEllipse(0, -r * 0.32, r * 1.8, r * 0.68);
      g.fillEllipse(0, r * 0.38, r * 1.8, r * 0.64);
      g.strokeEllipse(0, r * 0.38, r * 1.8, r * 0.64);
      g.fillStyle(0xffffff, 0.55);
      g.fillEllipse(-r * 0.3, -r * 0.45, r * 0.5, r * 0.18);
      break;

    case 'lollipop':
      g.fillStyle(0xfffbeb, 1);
      g.lineStyle(lw * 0.85, outline, 1);
      g.fillRoundedRect(-r * 0.13, r * 0.3, r * 0.26, r * 0.85, 3);
      g.strokeRoundedRect(-r * 0.13, r * 0.3, r * 0.26, r * 0.85, 3);
      g.fillStyle(0xff6b9a, 1);
      g.fillCircle(0, -r * 0.16, r * 0.82);
      g.strokeCircle(0, -r * 0.16, r * 0.82);
      g.lineStyle(lw * 1.1, 0xffffff, 0.85);
      g.strokeCircle(0, -r * 0.16, r * 0.48);
      g.fillStyle(0xfbbf24, 1);
      g.fillCircle(0, -r * 0.16, r * 0.22);
      break;

    case 'truffle':
      g.fillStyle(0x8a5233, 1);
      g.lineStyle(lw, outline, 1);
      g.fillCircle(0, 0, r * 0.86);
      g.strokeCircle(0, 0, r * 0.86);
      g.lineStyle(lw * 0.9, 0xfcd34d, 1);
      g.beginPath();
      g.moveTo(-r * 0.55, -r * 0.2);
      g.lineTo(r * 0.5, -r * 0.4);
      g.moveTo(-r * 0.5, r * 0.25);
      g.lineTo(r * 0.55, r * 0.05);
      g.strokePath();
      break;

    case 'wafer':
      g.fillStyle(0xfbbf24, 1);
      g.lineStyle(lw, outline, 1);
      g.fillRoundedRect(-r * 0.82, -r * 0.62, r * 1.64, r * 1.24, r * 0.2);
      g.strokeRoundedRect(-r * 0.82, -r * 0.62, r * 1.64, r * 1.24, r * 0.2);
      g.lineStyle(lw * 0.6, 0xb45309, 0.65);
      g.beginPath();
      g.moveTo(-r * 0.72, 0);
      g.lineTo(r * 0.72, 0);
      g.moveTo(-r * 0.25, -r * 0.55);
      g.lineTo(-r * 0.25, r * 0.55);
      g.moveTo(r * 0.25, -r * 0.55);
      g.lineTo(r * 0.25, r * 0.55);
      g.strokePath();
      break;

    case 'marshmallow':
      g.fillStyle(0xffffff, 1);
      g.lineStyle(lw, outline, 1);
      g.fillRoundedRect(-r * 0.72, -r * 0.66, r * 1.44, r * 1.32, r * 0.42);
      g.strokeRoundedRect(-r * 0.72, -r * 0.66, r * 1.44, r * 1.32, r * 0.42);
      g.fillStyle(0xf9a8d4, 0.5);
      g.fillEllipse(0, r * 0.2, r * 1.1, r * 0.36);
      break;

    case 'gummy_bear':
    case 'jelly_drop':
      g.fillStyle(kind === 'gummy_bear' ? 0xa855f7 : 0x34d399, 0.94);
      g.lineStyle(lw, outline, 1);
      g.fillCircle(0, r * 0.1, r * 0.8);
      g.strokeCircle(0, r * 0.1, r * 0.8);
      g.fillCircle(-r * 0.45, -r * 0.56, r * 0.28);
      g.strokeCircle(-r * 0.45, -r * 0.56, r * 0.28);
      g.fillCircle(r * 0.45, -r * 0.56, r * 0.28);
      g.strokeCircle(r * 0.45, -r * 0.56, r * 0.28);
      g.fillStyle(0xffffff, 0.55);
      g.fillCircle(-r * 0.24, -r * 0.12, r * 0.2);
      break;

    case 'soda_pearl':
      g.fillStyle(0x38bdf8, 0.95);
      g.lineStyle(lw, outline, 1);
      g.fillCircle(0, 0, r * 0.84);
      g.strokeCircle(0, 0, r * 0.84);
      g.fillStyle(0xe0f2fe, 0.85);
      g.fillCircle(-r * 0.28, -r * 0.28, r * 0.26);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(r * 0.24, r * 0.22, r * 0.1);
      break;

    case 'citrus_slice':
      g.fillStyle(0xfbbf24, 1);
      g.lineStyle(lw, outline, 1);
      g.fillCircle(0, 0, r * 0.88);
      g.strokeCircle(0, 0, r * 0.88);
      g.fillStyle(0xfef08a, 1);
      g.fillCircle(0, 0, r * 0.68);
      g.lineStyle(lw * 0.7, 0xffffff, 0.9);
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66);
        g.strokePath();
      }
      break;

    case 'star_tart':
    case 'rainbow_gem': {
      const fill = kind === 'star_tart' ? 0xfbbf24 : 0xec4899;
      g.fillStyle(fill, 1);
      g.lineStyle(lw, outline, 1);
      g.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const rad = i % 2 === 0 ? r * 0.95 : r * 0.48;
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(0xffffff, 0.65);
      g.fillCircle(-r * 0.18, -r * 0.22, r * 0.16);
      break;
    }
  }
}

export function drawHazard(
  g: Phaser.GameObjects.Graphics,
  kind: HazardKind,
  r: number,
): void {
  g.clear();
  const lw = Math.max(2.2, r * 0.1);
  const outline = 0x2a1f3d;
  const fill =
    kind === 'chili_drop'
      ? 0xef4444
      : kind === 'sticky_blob'
        ? 0x6b21a8
        : kind === 'whirl_bubble'
          ? 0x0f766e
          : kind === 'zap_prism'
            ? 0xbe123c
            : 0xe11d48;

  g.fillStyle(0x2a1f3d, 0.2);
  g.fillEllipse(0, r * 0.85, r * 1.4, r * 0.45);

  // Spiky warning silhouette so hazards read unmistakably even without color
  g.fillStyle(fill, 1);
  g.lineStyle(lw, outline, 1);
  const spikes = 10;
  g.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const rad = i % 2 === 0 ? r * 1.04 : r * 0.68;
    const angle = (i * Math.PI) / spikes;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fillPath();
  g.strokePath();

  // Grumpy face
  g.fillStyle(0xffffff, 1);
  g.fillCircle(-r * 0.24, -r * 0.08, r * 0.15);
  g.fillCircle(r * 0.24, -r * 0.08, r * 0.15);
  g.fillStyle(outline, 1);
  g.fillCircle(-r * 0.24, -r * 0.08, r * 0.08);
  g.fillCircle(r * 0.24, -r * 0.08, r * 0.08);
  g.lineStyle(lw * 0.9, outline, 1);
  g.beginPath();
  g.moveTo(-r * 0.36, -r * 0.28);
  g.lineTo(-r * 0.12, -r * 0.18);
  g.moveTo(r * 0.36, -r * 0.28);
  g.lineTo(r * 0.12, -r * 0.18);
  g.strokePath();
}

export function drawPowerUp(
  g: Phaser.GameObjects.Graphics,
  kind: PowerUpKind,
  r: number,
  pulse: number,
): void {
  g.clear();
  const outline = 0x2a1f3d;
  const ringColor =
    kind === 'magnet'
      ? 0xf43f5e
      : kind === 'speed'
        ? 0xfbbf24
        : kind === 'shield'
          ? 0x38bdf8
          : 0x10b981;

  g.fillStyle(ringColor, 0.22);
  g.fillCircle(0, 0, r * (1.28 + pulse * 0.15));

  g.fillStyle(0xffffff, 0.96);
  g.lineStyle(3, ringColor, 1);
  g.fillCircle(0, 0, r);
  g.strokeCircle(0, 0, r);

  g.lineStyle(2.4, outline, 1);
  if (kind === 'magnet') {
    g.lineStyle(4, 0xf43f5e, 1);
    g.beginPath();
    g.arc(0, 0, r * 0.42, Math.PI, 0, false);
    g.lineTo(r * 0.42, r * 0.36);
    g.moveTo(-r * 0.42, 0);
    g.lineTo(-r * 0.42, r * 0.36);
    g.strokePath();
  } else if (kind === 'speed') {
    g.fillStyle(0xfbbf24, 1);
    g.fillTriangle(-r * 0.08, -r * 0.56, r * 0.34, -r * 0.04, -r * 0.04, -r * 0.04);
    g.fillTriangle(-r * 0.28, r * 0.04, r * 0.16, r * 0.04, -r * 0.08, r * 0.56);
  } else if (kind === 'shield') {
    g.fillStyle(0x38bdf8, 1);
    g.beginPath();
    g.moveTo(0, -r * 0.52);
    g.lineTo(r * 0.42, -r * 0.26);
    g.lineTo(r * 0.32, r * 0.26);
    g.lineTo(0, r * 0.54);
    g.lineTo(-r * 0.32, r * 0.26);
    g.lineTo(-r * 0.42, -r * 0.26);
    g.closePath();
    g.fillPath();
  } else {
    g.fillStyle(0x10b981, 1);
    g.fillCircle(-r * 0.2, 0, r * 0.22);
    g.fillCircle(r * 0.2, 0, r * 0.22);
  }
}

export function drawBumper(
  g: Phaser.GameObjects.Graphics,
  r: number,
  accentColor: string,
): void {
  g.clear();
  const accent = Phaser.Display.Color.HexStringToColor(accentColor).color;
  g.fillStyle(0x2a1f3d, 0.14);
  g.fillEllipse(0, r * 0.85, r * 1.9, r * 0.52);
  g.fillStyle(0xffffff, 0.96);
  g.lineStyle(3.5, 0x2a1f3d, 1);
  g.fillCircle(0, 0, r);
  g.strokeCircle(0, 0, r);
  g.lineStyle(5, accent, 0.85);
  g.strokeCircle(0, 0, r * 0.72);
  g.fillStyle(accent, 0.35);
  g.fillCircle(0, 0, r * 0.42);
  g.fillStyle(0xffffff, 0.6);
  g.fillEllipse(-r * 0.26, -r * 0.32, r * 0.4, r * 0.2);
}

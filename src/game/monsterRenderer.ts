import Phaser from 'phaser';
import type {MonsterDefinition} from '../types/game';

function hex(color: string): number {
  return Phaser.Display.Color.HexStringToColor(color).color;
}

/**
 * Renders an adorable, glossy 3D-inspired cartoon monster directly into a
 * Phaser Graphics object centered at (0, 0) with normalized radius `r`.
 */
export function drawMonsterOnGraphics(
  g: Phaser.GameObjects.Graphics,
  monster: MonsterDefinition,
  r: number,
  options: {
    lookX?: number;
    lookY?: number;
    mouthOpen?: number; // 0..1
    blink?: boolean;
    hasShield?: boolean;
    isRival?: boolean;
    timeSec?: number;
  } = {},
): void {
  const {
    lookX = 0,
    lookY = 0,
    mouthOpen = 0.25,
    blink = false,
    hasShield = false,
    isRival = false,
    timeSec = 0,
  } = options;

  const p = monster.palette;
  const outlineColor = hex(p.outline);
  const bodyColor = hex(p.body);
  const shadeColor = hex(p.bodyShade);
  const bellyColor = hex(p.belly);
  const cheekColor = hex(p.cheek);
  const accentColor = hex(p.accent);
  const lw = Math.max(2.2, r * 0.11);

  g.clear();

  // Rainbow aura behind stage 3 prism / special sprites
  if (monster.accessory === 'rainbow_aura') {
    const auraColors = [0xff4f7b, 0xffb703, 0x10b981, 0x38bdf8, 0xa78bfa];
    const pulse = 1 + Math.sin(timeSec * 4) * 0.06;
    for (let i = auraColors.length - 1; i >= 0; i -= 1) {
      g.fillStyle(auraColors[i], 0.14);
      g.fillCircle(0, 0, r * (1.28 + i * 0.1) * pulse);
    }
  }

  // Soft contact shadow underneath
  g.fillStyle(0x2a1f3d, 0.16);
  g.fillEllipse(0, r * 0.88, r * 1.5, r * 0.48);

  // Archetype ears / fins / side appendages behind body
  if (monster.archetype === 'cub') {
    // Round bear ears
    const earOffsetX = r * 0.64;
    const earOffsetY = -r * 0.66;
    g.fillStyle(bodyColor, 1);
    g.lineStyle(lw, outlineColor, 1);
    g.fillCircle(-earOffsetX, earOffsetY, r * 0.34);
    g.strokeCircle(-earOffsetX, earOffsetY, r * 0.34);
    g.fillCircle(earOffsetX, earOffsetY, r * 0.34);
    g.strokeCircle(earOffsetX, earOffsetY, r * 0.34);

    g.fillStyle(bellyColor, 0.9);
    g.fillCircle(-earOffsetX, earOffsetY, r * 0.18);
    g.fillCircle(earOffsetX, earOffsetY, r * 0.18);
  } else if (monster.archetype === 'fin' || monster.accessory === 'coral_wings') {
    // Cute fluttering side fins/wings
    const flap = Math.sin(timeSec * 9) * 0.14;
    g.fillStyle(accentColor, 1);
    g.lineStyle(lw * 0.9, outlineColor, 1);
    g.fillEllipse(-r * 0.96, r * (0.05 + flap), r * 0.56, r * 0.34);
    g.strokeEllipse(-r * 0.96, r * (0.05 + flap), r * 0.56, r * 0.34);
    g.fillEllipse(r * 0.96, r * (0.05 - flap), r * 0.56, r * 0.34);
    g.strokeEllipse(r * 0.96, r * (0.05 - flap), r * 0.56, r * 0.34);
  }

  // Little feet
  g.fillStyle(shadeColor, 1);
  g.lineStyle(lw * 0.85, outlineColor, 1);
  g.fillEllipse(-r * 0.42, r * 0.82, r * 0.38, r * 0.24);
  g.strokeEllipse(-r * 0.42, r * 0.82, r * 0.38, r * 0.24);
  g.fillEllipse(r * 0.42, r * 0.82, r * 0.38, r * 0.24);
  g.strokeEllipse(r * 0.42, r * 0.82, r * 0.38, r * 0.24);

  // Main glossy body silhouette
  g.fillStyle(bodyColor, 1);
  g.lineStyle(lw, outlineColor, 1);
  if (monster.archetype === 'puff') {
    g.fillEllipse(0, 0, r * 2.08, r * 1.9);
    g.strokeEllipse(0, 0, r * 2.08, r * 1.9);
  } else if (monster.archetype === 'sprout') {
    g.fillEllipse(0, r * 0.04, r * 1.92, r * 2.04);
    g.strokeEllipse(0, r * 0.04, r * 1.92, r * 2.04);
  } else if (monster.archetype === 'sprite') {
    g.fillCircle(0, 0, r * 0.96);
    g.strokeCircle(0, 0, r * 0.96);
  } else {
    g.fillCircle(0, 0, r);
    g.strokeCircle(0, 0, r);
  }

  // Lower-half cel-shade crescent for 3D roundness
  g.fillStyle(shadeColor, 0.34);
  g.fillEllipse(0, r * 0.44, r * 1.56, r * 0.92);

  // Soft cream belly patch
  g.fillStyle(bellyColor, 0.92);
  g.fillEllipse(0, r * 0.34, r * 1.02, r * 0.72);

  // Glossy candy top-left specular highlight
  g.fillStyle(0xffffff, 0.55);
  g.fillEllipse(-r * 0.36, -r * 0.48, r * 0.54, r * 0.28);
  g.fillStyle(0xffffff, 0.75);
  g.fillCircle(-r * 0.1, -r * 0.62, r * 0.08);

  // Top head accessories by evolution stage
  drawAccessory(g, monster, r, lw, outlineColor, accentColor, timeSec);

  // Rosy cheeks
  g.fillStyle(cheekColor, 0.58);
  g.fillEllipse(-r * 0.44 + lookX * r * 0.1, r * 0.12 + lookY * r * 0.08, r * 0.26, r * 0.16);
  g.fillEllipse(r * 0.44 + lookX * r * 0.1, r * 0.12 + lookY * r * 0.08, r * 0.26, r * 0.16);

  // Expressive eyes
  const eyeOffsetX = r * 0.32 + lookX * r * 0.13;
  const eyeOffsetY = -r * 0.12 + lookY * r * 0.1;

  if (blink) {
    g.lineStyle(lw * 0.9, outlineColor, 1);
    g.beginPath();
    g.moveTo(eyeOffsetX - r * 0.14 - r * 0.32, eyeOffsetY);
    g.lineTo(eyeOffsetX + r * 0.14 - r * 0.32, eyeOffsetY);
    g.moveTo(eyeOffsetX - r * 0.14 + r * 0.32, eyeOffsetY);
    g.lineTo(eyeOffsetX + r * 0.14 + r * 0.32, eyeOffsetY);
    g.strokePath();
  } else {
    const leftEyeX = -r * 0.3 + lookX * r * 0.14;
    const rightEyeX = r * 0.3 + lookX * r * 0.14;
    const eyeY = eyeOffsetY;
    const eyeR = r * 0.17;

    g.fillStyle(outlineColor, 1);
    g.fillCircle(leftEyeX, eyeY, eyeR);
    g.fillCircle(rightEyeX, eyeY, eyeR);

    // Big glossy sparkle inside each eye
    g.fillStyle(0xffffff, 1);
    g.fillCircle(leftEyeX - eyeR * 0.3, eyeY - eyeR * 0.32, eyeR * 0.42);
    g.fillCircle(rightEyeX - eyeR * 0.3, eyeY - eyeR * 0.32, eyeR * 0.42);
    g.fillCircle(leftEyeX + eyeR * 0.28, eyeY + eyeR * 0.26, eyeR * 0.18);
    g.fillCircle(rightEyeX + eyeR * 0.28, eyeY + eyeR * 0.26, eyeR * 0.18);

    // Subtle mischievous eyebrows for larger rivals
    if (isRival) {
      g.lineStyle(lw * 0.85, outlineColor, 1);
      g.beginPath();
      g.moveTo(leftEyeX - eyeR, eyeY - eyeR * 1.45);
      g.lineTo(leftEyeX + eyeR * 0.85, eyeY - eyeR * 1.1);
      g.moveTo(rightEyeX + eyeR, eyeY - eyeR * 1.45);
      g.lineTo(rightEyeX - eyeR * 0.85, eyeY - eyeR * 1.1);
      g.strokePath();
    }
  }

  // Happy mouth / open chomp mouth
  const mouthX = lookX * r * 0.12;
  const mouthY = r * 0.16 + lookY * r * 0.08;
  const mouthW = r * (0.28 + mouthOpen * 0.26);
  const mouthH = r * (0.12 + mouthOpen * 0.32);

  if (mouthOpen > 0.35) {
    g.fillStyle(0x7c1d3c, 1);
    g.lineStyle(lw * 0.75, outlineColor, 1);
    g.fillEllipse(mouthX, mouthY + r * 0.06, mouthW * 1.4, mouthH * 1.25);
    g.strokeEllipse(mouthX, mouthY + r * 0.06, mouthW * 1.4, mouthH * 1.25);
    // Cute pink tongue
    g.fillStyle(0xff8fa3, 1);
    g.fillEllipse(mouthX, mouthY + r * 0.13, mouthW * 0.85, mouthH * 0.55);
  } else {
    g.lineStyle(lw * 0.85, outlineColor, 1);
    g.beginPath();
    g.arc(mouthX, mouthY - r * 0.04, r * 0.2, 0.25, Math.PI - 0.25, false);
    g.strokePath();
  }

  // Active shield bubble ring
  if (hasShield) {
    const pulse = 1 + Math.sin(timeSec * 8) * 0.05;
    g.lineStyle(Math.max(3, r * 0.12), 0x38bdf8, 0.88);
    g.strokeCircle(0, 0, r * 1.32 * pulse);
    g.fillStyle(0x38bdf8, 0.15);
    g.fillCircle(0, 0, r * 1.32 * pulse);
  }
}

function drawAccessory(
  g: Phaser.GameObjects.Graphics,
  monster: MonsterDefinition,
  r: number,
  lw: number,
  outlineColor: number,
  accentColor: number,
  timeSec: number,
): void {
  switch (monster.accessory) {
    case 'leaf': {
      g.fillStyle(0x10b981, 1);
      g.lineStyle(lw * 0.75, outlineColor, 1);
      g.fillEllipse(r * 0.16, -r * 1.04, r * 0.48, r * 0.24);
      g.strokeEllipse(r * 0.16, -r * 1.04, r * 0.48, r * 0.24);
      break;
    }
    case 'sprinkle_crown': {
      const colors = [0xfbbf24, 0x38bdf8, 0x34d399, 0xf472b6];
      g.fillStyle(0xffffff, 0.96);
      g.lineStyle(lw * 0.75, outlineColor, 1);
      g.fillEllipse(0, -r * 0.88, r * 0.88, r * 0.34);
      g.strokeEllipse(0, -r * 0.88, r * 0.88, r * 0.34);
      colors.forEach((c, i) => {
        g.fillStyle(c, 1);
        g.fillRoundedRect(-r * 0.32 + i * r * 0.18, -r * 0.94, r * 0.1, r * 0.14, 3);
      });
      break;
    }
    case 'cocoa_horns': {
      g.fillStyle(0xf59e0b, 1);
      g.lineStyle(lw * 0.75, outlineColor, 1);
      g.fillTriangle(-r * 0.56, -r * 0.72, -r * 0.36, -r * 1.18, -r * 0.2, -r * 0.78);
      g.strokeTriangle(-r * 0.56, -r * 0.72, -r * 0.36, -r * 1.18, -r * 0.2, -r * 0.78);
      g.fillTriangle(r * 0.56, -r * 0.72, r * 0.36, -r * 1.18, r * 0.2, -r * 0.78);
      g.strokeTriangle(r * 0.56, -r * 0.72, r * 0.36, -r * 1.18, r * 0.2, -r * 0.78);
      break;
    }
    case 'wafer_halo': {
      const hover = Math.sin(timeSec * 5) * r * 0.06;
      g.lineStyle(lw * 1.15, 0xfbbf24, 1);
      g.strokeEllipse(0, -r * 1.16 + hover, r * 1.0, r * 0.26);
      break;
    }
    case 'jelly_cap': {
      g.fillStyle(accentColor, 0.95);
      g.lineStyle(lw * 0.85, outlineColor, 1);
      g.fillEllipse(0, -r * 0.8, r * 1.48, r * 0.66);
      g.strokeEllipse(0, -r * 0.8, r * 1.48, r * 0.66);
      g.fillStyle(0xffffff, 0.78);
      g.fillCircle(-r * 0.35, -r * 0.85, r * 0.12);
      g.fillCircle(r * 0.28, -r * 0.78, r * 0.09);
      break;
    }
    case 'dew_antennas': {
      const sway = Math.sin(timeSec * 4) * r * 0.08;
      g.lineStyle(lw * 0.8, outlineColor, 1);
      g.beginPath();
      g.moveTo(-r * 0.25, -r * 0.85);
      g.lineTo(-r * 0.45 + sway, -r * 1.28);
      g.moveTo(r * 0.25, -r * 0.85);
      g.lineTo(r * 0.45 - sway, -r * 1.28);
      g.strokePath();
      g.fillStyle(0x2dd4bf, 1);
      g.fillCircle(-r * 0.45 + sway, -r * 1.28, r * 0.18);
      g.strokeCircle(-r * 0.45 + sway, -r * 1.28, r * 0.18);
      g.fillCircle(r * 0.45 - sway, -r * 1.28, r * 0.18);
      g.strokeCircle(r * 0.45 - sway, -r * 1.28, r * 0.18);
      break;
    }
    case 'bubble_crest': {
      g.fillStyle(0xbae6fd, 0.95);
      g.lineStyle(lw * 0.7, outlineColor, 1);
      g.fillCircle(0, -r * 1.0, r * 0.22);
      g.strokeCircle(0, -r * 1.0, r * 0.22);
      g.fillCircle(r * 0.24, -r * 0.92, r * 0.14);
      g.strokeCircle(r * 0.24, -r * 0.92, r * 0.14);
      break;
    }
    case 'star_crown':
    case 'rainbow_aura': {
      g.fillStyle(0xffb703, 1);
      g.lineStyle(lw * 0.75, outlineColor, 1);
      g.beginPath();
      g.moveTo(-r * 0.46, -r * 0.78);
      g.lineTo(-r * 0.52, -r * 1.22);
      g.lineTo(-r * 0.16, -r * 0.98);
      g.lineTo(0, -r * 1.32);
      g.lineTo(r * 0.16, -r * 0.98);
      g.lineTo(r * 0.52, -r * 1.22);
      g.lineTo(r * 0.46, -r * 0.78);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.fillStyle(0xff4f7b, 1);
      g.fillCircle(0, -r * 0.96, r * 0.11);
      break;
    }
    case 'gold_bow': {
      g.fillStyle(0xfbbf24, 1);
      g.lineStyle(lw * 0.75, outlineColor, 1);
      g.fillEllipse(-r * 0.24, -r * 0.98, r * 0.34, r * 0.22);
      g.strokeEllipse(-r * 0.24, -r * 0.98, r * 0.34, r * 0.22);
      g.fillEllipse(r * 0.24, -r * 0.98, r * 0.34, r * 0.22);
      g.strokeEllipse(r * 0.24, -r * 0.98, r * 0.34, r * 0.22);
      g.fillCircle(0, -r * 0.98, r * 0.12);
      g.strokeCircle(0, -r * 0.98, r * 0.12);
      break;
    }
    default:
      break;
  }
}

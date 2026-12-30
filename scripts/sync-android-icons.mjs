#!/usr/bin/env node
/**
 * Idempotent post-sync Android launcher icon applicator & verifier for EvoBites.
 *
 * Copies the canonical EvoBites launcher icons from resources/android/res/
 * (stored outside android/ so `rm -rf android && npx cap add android` never
 * deletes them) into android/app/src/main/res/, removes conflicting default
 * Capacitor launcher drawables, and verifies manifest & adaptive XML references.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const EXPECTED_ICON_FILES = [
  'mipmap-mdpi/ic_launcher.png',
  'mipmap-mdpi/ic_launcher_round.png',
  'mipmap-mdpi/ic_launcher_foreground.png',
  'mipmap-hdpi/ic_launcher.png',
  'mipmap-hdpi/ic_launcher_round.png',
  'mipmap-hdpi/ic_launcher_foreground.png',
  'mipmap-xhdpi/ic_launcher.png',
  'mipmap-xhdpi/ic_launcher_round.png',
  'mipmap-xhdpi/ic_launcher_foreground.png',
  'mipmap-xxhdpi/ic_launcher.png',
  'mipmap-xxhdpi/ic_launcher_round.png',
  'mipmap-xxhdpi/ic_launcher_foreground.png',
  'mipmap-xxxhdpi/ic_launcher.png',
  'mipmap-xxxhdpi/ic_launcher_round.png',
  'mipmap-xxxhdpi/ic_launcher_foreground.png',
  'mipmap-anydpi-v26/ic_launcher.xml',
  'mipmap-anydpi-v26/ic_launcher_round.xml',
  'values/ic_launcher_background.xml',
];

const EXPECTED_PNG_DIMENSIONS = {
  'mipmap-mdpi/ic_launcher.png': [48, 48],
  'mipmap-mdpi/ic_launcher_round.png': [48, 48],
  'mipmap-mdpi/ic_launcher_foreground.png': [108, 108],
  'mipmap-hdpi/ic_launcher.png': [72, 72],
  'mipmap-hdpi/ic_launcher_round.png': [72, 72],
  'mipmap-hdpi/ic_launcher_foreground.png': [162, 162],
  'mipmap-xhdpi/ic_launcher.png': [96, 96],
  'mipmap-xhdpi/ic_launcher_round.png': [96, 96],
  'mipmap-xhdpi/ic_launcher_foreground.png': [216, 216],
  'mipmap-xxhdpi/ic_launcher.png': [144, 144],
  'mipmap-xxhdpi/ic_launcher_round.png': [144, 144],
  'mipmap-xxhdpi/ic_launcher_foreground.png': [324, 324],
  'mipmap-xxxhdpi/ic_launcher.png': [192, 192],
  'mipmap-xxxhdpi/ic_launcher_round.png': [192, 192],
  'mipmap-xxxhdpi/ic_launcher_foreground.png': [432, 432],
};

// Default Capacitor template drawables that should not remain next to EvoBites mipmap icons.
const STALE_TEMPLATE_FILES = [
  'drawable/ic_launcher_background.xml',
  'drawable-v24/ic_launcher_foreground.xml',
];

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function readPngSize(filePath) {
  const buf = fs.readFileSync(filePath);
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(pngSig)) {
    throw new Error(`Invalid PNG file: ${filePath}`);
  }
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

function ensureManifestIconRefs(manifestPath) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  if (!/<application[\s>]/.test(xml)) {
    throw new Error(`Missing <application> tag in ${manifestPath}`);
  }

  xml = xml.replace(/<application\b([^>]*)>/, (full, attrs) => {
    let nextAttrs = attrs;
    if (/android:icon\s*=\s*"[^"]*"/.test(nextAttrs)) {
      nextAttrs = nextAttrs.replace(/android:icon\s*=\s*"[^"]*"/, 'android:icon="@mipmap/ic_launcher"');
    } else {
      nextAttrs += '\n        android:icon="@mipmap/ic_launcher"';
    }
    if (/android:roundIcon\s*=\s*"[^"]*"/.test(nextAttrs)) {
      nextAttrs = nextAttrs.replace(
        /android:roundIcon\s*=\s*"[^"]*"/,
        'android:roundIcon="@mipmap/ic_launcher_round"',
      );
    } else {
      nextAttrs += '\n        android:roundIcon="@mipmap/ic_launcher_round"';
    }
    return `<application${nextAttrs}>`;
  });

  fs.writeFileSync(manifestPath, xml, 'utf8');
}

export function validateAndroidIcons(
  androidDir = path.resolve(process.cwd(), 'android'),
  sourceResDir = path.resolve(process.cwd(), 'resources/android/res'),
) {
  const targetResDir = path.join(androidDir, 'app', 'src', 'main', 'res');
  const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');

  for (const rel of EXPECTED_ICON_FILES) {
    const src = path.join(sourceResDir, rel);
    const dst = path.join(targetResDir, rel);
    if (!fs.existsSync(src)) throw new Error(`Missing canonical icon asset: ${src}`);
    if (!fs.existsSync(dst)) throw new Error(`Missing target Android icon asset: ${dst}`);
    if (sha256(src) !== sha256(dst)) {
      throw new Error(`Checksum mismatch between canonical and Android icon: ${rel}`);
    }
    if (rel in EXPECTED_PNG_DIMENSIONS) {
      const [w, h] = readPngSize(dst);
      const [ew, eh] = EXPECTED_PNG_DIMENSIONS[rel];
      if (w !== ew || h !== eh) {
        throw new Error(`Unexpected PNG dimensions for ${rel}: got ${w}x${h}, expected ${ew}x${eh}`);
      }
    }
  }

  for (const staleRel of STALE_TEMPLATE_FILES) {
    const stalePath = path.join(targetResDir, staleRel);
    if (fs.existsSync(stalePath)) {
      throw new Error(`Stale Capacitor launcher drawable still present: ${stalePath}`);
    }
  }

  for (const xmlRel of ['mipmap-anydpi-v26/ic_launcher.xml', 'mipmap-anydpi-v26/ic_launcher_round.xml']) {
    const xml = fs.readFileSync(path.join(targetResDir, xmlRel), 'utf8');
    if (!xml.includes('@color/ic_launcher_background')) {
      throw new Error(`${xmlRel} does not reference @color/ic_launcher_background`);
    }
    if (!xml.includes('@mipmap/ic_launcher_foreground')) {
      throw new Error(`${xmlRel} does not reference @mipmap/ic_launcher_foreground`);
    }
  }

  const bgXml = fs.readFileSync(path.join(targetResDir, 'values/ic_launcher_background.xml'), 'utf8');
  if (!bgXml.includes('#1B3791')) {
    throw new Error('values/ic_launcher_background.xml does not contain EvoBites background #1B3791');
  }

  const manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!/android:icon\s*=\s*"@mipmap\/ic_launcher"/.test(manifest)) {
    throw new Error('AndroidManifest.xml missing android:icon="@mipmap/ic_launcher"');
  }
  if (!/android:roundIcon\s*=\s*"@mipmap\/ic_launcher_round"/.test(manifest)) {
    throw new Error('AndroidManifest.xml missing android:roundIcon="@mipmap/ic_launcher_round"');
  }

  return {
    verifiedFiles: EXPECTED_ICON_FILES.length,
    manifestPath,
    targetResDir,
  };
}

export function syncAndroidIcons(
  androidDir = path.resolve(process.cwd(), 'android'),
  sourceResDir = path.resolve(process.cwd(), 'resources/android/res'),
) {
  const targetResDir = path.join(androidDir, 'app', 'src', 'main', 'res');
  const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');

  if (!fs.existsSync(sourceResDir)) {
    throw new Error(`Missing canonical icon source directory: ${sourceResDir}`);
  }
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing AndroidManifest.xml at ${manifestPath}`);
  }

  for (const rel of EXPECTED_ICON_FILES) {
    const src = path.join(sourceResDir, rel);
    const dst = path.join(targetResDir, rel);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing canonical icon asset: ${src}`);
    }
    fs.mkdirSync(path.dirname(dst), {recursive: true});
    fs.copyFileSync(src, dst);
  }

  for (const staleRel of STALE_TEMPLATE_FILES) {
    const stalePath = path.join(targetResDir, staleRel);
    if (fs.existsSync(stalePath)) {
      fs.unlinkSync(stalePath);
    }
  }

  ensureManifestIconRefs(manifestPath);

  return validateAndroidIcons(androidDir, sourceResDir);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  const targetDir = process.argv[2]
    ? path.resolve(process.cwd(), process.argv[2])
    : path.resolve(process.cwd(), 'android');
  const result = syncAndroidIcons(targetDir);
  console.log(
    `Applied & verified ${result.verifiedFiles} EvoBites Android launcher icon files in ${result.targetResDir}.`,
  );
}

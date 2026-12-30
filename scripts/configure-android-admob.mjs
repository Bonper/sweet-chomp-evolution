#!/usr/bin/env node
/**
 * Idempotent post-sync Android configurator for EvoBites Google AdMob integration.
 *
 * Runs AFTER `npx cap add android` / `npx cap sync android` so AdMob manifest
 * entries, network permission, Gradle manifestPlaceholders, and app versioning
 * survive Android project regeneration cleanly without touching signing config.
 */
import fs from 'node:fs';
import path from 'node:path';

export const EXPECTED_APPLICATION_ID = 'com.sweetchomp.evolution';
export const EXPECTED_VERSION_CODE = 2;
export const EXPECTED_VERSION_NAME = '1.1.0';
export const GOOGLE_TEST_ADMOB_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
export const ADMOB_APP_ID_META_NAME = 'com.google.android.gms.ads.APPLICATION_ID';

const ADMOB_APP_ID_REGEX = /^ca-app-pub-\d{16}~\d{10}$/;

function resolveSafeDefaultAppId(rawEnvValue) {
  const candidate = (rawEnvValue ?? '').trim();
  if (!candidate) return GOOGLE_TEST_ADMOB_APP_ID;
  if (!ADMOB_APP_ID_REGEX.test(candidate)) {
    throw new Error(
      `Invalid ADMOB_APP_ID format (expected ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX). Refusing to inject.`,
    );
  }
  return candidate;
}

export function patchAndroidManifest(xml) {
  let out = xml;

  // 1. Ensure INTERNET permission is present exactly once.
  if (!/android:name\s*=\s*"android\.permission\.INTERNET"/.test(out)) {
    if (!/<\/manifest>/.test(out)) {
      throw new Error('AndroidManifest.xml is missing closing </manifest> tag.');
    }
    out = out.replace(
      /<\/manifest>/,
      '    <uses-permission android:name="android.permission.INTERNET" />\n</manifest>',
    );
  }

  // 2. Ensure ACCESS_NETWORK_STATE permission is present exactly once.
  if (!/android:name\s*=\s*"android\.permission\.ACCESS_NETWORK_STATE"/.test(out)) {
    if (!/<\/manifest>/.test(out)) {
      throw new Error('AndroidManifest.xml is missing closing </manifest> tag.');
    }
    out = out.replace(
      /<\/manifest>/,
      '    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n</manifest>',
    );
  }

  // 3. Ensure com.google.android.gms.ads.APPLICATION_ID meta-data uses ${ADMOB_APP_ID} placeholder.
  const metaBlock =
    '        <!-- Google AdMob App ID (resolved via Gradle manifestPlaceholders; defaults to Google test App ID) -->\n' +
    '        <meta-data\n' +
    `            android:name="${ADMOB_APP_ID_META_NAME}"\n` +
    '            android:value="${ADMOB_APP_ID}" />';

  // Remove any previously injected or commented-out APPLICATION_ID meta-data to keep output idempotent.
  const existingMetaRegex =
    /\s*(?:<!--[^>]*AdMob[^>]*-->\s*)?<meta-data\s+[^>]*android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[^>]*\/>/g;
  if (existingMetaRegex.test(out)) {
    out = out.replace(existingMetaRegex, '');
  }

  if (!/<\/application>/.test(out)) {
    throw new Error('AndroidManifest.xml is missing closing </application> tag.');
  }
  out = out.replace(/[ \t]*<\/application>/, `\n${metaBlock}\n    </application>`);

  return out;
}

export function patchAppBuildGradle(gradle, defaultAppId = GOOGLE_TEST_ADMOB_APP_ID) {
  let out = gradle;

  // 1. Strictly verify applicationId matches EvoBites' existing Android identity.
  const appIdMatch = out.match(/applicationId\s+["']([^"']+)["']/);
  if (!appIdMatch) {
    throw new Error('android/app/build.gradle is missing applicationId.');
  }
  if (appIdMatch[1] !== EXPECTED_APPLICATION_ID) {
    throw new Error(
      `Unexpected applicationId "${appIdMatch[1]}"; expected "${EXPECTED_APPLICATION_ID}".`,
    );
  }

  // 2. Preserve versionCode 2 / versionName "1.1.0" when Capacitor regenerates default 1 / "1.0".
  if (/versionCode\s+1\b/.test(out)) {
    out = out.replace(/versionCode\s+1\b/, `versionCode ${EXPECTED_VERSION_CODE}`);
  }
  if (/versionName\s+["']1\.0["']/.test(out)) {
    out = out.replace(
      /versionName\s+["']1\.0["']/,
      `versionName "${EXPECTED_VERSION_NAME}"`,
    );
  }

  // 3. Inject or safely update manifestPlaceholders.ADMOB_APP_ID inside defaultConfig { ... }.
  const placeholderExpr = `System.getenv("ADMOB_APP_ID") ?: "${defaultAppId}"`;

  if (/ADMOB_APP_ID\s*:/.test(out)) {
    out = out.replace(
      /ADMOB_APP_ID\s*:\s*[^\n,\]]+/,
      `ADMOB_APP_ID: ${placeholderExpr}`,
    );
    return out;
  }

  if (/manifestPlaceholders\s*=\s*\[/.test(out)) {
    out = out.replace(
      /manifestPlaceholders\s*=\s*\[/,
      `manifestPlaceholders = [\n            ADMOB_APP_ID: ${placeholderExpr},`,
    );
    return out;
  }

  const defaultConfigMatch = out.match(/defaultConfig\s*\{/);
  if (!defaultConfigMatch || defaultConfigMatch.index === undefined) {
    throw new Error('android/app/build.gradle is missing defaultConfig block.');
  }

  const openIdx = defaultConfigMatch.index + defaultConfigMatch[0].length - 1;
  let depth = 0;
  let closeIdx = -1;
  for (let i = openIdx; i < out.length; i += 1) {
    if (out[i] === '{') depth += 1;
    else if (out[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        closeIdx = i;
        break;
      }
    }
  }
  if (closeIdx === -1) {
    throw new Error('Could not find closing brace for defaultConfig block.');
  }

  const snippet =
    `        manifestPlaceholders = [\n` +
    `            ADMOB_APP_ID: ${placeholderExpr}\n` +
    `        ]\n    `;

  out = out.slice(0, closeIdx) + snippet + out.slice(closeIdx);
  return out;
}

export function validateConfiguredAndroid(androidDir = path.resolve(process.cwd(), 'android')) {
  const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
  const gradlePath = path.join(androidDir, 'app', 'build.gradle');

  const manifest = fs.readFileSync(manifestPath, 'utf8');
  const gradle = fs.readFileSync(gradlePath, 'utf8');

  const internetMatches = manifest.match(/android:name\s*=\s*"android\.permission\.INTERNET"/g) ?? [];
  const netStateMatches =
    manifest.match(/android:name\s*=\s*"android\.permission\.ACCESS_NETWORK_STATE"/g) ?? [];
  const metaMatches =
    manifest.match(
      /<meta-data\s+[^>]*android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[^>]*android:value="\$\{ADMOB_APP_ID\}"[^>]*\/>/g,
    ) ?? [];

  if (internetMatches.length !== 1) {
    throw new Error(`Expected exactly 1 INTERNET permission, found ${internetMatches.length}.`);
  }
  if (netStateMatches.length !== 1) {
    throw new Error(
      `Expected exactly 1 ACCESS_NETWORK_STATE permission, found ${netStateMatches.length}.`,
    );
  }
  if (metaMatches.length !== 1) {
    throw new Error(
      `Expected exactly 1 AdMob APPLICATION_ID meta-data with \${ADMOB_APP_ID}, found ${metaMatches.length}.`,
    );
  }
  if (!new RegExp(`applicationId\\s+["']${EXPECTED_APPLICATION_ID}["']`).test(gradle)) {
    throw new Error(`applicationId "${EXPECTED_APPLICATION_ID}" missing from android/app/build.gradle.`);
  }
  if (!/manifestPlaceholders\s*=\s*\[[\s\S]*ADMOB_APP_ID\s*:/.test(gradle)) {
    throw new Error('manifestPlaceholders.ADMOB_APP_ID missing from android/app/build.gradle.');
  }

  return {
    manifestPath,
    gradlePath,
    applicationId: EXPECTED_APPLICATION_ID,
    metaDataCount: metaMatches.length,
  };
}

export function configureAndroidAdMob(
  androidDir = path.resolve(process.cwd(), 'android'),
  defaultAppId = GOOGLE_TEST_ADMOB_APP_ID,
) {
  const safeDefaultAppId = resolveSafeDefaultAppId(defaultAppId);
  const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
  const gradlePath = path.join(androidDir, 'app', 'build.gradle');

  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing AndroidManifest.xml at ${manifestPath}`);
  }
  if (!fs.existsSync(gradlePath)) {
    throw new Error(`Missing app/build.gradle at ${gradlePath}`);
  }

  const nextManifest = patchAndroidManifest(fs.readFileSync(manifestPath, 'utf8'));
  const nextGradle = patchAppBuildGradle(fs.readFileSync(gradlePath, 'utf8'), safeDefaultAppId);

  fs.writeFileSync(manifestPath, nextManifest, 'utf8');
  fs.writeFileSync(gradlePath, nextGradle, 'utf8');

  return validateConfiguredAndroid(androidDir);
}

// Execute when run directly from CLI / GitHub Actions.
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  const targetDir = process.argv[2]
    ? path.resolve(process.cwd(), process.argv[2])
    : path.resolve(process.cwd(), 'android');
  const result = configureAndroidAdMob(targetDir, GOOGLE_TEST_ADMOB_APP_ID);
  console.log(
    `Configured AdMob Android manifest & Gradle placeholder safely (applicationId=${result.applicationId}, metaData=${result.metaDataCount}, defaultAppId=test).`,
  );
}

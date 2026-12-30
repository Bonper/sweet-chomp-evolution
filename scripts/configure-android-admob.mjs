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

export const NATIVE_GUARD_MARKER = '/* EVOBITES_FULLSCREEN_GUARD_V1 */';

function replaceExactOnce(content, target, replacement, label) {
  const idx = content.indexOf(target);
  if (idx === -1) {
    throw new Error(`AdMob plugin patch anchor not found for ${label}.`);
  }
  const secondIdx = content.indexOf(target, idx + target.length);
  if (secondIdx !== -1) {
    throw new Error(`AdMob plugin patch anchor matched multiple times for ${label}.`);
  }
  return content.slice(0, idx) + replacement + content.slice(idx + target.length);
}

export function patchCapacitorAdMobPlugin(
  pluginJavaRoot = path.resolve(
    process.cwd(),
    'node_modules/@capacitor-community/admob/android/src/main/java/com/getcapacitor/community/admob',
  ),
  guardSourcePath = path.resolve(process.cwd(), 'native/android/FullScreenAdGuard.java'),
) {
  if (!fs.existsSync(guardSourcePath)) {
    throw new Error(`Missing FullScreenAdGuard.java at ${guardSourcePath}`);
  }
  if (!fs.existsSync(pluginJavaRoot)) {
    throw new Error(`Missing @capacitor-community/admob Android sources at ${pluginJavaRoot}`);
  }

  // 1. Install FullScreenAdGuard.java helper.
  const guardDestPath = path.join(pluginJavaRoot, 'helpers', 'FullScreenAdGuard.java');
  fs.writeFileSync(guardDestPath, fs.readFileSync(guardSourcePath, 'utf8'), 'utf8');

  // 2. Patch RewardedAdShowCallback.java (preserve 5-arg ctor for RewardedInterstitial).
  const rewardCallbackPath = path.join(pluginJavaRoot, 'helpers', 'RewardedAdShowCallback.java');
  let rewardCallback = fs.readFileSync(rewardCallbackPath, 'utf8');
  if (!rewardCallback.includes(NATIVE_GUARD_MARKER)) {
    rewardCallback = replaceExactOnce(
      rewardCallback,
      '    private com.google.android.libraries.ads.mobile.sdk.common.AdEventCallback paidCallback;',
      `    ${NATIVE_GUARD_MARKER}\n    private String requestId;\n    private com.google.android.libraries.ads.mobile.sdk.common.AdEventCallback paidCallback;\n\n    public void setRequestId(String requestId) {\n        this.requestId = requestId;\n    }`,
      'RewardedAdShowCallback.paidCallback',
    );
    rewardCallback = replaceExactOnce(
      rewardCallback,
      '        notifyListeners.accept(rewardedEvent, reward);',
      '        notifyListeners.accept(rewardedEvent, FullScreenAdGuard.withRequestId(reward, requestId));',
      'RewardedAdShowCallback.onUserEarnedReward',
    );
    rewardCallback = replaceExactOnce(
      rewardCallback,
      '        if (!completed && events.getAdClicked() != null) notifyListeners.accept(events.getAdClicked(), new JSObject());',
      '        if (!completed && events.getAdClicked() != null) notifyListeners.accept(events.getAdClicked(), FullScreenAdGuard.withRequestId(new JSObject(), requestId));',
      'RewardedAdShowCallback.onAdClicked',
    );
    rewardCallback = replaceExactOnce(
      rewardCallback,
      '        if (!completed) notifyListeners.accept(events.getShowed(), new JSObject());',
      '        if (!completed) notifyListeners.accept(events.getShowed(), FullScreenAdGuard.withRequestId(new JSObject(), requestId));',
      'RewardedAdShowCallback.onAdShowedFullScreenContent',
    );
    rewardCallback = replaceExactOnce(
      rewardCallback,
      '        notifyListeners.accept(events.getDismissed(), new JSObject());',
      '        notifyListeners.accept(events.getDismissed(), FullScreenAdGuard.withRequestId(new JSObject(), requestId));',
      'RewardedAdShowCallback.onAdDismissedFullScreenContent',
    );
    rewardCallback = replaceExactOnce(
      rewardCallback,
      '        notifyListeners.accept(events.getFailedToShow(), new AdMobPluginError(error));',
      '        notifyListeners.accept(events.getFailedToShow(), FullScreenAdGuard.withRequestId(new AdMobPluginError(error), requestId));',
      'RewardedAdShowCallback.onAdFailedToShowFullScreenContent',
    );
    rewardCallback = replaceExactOnce(
      rewardCallback,
      '        notifyListeners.accept(events.getFailedToShow(), new AdMobPluginError(-1, message));',
      '        notifyListeners.accept(events.getFailedToShow(), FullScreenAdGuard.withRequestId(new AdMobPluginError(-1, message), requestId));',
      'RewardedAdShowCallback.fail',
    );
    fs.writeFileSync(rewardCallbackPath, rewardCallback, 'utf8');
  }

  // 3. Patch AdRewardExecutor.java to acquire/release FullScreenAdGuard and pass requestId.
  const rewardExecutorPath = path.join(pluginJavaRoot, 'rewarded', 'AdRewardExecutor.java');
  let rewardExecutor = fs.readFileSync(rewardExecutorPath, 'utf8');
  if (!rewardExecutor.includes(NATIVE_GUARD_MARKER)) {
    rewardExecutor = replaceExactOnce(
      rewardExecutor,
      'import com.getcapacitor.community.admob.helpers.RewardedAdShowCallback;',
      `import com.getcapacitor.community.admob.helpers.FullScreenAdGuard;\nimport com.getcapacitor.community.admob.helpers.RewardedAdShowCallback;\nimport java.util.UUID;`,
      'AdRewardExecutor.imports',
    );
    rewardExecutor = replaceExactOnce(
      rewardExecutor,
      '    public void showRewardVideoAd(final PluginCall call, BiConsumer<String, JSObject> notifyListenersFunction) {\n' +
        '        String requestedAdId = call.getString("adId");\n' +
        '        String adId = requestedAdId != null ? requestedAdId : lastPreparedAdId;\n' +
        '        RewardedAd ad = adId != null ? preparedAds.get(adId) : null;\n\n' +
        '        if (ad == null) {\n' +
        '            String errorMessage = "No Reward Video Ad can be shown. It was not prepared or maybe it failed to be prepared.";\n' +
        '            call.reject(errorMessage);\n' +
        '            AdMobPluginError errorObject = new AdMobPluginError(-1, errorMessage);\n' +
        '            notifyListenersFunction.accept(RewardAdPluginEvents.FailedToLoad, errorObject);\n' +
        '            return;\n' +
        '        }\n\n' +
        '        try {\n' +
        '            activitySupplier.get().runOnUiThread(() -> {\n' +
        '                if (showing) {\n' +
        '                    call.reject("An ad is already showing", "REWARDED_AD_ALREADY_SHOWING");\n' +
        '                    return;\n' +
        '                }\n' +
        '                if (preparedAds.get(adId) != ad) {\n' +
        '                    call.reject("Rewarded ad is no longer ready");\n' +
        '                    return;\n' +
        '                }\n' +
        '                showing = true;\n' +
        '                RewardedAdShowCallback callback = new RewardedAdShowCallback(\n' +
        '                    call,\n' +
        '                    RewardAdPluginEvents.INSTANCE,\n' +
        '                    RewardAdPluginEvents.Rewarded,\n' +
        '                    notifyListenersFunction,\n' +
        '                    () -> {\n' +
        '                        showing = false;\n' +
        '                        preparedAds.remove(adId, ad);\n' +
        '                        if (!preparedAds.containsKey(lastPreparedAdId)) {\n' +
        '                            lastPreparedAdId = null;\n' +
        '                            for (String remainingAdId : preparedAds.keySet()) lastPreparedAdId = remainingAdId;\n' +
        '                        }\n' +
        '                    }\n' +
        '                );\n' +
        '                try {\n' +
        '                    callback.setPaidCallback(ad.getAdEventCallback());',
      `    ${NATIVE_GUARD_MARKER}\n` +
        '    public void showRewardVideoAd(final PluginCall call, BiConsumer<String, JSObject> notifyListenersFunction) {\n' +
        '        String requestedAdId = call.getString("adId");\n' +
        '        final String requestId = call.getString("requestId", UUID.randomUUID().toString());\n' +
        '        String adId = requestedAdId != null ? requestedAdId : lastPreparedAdId;\n' +
        '        RewardedAd ad = adId != null ? preparedAds.get(adId) : null;\n\n' +
        '        if (ad == null) {\n' +
        '            String errorMessage = "No Reward Video Ad can be shown. It was not prepared or maybe it failed to be prepared.";\n' +
        '            call.reject(errorMessage);\n' +
        '            AdMobPluginError errorObject = new AdMobPluginError(-1, errorMessage);\n' +
        '            notifyListenersFunction.accept(RewardAdPluginEvents.FailedToLoad, FullScreenAdGuard.withRequestId(errorObject, requestId));\n' +
        '            return;\n' +
        '        }\n\n' +
        '        try {\n' +
        '            activitySupplier.get().runOnUiThread(() -> {\n' +
        '                if (showing || !FullScreenAdGuard.tryAcquire(requestId, "rewarded")) {\n' +
        '                    call.reject("An ad is already showing", "REWARDED_AD_ALREADY_SHOWING");\n' +
        '                    return;\n' +
        '                }\n' +
        '                if (preparedAds.get(adId) != ad) {\n' +
        '                    FullScreenAdGuard.release(requestId);\n' +
        '                    call.reject("Rewarded ad is no longer ready");\n' +
        '                    return;\n' +
        '                }\n' +
        '                showing = true;\n' +
        '                RewardedAdShowCallback callback = new RewardedAdShowCallback(\n' +
        '                    call,\n' +
        '                    RewardAdPluginEvents.INSTANCE,\n' +
        '                    RewardAdPluginEvents.Rewarded,\n' +
        '                    notifyListenersFunction,\n' +
        '                    () -> {\n' +
        '                        showing = false;\n' +
        '                        FullScreenAdGuard.release(requestId);\n' +
        '                        preparedAds.remove(adId, ad);\n' +
        '                        if (!preparedAds.containsKey(lastPreparedAdId)) {\n' +
        '                            lastPreparedAdId = null;\n' +
        '                            for (String remainingAdId : preparedAds.keySet()) lastPreparedAdId = remainingAdId;\n' +
        '                        }\n' +
        '                    }\n' +
        '                );\n' +
        '                try {\n' +
        '                    callback.setRequestId(requestId);\n' +
        '                    callback.setPaidCallback(ad.getAdEventCallback());',
      'AdRewardExecutor.showRewardVideoAd',
    );
    fs.writeFileSync(rewardExecutorPath, rewardExecutor, 'utf8');
  }

  // 4. Patch AdInterstitialExecutor.java to acquire/release FullScreenAdGuard and stamp requestId.
  const interExecutorPath = path.join(pluginJavaRoot, 'interstitial', 'AdInterstitialExecutor.java');
  let interExecutor = fs.readFileSync(interExecutorPath, 'utf8');
  if (!interExecutor.includes(NATIVE_GUARD_MARKER)) {
    interExecutor = replaceExactOnce(
      interExecutor,
      'import com.getcapacitor.community.admob.helpers.RequestHelper;',
      'import com.getcapacitor.community.admob.helpers.FullScreenAdGuard;\nimport com.getcapacitor.community.admob.helpers.RequestHelper;\nimport java.util.UUID;\nimport java.util.concurrent.atomic.AtomicBoolean;',
      'AdInterstitialExecutor.imports',
    );
    interExecutor = replaceExactOnce(
      interExecutor,
      '    public void showInterstitial(final PluginCall call, BiConsumer<String, JSObject> notifyListenersFunction) {\n' +
        '        String requestedAdId = call.getString("adId");\n' +
        '        String adId = requestedAdId != null ? requestedAdId : lastPreparedAdId;\n' +
        '        InterstitialAd ad = adId != null ? preparedAds.get(adId) : null;\n\n' +
        '        AdExpiration expiration = preparedAdExpirations.get(adId);\n' +
        '        if (ad == null) {\n' +
        '            String errorMessage = "No Interstitial can be shown. It was not prepared or maybe it failed to be prepared.";\n' +
        '            call.reject(errorMessage);\n' +
        '            AdMobPluginError errorObject = new AdMobPluginError(-1, errorMessage);\n' +
        '            notifyListenersFunction.accept(InterstitialAdPluginPluginEvent.FailedToLoad, errorObject);\n' +
        '            return;\n' +
        '        }\n\n' +
        '        final InterstitialAd adToShow = ad;\n' +
        '        activitySupplier.get().runOnUiThread(() -> {\n' +
        '            try {\n' +
        '                if (expiration != null && expiration.isExpired()) {\n' +
        '                    removePreparedAd(adId, adToShow);\n' +
        '                    String message = "Interstitial ad expired. Prepare a new ad before showing it.";\n' +
        '                    call.reject(message, "AD_EXPIRED");\n' +
        '                    notifyListenersFunction.accept(\n' +
        '                        InterstitialAdPluginPluginEvent.INSTANCE.getFailedToShow(),\n' +
        '                        new AdMobPluginError(-1, message)\n' +
        '                    );\n' +
        '                    return;\n' +
        '                }\n' +
        '                adToShow.setAdEventCallback(\n' +
        '                    adCallbackAndListeners.getInterstitialAdEventCallback(\n' +
        '                        notifyListenersFunction,\n' +
        '                        () -> {\n' +
        '                            removePreparedAd(adId, adToShow);\n' +
        '                        },\n' +
        '                        adToShow.getAdEventCallback()\n' +
        '                    )\n' +
        '                );\n' +
        '                adToShow.show(activitySupplier.get());\n' +
        '                call.resolve();\n' +
        '            } catch (Exception ex) {\n' +
        '                call.reject(ex.getLocalizedMessage(), ex);\n' +
        '            }\n' +
        '        });\n' +
        '    }',
      `    ${NATIVE_GUARD_MARKER}\n` +
        '    public void showInterstitial(final PluginCall call, BiConsumer<String, JSObject> notifyListenersFunction) {\n' +
        '        String requestedAdId = call.getString("adId");\n' +
        '        final String requestId = call.getString("requestId", UUID.randomUUID().toString());\n' +
        '        String adId = requestedAdId != null ? requestedAdId : lastPreparedAdId;\n' +
        '        InterstitialAd ad = adId != null ? preparedAds.get(adId) : null;\n\n' +
        '        AdExpiration expiration = preparedAdExpirations.get(adId);\n' +
        '        if (ad == null) {\n' +
        '            String errorMessage = "No Interstitial can be shown. It was not prepared or maybe it failed to be prepared.";\n' +
        '            call.reject(errorMessage);\n' +
        '            AdMobPluginError errorObject = new AdMobPluginError(-1, errorMessage);\n' +
        '            notifyListenersFunction.accept(InterstitialAdPluginPluginEvent.FailedToLoad, FullScreenAdGuard.withRequestId(errorObject, requestId));\n' +
        '            return;\n' +
        '        }\n\n' +
        '        final InterstitialAd adToShow = ad;\n' +
        '        activitySupplier.get().runOnUiThread(() -> {\n' +
        '            boolean acquired = false;\n' +
        '            final AtomicBoolean released = new AtomicBoolean(false);\n' +
        '            final Runnable releaseOnce = () -> {\n' +
        '                if (released.compareAndSet(false, true)) {\n' +
        '                    removePreparedAd(adId, adToShow);\n' +
        '                    FullScreenAdGuard.release(requestId);\n' +
        '                }\n' +
        '            };\n' +
        '            try {\n' +
        '                if (expiration != null && expiration.isExpired()) {\n' +
        '                    removePreparedAd(adId, adToShow);\n' +
        '                    String message = "Interstitial ad expired. Prepare a new ad before showing it.";\n' +
        '                    call.reject(message, "AD_EXPIRED");\n' +
        '                    notifyListenersFunction.accept(\n' +
        '                        InterstitialAdPluginPluginEvent.INSTANCE.getFailedToShow(),\n' +
        '                        FullScreenAdGuard.withRequestId(new AdMobPluginError(-1, message), requestId)\n' +
        '                    );\n' +
        '                    return;\n' +
        '                }\n' +
        '                if (!FullScreenAdGuard.tryAcquire(requestId, "interstitial")) {\n' +
        '                    call.reject("An ad is already showing", "FULL_SCREEN_AD_ALREADY_SHOWING");\n' +
        '                    return;\n' +
        '                }\n' +
        '                acquired = true;\n' +
        '                adToShow.setAdEventCallback(\n' +
        '                    adCallbackAndListeners.getInterstitialAdEventCallback(\n' +
        '                        notifyListenersFunction,\n' +
        '                        releaseOnce,\n' +
        '                        adToShow.getAdEventCallback(),\n' +
        '                        requestId\n' +
        '                    )\n' +
        '                );\n' +
        '                adToShow.show(activitySupplier.get());\n' +
        '                call.resolve();\n' +
        '            } catch (Exception ex) {\n' +
        '                if (acquired) {\n' +
        '                    releaseOnce.run();\n' +
        '                }\n' +
        '                call.reject(ex.getLocalizedMessage(), ex);\n' +
        '            }\n' +
        '        });\n' +
        '    }',
      'AdInterstitialExecutor.showInterstitial',
    );
    fs.writeFileSync(interExecutorPath, interExecutor, 'utf8');
  }

  // 5. Patch InterstitialAdCallbackAndListeners.kt to stamp requestId on load & presentation events.
  const interCallbacksPath = path.join(pluginJavaRoot, 'interstitial', 'InterstitialAdCallbackAndListeners.kt');
  let interCallbacks = fs.readFileSync(interCallbacksPath, 'utf8');
  if (!interCallbacks.includes(NATIVE_GUARD_MARKER)) {
    interCallbacks = replaceExactOnce(
      interCallbacks,
      'import com.getcapacitor.community.admob.helpers.AdExpiration',
      `import com.getcapacitor.community.admob.helpers.AdExpiration\nimport com.getcapacitor.community.admob.helpers.FullScreenAdGuard`,
      'InterstitialAdCallbackAndListeners.imports',
    );
    interCallbacks = replaceExactOnce(
      interCallbacks,
      '                notifyListenersFunction.accept(InterstitialAdPluginPluginEvent.Loaded, adInfo)',
      '                notifyListenersFunction.accept(InterstitialAdPluginPluginEvent.Loaded, FullScreenAdGuard.withRequestId(adInfo, call.getString("requestId")))',
      'InterstitialAdCallbackAndListeners.Loaded',
    );
    interCallbacks = replaceExactOnce(
      interCallbacks,
      '                notifyListenersFunction.accept(InterstitialAdPluginPluginEvent.FailedToLoad, adMobError)',
      '                notifyListenersFunction.accept(InterstitialAdPluginPluginEvent.FailedToLoad, FullScreenAdGuard.withRequestId(adMobError, call.getString("requestId")))',
      'InterstitialAdCallbackAndListeners.FailedToLoad',
    );
    interCallbacks = replaceExactOnce(
      interCallbacks,
      '    @JvmOverloads\n' +
        '    fun getInterstitialAdEventCallback(\n' +
        '        notifyListenersFunction: BiConsumer<String, JSObject>,\n' +
        '        onCompleted: Runnable? = null,\n' +
        '        paidCallback: InterstitialAdEventCallback? = null,\n' +
        '    ): InterstitialAdEventCallback {\n' +
        '        return object : InterstitialAdEventCallback {\n' +
        '            override fun onAdPaid(value: com.google.android.libraries.ads.mobile.sdk.common.AdValue) { paidCallback?.onAdPaid(value) }\n' +
        '            override fun onAdShowedFullScreenContent() {\n' +
        '                notifyListenersFunction.accept(InterstitialAdPluginPluginEvent.Showed, JSObject())\n' +
        '            }\n\n' +
        '            override fun onAdDismissedFullScreenContent() {\n' +
        '                onCompleted?.run()\n' +
        '                notifyListenersFunction.accept(InterstitialAdPluginPluginEvent.Dismissed, JSObject())\n' +
        '            }\n\n' +
        '            override fun onAdFailedToShowFullScreenContent(fullScreenContentError: FullScreenContentError) {\n' +
        '                onCompleted?.run()\n' +
        '                notifyListenersFunction.accept(\n' +
        '                    InterstitialAdPluginPluginEvent.FailedToShow,\n' +
        '                    AdMobPluginError(fullScreenContentError),\n' +
        '                )\n' +
        '            }\n' +
        '        }\n' +
        '    }',
      `    ${NATIVE_GUARD_MARKER}\n` +
        '    @JvmOverloads\n' +
        '    fun getInterstitialAdEventCallback(\n' +
        '        notifyListenersFunction: BiConsumer<String, JSObject>,\n' +
        '        onCompleted: Runnable? = null,\n' +
        '        paidCallback: InterstitialAdEventCallback? = null,\n' +
        '        requestId: String? = null,\n' +
        '    ): InterstitialAdEventCallback {\n' +
        '        return object : InterstitialAdEventCallback {\n' +
        '            override fun onAdPaid(value: com.google.android.libraries.ads.mobile.sdk.common.AdValue) { paidCallback?.onAdPaid(value) }\n' +
        '            override fun onAdShowedFullScreenContent() {\n' +
        '                notifyListenersFunction.accept(\n' +
        '                    InterstitialAdPluginPluginEvent.Showed,\n' +
        '                    FullScreenAdGuard.withRequestId(JSObject(), requestId),\n' +
        '                )\n' +
        '            }\n\n' +
        '            override fun onAdDismissedFullScreenContent() {\n' +
        '                onCompleted?.run()\n' +
        '                notifyListenersFunction.accept(\n' +
        '                    InterstitialAdPluginPluginEvent.Dismissed,\n' +
        '                    FullScreenAdGuard.withRequestId(JSObject(), requestId),\n' +
        '                )\n' +
        '            }\n\n' +
        '            override fun onAdFailedToShowFullScreenContent(fullScreenContentError: FullScreenContentError) {\n' +
        '                onCompleted?.run()\n' +
        '                notifyListenersFunction.accept(\n' +
        '                    InterstitialAdPluginPluginEvent.FailedToShow,\n' +
        '                    FullScreenAdGuard.withRequestId(AdMobPluginError(fullScreenContentError), requestId),\n' +
        '                )\n' +
        '            }\n' +
        '        }\n' +
        '    }',
      'InterstitialAdCallbackAndListeners.getInterstitialAdEventCallback',
    );
    fs.writeFileSync(interCallbacksPath, interCallbacks, 'utf8');
  }

  // 6. Patch RewardedAdCallbackAndListeners.kt to stamp requestId on load events.
  const rewardCallbacksPath = path.join(pluginJavaRoot, 'rewarded', 'RewardedAdCallbackAndListeners.kt');
  let rewardCallbacks = fs.readFileSync(rewardCallbacksPath, 'utf8');
  if (!rewardCallbacks.includes(NATIVE_GUARD_MARKER)) {
    rewardCallbacks = replaceExactOnce(
      rewardCallbacks,
      'import com.getcapacitor.community.admob.models.AdMobPluginError',
      `import com.getcapacitor.community.admob.helpers.FullScreenAdGuard\nimport com.getcapacitor.community.admob.models.AdMobPluginError`,
      'RewardedAdCallbackAndListeners.imports',
    );
    rewardCallbacks = replaceExactOnce(
      rewardCallbacks,
      '                notifyListenersFunction.accept(RewardAdPluginEvents.Loaded, adInfo)',
      `                ${NATIVE_GUARD_MARKER}\n                notifyListenersFunction.accept(RewardAdPluginEvents.Loaded, FullScreenAdGuard.withRequestId(adInfo, call.getString("requestId")))`,
      'RewardedAdCallbackAndListeners.Loaded',
    );
    rewardCallbacks = replaceExactOnce(
      rewardCallbacks,
      '                notifyListenersFunction.accept(RewardAdPluginEvents.FailedToLoad, adMobError)',
      '                notifyListenersFunction.accept(RewardAdPluginEvents.FailedToLoad, FullScreenAdGuard.withRequestId(adMobError, call.getString("requestId")))',
      'RewardedAdCallbackAndListeners.FailedToLoad',
    );
    fs.writeFileSync(rewardCallbacksPath, rewardCallbacks, 'utf8');
  }

  // 7. Expose getFullScreenAdState on AdMob.java for authoritative native reconciliation.
  const adMobJavaPath = path.join(pluginJavaRoot, 'AdMob.java');
  let adMobJava = fs.readFileSync(adMobJavaPath, 'utf8');
  if (!adMobJava.includes(NATIVE_GUARD_MARKER)) {
    adMobJava = replaceExactOnce(
      adMobJava,
      '    @PluginMethod\n    public void showRewardVideoAd(final PluginCall call) {\n        adRewardExecutor.showRewardVideoAd(call, this::notifyListeners);\n    }',
      '    @PluginMethod\n    public void showRewardVideoAd(final PluginCall call) {\n        adRewardExecutor.showRewardVideoAd(call, this::notifyListeners);\n    }\n\n' +
        `    ${NATIVE_GUARD_MARKER}\n` +
        '    @PluginMethod\n' +
        '    public void getFullScreenAdState(final PluginCall call) {\n' +
        '        call.resolve(com.getcapacitor.community.admob.helpers.FullScreenAdGuard.getState());\n' +
        '    }',
      'AdMob.getFullScreenAdState',
    );
    fs.writeFileSync(adMobJavaPath, adMobJava, 'utf8');
  }

  return {
    guardDestPath,
    patched: true,
  };
}

// Execute when run directly from CLI / GitHub Actions.
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  const targetDir = process.argv[2]
    ? path.resolve(process.cwd(), process.argv[2])
    : path.resolve(process.cwd(), 'android');
  const result = configureAndroidAdMob(targetDir, GOOGLE_TEST_ADMOB_APP_ID);
  const guardResult = patchCapacitorAdMobPlugin();
  console.log(
    `Configured AdMob Android manifest & Gradle placeholder safely (applicationId=${result.applicationId}, metaData=${result.metaDataCount}, defaultAppId=test, fullScreenGuard=${guardResult.patched}).`,
  );
}

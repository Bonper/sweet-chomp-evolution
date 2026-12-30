import {describe, expect, it} from 'vitest';
import {LEVELS} from '../data/levels';
import {FAMILY_IDS, getFamilyLine, MONSTERS} from '../data/monsters';
import {WORLDS} from '../data/worlds';
import {getTranslations} from '../i18n/translations';
import {
  ADMOB_INTERSTITIAL_POLICY,
  ADMOB_PRODUCTION_IDS,
  ADMOB_REWARD_CONFIG,
  ADMOB_TEST_IDS,
  resolveAdMobRuntimeConfig,
} from '../config/admobConfig';
import {CapacitorAdMobAdapter, type AdMobPluginLike} from '../services/adAdapters';
import {AdService, type AdProviderAdapter} from '../services/adService';
import {detectDeviceFromEnv} from '../services/deviceService';
import {
  calculateStarsForScore,
  claimAchievementReward,
  claimDailyReward,
  claimMissionReward,
  createDefaultSave,
  finalizeLevelResult,
  getPlayerLevelFromXp,
  isLevelUnlocked,
  isWorldUnlocked,
  mergeSaveWithDefaults,
  unlockMonsterWithCoins,
} from '../services/progressionService';

describe('Data Integrity (Monsters, Worlds, Levels)', () => {
  it('provides at least 15 original monster designs with 5 full 3-stage families', () => {
    expect(MONSTERS.length).toBeGreaterThanOrEqual(15);
    expect(FAMILY_IDS).toHaveLength(5);
    for (const fid of FAMILY_IDS) {
      const line = getFamilyLine(fid);
      expect(line.map((m) => m.stage)).toEqual([1, 2, 3]);
    }
  });

  it('provides 5 worlds and 20 playable levels with valid obstacle coordinates', () => {
    expect(WORLDS).toHaveLength(5);
    expect(LEVELS).toHaveLength(20);
    for (const lvl of LEVELS) {
      expect(lvl.targetScore).toBeGreaterThan(0);
      expect(lvl.starThresholds[0]).toBeLessThanOrEqual(lvl.starThresholds[1]);
      expect(lvl.starThresholds[1]).toBeLessThanOrEqual(lvl.starThresholds[2]);
      for (const obs of lvl.obstacles) {
        expect(obs.xRatio).toBeGreaterThan(0);
        expect(obs.xRatio).toBeLessThan(1);
        expect(obs.yRatio).toBeGreaterThan(0);
        expect(obs.yRatio).toBeLessThan(1);
      }
    }
  });
});

describe('Progression & Reward Calculations', () => {
  it('calculates stars and player levels accurately', () => {
    expect(calculateStarsForScore(300, [400, 600, 800])).toBe(0);
    expect(calculateStarsForScore(400, [400, 600, 800])).toBe(1);
    expect(calculateStarsForScore(650, [400, 600, 800])).toBe(2);
    expect(calculateStarsForScore(900, [400, 600, 800])).toBe(3);

    expect(getPlayerLevelFromXp(0).level).toBe(1);
    expect(getPlayerLevelFromXp(200).level).toBeGreaterThanOrEqual(2);
  });

  it('finalizes a winning level, updates missions, unlocks evolutions, and saves next level access', () => {
    const start = createDefaultSave('2026-12-29');
    expect(isLevelUnlocked(start, 'level_1')).toBe(true);
    expect(isLevelUnlocked(start, 'level_2')).toBe(false);

    const {nextSave, outcome} = finalizeLevelResult(
      start,
      {
        levelId: 'level_1',
        won: true,
        reason: 'completed',
        score: 750,
        coinsCollected: 30,
        sweetsEaten: 45,
        maxCombo: 7,
        evolutionsTriggered: 2,
        finalStage: 3,
        powerUpsCollected: 3,
        discoveredMonsterIds: ['mochi_puff', 'mochi_bloom'],
      },
      '2026-12-29',
    );

    expect(outcome.starsEarned).toBe(3);
    expect(outcome.isNewBest).toBe(true);
    expect(nextSave.coins).toBe(start.coins + outcome.totalCoinsAwarded);
    expect(nextSave.unlockedMonsterIds).toContain('mochi_bloom');
    expect(nextSave.levels.level_1.completed).toBe(true);
    expect(isLevelUnlocked(nextSave, 'level_2')).toBe(true);
    expect(isWorldUnlocked(nextSave, 'chocolate_valley')).toBe(false); // needs 4 stars
  });

  it('prevents duplicate daily reward claims and supports coin unlocks', () => {
    const save = createDefaultSave('2026-12-29');
    const first = claimDailyReward(save, '2026-12-29');
    expect(first.claimed).toBe(true);
    const second = claimDailyReward(first.nextSave, '2026-12-29');
    expect(second.claimed).toBe(false);

    const richSave = {...first.nextSave, coins: 300};
    const unlock = unlockMonsterWithCoins(richSave, 'cocoa_nib');
    expect(unlock.success).toBe(true);
    expect(unlock.nextSave.unlockedMonsterIds).toContain('cocoa_nib');
    expect(unlock.nextSave.coins).toBe(150);
  });

  it('claims completed daily missions and achievements cleanly', () => {
    const save = createDefaultSave('2026-12-29');
    const primed = {
      ...save,
      stats: {...save.stats, totalSweetsEaten: 50},
      dailyMissions: save.dailyMissions.map((m, idx) =>
        idx === 0 ? {...m, progress: m.target} : m,
      ),
    };

    const missionClaim = claimMissionReward(primed, primed.dailyMissions[0].id);
    expect(missionClaim.claimed).toBe(true);
    expect(claimMissionReward(missionClaim.nextSave, primed.dailyMissions[0].id).claimed).toBe(false);

    const achClaim = claimAchievementReward(missionClaim.nextSave, 'ach_first_bite');
    expect(achClaim.claimed).toBe(true);
  });

  it('restores partial saves safely without losing starter access', () => {
    const restored = mergeSaveWithDefaults({coins: 999, activeMonsterId: 'nonexistent_id'});
    expect(restored.coins).toBe(999);
    expect(restored.unlockedMonsterIds).toContain('mochi_puff');
    expect(restored.activeMonsterId).toBe('mochi_puff');
  });
});

describe('Device Detection & Platform Rules', () => {
  it('routes iPhone and iPad Safari & PWA to full game and never offers Android APK download', () => {
    const iphone = detectDeviceFromEnv(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
      5,
      false,
    );
    expect(iphone.platform).toBe('ios');
    expect(iphone.experience).toBe('game');
    expect(iphone.canOfferAndroidApk).toBe(false);
    expect(iphone.showIosHomeScreenGuide).toBe(true);

    const iphonePwa = detectDeviceFromEnv(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
      5,
      true,
    );
    expect(iphonePwa.experience).toBe('game');
    expect(iphonePwa.isStandalonePWA).toBe(true);
    expect(iphonePwa.canOfferAndroidApk).toBe(false);
    expect(iphonePwa.showIosHomeScreenGuide).toBe(false);

    const ipad = detectDeviceFromEnv(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
      5,
      false,
    );
    expect(ipad.platform).toBe('ipados');
    expect(ipad.experience).toBe('game');
    expect(ipad.canOfferAndroidApk).toBe(false);
  });

  it('routes Android browser and Android PWA to the minimal APK download landing page', () => {
    const androidBrowser = detectDeviceFromEnv(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/128.0 Mobile Safari/537.36',
      5,
      false,
    );
    expect(androidBrowser.platform).toBe('android');
    expect(androidBrowser.isNativeAndroid).toBe(false);
    expect(androidBrowser.experience).toBe('android_download');
    expect(androidBrowser.canOfferAndroidApk).toBe(true);
    expect(androidBrowser.showIosHomeScreenGuide).toBe(false);

    const androidPwa = detectDeviceFromEnv(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/128.0 Mobile Safari/537.36',
      5,
      true,
    );
    expect(androidPwa.experience).toBe('android_download');
    expect(androidPwa.isNativeAndroid).toBe(false);
  });

  it('routes installed native Android Capacitor APK directly to the full game without APK/PWA UI', () => {
    const nativeAndroid = detectDeviceFromEnv(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/128.0 Mobile Safari/537.36',
      5,
      false,
      {isNativePlatform: () => true, getPlatform: () => 'android'},
    );
    expect(nativeAndroid.platform).toBe('android');
    expect(nativeAndroid.isNativeApp).toBe(true);
    expect(nativeAndroid.isNativeAndroid).toBe(true);
    expect(nativeAndroid.experience).toBe('game');
    expect(nativeAndroid.canOfferAndroidApk).toBe(false);
    expect(nativeAndroid.showIosHomeScreenGuide).toBe(false);
  });

  it('routes desktop browsers directly to the full game', () => {
    const desktop = detectDeviceFromEnv(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/128.0 Safari/537.36',
      0,
      false,
    );
    expect(desktop.platform).toBe('desktop');
    expect(desktop.experience).toBe('game');
  });
});

describe('Localization (EN / VN)', () => {
  it('provides EvoBites branding and non-empty core labels for both English and Vietnamese', () => {
    const en = getTranslations('en');
    const vn = getTranslations('vn');
    expect(en.appName).toBe('EvoBites');
    expect(vn.appName).toBe('EvoBites');
    expect(en.home.playNow.length).toBeGreaterThan(0);
    expect(vn.home.playNow.length).toBeGreaterThan(0);
    expect(en.androidLanding.downloadButton).toBe('Download APK');
    expect(vn.androidLanding.downloadButton.length).toBeGreaterThan(0);
  });
});

describe('Advertising Safety & Callback Handling', () => {
  it('stays disabled by default and never simulates rewards', async () => {
    const service = new AdService();
    const res = await service.showRewarded('rewarded_double_coins');
    expect(res.shown).toBe(false);
    expect(res.rewarded).toBe(false);
    expect(res.reason).toBe('disabled');
  });

  it('blocks rewards when consent is missing or ad is skipped/failed', async () => {
    const fakeAdapter: AdProviderAdapter = {
      id: 'web',
      isAvailable: () => true,
      showBanner: async () => true,
      hideBanner: async () => {},
      showInterstitial: async () => ({shown: true, rewarded: false, message: 'ok'}),
      showRewarded: async () => ({
        shown: true,
        rewarded: false,
        reason: 'skipped',
        message: 'Closed early',
      }),
    };

    const service = new AdService(
      {
        provider: 'web',
        testMode: true,
        webPublisherId: 'pub-test-only',
        interstitialCooldownMs: 60_000,
        minLevelsBetweenInterstitials: 2,
      },
      fakeAdapter,
    );

    const noConsent = await service.showRewarded('rewarded_bonus_box');
    expect(noConsent.rewarded).toBe(false);
    expect(noConsent.reason).toBe('consent_required');

    service.setConsentStatus('accepted');
    const skipped = await service.showRewarded('rewarded_bonus_box');
    expect(skipped.rewarded).toBe(false);
    expect(skipped.reason).toBe('skipped');
  });

  it('enforces interstitial frequency caps between completed levels', async () => {
    const adapter: AdProviderAdapter = {
      id: 'web',
      isAvailable: () => true,
      showBanner: async () => true,
      hideBanner: async () => {},
      showInterstitial: async () => ({shown: true, rewarded: false, message: 'shown'}),
      showRewarded: async () => ({shown: true, rewarded: true, message: 'ok'}),
    };

    const service = new AdService(
      {
        provider: 'web',
        testMode: true,
        webPublisherId: 'pub-test-only',
        interstitialCooldownMs: 120_000,
        minLevelsBetweenInterstitials: 2,
      },
      adapter,
    );
    service.setConsentStatus('accepted');

    expect((await service.showInterstitialAtTransition('interstitial_level_end', 1000)).shown).toBe(
      false,
    );
    service.recordLevelCompleted();
    expect((await service.showInterstitialAtTransition('interstitial_level_end', 2000)).shown).toBe(
      false,
    );
    service.recordLevelCompleted();
    expect((await service.showInterstitialAtTransition('interstitial_level_end', 3000)).shown).toBe(
      true,
    );
    // Cooldown immediately blocks consecutive display
    service.recordLevelCompleted();
    service.recordLevelCompleted();
    expect((await service.showInterstitialAtTransition('interstitial_level_end', 10_000)).shown).toBe(
      false,
    );
  });
});

describe('Google AdMob Rewarded Integration (Android Capacitor)', () => {
  const createMockPlugin = (
    handlers: Partial<AdMobPluginLike> & {
      listeners?: Map<string, Array<(data?: unknown) => void>>;
      removedCount?: {value: number};
    } = {},
  ) => {
    const listeners = handlers.listeners ?? new Map<string, Array<(data?: unknown) => void>>();
    const removedCount = handlers.removedCount ?? {value: 0};
    const emit = (event: string, data?: unknown) => {
      for (const cb of listeners.get(event) ?? []) cb(data);
    };

    const plugin: AdMobPluginLike = {
      initialize: handlers.initialize ?? (async () => {}),
      requestConsentInfo:
        handlers.requestConsentInfo ??
        (async () => ({
          status: 'OBTAINED',
          isConsentFormAvailable: false,
          canRequestAds: true,
          privacyOptionsRequirementStatus: 'NOT_REQUIRED',
        })),
      showConsentForm: handlers.showConsentForm ?? (async () => ({status: 'OBTAINED', canRequestAds: true})),
      showPrivacyOptionsForm: handlers.showPrivacyOptionsForm ?? (async () => {}),
      prepareRewardVideoAd: handlers.prepareRewardVideoAd ?? (async () => ({})),
      showRewardVideoAd: handlers.showRewardVideoAd ?? (async () => ({type: 'Revive', amount: 1})),
      prepareInterstitial: handlers.prepareInterstitial ?? (async () => ({})),
      showInterstitial: handlers.showInterstitial ?? (async () => {}),
      addListener: async (eventName, cb) => {
        const list = listeners.get(eventName) ?? [];
        list.push(cb);
        listeners.set(eventName, list);
        return {
          remove: async () => {
            removedCount.value += 1;
          },
        };
      },
    };

    return {plugin, emit, removedCount};
  };

  it('defaults strictly to Google official test IDs and requires double opt-in for production IDs', () => {
    const def = resolveAdMobRuntimeConfig({});
    expect(def.isTesting).toBe(true);
    expect(def.adFormat).toBe('rewarded');
    expect(def.appId).toBe(ADMOB_TEST_IDS.appId);
    expect(def.rewardedAdUnitId).toBe(ADMOB_TEST_IDS.rewardedAdUnitId);
    expect(def.interstitialAdUnitId).toBe(ADMOB_TEST_IDS.interstitialAdUnitId);
    expect(def.rewardItem).toBe(ADMOB_REWARD_CONFIG.item);
    expect(def.rewardAmount).toBe(ADMOB_REWARD_CONFIG.amount);
    expect(ADMOB_INTERSTITIAL_POLICY.minLevelsBetweenInterstitials).toBe(3);
    expect(ADMOB_PRODUCTION_IDS.interstitialAdUnitId).toBeUndefined();

    // Setting only VITE_AD_TEST_MODE="false" still keeps test IDs safely active.
    const partial = resolveAdMobRuntimeConfig({VITE_AD_TEST_MODE: 'false'});
    expect(partial.isTesting).toBe(true);
    expect(partial.rewardedAdUnitId).toBe(ADMOB_TEST_IDS.rewardedAdUnitId);
    expect(partial.interstitialAdUnitId).toBe(ADMOB_TEST_IDS.interstitialAdUnitId);

    const prod = resolveAdMobRuntimeConfig({
      VITE_AD_TEST_MODE: 'false',
      VITE_ADMOB_ENABLE_PRODUCTION: 'true',
    });
    expect(prod.isTesting).toBe(false);
    expect(prod.appId).toBe(ADMOB_PRODUCTION_IDS.appId);
    expect(prod.rewardedAdUnitId).toBe(ADMOB_PRODUCTION_IDS.rewardedAdUnitId);
    expect(prod.interstitialAdUnitId).toBeUndefined();
  });

  it('never initializes or invokes native AdMob outside native Android', async () => {
    let loaderCalled = false;
    const adapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => false,
      pluginLoader: async () => {
        loaderCalled = true;
        return createMockPlugin().plugin;
      },
    });

    expect(adapter.isAvailable()).toBe(false);
    await adapter.initialize();
    const res = await adapter.showRewarded('rewarded_continue', true);
    expect(loaderCalled).toBe(false);
    expect(res.shown).toBe(false);
    expect(res.rewarded).toBe(false);
  });

  it('grants at most one verified reward even if duplicate Rewarded callbacks fire, and cleans up listeners', async () => {
    const mock = createMockPlugin({
      showRewardVideoAd: async () => {
        mock.emit('onRewardedVideoAdShowed');
        mock.emit('onRewardedVideoAdReward', {type: 'Revive', amount: 1});
        mock.emit('onRewardedVideoAdReward', {type: 'Revive', amount: 1});
        mock.emit('onRewardedVideoAdDismissed');
        return {type: 'Revive', amount: 1};
      },
    });

    const adapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      pluginLoader: async () => mock.plugin,
      loadTimeoutMs: 500,
      dismissFallbackMs: 200,
    });

    await adapter.initialize();
    const res = await adapter.showRewarded('rewarded_continue', true);
    expect(res.shown).toBe(true);
    expect(res.rewarded).toBe(true);
    expect(mock.removedCount.value).toBe(5);
  });

  it('never grants a reward when ad is closed early, fails to load, or fails to show', async () => {
    const skippedMock = createMockPlugin({
      showRewardVideoAd: async () => {
        skippedMock.emit('onRewardedVideoAdShowed');
        skippedMock.emit('onRewardedVideoAdDismissed');
        throw {code: 'REWARDED_AD_CANCELLED', message: 'closed'};
      },
    });
    const skippedAdapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      pluginLoader: async () => skippedMock.plugin,
      loadTimeoutMs: 500,
    });
    const skippedRes = await skippedAdapter.showRewarded('rewarded_continue', true);
    expect(skippedRes.rewarded).toBe(false);
    expect(skippedRes.reason).toBe('skipped');

    const failLoadMock = createMockPlugin({
      prepareRewardVideoAd: async () => {
        failLoadMock.emit('onRewardedVideoAdFailedToLoad', {code: 3, message: 'No fill'});
        throw new Error('No fill');
      },
    });
    const failLoadAdapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      pluginLoader: async () => failLoadMock.plugin,
      loadTimeoutMs: 500,
    });
    const failRes = await failLoadAdapter.showRewarded('rewarded_continue', true);
    expect(failRes.rewarded).toBe(false);
    expect(failRes.shown).toBe(false);
  });

  it('treats UMP as the sole consent authority on native Android (legacy essential_only does not override), and prevents concurrent calls', async () => {
    const mock = createMockPlugin({
      showRewardVideoAd: async () => {
        await new Promise((r) => setTimeout(r, 30));
        mock.emit('onRewardedVideoAdShowed');
        mock.emit('onRewardedVideoAdReward', {type: 'Revive', amount: 1});
        mock.emit('onRewardedVideoAdDismissed');
        return {type: 'Revive', amount: 1};
      },
    });
    const adapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      pluginLoader: async () => mock.plugin,
      loadTimeoutMs: 500,
    });
    await adapter.initialize();

    const service = new AdService(
      {
        provider: 'admob',
        testMode: true,
        admobAppId: ADMOB_TEST_IDS.appId,
        admobRewardedId: ADMOB_TEST_IDS.rewardedAdUnitId,
        interstitialCooldownMs: 120_000,
        minLevelsBetweenInterstitials: 3,
      },
      adapter,
    );

    // Legacy saved app-local 'essential_only' must NOT override UMP on native Android.
    service.setConsentStatus('essential_only');
    const [first, second] = await Promise.all([
      service.showRewarded('rewarded_continue'),
      service.showRewarded('rewarded_continue'),
    ]);
    expect(first.rewarded).toBe(true);
    expect(second.rewarded).toBe(false);
    expect(second.reason).toBe('in_progress');
  });

  it('keeps essential_only opt-out enforced on web/PWA without affecting Android UMP', async () => {
    const webAdapter: AdProviderAdapter = {
      id: 'web',
      isAvailable: () => true,
      showBanner: async () => false,
      hideBanner: async () => {},
      showInterstitial: async () => ({shown: true, rewarded: false, message: 'ok'}),
      showRewarded: async () => ({shown: true, rewarded: true, message: 'ok'}),
    };
    const webService = new AdService(
      {
        provider: 'web',
        testMode: true,
        webPublisherId: 'pub-test-only',
        interstitialCooldownMs: 120_000,
        minLevelsBetweenInterstitials: 3,
      },
      webAdapter,
    );
    webService.setConsentStatus('essential_only');
    const blocked = await webService.showRewarded('rewarded_bonus_box');
    expect(blocked.rewarded).toBe(false);
    expect(blocked.reason).toBe('consent_required');
  });

  it('shows standard interstitials only on native Android, cleans up listeners, and fails safely', async () => {
    let loaderCalled = false;
    const webAdapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => false,
      pluginLoader: async () => {
        loaderCalled = true;
        return createMockPlugin().plugin;
      },
    });
    const webRes = await webAdapter.showInterstitial('interstitial_level_end', true);
    expect(loaderCalled).toBe(false);
    expect(webRes.shown).toBe(false);

    const okMock = createMockPlugin({
      showInterstitial: async () => {
        okMock.emit('interstitialAdShowed');
        okMock.emit('interstitialAdDismissed');
      },
    });
    const okAdapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      interstitialAdUnitId: ADMOB_TEST_IDS.interstitialAdUnitId,
      pluginLoader: async () => okMock.plugin,
      interstitialLoadTimeoutMs: 500,
    });
    await okAdapter.initialize();
    const okRes = await okAdapter.showInterstitial('interstitial_level_end', true);
    expect(okRes.shown).toBe(true);
    expect(okRes.rewarded).toBe(false);
    expect(okMock.removedCount.value).toBe(4);

    const failMock = createMockPlugin({
      prepareInterstitial: async () => {
        failMock.emit('interstitialAdFailedToLoad', {code: 3, message: 'No fill'});
        throw new Error('No fill');
      },
    });
    const failAdapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      interstitialAdUnitId: ADMOB_TEST_IDS.interstitialAdUnitId,
      pluginLoader: async () => failMock.plugin,
      interstitialLoadTimeoutMs: 500,
    });
    const failRes = await failAdapter.showInterstitial('interstitial_level_end', true);
    expect(failRes.shown).toBe(false);
    expect(failRes.rewarded).toBe(false);

    // Production mode refuses to request an interstitial when no real ID is configured.
    const liveMissingAdapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      isTesting: false,
      interstitialAdUnitId: undefined,
      pluginLoader: async () => okMock.plugin,
    });
    const missingRes = await liveMissingAdapter.showInterstitial('interstitial_level_end', false);
    expect(missingRes.shown).toBe(false);
    expect(missingRes.reason).toBe('missing_credentials');
  });

  it('enforces 3-level interstitial cap, post-rewarded cooldown, consent, and shared mutex', async () => {
    let ensureCalls = 0;
    let umpCanRequest = false;
    const adapter: AdProviderAdapter = {
      id: 'admob',
      isAvailable: () => true,
      ensureConsentReady: async () => {
        ensureCalls += 1;
        return {
          checked: true,
          canRequestAds: umpCanRequest,
          privacyOptionsRequired: false,
          verificationFailed: false,
          status: umpCanRequest ? 'OBTAINED' : 'REQUIRED',
        };
      },
      getExternalConsentState: () => ({
        checked: true,
        canRequestAds: umpCanRequest,
        privacyOptionsRequired: false,
        verificationFailed: false,
        status: umpCanRequest ? 'OBTAINED' : 'REQUIRED',
      }),
      showBanner: async () => false,
      hideBanner: async () => {},
      showInterstitial: async () => {
        await new Promise((r) => setTimeout(r, 20));
        return {shown: true, rewarded: false, message: 'Interstitial dismissed.'};
      },
      showRewarded: async () => ({shown: true, rewarded: true, message: 'ok'}),
    };

    const service = new AdService(
      {
        provider: 'admob',
        testMode: true,
        admobAppId: ADMOB_TEST_IDS.appId,
        admobRewardedId: ADMOB_TEST_IDS.rewardedAdUnitId,
        admobInterstitialId: ADMOB_TEST_IDS.interstitialAdUnitId,
        interstitialCooldownMs: ADMOB_INTERSTITIAL_POLICY.cooldownMs,
        minLevelsBetweenInterstitials: ADMOB_INTERSTITIAL_POLICY.minLevelsBetweenInterstitials,
        postRewardedInterstitialCooldownMs: ADMOB_INTERSTITIAL_POLICY.postRewardedCooldownMs,
      },
      adapter,
    );

    // Never on launch / tutorial or after only 1-2 completed levels, and no UMP calls triggered.
    expect((await service.showInterstitialAtTransition('interstitial_level_end', 1_000)).shown).toBe(false);
    service.recordLevelCompleted();
    service.recordLevelCompleted();
    expect((await service.showInterstitialAtTransition('interstitial_level_end', 2_000)).shown).toBe(false);
    expect(ensureCalls).toBe(0);

    // Eligible on 3rd completed level, blocked when UMP does not permit ads.
    service.recordLevelCompleted();
    const deniedByUmp = await service.showInterstitialAtTransition('interstitial_level_end', 4_000);
    expect(deniedByUmp.shown).toBe(false);
    expect(deniedByUmp.reason).toBe('consent_required');

    // Once UMP permits ads, rewarded works and triggers 60s post-rewarded cooldown on interstitials.
    umpCanRequest = true;
    service.setConsentStatus('essential_only');
    expect((await service.showRewarded('rewarded_continue', 5_000)).rewarded).toBe(true);
    const blockedAfterReward = await service.showInterstitialAtTransition('interstitial_level_end', 10_000);
    expect(blockedAfterReward.shown).toBe(false);
    expect(blockedAfterReward.reason).toBe('cooldown_active');

    // Past post-rewarded cooldown, interstitial shows and blocks concurrent rewarded ads.
    const [interstitialRes, concurrentRewarded] = await Promise.all([
      service.showInterstitialAtTransition('interstitial_level_end', 200_000),
      service.showRewarded('rewarded_continue', 200_000),
    ]);
    expect(interstitialRes.shown).toBe(true);
    expect(concurrentRewarded.rewarded).toBe(false);
    expect(concurrentRewarded.reason).toBe('in_progress');
  });

  it('awaits in-flight startup UMP init and deduplicates concurrent initialization/consent calls', async () => {
    let initCalls = 0;
    let consentInfoCalls = 0;
    let showFormCalls = 0;

    const mock = createMockPlugin({
      initialize: async () => {
        initCalls += 1;
        await new Promise((r) => setTimeout(r, 25));
      },
      requestConsentInfo: async () => {
        consentInfoCalls += 1;
        await new Promise((r) => setTimeout(r, 25));
        return {
          status: 'OBTAINED',
          isConsentFormAvailable: false,
          canRequestAds: true,
          privacyOptionsRequirementStatus: 'REQUIRED',
        };
      },
      showConsentForm: async () => {
        showFormCalls += 1;
        return {status: 'OBTAINED', canRequestAds: true};
      },
      showRewardVideoAd: async () => {
        mock.emit('onRewardedVideoAdShowed');
        mock.emit('onRewardedVideoAdReward', {type: 'Revive', amount: 1});
        mock.emit('onRewardedVideoAdDismissed');
        return {type: 'Revive', amount: 1};
      },
    });

    const adapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      pluginLoader: async () => mock.plugin,
      loadTimeoutMs: 500,
    });
    const service = new AdService(
      {
        provider: 'admob',
        testMode: true,
        admobAppId: ADMOB_TEST_IDS.appId,
        admobRewardedId: ADMOB_TEST_IDS.rewardedAdUnitId,
        interstitialCooldownMs: 120_000,
        minLevelsBetweenInterstitials: 3,
      },
      adapter,
    );

    // Simulate startup initialization running in parallel with an early Revive tap.
    const initPromise = adapter.initialize();
    const consentPromise = adapter.ensureConsentReady();
    const revivePromise = service.showRewarded('rewarded_continue');

    const [, consent, revive] = await Promise.all([initPromise, consentPromise, revivePromise]);
    expect(initCalls).toBe(1);
    expect(consentInfoCalls).toBe(1);
    expect(showFormCalls).toBe(0);
    expect(consent.canRequestAds).toBe(true);
    expect(consent.privacyOptionsRequired).toBe(true);
    expect(revive.rewarded).toBe(true);
  });

  it('invokes loadAndShowConsentFormIfRequired even if isConsentFormAvailable is false/omitted and respects declined consent', async () => {
    let formCalls = 0;
    let formCanRequest = true;
    let formStatus = 'OBTAINED';

    const mock = createMockPlugin({
      requestConsentInfo: async () => ({
        status: 'REQUIRED',
        isConsentFormAvailable: false,
        canRequestAds: false,
        privacyOptionsRequirementStatus: 'REQUIRED',
      }),
      showConsentForm: async () => {
        formCalls += 1;
        return {
          status: formStatus,
          canRequestAds: formCanRequest,
        };
      },
    });

    const adapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      pluginLoader: async () => mock.plugin,
      consentRetryCooldownMs: 0,
    });

    // Granted after form: preserves initial privacyOptionsRequirementStatus even when form response omits it.
    const granted = await adapter.ensureConsentReady();
    expect(formCalls).toBe(1);
    expect(granted.canRequestAds).toBe(true);
    expect(granted.privacyOptionsRequired).toBe(true);

    // Declined after forced refresh (e.g. via Privacy Options): fails closed and blocks ad request.
    formCanRequest = false;
    formStatus = 'OBTAINED';
    const declined = await adapter.ensureConsentReady({forceRefresh: true});
    expect(formCalls).toBe(2);
    expect(declined.canRequestAds).toBe(false);
    expect(declined.verificationFailed).toBe(false);

    const blocked = await adapter.showRewarded('rewarded_continue', true);
    expect(blocked.shown).toBe(false);
    expect(blocked.rewarded).toBe(false);
    expect(blocked.reason).toBe('consent_required');
  });

  it('fails closed on transient UMP errors without permanently latching, throttles rapid retries, and recovers cleanly', async () => {
    let initCalls = 0;
    let attempt = 0;
    let prepareCalls = 0;

    const mock = createMockPlugin({
      initialize: async () => {
        initCalls += 1;
      },
      requestConsentInfo: async () => {
        attempt += 1;
        if (attempt === 1) {
          throw new Error('Trying to request consent info but the Activity is null');
        }
        return {
          status: 'NOT_REQUIRED',
          isConsentFormAvailable: false,
          canRequestAds: true,
          privacyOptionsRequirementStatus: 'NOT_REQUIRED',
        };
      },
      prepareRewardVideoAd: async () => {
        prepareCalls += 1;
        return {};
      },
      showRewardVideoAd: async () => {
        mock.emit('onRewardedVideoAdShowed');
        mock.emit('onRewardedVideoAdReward', {type: 'Revive', amount: 1});
        mock.emit('onRewardedVideoAdDismissed');
        return {type: 'Revive', amount: 1};
      },
    });

    const adapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      pluginLoader: async () => mock.plugin,
      consentRetryCooldownMs: 60,
    });

    // Startup transient failure: fails closed, never calls prepareRewardVideoAd.
    await adapter.initialize();
    const firstState = adapter.getExternalConsentState();
    expect(firstState.checked).toBe(false);
    expect(firstState.canRequestAds).toBe(false);
    expect(firstState.verificationFailed).toBe(true);

    // Immediate retry within cooldown does not hammer UMP and stays fail-closed.
    const throttled = await adapter.showRewarded('rewarded_continue', true);
    expect(attempt).toBe(1);
    expect(prepareCalls).toBe(0);
    expect(throttled.reason).toBe('consent_required');
    expect(throttled.message).toContain('Unable to verify');

    // After cooldown expires, retry succeeds WITHOUT re-initializing MobileAds SDK.
    await new Promise((r) => setTimeout(r, 70));
    const recovered = await adapter.showRewarded('rewarded_continue', true);
    expect(initCalls).toBe(1);
    expect(attempt).toBe(2);
    expect(prepareCalls).toBe(1);
    expect(recovered.rewarded).toBe(true);
  });

  it('keeps UMP consent retryable when form loading fails or status remains UNKNOWN without canRequestAds', async () => {
    let requestCalls = 0;
    let formShouldFail = true;

    const mock = createMockPlugin({
      requestConsentInfo: async () => {
        requestCalls += 1;
        return {
          status: 'UNKNOWN',
          isConsentFormAvailable: false,
          canRequestAds: false,
          privacyOptionsRequirementStatus: 'UNKNOWN',
        };
      },
      showConsentForm: async () => {
        if (formShouldFail) {
          throw new Error('Network error loading consent form');
        }
        return {
          status: 'NOT_REQUIRED',
          canRequestAds: true,
          privacyOptionsRequirementStatus: 'NOT_REQUIRED',
        };
      },
    });

    const adapter = new CapacitorAdMobAdapter({
      isNativeAndroidOverride: () => true,
      pluginLoader: async () => mock.plugin,
      consentRetryCooldownMs: 0,
    });

    const failState = await adapter.ensureConsentReady();
    expect(failState.canRequestAds).toBe(false);
    expect(failState.verificationFailed).toBe(true);

    formShouldFail = false;
    const retryState = await adapter.ensureConsentReady();
    expect(requestCalls).toBe(2);
    expect(retryState.checked).toBe(true);
    expect(retryState.canRequestAds).toBe(true);
    expect(retryState.verificationFailed).toBe(false);
  });
});

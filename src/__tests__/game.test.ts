import {describe, expect, it} from 'vitest';
import {LEVELS} from '../data/levels';
import {FAMILY_IDS, getFamilyLine, MONSTERS} from '../data/monsters';
import {WORLDS} from '../data/worlds';
import {getTranslations} from '../i18n/translations';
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

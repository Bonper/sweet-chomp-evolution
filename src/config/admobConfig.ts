/**
 * Official Google AdMob configuration for EvoBites (Android Capacitor only).
 *
 * Ad format: Standard Rewarded Video (NOT Rewarded Interstitial).
 * Reward: 1 Revive per verified completion of a voluntary rewarded ad.
 *
 * Safety rule: Development, automated tests, and default builds ALWAYS use
 * Google's official TEST IDs. Production IDs are isolated here and require
 * an explicit double opt-in via environment variables before live ads can run:
 *   VITE_AD_TEST_MODE="false"
 *   VITE_ADMOB_ENABLE_PRODUCTION="true"
 */

export const ADMOB_AD_FORMAT = 'rewarded' as const;

export const ADMOB_REWARD_CONFIG = {
  item: 'Revive',
  amount: 1,
} as const;

/**
 * Official Google sample/test IDs for Android.
 * Safe to use during development, QA, and automated testing.
 * https://developers.google.com/admob/android/test-ads
 */
export const ADMOB_TEST_IDS = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  rewardedAdUnitId: 'ca-app-pub-3940256099942544/5224354917',
} as const;

/**
 * Owner's official production AdMob IDs for EvoBites (com.sweetchomp.evolution).
 * Kept strictly separated from test IDs and inactive while test mode is enabled.
 */
export const ADMOB_PRODUCTION_IDS = {
  appId: 'ca-app-pub-5030212904256763~1471875942',
  rewardedAdUnitId: 'ca-app-pub-5030212904256763/7237695172',
} as const;

export interface AdMobRuntimeConfig {
  appId: string;
  rewardedAdUnitId: string;
  isTesting: boolean;
  adFormat: typeof ADMOB_AD_FORMAT;
  rewardItem: string;
  rewardAmount: number;
}

export function resolveAdMobRuntimeConfig(
  envOverride?: Record<string, string | undefined>,
): AdMobRuntimeConfig {
  const env =
    envOverride ??
    (import.meta as unknown as {env?: Record<string, string | undefined>}).env ??
    {};

  // Double opt-in guard prevents accidental live ads during development or testing.
  const productionOptIn =
    env.VITE_AD_TEST_MODE === 'false' && env.VITE_ADMOB_ENABLE_PRODUCTION === 'true';

  if (productionOptIn) {
    return {
      appId: env.VITE_ADMOB_APP_ID || ADMOB_PRODUCTION_IDS.appId,
      rewardedAdUnitId: env.VITE_ADMOB_REWARDED_ID || ADMOB_PRODUCTION_IDS.rewardedAdUnitId,
      isTesting: false,
      adFormat: ADMOB_AD_FORMAT,
      rewardItem: ADMOB_REWARD_CONFIG.item,
      rewardAmount: ADMOB_REWARD_CONFIG.amount,
    };
  }

  return {
    appId: ADMOB_TEST_IDS.appId,
    rewardedAdUnitId: env.VITE_ADMOB_TEST_REWARDED_ID || ADMOB_TEST_IDS.rewardedAdUnitId,
    isTesting: true,
    adFormat: ADMOB_AD_FORMAT,
    rewardItem: ADMOB_REWARD_CONFIG.item,
    rewardAmount: ADMOB_REWARD_CONFIG.amount,
  };
}

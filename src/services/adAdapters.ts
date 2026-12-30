import {ADMOB_TEST_IDS} from '../config/admobConfig';
import type {
  AdPlacement,
  AdProviderAdapter,
  AdShowResult,
  ExternalConsentState,
} from './adService';
import {detectNativeCapacitorPlatform, type CapacitorRuntimeLike} from './deviceService';

/**
 * Integration interface for approved web advertising SDKs (e.g., Google AdSense /
 * H5 Games Ads). Intentionally ships disabled without invented credentials.
 */
export class WebAdAdapter implements AdProviderAdapter {
  public readonly id = 'web' as const;

  public isAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    // Check whether an approved global web ad SDK bridge has been loaded externally.
    return Boolean((window as unknown as {sweetChompWebAds?: unknown}).sweetChompWebAds);
  }

  public async showBanner(placement: AdPlacement, testMode: boolean): Promise<boolean> {
    const bridge = (window as unknown as {
      sweetChompWebAds?: {showBanner?: (p: string, t: boolean) => Promise<boolean>};
    }).sweetChompWebAds;
    if (!bridge?.showBanner) return false;
    return bridge.showBanner(placement, testMode);
  }

  public async hideBanner(): Promise<void> {
    const bridge = (window as unknown as {
      sweetChompWebAds?: {hideBanner?: () => Promise<void>};
    }).sweetChompWebAds;
    await bridge?.hideBanner?.();
  }

  public async showInterstitial(placement: AdPlacement, testMode: boolean): Promise<AdShowResult> {
    const bridge = (window as unknown as {
      sweetChompWebAds?: {showInterstitial?: (p: string, t: boolean) => Promise<AdShowResult>};
    }).sweetChompWebAds;
    if (!bridge?.showInterstitial) {
      return {shown: false, rewarded: false, reason: 'provider_unavailable', message: 'Web ad SDK unavailable.'};
    }
    return bridge.showInterstitial(placement, testMode);
  }

  public async showRewarded(placement: AdPlacement, testMode: boolean): Promise<AdShowResult> {
    const bridge = (window as unknown as {
      sweetChompWebAds?: {showRewarded?: (p: string, t: boolean) => Promise<AdShowResult>};
    }).sweetChompWebAds;
    if (!bridge?.showRewarded) {
      return {shown: false, rewarded: false, reason: 'provider_unavailable', message: 'Rewarded web ad unavailable.'};
    }
    return bridge.showRewarded(placement, testMode);
  }
}

export interface PluginListenerHandleLike {
  remove: () => Promise<void>;
}

export interface AdMobRewardEventLike {
  type?: string;
  amount?: number;
}

export interface AdMobConsentInfoLike {
  status?: string;
  isConsentFormAvailable?: boolean;
  canRequestAds?: boolean;
  privacyOptionsRequirementStatus?: string;
}

export interface AdMobPluginLike {
  initialize: (options?: {
    initializeForTesting?: boolean;
    coarseLocationCollectionEnabled?: boolean;
    tagForChildDirectedTreatment?: boolean;
    tagForUnderAgeOfConsent?: boolean;
    maxAdContentRating?: string;
  }) => Promise<void>;
  requestConsentInfo: (options?: {tagForUnderAgeOfConsent?: boolean}) => Promise<AdMobConsentInfoLike>;
  showConsentForm: () => Promise<AdMobConsentInfoLike>;
  showPrivacyOptionsForm: () => Promise<void>;
  prepareRewardVideoAd: (options: {
    adId: string;
    isTesting?: boolean;
    npa?: boolean;
    immersiveMode?: boolean;
  }) => Promise<unknown>;
  showRewardVideoAd: (options?: {adId?: string}) => Promise<AdMobRewardEventLike | null>;
  prepareInterstitial: (options: {
    adId: string;
    isTesting?: boolean;
    npa?: boolean;
    immersiveMode?: boolean;
  }) => Promise<unknown>;
  showInterstitial: (options?: {adId?: string}) => Promise<void>;
  addListener: (
    eventName: string,
    listenerFunc: (data?: unknown) => void,
  ) => Promise<PluginListenerHandleLike>;
}

export interface AdMobAdapterOptions {
  rewardedAdUnitId?: string;
  interstitialAdUnitId?: string;
  isTesting?: boolean;
  loadTimeoutMs?: number;
  interstitialLoadTimeoutMs?: number;
  dismissFallbackMs?: number;
  consentRetryCooldownMs?: number;
  /** Optional injection hooks for automated unit testing without native runtime. */
  pluginLoader?: () => Promise<AdMobPluginLike>;
  isNativeAndroidOverride?: () => boolean;
}

// Event names match @capacitor-community/admob v9 RewardAdPluginEvents enum values.
const REWARD_EVENTS = {
  loaded: 'onRewardedVideoAdLoaded',
  failedToLoad: 'onRewardedVideoAdFailedToLoad',
  showed: 'onRewardedVideoAdShowed',
  failedToShow: 'onRewardedVideoAdFailedToShow',
  dismissed: 'onRewardedVideoAdDismissed',
  rewarded: 'onRewardedVideoAdReward',
} as const;

// Event names match @capacitor-community/admob v9 InterstitialAdPluginEvents enum values.
const INTERSTITIAL_EVENTS = {
  loaded: 'interstitialAdLoaded',
  failedToLoad: 'interstitialAdFailedToLoad',
  showed: 'interstitialAdShowed',
  failedToShow: 'interstitialAdFailedToShow',
  dismissed: 'interstitialAdDismissed',
} as const;

const DEFAULT_LOAD_TIMEOUT_MS = 15_000;
const DEFAULT_INTERSTITIAL_LOAD_TIMEOUT_MS = 10_000;
const DEFAULT_DISMISS_FALLBACK_MS = 1_500;
const DEFAULT_CONSENT_RETRY_COOLDOWN_MS = 3_000;

export function isNativeAndroidRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as {Capacitor?: CapacitorRuntimeLike}).Capacitor ?? null;
  const detected = detectNativeCapacitorPlatform(cap);
  return detected.isNative && detected.platform === 'android';
}

async function defaultLoadAdMobPlugin(): Promise<AdMobPluginLike> {
  // Dynamically imported strictly on native Android so web/iOS/desktop never invoke native AdMob SDK.
  const mod = await import('@capacitor-community/admob');
  return mod.AdMob as unknown as AdMobPluginLike;
}

/**
 * Google AdMob adapter for Capacitor Android (@capacitor-community/admob v9).
 *
 * Uses the STANDARD Rewarded ad format (NOT Rewarded Interstitial).
 * Strictly inactive on Android browsers, iPhone/iPad, and desktop browsers.
 */
export class CapacitorAdMobAdapter implements AdProviderAdapter {
  public readonly id = 'admob' as const;

  private readonly rewardedAdUnitId: string;
  private readonly interstitialAdUnitId?: string;
  private readonly isTesting: boolean;
  private readonly loadTimeoutMs: number;
  private readonly interstitialLoadTimeoutMs: number;
  private readonly dismissFallbackMs: number;
  private readonly consentRetryCooldownMs: number;
  private readonly pluginLoader: () => Promise<AdMobPluginLike>;
  private readonly checkNativeAndroid: () => boolean;

  private plugin: AdMobPluginLike | null = null;
  private sdkInitialized = false;
  private initPromise: Promise<void> | null = null;
  private consentResolved = false;
  private consentPromise: Promise<ExternalConsentState> | null = null;
  private lastConsentAttemptAt = 0;
  private inFlight = false;
  private consentState: ExternalConsentState = {
    checked: false,
    canRequestAds: false,
    privacyOptionsRequired: false,
    verificationFailed: false,
    status: 'UNKNOWN',
  };
  private preferNonPersonalizedAds = true;

  constructor(options: AdMobAdapterOptions = {}) {
    this.isTesting = options.isTesting ?? true;
    this.rewardedAdUnitId = options.rewardedAdUnitId || ADMOB_TEST_IDS.rewardedAdUnitId;
    this.interstitialAdUnitId = this.isTesting
      ? options.interstitialAdUnitId || ADMOB_TEST_IDS.interstitialAdUnitId
      : options.interstitialAdUnitId;
    this.loadTimeoutMs = options.loadTimeoutMs ?? DEFAULT_LOAD_TIMEOUT_MS;
    this.interstitialLoadTimeoutMs =
      options.interstitialLoadTimeoutMs ?? DEFAULT_INTERSTITIAL_LOAD_TIMEOUT_MS;
    this.dismissFallbackMs = options.dismissFallbackMs ?? DEFAULT_DISMISS_FALLBACK_MS;
    this.consentRetryCooldownMs =
      options.consentRetryCooldownMs ?? DEFAULT_CONSENT_RETRY_COOLDOWN_MS;
    this.pluginLoader = options.pluginLoader ?? defaultLoadAdMobPlugin;
    this.checkNativeAndroid = options.isNativeAndroidOverride ?? isNativeAndroidRuntime;
  }

  public isAvailable(): boolean {
    return this.checkNativeAndroid();
  }

  public getExternalConsentState(): ExternalConsentState {
    return {...this.consentState};
  }

  public async initialize(): Promise<void> {
    if (!this.checkNativeAndroid()) return;
    if (this.initPromise) return this.initPromise;
    if (this.sdkInitialized) {
      await this.ensureConsentReady();
      return;
    }

    this.initPromise = (async () => {
      try {
        const plugin = await this.pluginLoader();
        this.plugin = plugin;

        await plugin.initialize({
          initializeForTesting: this.isTesting,
          coarseLocationCollectionEnabled: false,
          tagForChildDirectedTreatment: false,
          tagForUnderAgeOfConsent: false,
          maxAdContentRating: 'General',
        });
        this.sdkInitialized = true;

        await this.refreshUmpConsent(plugin, {force: true});
      } catch {
        this.sdkInitialized = false;
        this.consentResolved = false;
        this.consentState = {
          checked: false,
          canRequestAds: false,
          privacyOptionsRequired: false,
          verificationFailed: true,
          status: 'UNKNOWN',
        };
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  /**
   * Ensures SDK initialization and UMP consent verification have been attempted.
   * Deduplicates concurrent callers, safely retries after transient failures,
   * and strictly fails closed whenever UMP cannot confirm ad-request permission.
   */
  public async ensureConsentReady(
    options: {forceRefresh?: boolean} = {},
  ): Promise<ExternalConsentState> {
    if (!this.checkNativeAndroid()) {
      return {...this.consentState};
    }

    if (this.initPromise) {
      await this.initPromise;
      if (!options.forceRefresh && this.consentResolved) {
        return {...this.consentState};
      }
    }

    if (!this.sdkInitialized || !this.plugin) {
      await this.initialize();
      return {...this.consentState};
    }

    if (!options.forceRefresh && this.consentResolved) {
      return {...this.consentState};
    }

    return this.refreshUmpConsent(this.plugin, {force: Boolean(options.forceRefresh)});
  }

  private async refreshUmpConsent(
    plugin: AdMobPluginLike,
    options: {force?: boolean} = {},
  ): Promise<ExternalConsentState> {
    if (this.consentPromise) {
      return this.consentPromise;
    }

    const now = Date.now();
    if (
      !options.force &&
      this.lastConsentAttemptAt > 0 &&
      now - this.lastConsentAttemptAt < this.consentRetryCooldownMs
    ) {
      return {...this.consentState};
    }

    this.lastConsentAttemptAt = now;
    this.consentPromise = (async () => {
      try {
        let info = await plugin.requestConsentInfo({tagForUnderAgeOfConsent: false});
        const initialPrivacyReq = info?.privacyOptionsRequirementStatus;

        // AdConsentExecutor.showConsentForm() delegates directly to Google's
        // UserMessagingPlatform.loadAndShowConsentFormIfRequired(). Invoke it whenever
        // consent is not yet confirmed as permitted so we do not skip a required form
        // due to a missing isConsentFormAvailable flag or an unexpected status string.
        const needsFormCheck =
          !info?.canRequestAds || info?.status === 'REQUIRED' || info?.status === 'UNKNOWN';

        if (needsFormCheck) {
          const formResult = await plugin.showConsentForm();
          if (formResult) {
            info = {
              ...info,
              ...formResult,
              privacyOptionsRequirementStatus:
                formResult.privacyOptionsRequirementStatus ?? initialPrivacyReq,
            };
          }
        }

        const status = info?.status ?? 'UNKNOWN';
        const canRequest = Boolean(info?.canRequestAds);
        const privacyRequired = info?.privacyOptionsRequirementStatus === 'REQUIRED';

        // Keep retryable when UMP still reports UNKNOWN/REQUIRED without permitting ads
        // so transient form-loading issues do not permanently lock the session.
        const cleanlyResolved =
          canRequest || status === 'OBTAINED' || status === 'NOT_REQUIRED';

        this.consentResolved = cleanlyResolved;
        this.consentState = {
          checked: true,
          canRequestAds: canRequest,
          privacyOptionsRequired: privacyRequired,
          verificationFailed: false,
          status,
        };
        // Default to non-personalized ads unless UMP explicitly reports OBTAINED.
        this.preferNonPersonalizedAds = status !== 'OBTAINED';
      } catch {
        // Fail closed on any UMP/Activity/network error, but allow safe retry later.
        this.consentResolved = false;
        this.consentState = {
          checked: false,
          canRequestAds: false,
          privacyOptionsRequired: false,
          verificationFailed: true,
          status: 'UNKNOWN',
        };
        this.preferNonPersonalizedAds = true;
      } finally {
        this.consentPromise = null;
      }
      return {...this.consentState};
    })();

    return this.consentPromise;
  }

  public async showPrivacyOptionsForm(): Promise<boolean> {
    if (!this.checkNativeAndroid()) return false;
    try {
      await this.initialize();
      if (!this.plugin) return false;
      await this.plugin.showPrivacyOptionsForm();
      await this.refreshUmpConsent(this.plugin, {force: true});
      return true;
    } catch {
      return false;
    }
  }

  public async showBanner(_placement: AdPlacement, _testMode: boolean): Promise<boolean> {
    // Banner ads are intentionally not enabled; only voluntary standard Rewarded ads are used.
    return false;
  }

  public async hideBanner(): Promise<void> {
    // No-op while banners are unused.
  }

  public async showInterstitial(_placement: AdPlacement, testMode: boolean): Promise<AdShowResult> {
    if (!this.checkNativeAndroid()) {
      return {
        shown: false,
        rewarded: false,
        reason: 'provider_unavailable',
        message: 'Interstitial ads are only available in the EvoBites Android app.',
      };
    }

    if (this.inFlight) {
      return {
        shown: false,
        rewarded: false,
        reason: 'in_progress',
        message: 'Another ad is already displaying.',
      };
    }

    const useTesting = this.isTesting || testMode;
    const adId = useTesting
      ? ADMOB_TEST_IDS.interstitialAdUnitId
      : this.interstitialAdUnitId;
    if (!adId) {
      return {
        shown: false,
        rewarded: false,
        reason: 'missing_credentials',
        message: 'Interstitial ad unit is not configured.',
      };
    }

    this.inFlight = true;
    const handles: PluginListenerHandleLike[] = [];
    let loadTimer: ReturnType<typeof setTimeout> | null = null;

    try {
      const consent = await this.ensureConsentReady();
      const plugin = this.plugin;
      if (!this.sdkInitialized || !plugin) {
        return {
          shown: false,
          rewarded: false,
          reason: 'provider_unavailable',
          message: 'Interstitial ad unavailable.',
        };
      }

      if (!consent.canRequestAds) {
        return {
          shown: false,
          rewarded: false,
          reason: 'consent_required',
          message: consent.verificationFailed
            ? 'Unable to verify ad privacy settings right now. Please try again later.'
            : 'Ads are currently unavailable based on your privacy choices.',
        };
      }

      let settled = false;
      let adShown = false;

      const resultPromise = new Promise<AdShowResult>((resolve) => {
        const settle = (result: AdShowResult) => {
          if (settled) return;
          settled = true;
          if (loadTimer) {
            clearTimeout(loadTimer);
            loadTimer = null;
          }
          resolve(result);
        };

        const register = async () => {
          handles.push(
            await plugin.addListener(INTERSTITIAL_EVENTS.showed, () => {
              adShown = true;
              if (loadTimer) {
                clearTimeout(loadTimer);
                loadTimer = null;
              }
            }),
          );

          handles.push(
            await plugin.addListener(INTERSTITIAL_EVENTS.dismissed, () => {
              settle({
                shown: true,
                rewarded: false,
                message: 'Interstitial dismissed.',
              });
            }),
          );

          handles.push(
            await plugin.addListener(INTERSTITIAL_EVENTS.failedToLoad, () => {
              settle({
                shown: false,
                rewarded: false,
                reason: 'provider_unavailable',
                message: 'Interstitial ad unavailable.',
              });
            }),
          );

          handles.push(
            await plugin.addListener(INTERSTITIAL_EVENTS.failedToShow, () => {
              settle({
                shown: false,
                rewarded: false,
                reason: 'failed',
                message: 'Interstitial ad could not be shown.',
              });
            }),
          );
        };

        loadTimer = setTimeout(() => {
          settle({
            shown: false,
            rewarded: false,
            reason: 'provider_unavailable',
            message: 'Interstitial ad timed out.',
          });
        }, this.interstitialLoadTimeoutMs);

        register()
          .then(async () => {
            if (settled) return;
            await plugin.prepareInterstitial({
              adId,
              isTesting: useTesting,
              npa: this.preferNonPersonalizedAds,
              immersiveMode: true,
            });
            if (settled) return;
            await plugin.showInterstitial({adId});
          })
          .catch(() => {
            settle({
              shown: adShown,
              rewarded: false,
              reason: 'failed',
              message: 'Interstitial ad unavailable.',
            });
          });
      });

      return await resultPromise;
    } finally {
      if (loadTimer) clearTimeout(loadTimer);
      await Promise.allSettled(handles.map((handle) => handle.remove()));
      this.inFlight = false;
    }
  }

  public async showRewarded(_placement: AdPlacement, testMode: boolean): Promise<AdShowResult> {
    if (!this.checkNativeAndroid()) {
      return {
        shown: false,
        rewarded: false,
        reason: 'provider_unavailable',
        message: 'Rewarded ads are only available in the EvoBites Android app.',
      };
    }

    if (this.inFlight) {
      return {
        shown: false,
        rewarded: false,
        reason: 'in_progress',
        message: 'An ad is already loading. Please wait a moment.',
      };
    }

    this.inFlight = true;
    const handles: PluginListenerHandleLike[] = [];
    let loadTimer: ReturnType<typeof setTimeout> | null = null;
    let dismissTimer: ReturnType<typeof setTimeout> | null = null;

    try {
      const consent = await this.ensureConsentReady();
      const plugin = this.plugin;
      if (!this.sdkInitialized || !plugin) {
        return {
          shown: false,
          rewarded: false,
          reason: 'provider_unavailable',
          message: 'No ad is available right now. Please try again later.',
        };
      }

      if (!consent.canRequestAds) {
        return {
          shown: false,
          rewarded: false,
          reason: 'consent_required',
          message: consent.verificationFailed
            ? 'Unable to verify ad privacy settings right now. Please try again later.'
            : 'Ads are currently unavailable based on your privacy choices.',
        };
      }

      const adId = this.isTesting || testMode ? ADMOB_TEST_IDS.rewardedAdUnitId : this.rewardedAdUnitId;
      const useTesting = this.isTesting || testMode;

      let settled = false;
      let rewardEarned = false;
      let adShown = false;

      const resultPromise = new Promise<AdShowResult>((resolve) => {
        const settle = (result: AdShowResult) => {
          if (settled) return;
          settled = true;
          if (loadTimer) {
            clearTimeout(loadTimer);
            loadTimer = null;
          }
          if (dismissTimer) {
            clearTimeout(dismissTimer);
            dismissTimer = null;
          }
          resolve(result);
        };

        const register = async () => {
          handles.push(
            await plugin.addListener(REWARD_EVENTS.showed, () => {
              adShown = true;
              if (loadTimer) {
                clearTimeout(loadTimer);
                loadTimer = null;
              }
            }),
          );

          handles.push(
            await plugin.addListener(REWARD_EVENTS.rewarded, (data) => {
              const reward = data as AdMobRewardEventLike | undefined;
              // Guard against duplicate reward callbacks: flip true at most once per ad view.
              if (!rewardEarned && (reward?.amount ?? 0) > 0) {
                rewardEarned = true;
              }
            }),
          );

          handles.push(
            await plugin.addListener(REWARD_EVENTS.dismissed, () => {
              if (rewardEarned) {
                settle({
                  shown: true,
                  rewarded: true,
                  message: 'Verified AdMob reward received.',
                });
              } else {
                settle({
                  shown: adShown,
                  rewarded: false,
                  reason: 'skipped',
                  message: 'Ad was closed before completion, so no revive was granted.',
                });
              }
            }),
          );

          handles.push(
            await plugin.addListener(REWARD_EVENTS.failedToLoad, () => {
              settle({
                shown: false,
                rewarded: false,
                reason: 'provider_unavailable',
                message: 'No ad is available right now. Please try again later.',
              });
            }),
          );

          handles.push(
            await plugin.addListener(REWARD_EVENTS.failedToShow, () => {
              settle({
                shown: false,
                rewarded: false,
                reason: 'failed',
                message: 'Unable to play the ad right now. Please try again later.',
              });
            }),
          );
        };

        loadTimer = setTimeout(() => {
          settle({
            shown: false,
            rewarded: false,
            reason: 'provider_unavailable',
            message: 'Ad took too long to load. Please try again later.',
          });
        }, this.loadTimeoutMs);

        register()
          .then(async () => {
            if (settled) return;
            await plugin.prepareRewardVideoAd({
              adId,
              isTesting: useTesting,
              npa: this.preferNonPersonalizedAds,
              immersiveMode: true,
            });
            if (settled) return;

            const rewardItem = await plugin.showRewardVideoAd({adId});
            // In @capacitor-community/admob v9, showRewardVideoAd resolves on user earned reward
            // before Dismissed fires. Record reward idempotently and allow Dismissed to finish cleanly.
            if (!rewardEarned && (rewardItem?.amount ?? 0) > 0) {
              rewardEarned = true;
            }
            if (rewardEarned && !settled) {
              dismissTimer = setTimeout(() => {
                settle({
                  shown: true,
                  rewarded: true,
                  message: 'Verified AdMob reward received.',
                });
              }, this.dismissFallbackMs);
            }
          })
          .catch((err: unknown) => {
            const errCode =
              typeof err === 'object' && err !== null && 'code' in err
                ? String((err as {code?: unknown}).code ?? '')
                : '';
            if (errCode === 'REWARDED_AD_CANCELLED') {
              settle({
                shown: adShown,
                rewarded: false,
                reason: 'skipped',
                message: 'Ad was closed before completion, so no revive was granted.',
              });
              return;
            }
            settle({
              shown: false,
              rewarded: false,
              reason: 'failed',
              message: 'No ad is available right now. Please try again later.',
            });
          });
      });

      return await resultPromise;
    } finally {
      if (loadTimer) clearTimeout(loadTimer);
      if (dismissTimer) clearTimeout(dismissTimer);
      await Promise.allSettled(handles.map((handle) => handle.remove()));
      this.inFlight = false;
    }
  }
}

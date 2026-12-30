
import {ADMOB_TEST_IDS} from '../config/admobConfig';
import type {
  AdPlacement,
  AdProviderAdapter,
  AdShowResult,
  ExternalConsentState,
} from './adService';
import {
  detectNativeCapacitorPlatform,
  type CapacitorRuntimeLike,
} from './deviceService';

/**
 * Integration interface for approved web advertising SDKs.
 * Intentionally ships disabled without approved credentials.
 */
export class WebAdAdapter implements AdProviderAdapter {
  public readonly id = 'web' as const;

  public isAvailable(): boolean {
    if (typeof window === 'undefined') return false;

    return Boolean(
      (window as unknown as {sweetChompWebAds?: unknown}).sweetChompWebAds,
    );
  }

  public async showBanner(
    placement: AdPlacement,
    testMode: boolean,
  ): Promise<boolean> {
    const bridge = (window as unknown as {
      sweetChompWebAds?: {
        showBanner?: (p: string, t: boolean) => Promise<boolean>;
      };
    }).sweetChompWebAds;

    if (!bridge?.showBanner) return false;

    return bridge.showBanner(placement, testMode);
  }

  public async hideBanner(): Promise<void> {
    const bridge = (window as unknown as {
      sweetChompWebAds?: {
        hideBanner?: () => Promise<void>;
      };
    }).sweetChompWebAds;

    await bridge?.hideBanner?.();
  }

  public async showInterstitial(
    placement: AdPlacement,
    testMode: boolean,
  ): Promise<AdShowResult> {
    const bridge = (window as unknown as {
      sweetChompWebAds?: {
        showInterstitial?: (
          p: string,
          t: boolean,
        ) => Promise<AdShowResult>;
      };
    }).sweetChompWebAds;

    if (!bridge?.showInterstitial) {
      return {
        shown: false,
        rewarded: false,
        reason: 'provider_unavailable',
        message: 'Web ad SDK unavailable.',
      };
    }

    return bridge.showInterstitial(placement, testMode);
  }

  public async showRewarded(
    placement: AdPlacement,
    testMode: boolean,
  ): Promise<AdShowResult> {
    const bridge = (window as unknown as {
      sweetChompWebAds?: {
        showRewarded?: (
          p: string,
          t: boolean,
        ) => Promise<AdShowResult>;
      };
    }).sweetChompWebAds;

    if (!bridge?.showRewarded) {
      return {
        shown: false,
        rewarded: false,
        reason: 'provider_unavailable',
        message: 'Rewarded web ad unavailable.',
      };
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

  requestConsentInfo: (options?: {
    tagForUnderAgeOfConsent?: boolean;
  }) => Promise<AdMobConsentInfoLike>;

  showConsentForm: () => Promise<AdMobConsentInfoLike>;

  showPrivacyOptionsForm: () => Promise<void>;

  prepareRewardVideoAd: (options: {
    adId: string;
    isTesting?: boolean;
    npa?: boolean;
    immersiveMode?: boolean;
  }) => Promise<unknown>;

  showRewardVideoAd: (
    options?: {adId?: string},
  ) => Promise<AdMobRewardEventLike | null>;

  prepareInterstitial: (options: {
    adId: string;
    isTesting?: boolean;
    npa?: boolean;
    immersiveMode?: boolean;
  }) => Promise<unknown>;

  showInterstitial: (
    options?: {adId?: string},
  ) => Promise<void>;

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
  /** Optional injection hooks for automated unit testing without native runtime. */
  pluginLoader?: () => Promise<AdMobPluginLike>;
  isNativeAndroidOverride?: () => boolean;
}

// Event names match @capacitor-community/admob v9.
const REWARD_EVENTS = {
  loaded: 'onRewardedVideoAdLoaded',
  failedToLoad: 'onRewardedVideoAdFailedToLoad',
  showed: 'onRewardedVideoAdShowed',
  failedToShow: 'onRewardedVideoAdFailedToShow',
  dismissed: 'onRewardedVideoAdDismissed',
  rewarded: 'onRewardedVideoAdReward',
} as const;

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

export function isNativeAndroidRuntime(): boolean {
  if (typeof window === 'undefined') return false;

  const cap =
    (window as unknown as {
      Capacitor?: CapacitorRuntimeLike;
    }).Capacitor ?? null;

  const detected = detectNativeCapacitorPlatform(cap);

  return detected.isNative && detected.platform === 'android';
}

async function defaultLoadAdMobPlugin(): Promise<AdMobPluginLike> {
  // Loaded only inside native Android runtime.
  const mod = await import('@capacitor-community/admob');

  return mod.AdMob as unknown as AdMobPluginLike;
}

/**
 * Google AdMob adapter for Capacitor Android v9.
 *
 * Uses STANDARD Rewarded ads, not Rewarded Interstitial.
 *
 * Consent sequence:
 * 1. Request updated UMP consent information.
 * 2. Display the UMP form when required and available.
 * 3. Check canRequestAds.
 * 4. Initialize the Mobile Ads SDK only when UMP permits ad requests.
 *
 * A consent failure always fails closed.
 */
export class CapacitorAdMobAdapter implements AdProviderAdapter {
  public readonly id = 'admob' as const;

  private readonly rewardedAdUnitId: string;
  private readonly interstitialAdUnitId?: string;
  private readonly isTesting: boolean;
  private readonly loadTimeoutMs: number;
  private readonly interstitialLoadTimeoutMs: number;
  private readonly dismissFallbackMs: number;
  private readonly pluginLoader: () => Promise<AdMobPluginLike>;
  private readonly checkNativeAndroid: () => boolean;

  private plugin: AdMobPluginLike | null = null;
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private inFlight = false;

  private consentState: ExternalConsentState = {
    checked: false,
    canRequestAds: false,
    privacyOptionsRequired: false,
  };

  private preferNonPersonalizedAds = true;

  constructor(options: AdMobAdapterOptions = {}) {
    this.isTesting = options.isTesting ?? true;

    this.rewardedAdUnitId =
      options.rewardedAdUnitId || ADMOB_TEST_IDS.rewardedAdUnitId;

    this.interstitialAdUnitId = this.isTesting
      ? options.interstitialAdUnitId ||
        ADMOB_TEST_IDS.interstitialAdUnitId
      : options.interstitialAdUnitId;

    this.loadTimeoutMs =
      options.loadTimeoutMs ?? DEFAULT_LOAD_TIMEOUT_MS;

    this.interstitialLoadTimeoutMs =
      options.interstitialLoadTimeoutMs ??
      DEFAULT_INTERSTITIAL_LOAD_TIMEOUT_MS;

    this.dismissFallbackMs =
      options.dismissFallbackMs ?? DEFAULT_DISMISS_FALLBACK_MS;

    this.pluginLoader =
      options.pluginLoader ?? defaultLoadAdMobPlugin;

    this.checkNativeAndroid =
      options.isNativeAndroidOverride ?? isNativeAndroidRuntime;
  }

  public isAvailable(): boolean {
    return this.checkNativeAndroid();
  }

  public getExternalConsentState(): ExternalConsentState {
    return {...this.consentState};
  }

  /**
   * Loads the plugin and obtains UMP consent information first.
   * The Mobile Ads SDK is initialized only after UMP allows ad requests.
   */
  public async initialize(): Promise<void> {
    if (!this.checkNativeAndroid()) return;
    if (this.initPromise) return this.initPromise;

    // Consent must be refreshed once per app launch, even if no ad is shown.
    if (this.consentState.checked) {
      if (this.consentState.canRequestAds && !this.initialized) {
        await this.initializeMobileAdsSdk();
      }
      return;
    }

    this.initPromise = (async () => {
      try {
        if (!this.plugin) {
          this.plugin = await this.pluginLoader();
        }

        const plugin = this.plugin;

        // IMPORTANT: UMP check happens before Mobile Ads SDK initialization.
        await this.refreshUmpConsent(plugin);

        if (this.consentState.canRequestAds) {
          await this.initializeMobileAdsSdk();
        }
      } catch {
        this.consentState = {
          checked: true,
          canRequestAds: false,
          privacyOptionsRequired:
            this.consentState.privacyOptionsRequired,
        };

        this.preferNonPersonalizedAds = true;
        this.initialized = false;
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  /**
   * Initializes the Mobile Ads SDK only after verified UMP permission.
   */
  private async initializeMobileAdsSdk(): Promise<void> {
    if (this.initialized || !this.plugin) return;
    if (!this.consentState.checked || !this.consentState.canRequestAds) {
      return;
    }

    try {
      await this.plugin.initialize({
        initializeForTesting: this.isTesting,
        coarseLocationCollectionEnabled: false,
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
        maxAdContentRating: 'General',
      });

      this.initialized = true;
    } catch {
      this.initialized = false;
    }
  }

  /**
   * Refreshes UMP information and displays the required consent form.
   * No local app preference can override this result on Android.
   */
  private async refreshUmpConsent(
    plugin: AdMobPluginLike,
  ): Promise<void> {
    try {
      let info = await plugin.requestConsentInfo({
        tagForUnderAgeOfConsent: false,
      });

      if (
        info?.status === 'REQUIRED' &&
        info?.isConsentFormAvailable
      ) {
        info = await plugin.showConsentForm();
      }

      const canRequest = Boolean(info?.canRequestAds);

      const privacyRequired =
        info?.privacyOptionsRequirementStatus === 'REQUIRED';

      this.consentState = {
        checked: true,
        canRequestAds: canRequest,
        privacyOptionsRequired: privacyRequired,
      };

      // Prefer non-personalized ads unless UMP reports obtained consent.
      this.preferNonPersonalizedAds =
        info?.status !== 'OBTAINED';
    } catch {
      // Fail closed if consent information cannot be verified.
      this.consentState = {
        checked: true,
        canRequestAds: false,
        privacyOptionsRequired: false,
      };

      this.preferNonPersonalizedAds = true;
    }
  }

  /**
   * Opens Google's privacy choices form only when UMP requires it.
   * The latest UMP state is refreshed after the form is closed.
   */
  public async showPrivacyOptionsForm(): Promise<boolean> {
    if (!this.checkNativeAndroid()) return false;

    try {
      await this.initialize();

      const plugin = this.plugin;

      if (!plugin) return false;
      if (!this.consentState.privacyOptionsRequired) return false;

      await plugin.showPrivacyOptionsForm();

      await this.refreshUmpConsent(plugin);

      if (this.consentState.canRequestAds && !this.initialized) {
        await this.initializeMobileAdsSdk();
      }

      return true;
    } catch {
      return false;
    }
  }

  public async showBanner(
    _placement: AdPlacement,
    _testMode: boolean,
  ): Promise<boolean> {
    // Banners are intentionally not enabled.
    return false;
  }

  public async hideBanner(): Promise<void> {
    // No-op while banners are unused.
  }

  public async showInterstitial(
    _placement: AdPlacement,
    testMode: boolean,
  ): Promise<AdShowResult> {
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

    // Recheck initialization and UMP state before every ad request.
    await this.initialize();

    const plugin = this.plugin;

    if (!this.initialized || !plugin) {
      return {
        shown: false,
        rewarded: false,
        reason: 'provider_unavailable',
        message: 'Interstitial ad unavailable.',
      };
    }

    if (!this.consentState.checked || !this.consentState.canRequestAds) {
      return {
        shown: false,
        rewarded: false,
        reason: 'consent_required',
        message: 'Ad consent does not permit an ad request right now.',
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
            await plugin.addListener(
              INTERSTITIAL_EVENTS.showed,
              () => {
                adShown = true;

                if (loadTimer) {
                  clearTimeout(loadTimer);
                  loadTimer = null;
                }
              },
            ),
          );

          handles.push(
            await plugin.addListener(
              INTERSTITIAL_EVENTS.dismissed,
              () => {
                settle({
                  shown: true,
                  rewarded: false,
                  message: 'Interstitial dismissed.',
                });
              },
            ),
          );

          handles.push(
            await plugin.addListener(
              INTERSTITIAL_EVENTS.failedToLoad,
              () => {
                settle({
                  shown: false,
                  rewarded: false,
                  reason: 'provider_unavailable',
                  message: 'Interstitial ad unavailable.',
                });
              },
            ),
          );

          handles.push(
            await plugin.addListener(
              INTERSTITIAL_EVENTS.failedToShow,
              () => {
                settle({
                  shown: false,
                  rewarded: false,
                  reason: 'failed',
                  message: 'Interstitial ad could not be shown.',
                });
              },
            ),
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

      await Promise.allSettled(
        handles.map((handle) => handle.remove()),
      );

      this.inFlight = false;
    }
  }

  public async showRewarded(
    _placement: AdPlacement,
    testMode: boolean,
  ): Promise<AdShowResult> {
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

    // Ensure UMP has completed before preparing or showing an ad.
    await this.initialize();

    const plugin = this.plugin;

    if (!this.initialized || !plugin) {
      return {
        shown: false,
        rewarded: false,
        reason: 'provider_unavailable',
        message: 'No ad is available right now. Please try again later.',
      };
    }

    if (!this.consentState.checked || !this.consentState.canRequestAds) {
      return {
        shown: false,
        rewarded: false,
        reason: 'consent_required',
        message: 'Ad consent is required before playing an optional ad.',
      };
    }

    const useTesting = this.isTesting || testMode;

    const adId = useTesting
      ? ADMOB_TEST_IDS.rewardedAdUnitId
      : this.rewardedAdUnitId;

    this.inFlight = true;

    const handles: PluginListenerHandleLike[] = [];

    let loadTimer: ReturnType<typeof setTimeout> | null = null;
    let dismissTimer: ReturnType<typeof setTimeout> | null = null;

    try {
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
            await plugin.addListener(
              REWARD_EVENTS.showed,
              () => {
                adShown = true;

                if (loadTimer) {
                  clearTimeout(loadTimer);
                  loadTimer = null;
                }
              },
            ),
          );

          handles.push(
            await plugin.addListener(
              REWARD_EVENTS.rewarded,
              (data) => {
                const reward = data as
                  | AdMobRewardEventLike
                  | undefined;

                // Only record a positive reward callback, once per ad.
                if (
                  !rewardEarned &&
                  (reward?.amount ?? 0) > 0
                ) {
                  rewardEarned = true;
                }
              },
            ),
          );

          handles.push(
            await plugin.addListener(
              REWARD_EVENTS.dismissed,
              () => {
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
              },
            ),
          );

          handles.push(
            await plugin.addListener(
              REWARD_EVENTS.failedToLoad,
              () => {
                settle({
                  shown: false,
                  rewarded: false,
                  reason: 'provider_unavailable',
                  message: 'No ad is available right now. Please try again later.',
                });
              },
            ),
          );

          handles.push(
            await plugin.addListener(
              REWARD_EVENTS.failedToShow,
              () => {
                settle({
                  shown: false,
                  rewarded: false,
                  reason: 'failed',
                  message: 'Unable to play the ad right now. Please try again later.',
                });
              },
            ),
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

            // The plugin may resolve with the reward before dismissal.
            // Record it idempotently; dismissal completes the ad flow.
            if (
              !rewardEarned &&
              (rewardItem?.amount ?? 0) > 0
            ) {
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
              typeof err === 'object' &&
              err !== null &&
              'code' in err
                ? String(
                    (err as {code?: unknown}).code ?? '',
                  )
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

      await Promise.allSettled(
        handles.map((handle) => handle.remove()),
      );

      this.inFlight = false;
    }
  }
}

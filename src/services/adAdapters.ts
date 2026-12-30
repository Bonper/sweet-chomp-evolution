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

export interface NativeFullScreenAdStateLike {
  showing: boolean;
  requestId?: string;
  format?: string;
  startedAtMs?: number;
  requestCorrelation?: boolean;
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
    requestId?: string;
    isTesting?: boolean;
    npa?: boolean;
    immersiveMode?: boolean;
  }) => Promise<unknown>;
  showRewardVideoAd: (options?: {adId?: string; requestId?: string}) => Promise<AdMobRewardEventLike | null>;
  prepareInterstitial: (options: {
    adId: string;
    requestId?: string;
    isTesting?: boolean;
    npa?: boolean;
    immersiveMode?: boolean;
  }) => Promise<unknown>;
  showInterstitial: (options?: {adId?: string; requestId?: string}) => Promise<void>;
  getFullScreenAdState?: () => Promise<NativeFullScreenAdStateLike>;
  addListener: (
    eventName: string,
    listenerFunc: (data?: unknown) => void,
  ) => Promise<PluginListenerHandleLike>;
}

export interface AdMobAdapterOptions {
  rewardedAdUnitId?: string;
  interstitialAdUnitId?: string;
  isTesting?: boolean;
  pluginLoadTimeoutMs?: number;
  initTimeoutMs?: number;
  consentInfoTimeoutMs?: number;
  consentFormTimeoutMs?: number;
  privacyOptionsTimeoutMs?: number;
  loadTimeoutMs?: number;
  showTimeoutMs?: number;
  interstitialLoadTimeoutMs?: number;
  interstitialShowTimeoutMs?: number;
  dismissFallbackMs?: number;
  listenerCleanupTimeoutMs?: number;
  nativeStateQueryTimeoutMs?: number;
  consentRetryCooldownMs?: number;
  /** Optional strict mode requiring matching requestId on every native callback event. */
  requireRequestCorrelation?: boolean;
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

export const ADMOB_ADAPTER_TIMEOUT_DEFAULTS = {
  pluginLoadTimeoutMs: 10_000,
  initTimeoutMs: 12_000,
  consentInfoTimeoutMs: 10_000,
  consentFormTimeoutMs: 60_000,
  privacyOptionsTimeoutMs: 60_000,
  loadTimeoutMs: 15_000,
  // 120s accommodates 30s-60s rewarded videos, playable end cards, and brief app backgrounding.
  showTimeoutMs: 120_000,
  interstitialLoadTimeoutMs: 10_000,
  // 60s accommodates full-screen interstitials and end cards without cutting off normal dismissal.
  interstitialShowTimeoutMs: 60_000,
  dismissFallbackMs: 1_500,
  listenerCleanupTimeoutMs: 2_000,
  nativeStateQueryTimeoutMs: 2_000,
  consentRetryCooldownMs: 3_000,
} as const;

const ALREADY_SHOWING_ERROR_CODES = new Set([
  'REWARDED_AD_ALREADY_SHOWING',
  'FULL_SCREEN_AD_ALREADY_SHOWING',
]);

let requestIdCounter = 0;

function generateAdRequestId(prefix: 'rewarded' | 'interstitial'): string {
  requestIdCounter += 1;
  const randomPart =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${requestIdCounter}-${randomPart}`;
}

function extractEventRequestId(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || !('requestId' in data)) return null;
  const candidate = (data as {requestId?: unknown}).requestId;
  return typeof candidate === 'string' && candidate.length > 0 ? candidate : null;
}

class AdTimeoutError extends Error {
  public readonly code = 'AD_TIMEOUT';

  constructor(message: string) {
    super(message);
    this.name = 'AdTimeoutError';
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let finished = false;
    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      reject(new AdTimeoutError(message));
    }, timeoutMs);

    promise.then(
      (value) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

interface ActiveNativePresentation {
  requestId: string;
  format: 'rewarded' | 'interstitial';
  adShown: boolean;
  startedAtMs: number;
  uiTimedOut: boolean;
  releaseLifecycle: () => void;
}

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
 * Uses the STANDARD Rewarded ad format (NOT Rewarded Interstitial) and standard Interstitial
 * at natural level transitions. Strictly inactive on Android browsers, iPhone/iPad, and desktop.
 *
 * Separates three distinct concepts:
 * 1. UI operation timeout (`inFlight` / Promise settlement) so loading indicators always clear.
 * 2. Native presentation lifecycle (`dismissed` / `failedToShow` listeners correlated by `requestId`).
 * 3. Global full-screen mutex (`activeNativePresentation` + native `FullScreenAdGuard`).
 */
export class CapacitorAdMobAdapter implements AdProviderAdapter {
  public readonly id = 'admob' as const;

  private readonly rewardedAdUnitId: string;
  private readonly interstitialAdUnitId?: string;
  private readonly isTesting: boolean;
  private readonly pluginLoadTimeoutMs: number;
  private readonly initTimeoutMs: number;
  private readonly consentInfoTimeoutMs: number;
  private readonly consentFormTimeoutMs: number;
  private readonly privacyOptionsTimeoutMs: number;
  private readonly loadTimeoutMs: number;
  private readonly showTimeoutMs: number;
  private readonly interstitialLoadTimeoutMs: number;
  private readonly interstitialShowTimeoutMs: number;
  private readonly dismissFallbackMs: number;
  private readonly listenerCleanupTimeoutMs: number;
  private readonly nativeStateQueryTimeoutMs: number;
  private readonly consentRetryCooldownMs: number;
  private readonly requireRequestCorrelation: boolean;
  private readonly pluginLoader: () => Promise<AdMobPluginLike>;
  private readonly checkNativeAndroid: () => boolean;

  private plugin: AdMobPluginLike | null = null;
  private sdkInitialized = false;
  private initPromise: Promise<void> | null = null;
  private consentResolved = false;
  private consentPromise: Promise<ExternalConsentState> | null = null;
  private lastConsentAttemptAt = 0;
  private inFlight = false;
  private activeNativePresentation: ActiveNativePresentation | null = null;
  private nativeReportsRequestIds = false;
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
    this.pluginLoadTimeoutMs =
      options.pluginLoadTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.pluginLoadTimeoutMs;
    this.initTimeoutMs = options.initTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.initTimeoutMs;
    this.consentInfoTimeoutMs =
      options.consentInfoTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.consentInfoTimeoutMs;
    this.consentFormTimeoutMs =
      options.consentFormTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.consentFormTimeoutMs;
    this.privacyOptionsTimeoutMs =
      options.privacyOptionsTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.privacyOptionsTimeoutMs;
    this.loadTimeoutMs = options.loadTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.loadTimeoutMs;
    this.showTimeoutMs = options.showTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.showTimeoutMs;
    this.interstitialLoadTimeoutMs =
      options.interstitialLoadTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.interstitialLoadTimeoutMs;
    this.interstitialShowTimeoutMs =
      options.interstitialShowTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.interstitialShowTimeoutMs;
    this.dismissFallbackMs =
      options.dismissFallbackMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.dismissFallbackMs;
    this.listenerCleanupTimeoutMs =
      options.listenerCleanupTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.listenerCleanupTimeoutMs;
    this.nativeStateQueryTimeoutMs =
      options.nativeStateQueryTimeoutMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.nativeStateQueryTimeoutMs;
    this.consentRetryCooldownMs =
      options.consentRetryCooldownMs ?? ADMOB_ADAPTER_TIMEOUT_DEFAULTS.consentRetryCooldownMs;
    this.requireRequestCorrelation = options.requireRequestCorrelation ?? false;
    this.pluginLoader = options.pluginLoader ?? defaultLoadAdMobPlugin;
    this.checkNativeAndroid = options.isNativeAndroidOverride ?? isNativeAndroidRuntime;
  }

  public isAvailable(): boolean {
    return this.checkNativeAndroid();
  }

  public isNativeFullScreenAdOpen(): boolean {
    return this.activeNativePresentation !== null;
  }

  public async reconcileNativePresentation(): Promise<boolean> {
    return this.isBlockedByNativePresentation();
  }

  public getExternalConsentState(): ExternalConsentState {
    return {...this.consentState};
  }

  private matchesRequest(data: unknown, requestId: string): boolean {
    const eventReqId = extractEventRequestId(data);
    if (eventReqId !== null) {
      this.nativeReportsRequestIds = true;
      return eventReqId === requestId;
    }
    if (this.requireRequestCorrelation || this.nativeReportsRequestIds) {
      return false;
    }
    return true;
  }

  private cleanupHandles(handles: PluginListenerHandleLike[]): Promise<void> {
    if (handles.length === 0) return Promise.resolve();
    const toRemove = handles.splice(0, handles.length);
    return withTimeout(
      Promise.allSettled(toRemove.map((handle) => handle.remove())),
      this.listenerCleanupTimeoutMs,
      'Listener cleanup timed out.',
    ).then(
      () => {},
      () => {},
    );
  }

  private releaseNativePresentationIfOwned(requestId: string): void {
    const current = this.activeNativePresentation;
    if (!current || current.requestId !== requestId) return;
    this.activeNativePresentation = null;
    current.releaseLifecycle();
  }

  /**
   * Checks both the local presentation guard and (when available) the authoritative
   * native FullScreenAdGuard state. Fails closed whenever native state is active or unknown
   * while a local presentation is still tracked.
   */
  private async isBlockedByNativePresentation(): Promise<boolean> {
    const plugin = this.plugin;
    if (plugin?.getFullScreenAdState) {
      try {
        const state = await withTimeout(
          plugin.getFullScreenAdState(),
          this.nativeStateQueryTimeoutMs,
          'Native full-screen ad state check timed out.',
        );
        if (state?.requestCorrelation) {
          this.nativeReportsRequestIds = true;
        }
        if (state?.showing) {
          return true;
        }
        // Native definitively confirmed no full-screen ad is showing: safely reconcile stale guard.
        if (this.activeNativePresentation) {
          const stale = this.activeNativePresentation;
          this.activeNativePresentation = null;
          stale.releaseLifecycle();
        }
        return false;
      } catch {
        // State unknown: fail closed if we believe a native full-screen ad may still be open.
        return this.activeNativePresentation !== null;
      }
    }
    return this.activeNativePresentation !== null;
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
        const plugin = await withTimeout(
          this.pluginLoader(),
          this.pluginLoadTimeoutMs,
          'AdMob plugin failed to load in time.',
        );
        this.plugin = plugin;

        await withTimeout(
          plugin.initialize({
            initializeForTesting: this.isTesting,
            coarseLocationCollectionEnabled: false,
            tagForChildDirectedTreatment: false,
            tagForUnderAgeOfConsent: false,
            maxAdContentRating: 'General',
          }),
          this.initTimeoutMs,
          'AdMob SDK initialization timed out.',
        );
        this.sdkInitialized = true;

        await this.refreshUmpConsent(plugin, {force: true});
      } catch {
        this.sdkInitialized = false;
        this.plugin = null;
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
        let info = await withTimeout(
          plugin.requestConsentInfo({tagForUnderAgeOfConsent: false}),
          this.consentInfoTimeoutMs,
          'UMP consent info request timed out.',
        );
        const initialPrivacyReq = info?.privacyOptionsRequirementStatus;

        // AdConsentExecutor.showConsentForm() delegates directly to Google's
        // UserMessagingPlatform.loadAndShowConsentFormIfRequired(). Invoke it whenever
        // consent is not yet confirmed as permitted so we do not skip a required form
        // due to a missing isConsentFormAvailable flag or an unexpected status string.
        const needsFormCheck =
          !info?.canRequestAds || info?.status === 'REQUIRED' || info?.status === 'UNKNOWN';

        if (needsFormCheck) {
          const formResult = await withTimeout(
            plugin.showConsentForm(),
            this.consentFormTimeoutMs,
            'UMP consent form timed out.',
          );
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
        // Fail closed on any UMP/Activity/network/timeout error, but allow safe retry later.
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
      await withTimeout(
        this.plugin.showPrivacyOptionsForm(),
        this.privacyOptionsTimeoutMs,
        'UMP privacy options form timed out.',
      );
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
        message: 'Another ad is already loading. Please wait a moment.',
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

    if (await this.isBlockedByNativePresentation()) {
      return {
        shown: false,
        rewarded: false,
        reason: 'in_progress',
        message: 'Another ad is already displaying. Please close it first.',
      };
    }

    this.inFlight = true;
    const requestId = generateAdRequestId('interstitial');
    const uiHandles: PluginListenerHandleLike[] = [];
    const lifecycleHandles: PluginListenerHandleLike[] = [];
    let uiDisposed = false;
    let lifecycleDisposed = false;
    let loadTimer: ReturnType<typeof setTimeout> | null = null;
    let showTimer: ReturnType<typeof setTimeout> | null = null;

    const releaseLifecycle = () => {
      if (lifecycleDisposed) return;
      lifecycleDisposed = true;
      void this.cleanupHandles(lifecycleHandles);
    };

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

      if (await this.isBlockedByNativePresentation()) {
        return {
          shown: false,
          rewarded: false,
          reason: 'in_progress',
          message: 'Another ad is already displaying. Please close it first.',
        };
      }

      let settled = false;
      let adShown = false;

      const resultPromise = new Promise<AdShowResult>((resolve) => {
        const settle = (result: AdShowResult) => {
          if (settled) return;
          settled = true;
          uiDisposed = true;
          if (loadTimer) {
            clearTimeout(loadTimer);
            loadTimer = null;
          }
          if (showTimer) {
            clearTimeout(showTimer);
            showTimer = null;
          }
          resolve(result);
        };

        const startShowTimer = () => {
          if (settled || showTimer) return;
          showTimer = setTimeout(() => {
            // UI watchdog ONLY: do NOT release activeNativePresentation or lifecycle listeners,
            // because the native interstitial may still be visible on screen.
            if (this.activeNativePresentation?.requestId === requestId) {
              this.activeNativePresentation.uiTimedOut = true;
            }
            settle({
              shown: adShown,
              rewarded: false,
              reason: 'failed',
              message: 'The ad is taking longer than expected. Please close it if it is still open.',
            });
          }, this.interstitialShowTimeoutMs);
        };

        const registerListener = async (
          eventName: string,
          bucket: PluginListenerHandleLike[],
          isDisposed: () => boolean,
          cb: (data?: unknown) => void,
        ) => {
          const handlePromise = plugin.addListener(eventName, (data) => {
            if (isDisposed()) return;
            if (!this.matchesRequest(data, requestId)) return;
            cb(data);
          });
          handlePromise
            .then((handle) => {
              if (isDisposed()) {
                void handle.remove().catch(() => {});
              }
            })
            .catch(() => {});
          const handle = await handlePromise;
          if (!isDisposed()) {
            bucket.push(handle);
          }
        };

        const register = async () => {
          await registerListener(INTERSTITIAL_EVENTS.showed, uiHandles, () => uiDisposed, () => {
            adShown = true;
            if (this.activeNativePresentation?.requestId === requestId) {
              this.activeNativePresentation.adShown = true;
            }
            if (loadTimer) {
              clearTimeout(loadTimer);
              loadTimer = null;
            }
            startShowTimer();
          });

          await registerListener(
            INTERSTITIAL_EVENTS.failedToLoad,
            uiHandles,
            () => uiDisposed,
            () => {
              this.releaseNativePresentationIfOwned(requestId);
              settle({
                shown: false,
                rewarded: false,
                reason: 'provider_unavailable',
                message: 'Interstitial ad unavailable.',
              });
            },
          );

          await registerListener(
            INTERSTITIAL_EVENTS.dismissed,
            lifecycleHandles,
            () => lifecycleDisposed,
            () => {
              this.releaseNativePresentationIfOwned(requestId);
              if (!settled) {
                settle({
                  shown: true,
                  rewarded: false,
                  message: 'Interstitial dismissed.',
                });
              }
            },
          );

          await registerListener(
            INTERSTITIAL_EVENTS.failedToShow,
            lifecycleHandles,
            () => lifecycleDisposed,
            () => {
              this.releaseNativePresentationIfOwned(requestId);
              if (!settled) {
                settle({
                  shown: false,
                  rewarded: false,
                  reason: 'failed',
                  message: 'Interstitial ad could not be shown.',
                });
              }
            },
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
              requestId,
              isTesting: useTesting,
              npa: this.preferNonPersonalizedAds,
              immersiveMode: true,
            });
            if (settled) return;

            if (await this.isBlockedByNativePresentation()) {
              settle({
                shown: false,
                rewarded: false,
                reason: 'in_progress',
                message: 'Another ad is already displaying. Please close it first.',
              });
              return;
            }

            if (loadTimer) {
              clearTimeout(loadTimer);
              loadTimer = null;
            }

            this.activeNativePresentation = {
              requestId,
              format: 'interstitial',
              adShown: false,
              startedAtMs: Date.now(),
              uiTimedOut: false,
              releaseLifecycle,
            };
            startShowTimer();

            await plugin.showInterstitial({adId, requestId});
          })
          .catch((err: unknown) => {
            const errCode =
              typeof err === 'object' && err !== null && 'code' in err
                ? String((err as {code?: unknown}).code ?? '')
                : '';
            this.releaseNativePresentationIfOwned(requestId);
            if (ALREADY_SHOWING_ERROR_CODES.has(errCode)) {
              settle({
                shown: false,
                rewarded: false,
                reason: 'in_progress',
                message: 'Another ad is already displaying. Please close it first.',
              });
              return;
            }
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
      uiDisposed = true;
      if (loadTimer) clearTimeout(loadTimer);
      if (showTimer) clearTimeout(showTimer);
      await this.cleanupHandles(uiHandles);
      // Only release lifecycle listeners if native presentation is no longer open for this request.
      if (this.activeNativePresentation?.requestId !== requestId) {
        lifecycleDisposed = true;
        await this.cleanupHandles(lifecycleHandles);
      }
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

    if (await this.isBlockedByNativePresentation()) {
      return {
        shown: false,
        rewarded: false,
        reason: 'in_progress',
        message: 'An ad is already displaying. Please close it first.',
      };
    }

    this.inFlight = true;
    const requestId = generateAdRequestId('rewarded');
    const uiHandles: PluginListenerHandleLike[] = [];
    const lifecycleHandles: PluginListenerHandleLike[] = [];
    let uiDisposed = false;
    let lifecycleDisposed = false;
    let loadTimer: ReturnType<typeof setTimeout> | null = null;
    let showTimer: ReturnType<typeof setTimeout> | null = null;
    let dismissTimer: ReturnType<typeof setTimeout> | null = null;

    const releaseLifecycle = () => {
      if (lifecycleDisposed) return;
      lifecycleDisposed = true;
      void this.cleanupHandles(lifecycleHandles);
    };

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

      if (await this.isBlockedByNativePresentation()) {
        return {
          shown: false,
          rewarded: false,
          reason: 'in_progress',
          message: 'An ad is already displaying. Please close it first.',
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
          uiDisposed = true;
          if (loadTimer) {
            clearTimeout(loadTimer);
            loadTimer = null;
          }
          if (showTimer) {
            clearTimeout(showTimer);
            showTimer = null;
          }
          if (dismissTimer) {
            clearTimeout(dismissTimer);
            dismissTimer = null;
          }
          resolve(result);
        };

        const startShowTimer = () => {
          if (settled || showTimer) return;
          showTimer = setTimeout(() => {
            // UI watchdog ONLY: keep activeNativePresentation and dismissed/failedToShow listeners
            // alive until the native ad actually closes or fails to show.
            if (this.activeNativePresentation?.requestId === requestId) {
              this.activeNativePresentation.uiTimedOut = true;
            }
            if (rewardEarned) {
              settle({
                shown: true,
                rewarded: true,
                message: 'Verified AdMob reward received.',
              });
              return;
            }
            settle({
              shown: adShown,
              rewarded: false,
              reason: 'failed',
              message: 'The ad is taking longer than expected. Please close it if it is still open.',
            });
          }, this.showTimeoutMs);
        };

        const registerListener = async (
          eventName: string,
          bucket: PluginListenerHandleLike[],
          isDisposed: () => boolean,
          cb: (data?: unknown) => void,
        ) => {
          const handlePromise = plugin.addListener(eventName, (data) => {
            if (isDisposed()) return;
            if (!this.matchesRequest(data, requestId)) return;
            cb(data);
          });
          handlePromise
            .then((handle) => {
              if (isDisposed()) {
                void handle.remove().catch(() => {});
              }
            })
            .catch(() => {});
          const handle = await handlePromise;
          if (!isDisposed()) {
            bucket.push(handle);
          }
        };

        const register = async () => {
          await registerListener(REWARD_EVENTS.showed, uiHandles, () => uiDisposed, () => {
            adShown = true;
            if (this.activeNativePresentation?.requestId === requestId) {
              this.activeNativePresentation.adShown = true;
            }
            if (loadTimer) {
              clearTimeout(loadTimer);
              loadTimer = null;
            }
            startShowTimer();
          });

          await registerListener(REWARD_EVENTS.rewarded, uiHandles, () => uiDisposed, (data) => {
            const reward = data as AdMobRewardEventLike | undefined;
            // Guard against duplicate reward callbacks: flip true at most once per request.
            if (!settled && !rewardEarned && (reward?.amount ?? 0) > 0) {
              rewardEarned = true;
            }
          });

          await registerListener(REWARD_EVENTS.failedToLoad, uiHandles, () => uiDisposed, () => {
            this.releaseNativePresentationIfOwned(requestId);
            settle({
              shown: false,
              rewarded: false,
              reason: 'provider_unavailable',
              message: 'No ad is available right now. Please try again later.',
            });
          });

          await registerListener(
            REWARD_EVENTS.dismissed,
            lifecycleHandles,
            () => lifecycleDisposed,
            () => {
              this.releaseNativePresentationIfOwned(requestId);
              if (settled) return;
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
          );

          await registerListener(
            REWARD_EVENTS.failedToShow,
            lifecycleHandles,
            () => lifecycleDisposed,
            () => {
              this.releaseNativePresentationIfOwned(requestId);
              if (settled) return;
              settle({
                shown: false,
                rewarded: false,
                reason: 'failed',
                message: 'Unable to play the ad right now. Please try again later.',
              });
            },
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
              requestId,
              isTesting: useTesting,
              npa: this.preferNonPersonalizedAds,
              immersiveMode: true,
            });
            if (settled) return;

            if (await this.isBlockedByNativePresentation()) {
              settle({
                shown: false,
                rewarded: false,
                reason: 'in_progress',
                message: 'An ad is already displaying. Please close it first.',
              });
              return;
            }

            if (loadTimer) {
              clearTimeout(loadTimer);
              loadTimer = null;
            }

            this.activeNativePresentation = {
              requestId,
              format: 'rewarded',
              adShown: false,
              startedAtMs: Date.now(),
              uiTimedOut: false,
              releaseLifecycle,
            };
            startShowTimer();

            const rewardItem = await plugin.showRewardVideoAd({adId, requestId});
            // In @capacitor-community/admob v9, showRewardVideoAd resolves on user earned reward
            // before Dismissed fires. Record reward idempotently strictly while UI is still active
            // and keep activeNativePresentation locked until native Dismissed fires.
            if (!settled && !rewardEarned && (rewardItem?.amount ?? 0) > 0) {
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
            this.releaseNativePresentationIfOwned(requestId);
            if (ALREADY_SHOWING_ERROR_CODES.has(errCode)) {
              settle({
                shown: false,
                rewarded: false,
                reason: 'in_progress',
                message: 'An ad is already displaying. Please wait a moment.',
              });
              return;
            }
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
      uiDisposed = true;
      if (loadTimer) clearTimeout(loadTimer);
      if (showTimer) clearTimeout(showTimer);
      if (dismissTimer) clearTimeout(dismissTimer);
      await this.cleanupHandles(uiHandles);
      // Only release lifecycle listeners if native presentation is no longer open for this request.
      if (this.activeNativePresentation?.requestId !== requestId) {
        lifecycleDisposed = true;
        await this.cleanupHandles(lifecycleHandles);
      }
      this.inFlight = false;
    }
  }
}

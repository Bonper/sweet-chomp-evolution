import {ADMOB_INTERSTITIAL_POLICY, resolveAdMobRuntimeConfig} from '../config/admobConfig';
import type {ConsentStatus} from '../types/game';
import type {DeviceInfo} from './deviceService';

export type AdProviderMode = 'disabled' | 'web' | 'admob';
export type AdPlacement =
  | 'banner_menu'
  | 'interstitial_level_end'
  | 'rewarded_double_coins'
  | 'rewarded_bonus_box'
  | 'rewarded_continue';

export interface AdConfig {
  provider: AdProviderMode;
  testMode: boolean;
  interstitialCooldownMs: number;
  minLevelsBetweenInterstitials: number;
  postRewardedInterstitialCooldownMs?: number;
  webPublisherId?: string;
  admobAppId?: string;
  admobBannerId?: string;
  admobInterstitialId?: string;
  admobRewardedId?: string;
  consentOperationTimeoutMs?: number;
  adOperationTimeoutMs?: number;
}

export interface AdShowResult {
  shown: boolean;
  rewarded: boolean;
  reason?:
    | 'disabled'
    | 'consent_required'
    | 'missing_credentials'
    | 'cooldown_active'
    | 'provider_unavailable'
    | 'in_progress'
    | 'skipped'
    | 'failed';
  message: string;
}

export interface ExternalConsentState {
  checked: boolean;
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
  verificationFailed?: boolean;
  status?: string;
}

export interface AdProviderAdapter {
  readonly id: AdProviderMode;
  isAvailable(): boolean;
  initialize?(): Promise<void>;
  ensureConsentReady?(options?: {forceRefresh?: boolean}): Promise<ExternalConsentState>;
  getExternalConsentState?(): ExternalConsentState;
  isNativeFullScreenAdOpen?(): boolean;
  reconcileNativePresentation?(): Promise<boolean>;
  showPrivacyOptionsForm?(): Promise<boolean>;
  showBanner(placement: AdPlacement, testMode: boolean): Promise<boolean>;
  hideBanner(): Promise<void>;
  showInterstitial(placement: AdPlacement, testMode: boolean): Promise<AdShowResult>;
  showRewarded(placement: AdPlacement, testMode: boolean): Promise<AdShowResult>;
}

const DEFAULT_AD_CONFIG: AdConfig = {
  // Monetization stays disabled until valid credentials are supplied or native Android AdMob initializes
  provider: 'disabled',
  testMode: true,
  interstitialCooldownMs: ADMOB_INTERSTITIAL_POLICY.cooldownMs,
  minLevelsBetweenInterstitials: ADMOB_INTERSTITIAL_POLICY.minLevelsBetweenInterstitials,
  postRewardedInterstitialCooldownMs: ADMOB_INTERSTITIAL_POLICY.postRewardedCooldownMs,
  webPublisherId: undefined,
  admobAppId: undefined,
  admobBannerId: undefined,
  admobInterstitialId: undefined,
  admobRewardedId: undefined,
};

const DEFAULT_CONSENT_OPERATION_TIMEOUT_MS = 75_000;
const DEFAULT_AD_OPERATION_TIMEOUT_MS = 150_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let finished = false;
    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      reject(new Error(message));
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

function loadConfigFromEnv(): AdConfig {
  const env = (import.meta as unknown as {env?: Record<string, string | undefined>}).env ?? {};
  const requested = env.VITE_AD_PROVIDER;
  const provider: AdProviderMode =
    requested === 'web' || requested === 'admob' ? requested : 'disabled';

  const admob = resolveAdMobRuntimeConfig(env);
  const testMode = env.VITE_AD_TEST_MODE !== 'false';
  return {
    ...DEFAULT_AD_CONFIG,
    provider,
    testMode: provider === 'admob' ? admob.isTesting : testMode,
    webPublisherId: env.VITE_WEB_AD_PUBLISHER_ID || undefined,
    admobAppId: env.VITE_ADMOB_APP_ID || undefined,
    admobBannerId: testMode
      ? env.VITE_ADMOB_TEST_BANNER_ID || undefined
      : env.VITE_ADMOB_BANNER_ID || undefined,
    admobInterstitialId: provider === 'admob'
      ? admob.interstitialAdUnitId
      : testMode
        ? env.VITE_ADMOB_TEST_INTERSTITIAL_ID || undefined
        : env.VITE_ADMOB_INTERSTITIAL_ID || undefined,
    admobRewardedId: provider === 'admob'
      ? admob.rewardedAdUnitId
      : testMode
        ? env.VITE_ADMOB_TEST_REWARDED_ID || undefined
        : env.VITE_ADMOB_REWARDED_ID || undefined,
  };
}

export class AdService {
  private config: AdConfig;
  private adapter: AdProviderAdapter | null = null;
  private consentStatus: ConsentStatus = 'unknown';
  private lastInterstitialAt = 0;
  private lastRewardedAt = 0;
  private levelsSinceInterstitial = 0;
  private rewardedInFlight = false;
  private interstitialInFlight = false;
  private platformInitStarted = false;

  constructor(config: AdConfig = loadConfigFromEnv(), adapter: AdProviderAdapter | null = null) {
    this.config = config;
    this.adapter = adapter;
  }

  public getConfig(): Readonly<AdConfig> {
    return this.config;
  }

  public setAdapter(adapter: AdProviderAdapter | null): void {
    this.adapter = adapter;
  }

  public setConsentStatus(status: ConsentStatus): void {
    this.consentStatus = status;
  }

  public getConsentStatus(): ConsentStatus {
    return this.consentStatus;
  }

  public isRewardedInFlight(): boolean {
    return this.rewardedInFlight;
  }

  public isInterstitialInFlight(): boolean {
    return this.interstitialInFlight;
  }

  public isAnyAdInFlight(): boolean {
    return this.rewardedInFlight || this.interstitialInFlight;
  }

  public isNativeFullScreenAdOpen(): boolean {
    return Boolean(this.adapter?.isNativeFullScreenAdOpen?.());
  }

  public async reconcileNativePresentation(): Promise<boolean> {
    if (this.adapter?.reconcileNativePresentation) {
      return this.adapter.reconcileNativePresentation();
    }
    return this.isNativeFullScreenAdOpen();
  }

  public recordLevelCompleted(): void {
    this.levelsSinceInterstitial += 1;
  }

  /**
   * Initializes Google AdMob strictly inside an installed native Android Capacitor APK.
   * Never initializes or loads native SDK code on Android browsers, iOS/iPadOS, or desktop.
   * Never auto-displays an ad at launch.
   */
  public async initializeForPlatform(device: DeviceInfo): Promise<void> {
    if (!device.isNativeAndroid || this.platformInitStarted) {
      return;
    }
    this.platformInitStarted = true;

    const admob = resolveAdMobRuntimeConfig();
    this.config = {
      ...this.config,
      provider: 'admob',
      testMode: admob.isTesting,
      admobAppId: admob.appId,
      admobRewardedId: admob.rewardedAdUnitId,
      admobInterstitialId: admob.interstitialAdUnitId,
    };

    try {
      const {CapacitorAdMobAdapter} = await import('./adAdapters');
      const adapter = new CapacitorAdMobAdapter({
        rewardedAdUnitId: admob.rewardedAdUnitId,
        interstitialAdUnitId: admob.interstitialAdUnitId,
        isTesting: admob.isTesting,
      });
      this.adapter = adapter;
      await adapter.initialize();
    } catch {
      // Keep gameplay completely unblocked if native AdMob fails to initialize.
    }
  }

  public hasValidCredentials(): boolean {
    if (this.config.provider === 'disabled') return false;
    if (this.config.provider === 'web') {
      return Boolean(this.config.webPublisherId);
    }
    return Boolean(this.config.admobAppId && this.config.admobRewardedId);
  }

  public canRequestAdsWithConsent(): boolean {
    // On native Android AdMob, Google's UMP SDK is the sole authoritative consent source.
    // Legacy app-local saved consentStatus values (e.g. 'essential_only') must never override UMP.
    if (this.config.provider === 'admob') {
      const external = this.adapter?.getExternalConsentState?.();
      return Boolean(external?.checked && external.canRequestAds);
    }

    // Web/PWA consent behavior remains unchanged.
    if (this.consentStatus === 'essential_only') return false;
    if (this.consentStatus === 'accepted') return true;

    const external = this.adapter?.getExternalConsentState?.();
    if (external?.checked) {
      return external.canRequestAds;
    }
    return false;
  }

  private getConsentUnavailableMessage(): string {
    const external = this.adapter?.getExternalConsentState?.();
    if (this.config.provider === 'admob') {
      if (external?.verificationFailed) {
        return 'Unable to verify ad privacy settings right now. Please try again later.';
      }
      if (!external?.checked) {
        return 'Checking ad privacy settings. Please try again in a moment.';
      }
      return 'Ads are currently unavailable based on your privacy choices.';
    }
    return 'Ads are currently unavailable due to your privacy settings.';
  }

  public isPrivacyOptionsRequired(): boolean {
    return Boolean(this.adapter?.getExternalConsentState?.()?.privacyOptionsRequired);
  }

  public async openPrivacyOptionsForm(): Promise<boolean> {
    if (!this.adapter?.showPrivacyOptionsForm) return false;
    try {
      return await this.adapter.showPrivacyOptionsForm();
    } catch {
      return false;
    }
  }

  public isMonetizationActive(): boolean {
    return (
      this.config.provider !== 'disabled' &&
      this.hasValidCredentials() &&
      Boolean(this.adapter?.isAvailable()) &&
      this.canRequestAdsWithConsent()
    );
  }

  public isNativeRewardedReviveReady(): boolean {
    return this.config.provider === 'admob' && this.isMonetizationActive();
  }

  public getRewardedAvailabilityMessage(): string {
    if (this.config.provider === 'disabled' || !this.hasValidCredentials()) {
      return 'No ad is available right now. You can keep playing normally.';
    }
    if (!this.adapter?.isAvailable()) {
      return 'No ad is ready right now. Please try again later.';
    }
    if (!this.canRequestAdsWithConsent()) {
      return this.getConsentUnavailableMessage();
    }
    return 'Watch a short ad to claim this optional bonus.';
  }

  private canShowInterstitialEligibility(
    nowMs: number,
  ): {allowed: boolean; reason?: AdShowResult['reason']} {
    if (this.config.provider === 'disabled') return {allowed: false, reason: 'disabled'};
    if (!this.hasValidCredentials()) return {allowed: false, reason: 'missing_credentials'};
    if (this.config.provider === 'admob' && !this.config.testMode && !this.config.admobInterstitialId) {
      return {allowed: false, reason: 'missing_credentials'};
    }
    if (this.rewardedInFlight || this.interstitialInFlight) {
      return {allowed: false, reason: 'in_progress'};
    }
    if (this.isNativeFullScreenAdOpen() && !this.adapter?.reconcileNativePresentation) {
      return {allowed: false, reason: 'in_progress'};
    }
    if (this.levelsSinceInterstitial < this.config.minLevelsBetweenInterstitials) {
      return {allowed: false, reason: 'cooldown_active'};
    }
    if (this.lastInterstitialAt > 0 && nowMs - this.lastInterstitialAt < this.config.interstitialCooldownMs) {
      return {allowed: false, reason: 'cooldown_active'};
    }
    const postRewardedCooldownMs =
      this.config.postRewardedInterstitialCooldownMs ?? ADMOB_INTERSTITIAL_POLICY.postRewardedCooldownMs;
    if (this.lastRewardedAt > 0 && nowMs - this.lastRewardedAt < postRewardedCooldownMs) {
      return {allowed: false, reason: 'cooldown_active'};
    }
    if (!this.adapter?.isAvailable()) return {allowed: false, reason: 'provider_unavailable'};
    return {allowed: true};
  }

  public canShowInterstitial(nowMs = Date.now()): {allowed: boolean; reason?: AdShowResult['reason']} {
    const eligibility = this.canShowInterstitialEligibility(nowMs);
    if (!eligibility.allowed) return eligibility;
    if (!this.canRequestAdsWithConsent()) return {allowed: false, reason: 'consent_required'};
    return {allowed: true};
  }

  public async showInterstitialAtTransition(
    placement: AdPlacement = 'interstitial_level_end',
    nowMs = Date.now(),
  ): Promise<AdShowResult> {
    // Check non-consent eligibility first so ineligible transitions never trigger UMP calls.
    const eligibility = this.canShowInterstitialEligibility(nowMs);
    if (!eligibility.allowed || !this.adapter) {
      return {
        shown: false,
        rewarded: false,
        reason: eligibility.reason ?? 'disabled',
        message: 'Transition ad skipped.',
      };
    }

    this.interstitialInFlight = true;
    try {
      if (await this.reconcileNativePresentation()) {
        return {
          shown: false,
          rewarded: false,
          reason: 'in_progress',
          message: 'Another ad is already displaying. Please close it first.',
        };
      }
      const consentTimeoutMs =
        this.config.consentOperationTimeoutMs ?? DEFAULT_CONSENT_OPERATION_TIMEOUT_MS;
      const adOperationTimeoutMs =
        this.config.adOperationTimeoutMs ?? DEFAULT_AD_OPERATION_TIMEOUT_MS;

      if (this.config.provider === 'admob' && this.adapter.ensureConsentReady) {
        await withTimeout(
          this.adapter.ensureConsentReady(),
          consentTimeoutMs,
          'Ad consent verification timed out.',
        );
      }
      if (!this.canRequestAdsWithConsent()) {
        return {
          shown: false,
          rewarded: false,
          reason: 'consent_required',
          message: this.getConsentUnavailableMessage(),
        };
      }

      const res = await withTimeout(
        this.adapter.showInterstitial(placement, this.config.testMode),
        adOperationTimeoutMs,
        'Interstitial ad timed out.',
      );
      if (res.shown) {
        this.lastInterstitialAt = nowMs;
        this.levelsSinceInterstitial = 0;
      }
      return res;
    } catch {
      return {
        shown: false,
        rewarded: false,
        reason: 'failed',
        message: 'Ad could not be displayed right now.',
      };
    } finally {
      this.interstitialInFlight = false;
    }
  }

  public async showRewarded(placement: AdPlacement, nowMs = Date.now()): Promise<AdShowResult> {
    // Strict rule: never simulate an ad view or grant unverified rewards
    if (this.config.provider === 'disabled') {
      return {
        shown: false,
        rewarded: false,
        reason: 'disabled',
        message: 'No ad is available right now. You can keep playing normally.',
      };
    }
    if (!this.hasValidCredentials()) {
      return {
        shown: false,
        rewarded: false,
        reason: 'missing_credentials',
        message: 'No ad is available right now. You can keep playing normally.',
      };
    }
    if (!this.adapter || !this.adapter.isAvailable()) {
      return {
        shown: false,
        rewarded: false,
        reason: 'provider_unavailable',
        message: 'No ad is available right now. You can keep playing normally.',
      };
    }
    if (this.rewardedInFlight || this.interstitialInFlight) {
      return {
        shown: false,
        rewarded: false,
        reason: 'in_progress',
        message: 'An ad is already loading. Please wait a moment.',
      };
    }

    this.rewardedInFlight = true;
    try {
      if (await this.reconcileNativePresentation()) {
        return {
          shown: false,
          rewarded: false,
          reason: 'in_progress',
          message: 'An ad is already displaying. Please close it first.',
        };
      }
      const consentTimeoutMs =
        this.config.consentOperationTimeoutMs ?? DEFAULT_CONSENT_OPERATION_TIMEOUT_MS;
      const adOperationTimeoutMs =
        this.config.adOperationTimeoutMs ?? DEFAULT_AD_OPERATION_TIMEOUT_MS;

      // On native Android, await startup UMP init (or safe retry after transient errors)
      // before evaluating consent eligibility. Never bypasses Google's consent result.
      if (this.config.provider === 'admob' && this.adapter.ensureConsentReady) {
        await withTimeout(
          this.adapter.ensureConsentReady(),
          consentTimeoutMs,
          'Ad consent verification timed out.',
        );
      }

      if (!this.canRequestAdsWithConsent()) {
        return {
          shown: false,
          rewarded: false,
          reason: 'consent_required',
          message: this.getConsentUnavailableMessage(),
        };
      }

      const res = await withTimeout(
        this.adapter.showRewarded(placement, this.config.testMode),
        adOperationTimeoutMs,
        'Rewarded ad timed out.',
      );
      if (res.shown) {
        this.lastRewardedAt = nowMs;
      }
      if (!res.rewarded) {
        return {
          shown: res.shown,
          rewarded: false,
          reason: res.reason ?? 'skipped',
          message: res.message || 'Ad was not completed, so no bonus was awarded.',
        };
      }
      return {
        shown: true,
        rewarded: true,
        message: 'Bonus reward earned!',
      };
    } catch {
      return {
        shown: false,
        rewarded: false,
        reason: 'failed',
        message: 'No ad is available right now. Please try again later.',
      };
    } finally {
      this.rewardedInFlight = false;
    }
  }
}

export const adService = new AdService();

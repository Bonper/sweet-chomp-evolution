import type {ConsentStatus} from '../types/game';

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
  webPublisherId?: string;
  admobAppId?: string;
  admobBannerId?: string;
  admobInterstitialId?: string;
  admobRewardedId?: string;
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
    | 'skipped'
    | 'failed';
  message: string;
}

export interface AdProviderAdapter {
  readonly id: AdProviderMode;
  isAvailable(): boolean;
  showBanner(placement: AdPlacement, testMode: boolean): Promise<boolean>;
  hideBanner(): Promise<void>;
  showInterstitial(placement: AdPlacement, testMode: boolean): Promise<AdShowResult>;
  showRewarded(placement: AdPlacement, testMode: boolean): Promise<AdShowResult>;
}

const DEFAULT_AD_CONFIG: AdConfig = {
  // Monetization stays disabled until valid credentials are supplied via environment config
  provider: 'disabled',
  testMode: true,
  interstitialCooldownMs: 120_000,
  minLevelsBetweenInterstitials: 2,
  webPublisherId: undefined,
  admobAppId: undefined,
  admobBannerId: undefined,
  admobInterstitialId: undefined,
  admobRewardedId: undefined,
};

function loadConfigFromEnv(): AdConfig {
  const env = (import.meta as unknown as {env?: Record<string, string | undefined>}).env ?? {};
  const requested = env.VITE_AD_PROVIDER;
  const provider: AdProviderMode =
    requested === 'web' || requested === 'admob' ? requested : 'disabled';

  const testMode = env.VITE_AD_TEST_MODE !== 'false';
  return {
    ...DEFAULT_AD_CONFIG,
    provider,
    testMode,
    webPublisherId: env.VITE_WEB_AD_PUBLISHER_ID || undefined,
    admobAppId: env.VITE_ADMOB_APP_ID || undefined,
    admobBannerId: testMode
      ? env.VITE_ADMOB_TEST_BANNER_ID || undefined
      : env.VITE_ADMOB_BANNER_ID || undefined,
    admobInterstitialId: testMode
      ? env.VITE_ADMOB_TEST_INTERSTITIAL_ID || undefined
      : env.VITE_ADMOB_INTERSTITIAL_ID || undefined,
    admobRewardedId: testMode
      ? env.VITE_ADMOB_TEST_REWARDED_ID || undefined
      : env.VITE_ADMOB_REWARDED_ID || undefined,
  };
}

export class AdService {
  private config: AdConfig;
  private adapter: AdProviderAdapter | null = null;
  private consentStatus: ConsentStatus = 'unknown';
  private lastInterstitialAt = 0;
  private levelsSinceInterstitial = 0;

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

  public recordLevelCompleted(): void {
    this.levelsSinceInterstitial += 1;
  }

  public hasValidCredentials(): boolean {
    if (this.config.provider === 'disabled') return false;
    if (this.config.provider === 'web') {
      return Boolean(this.config.webPublisherId);
    }
    return Boolean(this.config.admobAppId && this.config.admobRewardedId);
  }

  public isMonetizationActive(): boolean {
    return (
      this.config.provider !== 'disabled' &&
      this.hasValidCredentials() &&
      Boolean(this.adapter?.isAvailable()) &&
      this.consentStatus === 'accepted'
    );
  }

  public getRewardedAvailabilityMessage(): string {
    if (this.config.provider === 'disabled' || !this.hasValidCredentials()) {
      return 'Optional ad bonuses are currently unavailable.';
    }
    if (this.consentStatus !== 'accepted') {
      return 'Enable personalized/ad consent in Privacy Settings to view optional ads.';
    }
    if (!this.adapter?.isAvailable()) {
      return 'No ad is ready right now. Please try again later.';
    }
    return 'Watch a short ad to claim this optional bonus.';
  }

  public canShowInterstitial(nowMs = Date.now()): {allowed: boolean; reason?: AdShowResult['reason']} {
    if (this.config.provider === 'disabled') return {allowed: false, reason: 'disabled'};
    if (!this.hasValidCredentials()) return {allowed: false, reason: 'missing_credentials'};
    if (this.consentStatus !== 'accepted') return {allowed: false, reason: 'consent_required'};
    if (this.levelsSinceInterstitial < this.config.minLevelsBetweenInterstitials) {
      return {allowed: false, reason: 'cooldown_active'};
    }
    if (this.lastInterstitialAt > 0 && nowMs - this.lastInterstitialAt < this.config.interstitialCooldownMs) {
      return {allowed: false, reason: 'cooldown_active'};
    }
    if (!this.adapter?.isAvailable()) return {allowed: false, reason: 'provider_unavailable'};
    return {allowed: true};
  }

  public async showInterstitialAtTransition(
    placement: AdPlacement = 'interstitial_level_end',
    nowMs = Date.now(),
  ): Promise<AdShowResult> {
    const check = this.canShowInterstitial(nowMs);
    if (!check.allowed || !this.adapter) {
      return {
        shown: false,
        rewarded: false,
        reason: check.reason ?? 'disabled',
        message: 'Transition ad skipped.',
      };
    }

    try {
      const res = await this.adapter.showInterstitial(placement, this.config.testMode);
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
    }
  }

  public async showRewarded(placement: AdPlacement): Promise<AdShowResult> {
    // Strict rule: never simulate an ad view or grant unverified rewards
    if (this.config.provider === 'disabled') {
      return {
        shown: false,
        rewarded: false,
        reason: 'disabled',
        message: 'Bonus ads are currently disabled until an ad provider is configured.',
      };
    }
    if (!this.hasValidCredentials()) {
      return {
        shown: false,
        rewarded: false,
        reason: 'missing_credentials',
        message: 'Ad credentials are not configured yet.',
      };
    }
    if (this.consentStatus !== 'accepted') {
      return {
        shown: false,
        rewarded: false,
        reason: 'consent_required',
        message: 'Please review Privacy Settings before viewing optional ads.',
      };
    }
    if (!this.adapter || !this.adapter.isAvailable()) {
      return {
        shown: false,
        rewarded: false,
        reason: 'provider_unavailable',
        message: 'No ad is available right now.',
      };
    }

    try {
      const res = await this.adapter.showRewarded(placement, this.config.testMode);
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
        message: 'Ad failed to load. No bonus was awarded.',
      };
    }
  }
}

export const adService = new AdService();

import type {AdPlacement, AdProviderAdapter, AdShowResult} from './adService';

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

/**
 * Integration interface for Google AdMob via Capacitor (@capacitor-community/admob).
 * Activates only inside a native Capacitor Android build where the plugin and real/test
 * AdMob IDs are installed and configured.
 */
export class CapacitorAdMobAdapter implements AdProviderAdapter {
  public readonly id = 'admob' as const;

  private getPlugin(): {
    showBanner?: (opts: unknown) => Promise<void>;
    hideBanner?: () => Promise<void>;
    prepareInterstitial?: (opts: unknown) => Promise<void>;
    showInterstitial?: () => Promise<void>;
    prepareRewardVideoAd?: (opts: unknown) => Promise<void>;
    showRewardVideoAd?: () => Promise<{type?: string; amount?: number} | null>;
  } | null {
    if (typeof window === 'undefined') return null;
    const cap = (window as unknown as {
      Capacitor?: {isNativePlatform?: () => boolean; Plugins?: Record<string, unknown>};
    }).Capacitor;
    if (!cap?.isNativePlatform?.()) return null;
    return (cap.Plugins?.AdMob as ReturnType<CapacitorAdMobAdapter['getPlugin']>) ?? null;
  }

  public isAvailable(): boolean {
    return this.getPlugin() !== null;
  }

  public async showBanner(_placement: AdPlacement, testMode: boolean): Promise<boolean> {
    const plugin = this.getPlugin();
    if (!plugin?.showBanner) return false;
    await plugin.showBanner({isTesting: testMode, position: 'BOTTOM_CENTER'});
    return true;
  }

  public async hideBanner(): Promise<void> {
    const plugin = this.getPlugin();
    await plugin?.hideBanner?.();
  }

  public async showInterstitial(_placement: AdPlacement, testMode: boolean): Promise<AdShowResult> {
    const plugin = this.getPlugin();
    if (!plugin?.prepareInterstitial || !plugin?.showInterstitial) {
      return {shown: false, rewarded: false, reason: 'provider_unavailable', message: 'AdMob plugin not ready.'};
    }
    await plugin.prepareInterstitial({isTesting: testMode});
    await plugin.showInterstitial();
    return {shown: true, rewarded: false, message: 'Interstitial completed.'};
  }

  public async showRewarded(_placement: AdPlacement, testMode: boolean): Promise<AdShowResult> {
    const plugin = this.getPlugin();
    if (!plugin?.prepareRewardVideoAd || !plugin?.showRewardVideoAd) {
      return {shown: false, rewarded: false, reason: 'provider_unavailable', message: 'AdMob rewarded plugin not ready.'};
    }
    await plugin.prepareRewardVideoAd({isTesting: testMode});
    const reward = await plugin.showRewardVideoAd();
    if (reward && (reward.amount ?? 0) > 0) {
      return {shown: true, rewarded: true, message: 'Verified AdMob reward received.'};
    }
    return {shown: true, rewarded: false, reason: 'skipped', message: 'Ad closed before reward earned.'};
  }
}

export type DevicePlatform = 'android' | 'ios' | 'ipados' | 'desktop';

export interface DeviceInfo {
  platform: DevicePlatform;
  isMobile: boolean;
  isStandalonePWA: boolean;
  isSafari: boolean;
  canOfferAndroidApk: boolean;
  showIosHomeScreenGuide: boolean;
  installLabel: string;
}

export function detectDeviceFromEnv(
  userAgent: string,
  maxTouchPoints = 0,
  isStandalone = false,
): DeviceInfo {
  const ua = userAgent.toLowerCase();
  const isIPhoneOrIPod = /iphone|ipod/.test(ua);
  const isIPad = /ipad/.test(ua) || (/macintosh/.test(ua) && maxTouchPoints > 1);
  const isAndroid = /android/.test(ua);
  const isSafari = /safari/.test(ua) && !/chrome|crios|fxios|edgios|opr/.test(ua);

  let platform: DevicePlatform = 'desktop';
  if (isIPhoneOrIPod) platform = 'ios';
  else if (isIPad) platform = 'ipados';
  else if (isAndroid) platform = 'android';

  const isIOSFamily = platform === 'ios' || platform === 'ipados';

  return {
    platform,
    isMobile: isAndroid || isIOSFamily,
    isStandalonePWA: isStandalone,
    isSafari,
    // Strict rule: never display an Android APK download option on iOS or iPadOS
    canOfferAndroidApk: platform === 'android',
    showIosHomeScreenGuide: isIOSFamily && !isStandalone,
    installLabel: isIOSFamily
      ? 'Add to Home Screen'
      : platform === 'android'
        ? 'Install / Android APK'
        : 'Install App',
  };
}

export function getCurrentDeviceInfo(): DeviceInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return detectDeviceFromEnv('', 0, false);
  }

  const standaloneMedia =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const standaloneNav = (window.navigator as unknown as {standalone?: boolean}).standalone === true;

  return detectDeviceFromEnv(
    navigator.userAgent || '',
    navigator.maxTouchPoints || 0,
    standaloneMedia || standaloneNav,
  );
}

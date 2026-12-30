export type DevicePlatform = 'android' | 'ios' | 'ipados' | 'desktop';
export type AppExperience = 'game' | 'android_download';

export interface DeviceInfo {
  platform: DevicePlatform;
  isMobile: boolean;
  isStandalonePWA: boolean;
  isNativeApp: boolean;
  isNativeAndroid: boolean;
  isSafari: boolean;
  experience: AppExperience;
  canOfferAndroidApk: boolean;
  showIosHomeScreenGuide: boolean;
  installLabel: string;
}

export interface CapacitorRuntimeLike {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

export function detectNativeCapacitorPlatform(
  capacitorGlobal?: CapacitorRuntimeLike | null,
): {isNative: boolean; platform: string} {
  if (!capacitorGlobal) {
    return {isNative: false, platform: 'web'};
  }
  try {
    const isNative = Boolean(capacitorGlobal.isNativePlatform?.());
    const rawPlatform = typeof capacitorGlobal.getPlatform === 'function'
      ? capacitorGlobal.getPlatform().toLowerCase()
      : 'web';
    return {
      isNative: isNative && rawPlatform !== 'web',
      platform: rawPlatform,
    };
  } catch {
    return {isNative: false, platform: 'web'};
  }
}

export function detectDeviceFromEnv(
  userAgent: string,
  maxTouchPoints = 0,
  isStandalone = false,
  capacitorGlobal?: CapacitorRuntimeLike | null,
): DeviceInfo {
  const native = detectNativeCapacitorPlatform(capacitorGlobal);
  const isNativeAndroid = native.isNative && native.platform === 'android';

  const ua = userAgent.toLowerCase();
  const isIPhoneOrIPod = /iphone|ipod/.test(ua);
  // Detects iPadOS 13+ which may report a desktop Macintosh user agent
  const isIPad = /ipad/.test(ua) || (/macintosh/.test(ua) && maxTouchPoints > 1);
  const isAndroidUA = /android/.test(ua);
  const isSafari = /safari/.test(ua) && !/chrome|crios|fxios|edgios|opr/.test(ua);

  let platform: DevicePlatform = 'desktop';
  if (isNativeAndroid) platform = 'android';
  else if (isIPhoneOrIPod) platform = 'ios';
  else if (isIPad) platform = 'ipados';
  else if (isAndroidUA) platform = 'android';

  const isIOSFamily = platform === 'ios' || platform === 'ipados';

  // Critical routing matrix:
  // - Installed native Android Capacitor APK -> 'game'
  // - Android Chrome / Android browser / Android PWA -> 'android_download'
  // - iPhone / iPad Safari & Home Screen PWA -> 'game'
  // - Desktop browser -> 'game'
  const experience: AppExperience =
    platform === 'android' && !isNativeAndroid ? 'android_download' : 'game';

  return {
    platform,
    isMobile: platform === 'android' || isIOSFamily,
    isStandalonePWA: isStandalone && !native.isNative,
    isNativeApp: native.isNative,
    isNativeAndroid,
    isSafari,
    experience,
    // Strictly never offer APK download on iOS, iPadOS, or inside the installed native Android APK
    canOfferAndroidApk: platform === 'android' && !isNativeAndroid,
    showIosHomeScreenGuide: isIOSFamily && !isStandalone && !native.isNative,
    installLabel: isIOSFamily ? 'Add to Home Screen' : 'Install App',
  };
}

export function getCurrentDeviceInfo(): DeviceInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return detectDeviceFromEnv('', 0, false, null);
  }

  const standaloneMedia =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const standaloneNav = (window.navigator as unknown as {standalone?: boolean}).standalone === true;
  const cap = (window as unknown as {Capacitor?: CapacitorRuntimeLike}).Capacitor ?? null;

  return detectDeviceFromEnv(
    navigator.userAgent || '',
    navigator.maxTouchPoints || 0,
    standaloneMedia || standaloneNav,
    cap,
  );
}

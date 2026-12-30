import React, {useEffect, useState} from 'react';
import {Download, Share, WifiOff, X} from 'lucide-react';
import {getTranslations, type AppLanguage} from '../i18n/translations';
import {getCurrentDeviceInfo} from '../services/deviceService';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [device, setDevice] = useState(() => getCurrentDeviceInfo());

  useEffect(() => {
    const info = getCurrentDeviceInfo();
    setDevice(info);
    setIsInstalled(info.isStandalonePWA || info.isNativeApp);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const installPWA = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    device,
    isInstalled,
    canPromptInstall: Boolean(deferredPrompt),
    installPWA,
  };
}

export const OfflineIndicator: React.FC<{language?: AppLanguage}> = ({language = 'en'}) => {
  const isOnline = useOnlineStatus();
  const t = getTranslations(language);
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#2A1F3D] px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-[#FFB703]" />
      {t.install.offlineBadge}
    </div>
  );
};

interface InstallAppButtonProps {
  compact?: boolean;
  language?: AppLanguage;
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({
  compact = false,
  language = 'en',
}) => {
  const {device, isInstalled, canPromptInstall, installPWA} = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);
  const t = getTranslations(language);

  // Never show Install App, Download APK, or PWA instructions inside installed native Android APK
  if (isInstalled || device.isNativeAndroid || device.platform === 'android') {
    return null;
  }

  const showDesktopPrompt = device.platform === 'desktop' && canPromptInstall;
  const showIOSGuide = device.showIosHomeScreenGuide;

  if (!showDesktopPrompt && !showIOSGuide && compact) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (canPromptInstall) {
      await installPWA();
      return;
    }
    setModalOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handlePrimaryClick}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition active:scale-[0.98] ${
          compact
            ? 'border border-[#2A1F3D]/15 bg-white px-3.5 py-2 text-xs text-[#2A1F3D] hover:bg-[#FFF0F4]'
            : 'border border-[#2A1F3D]/15 bg-white px-4 py-2.5 text-sm text-[#2A1F3D] shadow-sm hover:border-[#FF4F7B]/40'
        }`}
      >
        {showIOSGuide ? (
          <Share className="h-4 w-4 text-[#FF4F7B]" />
        ) : (
          <Download className="h-4 w-4 text-[#FF4F7B]" />
        )}
        {showIOSGuide ? t.install.addToHome : t.install.installApp}
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F3D]/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-modal-title"
        >
          <div className="animate-pop-in w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="EvoBites"
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-2xl object-cover shadow-xs"
                />
                <div>
                  <h2 id="install-modal-title" className="font-display text-xl font-bold text-[#2A1F3D]">
                    {showIOSGuide ? t.install.installTitleIOS : t.install.installTitleDesktop}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#2A1F3D]/60">{t.install.installSubtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#2A1F3D]/60 hover:bg-[#2A1F3D]/5 hover:text-[#2A1F3D]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {showIOSGuide ? (
              <ol className="mt-5 space-y-3 text-sm text-[#2A1F3D]/85">
                {[t.install.iosStep1, t.install.iosStep2, t.install.iosStep3].map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF4F7B]/12 text-xs font-bold text-[#FF4F7B]">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-5 text-sm leading-relaxed text-[#2A1F3D]/80">
                {t.install.desktopHint}
              </p>
            )}

            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#2A1F3D]/8 px-4 py-2.5 text-sm font-semibold text-[#2A1F3D] hover:bg-[#2A1F3D]/14"
            >
              {t.install.done}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

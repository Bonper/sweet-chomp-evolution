import React, {useEffect, useState} from 'react';
import {Download, Share, Smartphone, WifiOff, X} from 'lucide-react';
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
    setIsInstalled(info.isStandalonePWA);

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

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#2A1F3D] px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-[#FFB703]" />
      Offline Mode · Progress saves locally
    </div>
  );
};

interface InstallAppButtonProps {
  compact?: boolean;
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({compact = false}) => {
  const {device, isInstalled, canPromptInstall, installPWA} = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);

  const apkReleaseUrl = (import.meta as unknown as {env?: Record<string, string | undefined>}).env
    ?.VITE_ANDROID_APK_URL;

  if (isInstalled) return null;

  // Hide only on desktop when neither native prompt nor guide is helpful, unless compact=false
  const showDesktopPrompt = device.platform === 'desktop' && canPromptInstall;
  const showIOSGuide = device.showIosHomeScreenGuide;
  const showAndroidPanel = device.canOfferAndroidApk;

  if (!showDesktopPrompt && !showIOSGuide && !showAndroidPanel && compact) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (canPromptInstall && !showAndroidPanel) {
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
        {showIOSGuide ? <Share className="h-4 w-4 text-[#FF4F7B]" /> : <Download className="h-4 w-4 text-[#FF4F7B]" />}
        {device.installLabel}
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
              <div>
                <h2 id="install-modal-title" className="font-display text-xl font-bold text-[#2A1F3D]">
                  {showIOSGuide
                    ? 'Add to Home Screen'
                    : showAndroidPanel
                      ? 'Install on Android'
                      : 'Install Sweet Chomp'}
                </h2>
                <p className="mt-1 text-xs text-[#2A1F3D]/60">
                  Play fullscreen with offline progress saving
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#2A1F3D]/60 hover:bg-[#2A1F3D]/5 hover:text-[#2A1F3D]"
                aria-label="Close install instructions"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {showIOSGuide && (
              <ol className="mt-5 space-y-3 text-sm text-[#2A1F3D]/85">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF4F7B]/12 text-xs font-bold text-[#FF4F7B]">
                    1
                  </span>
                  <span>
                    Open this game in <strong>Safari</strong> on your iPhone or iPad and tap the{' '}
                    <strong>Share</strong> button in the browser bar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF4F7B]/12 text-xs font-bold text-[#FF4F7B]">
                    2
                  </span>
                  <span>
                    Scroll down and choose <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF4F7B]/12 text-xs font-bold text-[#FF4F7B]">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> to launch Sweet Chomp Evolution like an app.
                  </span>
                </li>
              </ol>
            )}

            {showAndroidPanel && (
              <div className="mt-5 space-y-4 text-sm text-[#2A1F3D]/85">
                {canPromptInstall && (
                  <button
                    type="button"
                    onClick={async () => {
                      const accepted = await installPWA();
                      if (accepted) setModalOpen(false);
                    }}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FF4F7B] px-4 py-3 font-semibold text-white shadow-sm hover:bg-[#E03662]"
                  >
                    <Smartphone className="h-4 w-4" />
                    Install Web App
                  </button>
                )}

                <div className="rounded-2xl bg-[#FFF8F1] p-4">
                  <p className="font-semibold text-[#2A1F3D]">Download APK (Android)</p>
                  {apkReleaseUrl ? (
                    <a
                      href={apkReleaseUrl}
                      className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2A1F3D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3A2C52]"
                    >
                      <Download className="h-4 w-4" />
                      Download Android APK
                    </a>
                  ) : (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#2A1F3D]/70">
                      No pre-built APK file is hosted on this preview URL yet. To generate an
                      installable Android APK, run the included GitHub Actions workflow in your
                      repository or configure <code>VITE_ANDROID_APK_URL</code> after publishing a
                      signed release.
                    </p>
                  )}
                </div>
              </div>
            )}

            {!showIOSGuide && !showAndroidPanel && (
              <p className="mt-5 text-sm leading-relaxed text-[#2A1F3D]/80">
                Use your browser&apos;s address bar install button or menu option (&ldquo;Install
                Sweet Chomp Evolution&rdquo;) to play offline directly from your desktop or home
                screen.
              </p>
            )}

            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#2A1F3D]/8 px-4 py-2.5 text-sm font-semibold text-[#2A1F3D] hover:bg-[#2A1F3D]/14"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};

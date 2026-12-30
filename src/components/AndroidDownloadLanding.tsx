import React, {useEffect, useState} from 'react';
import {Download} from 'lucide-react';
import {getTranslations, type AppLanguage} from '../i18n/translations';

const APK_URL = '/downloads/evobites.apk';
const APK_FILENAME = 'EvoBites.apk';

interface AndroidDownloadLandingProps {
  language: AppLanguage;
}

type ApkStatus = 'checking' | 'available' | 'unavailable';

export const AndroidDownloadLanding: React.FC<AndroidDownloadLandingProps> = ({language}) => {
  const t = getTranslations(language);
  const [apkStatus, setApkStatus] = useState<ApkStatus>('checking');
  const [showUnavailableNote, setShowUnavailableNote] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(APK_URL, {method: 'HEAD', cache: 'no-store'})
      .then((res) => {
        if (!active) return;
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        // Guard against SPA hosts returning 200 text/html fallback for missing files
        const isBinaryApk = res.ok && !contentType.includes('text/html');
        setApkStatus(isBinaryApk ? 'available' : 'unavailable');
      })
      .catch(() => {
        if (!active) return;
        setApkStatus('unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUnavailableClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setShowUnavailableNote(true);
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#101C42] px-6 py-12 text-white">
      {/* Subtle complementary radial backdrop glows matching the official EvoBites logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#3B6DF5]/28 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[#FF6B9A]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#FFB703]/14 blur-3xl"
      />

      <main className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        {/* Official EvoBites Logo */}
        <div className="animate-float-gentle flex items-center justify-center">
          <img
            src="/assets/evobites-logo.png"
            alt="EvoBites"
            referrerPolicy="no-referrer"
            className="h-64 w-auto max-w-[300px] object-contain drop-shadow-[0_20px_38px_rgba(12,26,76,0.55)] sm:h-72 sm:max-w-[340px]"
          />
        </div>

        {/* Short friendly subtitle */}
        <p className="font-display mt-5 text-xl font-bold tracking-tight text-white/95 sm:text-2xl">
          {t.androidLanding.subtitle}
        </p>

        {/* Prominent Download APK button directly underneath */}
        {apkStatus === 'available' ? (
          <a
            href={APK_URL}
            download={APK_FILENAME}
            className="mt-6 inline-flex min-h-[60px] w-full max-w-[280px] items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-[#34D399] to-[#10B981] px-8 py-4 font-display text-xl font-extrabold text-[#06281C] shadow-[0_12px_32px_rgba(16,185,129,0.4)] transition duration-150 hover:brightness-105 active:scale-[0.97]"
          >
            <Download className="h-6 w-6 stroke-[2.6]" />
            {t.androidLanding.downloadButton}
          </a>
        ) : (
          <button
            type="button"
            onClick={handleUnavailableClick}
            aria-disabled={apkStatus === 'checking'}
            className="mt-6 inline-flex min-h-[60px] w-full max-w-[280px] items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-[#34D399] to-[#10B981] px-8 py-4 font-display text-xl font-extrabold text-[#06281C] shadow-[0_12px_32px_rgba(16,185,129,0.32)] transition duration-150 active:scale-[0.97]"
          >
            <Download className="h-6 w-6 stroke-[2.6]" />
            {t.androidLanding.downloadButton}
          </button>
        )}

        {/* Small supporting text */}
        <p className="mt-4 max-w-[280px] text-sm leading-relaxed text-white/72">
          {t.androidLanding.supportingText}
        </p>

        {showUnavailableNote && apkStatus !== 'available' && (
          <p
            role="status"
            className="mt-5 rounded-2xl border border-white/12 bg-white/8 px-4 py-3 text-xs leading-relaxed text-white/85"
          >
            {apkStatus === 'checking'
              ? t.androidLanding.checkingFile
              : t.androidLanding.notReadyTitle}
          </p>
        )}
      </main>
    </div>
  );
};

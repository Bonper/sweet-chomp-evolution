import React, {useState} from 'react';
import {ShieldCheck, Trash2, Volume2, VolumeX} from 'lucide-react';
import {getTranslations, type AppLanguage} from '../i18n/translations';
import {adService} from '../services/adService';
import {getCurrentDeviceInfo} from '../services/deviceService';
import type {ConsentStatus, GameSettings} from '../types/game';
import {InstallAppButton} from './InstallAppBanner';

interface SettingsViewProps {
  mode: 'settings' | 'how_to_play';
  settings: GameSettings;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  mode,
  settings,
  language,
  onChangeLanguage,
  onUpdateSettings,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(() =>
    adService.isPrivacyOptionsRequired(),
  );
  const t = getTranslations(language);
  const device = getCurrentDeviceInfo();
  const showInstallRow = !device.isNativeAndroid && device.platform !== 'android';

  if (mode === 'how_to_play') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#2A1F3D] sm:text-3xl">
            {t.settings.howToTitle}
          </h1>
          <p className="mt-1 text-sm text-[#2A1F3D]/65">{t.settings.howToSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {t.settings.steps.map((card) => (
            <div
              key={card.step}
              className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8"
            >
              <h2 className="font-display text-lg font-extrabold text-[#2A1F3D]">{card.step}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#2A1F3D]/72">{card.body}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const handleConsentChange = (status: ConsentStatus) => {
    onUpdateSettings({consentStatus: status});
    adService.setConsentStatus(status);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#2A1F3D] sm:text-3xl">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-[#2A1F3D]/65">{t.settings.subtitle}</p>
      </div>

      {/* Audio */}
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {settings.soundEnabled ? (
              <Volume2 className="h-5 w-5 text-[#FF4F7B]" />
            ) : (
              <VolumeX className="h-5 w-5 text-[#2A1F3D]/40" />
            )}
            <div>
              <h2 className="font-display text-base font-extrabold text-[#2A1F3D]">
                {t.settings.sound}
              </h2>
              <p className="text-xs text-[#2A1F3D]/60">{t.settings.soundHint}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({soundEnabled: !settings.soundEnabled})}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-bold transition ${
              settings.soundEnabled
                ? 'bg-[#10B981] text-white'
                : 'bg-[#2A1F3D]/10 text-[#2A1F3D]'
            }`}
          >
            {settings.soundEnabled ? t.settings.on : t.settings.off}
          </button>
        </div>

        <label className="block">
          <div className="flex items-center justify-between text-xs font-semibold text-[#2A1F3D]/75 tabular-nums">
            <span>{t.settings.musicVolume}</span>
            <span>{Math.round(settings.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.musicVolume}
            onChange={(e) => onUpdateSettings({musicVolume: Number(e.target.value)})}
            className="mt-2 h-2 w-full cursor-pointer accent-[#FF4F7B]"
          />
        </label>

        <label className="block">
          <div className="flex items-center justify-between text-xs font-semibold text-[#2A1F3D]/75 tabular-nums">
            <span>{t.settings.effectsVolume}</span>
            <span>{Math.round(settings.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.sfxVolume}
            onChange={(e) => onUpdateSettings({sfxVolume: Number(e.target.value)})}
            className="mt-2 h-2 w-full cursor-pointer accent-[#FF4F7B]"
          />
        </label>
      </section>

      {/* Controls & Accessibility */}
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-extrabold text-[#2A1F3D]">
              {t.settings.controlMode}
            </h2>
            <p className="text-xs text-[#2A1F3D]/60">{t.settings.controlHint}</p>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-[#FFF8F1] p-1">
            {(['drag', 'joystick'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdateSettings({controlMode: m})}
                className={`min-h-[40px] rounded-lg px-3.5 text-xs font-bold transition ${
                  settings.controlMode === m
                    ? 'bg-[#2A1F3D] text-white'
                    : 'text-[#2A1F3D]/70 hover:text-[#2A1F3D]'
                }`}
              >
                {m === 'drag' ? t.settings.dragFollow : t.settings.joystick}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[#2A1F3D]/8 pt-4">
          <div>
            <h3 className="text-sm font-bold text-[#2A1F3D]">{t.settings.reducedMotion}</h3>
            <p className="text-xs text-[#2A1F3D]/60">{t.settings.reducedMotionHint}</p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({reducedMotion: !settings.reducedMotion})}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-bold ${
              settings.reducedMotion
                ? 'bg-[#2A1F3D] text-white'
                : 'bg-[#2A1F3D]/10 text-[#2A1F3D]'
            }`}
          >
            {settings.reducedMotion ? t.settings.enabled : t.settings.standard}
          </button>
        </div>

        {showInstallRow && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2A1F3D]/8 pt-4">
            <div>
              <h3 className="text-sm font-bold text-[#2A1F3D]">{t.settings.installApp}</h3>
              <p className="text-xs text-[#2A1F3D]/60">{t.settings.installHint}</p>
            </div>
            <InstallAppButton language={language} />
          </div>
        )}
      </section>

      {/* Privacy & Language */}
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
          <div>
            <h2 className="font-display text-base font-extrabold text-[#2A1F3D]">
              {t.settings.privacyTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#2A1F3D]/70">
              {t.settings.privacyBody}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!device.isNativeAndroid && (
            <button
              type="button"
              onClick={() => handleConsentChange('essential_only')}
              className={`min-h-[44px] rounded-xl px-4 text-xs font-bold transition ${
                settings.consentStatus === 'essential_only'
                  ? 'bg-[#2A1F3D] text-white'
                  : 'border border-[#2A1F3D]/15 bg-white text-[#2A1F3D]'
              }`}
            >
              {t.settings.essentialOnly}
            </button>
          )}

          {device.isNativeAndroid && privacyOptionsRequired && (
            <button
              type="button"
              onClick={() => {
                void adService.openPrivacyOptionsForm().then(() => {
                  setPrivacyOptionsRequired(adService.isPrivacyOptionsRequired());
                });
              }}
              className="min-h-[44px] rounded-xl border border-[#2A1F3D]/15 bg-white px-4 text-xs font-bold text-[#2A1F3D] transition hover:bg-[#FFF8F1]"
            >
              {t.settings.privacyOptions}
            </button>
          )}

          <div
            role="group"
            aria-label={t.settings.languageLabel}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[#FFF8F1] p-1 ring-1 ring-[#2A1F3D]/10"
          >
            {(['en', 'vn'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onChangeLanguage(lang)}
                aria-pressed={language === lang}
                className={`min-h-[36px] rounded-lg px-3.5 text-xs font-extrabold uppercase transition ${
                  language === lang
                    ? 'bg-[#FF4F7B] text-white shadow-xs'
                    : 'text-[#2A1F3D]/65 hover:text-[#2A1F3D]'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Reset Local Save */}
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-extrabold text-[#2A1F3D]">
              {t.settings.resetTitle}
            </h2>
            <p className="text-xs text-[#2A1F3D]/60">{t.settings.resetHint}</p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E11D48]/30 px-4 text-xs font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
            >
              <Trash2 className="h-4 w-4" />
              {t.settings.resetButton}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-xl bg-[#2A1F3D]/8 px-3.5 text-xs font-bold text-[#2A1F3D]"
              >
                {t.settings.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetProgress();
                }}
                className="min-h-[44px] rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white"
              >
                {t.settings.confirmReset}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

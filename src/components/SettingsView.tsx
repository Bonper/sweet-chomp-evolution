import React, {useState} from 'react';
import {ShieldCheck, Trash2, Volume2, VolumeX} from 'lucide-react';
import {adService} from '../services/adService';
import type {ConsentStatus, GameSettings} from '../types/game';
import {InstallAppButton} from './InstallAppBanner';

interface SettingsViewProps {
  mode: 'settings' | 'how_to_play';
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  mode,
  settings,
  onUpdateSettings,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (mode === 'how_to_play') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#2A1F3D] sm:text-3xl">
            How to Play
          </h1>
          <p className="mt-1 text-sm text-[#2A1F3D]/65">
            Eat. Grow. Evolve. Short 1–3 minute confectionary arcade runs.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            {
              step: '01. Move Around',
              body: 'On mobile, drag with one finger or switch to the floating joystick in Settings. On desktop, use WASD, Arrow Keys, or click-and-drag with your mouse.',
            },
            {
              step: '02. Eat & Grow',
              body: 'Gobble berries, macarons, wafers, gummy drops, and smaller rival monsters to build combos, collect coins, and grow bigger.',
            },
            {
              step: '03. Watch Out for Dangers',
              body: 'Dodge spiky hazards and larger rival monsters until you outgrow them. Shields block one bump automatically.',
            },
            {
              step: '04. Evolve & Unlock',
              body: 'Fill your evolution bar inside each level to transform through Stage 1, 2, and 3. Discovered forms join your Collection permanently.',
            },
          ].map((card) => (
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

  const adConfig = adService.getConfig();

  const handleConsentChange = (status: ConsentStatus) => {
    onUpdateSettings({consentStatus: status});
    adService.setConsentStatus(status);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-24 pt-4 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#2A1F3D] sm:text-3xl">
          Settings & Privacy
        </h1>
        <p className="mt-1 text-sm text-[#2A1F3D]/65">
          Audio, touch controls, install options, and privacy choices saved on your device.
        </p>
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
              <h2 className="font-display text-base font-extrabold text-[#2A1F3D]">Sound</h2>
              <p className="text-xs text-[#2A1F3D]/60">Master audio toggle for music and effects</p>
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
            {settings.soundEnabled ? 'On' : 'Off'}
          </button>
        </div>

        <label className="block">
          <div className="flex items-center justify-between text-xs font-semibold text-[#2A1F3D]/75 tabular-nums">
            <span>Music Volume</span>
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
            <span>Effects Volume</span>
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
              Touch Control Mode
            </h2>
            <p className="text-xs text-[#2A1F3D]/60">
              Choose how your monster follows finger input on mobile screens
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-[#FFF8F1] p-1">
            {(['drag', 'joystick'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdateSettings({controlMode: m})}
                className={`min-h-[40px] rounded-lg px-3.5 text-xs font-bold capitalize transition ${
                  settings.controlMode === m
                    ? 'bg-[#2A1F3D] text-white'
                    : 'text-[#2A1F3D]/70 hover:text-[#2A1F3D]'
                }`}
              >
                {m === 'drag' ? 'Drag Follow' : 'Joystick'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[#2A1F3D]/8 pt-4">
          <div>
            <h3 className="text-sm font-bold text-[#2A1F3D]">Reduced Motion</h3>
            <p className="text-xs text-[#2A1F3D]/60">Softens screen shake, flashes, and particles</p>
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
            {settings.reducedMotion ? 'Enabled' : 'Standard'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2A1F3D]/8 pt-4">
          <div>
            <h3 className="text-sm font-bold text-[#2A1F3D]">Install App</h3>
            <p className="text-xs text-[#2A1F3D]/60">
              Platform-specific instructions for iOS, Android, or Desktop
            </p>
          </div>
          <InstallAppButton />
        </div>
      </section>

      {/* Privacy & Consent */}
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
          <div>
            <h2 className="font-display text-base font-extrabold text-[#2A1F3D]">
              Privacy & Advertising Consent
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#2A1F3D]/70">
              Sweet Chomp Evolution saves game progress locally on your device without requiring an
              account, precise location, or personal contact data. We do not sell personal
              information. Advertising is currently{' '}
              <strong>{adConfig.provider === 'disabled' ? 'disabled' : 'configured'}</strong> on
              this build until approved provider credentials are supplied.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleConsentChange('essential_only')}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-bold transition ${
              settings.consentStatus === 'essential_only'
                ? 'bg-[#2A1F3D] text-white'
                : 'border border-[#2A1F3D]/15 bg-white text-[#2A1F3D]'
            }`}
          >
            Essential Storage Only
          </button>
          <button
            type="button"
            onClick={() => handleConsentChange('accepted')}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-bold transition ${
              settings.consentStatus === 'accepted'
                ? 'bg-[#10B981] text-white'
                : 'border border-[#2A1F3D]/15 bg-white text-[#2A1F3D]'
            }`}
          >
            Allow Optional Ads (When Enabled)
          </button>
        </div>
      </section>

      {/* Reset Local Save */}
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#2A1F3D]/8 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-extrabold text-[#2A1F3D]">
              Reset Saved Progress
            </h2>
            <p className="text-xs text-[#2A1F3D]/60">
              Clears local coins, unlocked monsters, stars, and mission history on this device.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E11D48]/30 px-4 text-xs font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
            >
              <Trash2 className="h-4 w-4" />
              Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-xl bg-[#2A1F3D]/8 px-3.5 text-xs font-bold text-[#2A1F3D]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetProgress();
                }}
                className="min-h-[44px] rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

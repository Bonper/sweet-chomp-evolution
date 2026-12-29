import type {GameSettings} from '../types/game';

type MusicMood = 'garden' | 'valley' | 'forest' | 'ocean' | 'kingdom';

const SCALE_NOTES: Record<MusicMood, number[]> = {
  garden: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  valley: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
  forest: [246.94, 293.66, 329.63, 392.0, 493.88, 587.33],
  ocean: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
  kingdom: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25],
};

class AudioService {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicVolume = 0.35;
  private sfxVolume = 0.7;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentMood: MusicMood | null = null;

  public applySettings(settings: Pick<GameSettings, 'soundEnabled' | 'musicVolume' | 'sfxVolume'>): void {
    this.soundEnabled = settings.soundEnabled;
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;

    if (!this.soundEnabled || this.musicVolume <= 0.01) {
      this.stopMusicLoop();
    } else if (this.currentMood && this.musicTimer === null && this.ctx?.state === 'running') {
      this.startMusicLoop(this.currentMood);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volumeGain: number,
    delaySec = 0,
  ): void {
    if (!this.soundEnabled || !this.ctx || volumeGain <= 0.001) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volumeGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playClick(): void {
    this.unlock();
    this.playTone(540, 680, 0.06, 'sine', this.sfxVolume * 0.14);
  }

  public playEat(combo = 1): void {
    const pitchBoost = Math.min(combo * 28, 280);
    this.playTone(340 + pitchBoost, 620 + pitchBoost, 0.09, 'triangle', this.sfxVolume * 0.22);
    this.playTone(510 + pitchBoost, 760 + pitchBoost, 0.07, 'sine', this.sfxVolume * 0.11, 0.03);
  }

  public playPowerUp(): void {
    this.playTone(523.25, 659.25, 0.11, 'sine', this.sfxVolume * 0.2);
    this.playTone(659.25, 783.99, 0.12, 'sine', this.sfxVolume * 0.2, 0.08);
    this.playTone(783.99, 1046.5, 0.18, 'triangle', this.sfxVolume * 0.22, 0.16);
  }

  public playGrow(): void {
    this.playTone(280, 560, 0.22, 'sine', this.sfxVolume * 0.2);
  }

  public playEvolution(): void {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.04, 0.22, 'triangle', this.sfxVolume * 0.22, idx * 0.075);
    });
  }

  public playHit(): void {
    this.playTone(190, 88, 0.18, 'sawtooth', this.sfxVolume * 0.18);
  }

  public playReward(): void {
    this.playTone(587.33, 587.33, 0.11, 'triangle', this.sfxVolume * 0.2);
    this.playTone(880.0, 880.0, 0.24, 'sine', this.sfxVolume * 0.22, 0.09);
  }

  public playWin(): void {
    const melody = [523.25, 659.25, 783.99, 1046.5];
    melody.forEach((n, idx) => {
      this.playTone(n, n, 0.26, 'triangle', this.sfxVolume * 0.24, idx * 0.1);
    });
  }

  public playLose(): void {
    this.playTone(330, 260, 0.22, 'triangle', this.sfxVolume * 0.2);
    this.playTone(260, 180, 0.3, 'sine', this.sfxVolume * 0.2, 0.16);
  }

  public startMusic(mood: MusicMood): void {
    this.currentMood = mood;
    this.unlock();
    if (!this.soundEnabled || this.musicVolume <= 0.01) return;
    this.startMusicLoop(mood);
  }

  private startMusicLoop(mood: MusicMood): void {
    this.stopMusicLoop();
    const notes = SCALE_NOTES[mood];
    const pattern = [0, 2, 4, 2, 1, 3, 5, 3];
    this.musicTimer = window.setInterval(() => {
      if (!this.soundEnabled || this.musicVolume <= 0.01 || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      const idx = pattern[this.musicStep % pattern.length];
      const freq = notes[idx];
      this.playTone(freq, freq, 0.28, 'sine', this.musicVolume * 0.085);
      if (this.musicStep % 4 === 0) {
        this.playTone(notes[0] * 0.5, notes[0] * 0.5, 0.42, 'triangle', this.musicVolume * 0.06);
      }
      this.musicStep += 1;
    }, 340);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopMusic(): void {
    this.currentMood = null;
    this.stopMusicLoop();
  }
}

export const audioService = new AudioService();

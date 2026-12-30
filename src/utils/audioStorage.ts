import { AdhanTrack, BUILTIN_ADHAN_TRACKS } from '../types';

const DB_NAME = 'SalatAlMuminAudioDB';
const STORE_NAME = 'tracks';
const DB_VERSION = 1;

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCustomAudioBlob(id: string, blob: Blob): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCustomAudioBlob(id: string): Promise<Blob | null> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve((req.result as Blob) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCustomAudioBlob(id: string): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

class AdhanPlayer {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private synthInterval: number | null = null;
  private activeNodes: AudioNode[] = [];
  private isPlaying = false;
  private objectUrl: string | null = null;

  private ensureContext(): AudioContext {
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private playMaqamPhrase(style: 'najaf' | 'radawi' | 'karbala' | 'calm', volume: number) {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime + 0.05;

      // Traditional Middle Eastern maqam frequencies (Hijaz, Bayati, Rast, calm pentatonic)
      const patterns: Record<string, Array<{ freq: number; dur: number; gap: number }>> = {
        najaf: [
          { freq: 293.66, dur: 0.9, gap: 0.1 }, // D4 - Allahu Akbar
          { freq: 311.13, dur: 0.55, gap: 0.08 }, // Eb4
          { freq: 369.99, dur: 1.0, gap: 0.15 }, // F#4
          { freq: 392.0, dur: 0.85, gap: 0.1 }, // G4
          { freq: 369.99, dur: 0.7, gap: 0.1 },
          { freq: 311.13, dur: 0.6, gap: 0.08 },
          { freq: 293.66, dur: 1.4, gap: 0.55 },
        ],
        radawi: [
          { freq: 293.66, dur: 0.8, gap: 0.12 },
          { freq: 320.0, dur: 0.85, gap: 0.12 },
          { freq: 349.23, dur: 1.1, gap: 0.18 },
          { freq: 392.0, dur: 0.95, gap: 0.12 },
          { freq: 349.23, dur: 0.7, gap: 0.1 },
          { freq: 293.66, dur: 1.5, gap: 0.5 },
        ],
        karbala: [
          { freq: 261.63, dur: 0.9, gap: 0.1 },
          { freq: 293.66, dur: 0.7, gap: 0.1 },
          { freq: 320.0, dur: 1.0, gap: 0.15 },
          { freq: 392.0, dur: 1.2, gap: 0.18 },
          { freq: 349.23, dur: 0.8, gap: 0.1 },
          { freq: 261.63, dur: 1.4, gap: 0.5 },
        ],
        calm: [
          { freq: 392.0, dur: 1.4, gap: 0.3 },
          { freq: 440.0, dur: 1.2, gap: 0.25 },
          { freq: 523.25, dur: 1.8, gap: 0.5 },
        ],
      };

      const notes = patterns[style] || patterns.najaf;
      let cursor = now;

      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = style === 'calm' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(n.freq, cursor);

        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(n.freq * 2, cursor);

        const overtoneGain = ctx.createGain();
        overtoneGain.gain.setValueAtTime(style === 'calm' ? 0.04 : 0.12, cursor);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(style === 'calm' ? 900 : 1450, cursor);

        const peak = Math.max(0.02, Math.min(0.32, volume * 0.26));
        gain.gain.setValueAtTime(0.0001, cursor);
        gain.gain.exponentialRampToValueAtTime(peak, cursor + 0.16);
        gain.gain.exponentialRampToValueAtTime(peak * 0.65, cursor + n.dur * 0.65);
        gain.gain.exponentialRampToValueAtTime(0.0001, cursor + n.dur);

        osc.connect(filter);
        overtone.connect(overtoneGain);
        overtoneGain.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(cursor);
        overtone.start(cursor);
        osc.stop(cursor + n.dur + 0.05);
        overtone.stop(cursor + n.dur + 0.05);

        this.activeNodes.push(osc, overtone, gain);
        cursor += n.dur + n.gap;
      });
    } catch {
      // Ignore Web Audio blocks
    }
  }

  public async play(
    trackId: string,
    volume: number,
    loop = true,
    customMetaId?: string | null,
    onEnded?: () => void
  ): Promise<{ mode: 'local' | 'custom' | 'stream' | 'synth'; blocked?: boolean; trackName?: string }> {
    this.stop();
    this.isPlaying = true;
    const safeVol = Math.max(0.05, Math.min(1, volume));

    // Custom uploaded MP3 stored in IndexedDB
    if (trackId === 'custom' && customMetaId) {
      try {
        const blob = await getCustomAudioBlob(customMetaId);
        if (blob && this.isPlaying) {
          this.objectUrl = URL.createObjectURL(blob);
          const el = new Audio(this.objectUrl);
          el.volume = safeVol;
          el.loop = loop;
          if (!loop && onEnded) {
            el.addEventListener('ended', onEnded, { once: true });
          }
          this.audioEl = el;
          try {
            await el.play();
            return { mode: 'custom' };
          } catch (err) {
            const name = err instanceof Error ? err.name : '';
            if (name === 'NotAllowedError') {
              return { mode: 'custom', blocked: true };
            }
            throw err;
          }
        }
      } catch {
        // Fallback to default local Shia Adhan below
      }
    }

    const track: AdhanTrack =
      BUILTIN_ADHAN_TRACKS.find((t) => t.id === trackId) || BUILTIN_ADHAN_TRACKS[0];

    // Local bundled real Shia Adhan MP3 (offline-first, precached via Service Worker)
    if (track.kind === 'local' && track.localUrl) {
      try {
        const el = new Audio(track.localUrl);
        el.preload = 'auto';
        el.volume = safeVol;
        el.loop = loop;
        if (!loop && onEnded) {
          el.addEventListener('ended', onEnded, { once: true });
        }
        this.audioEl = el;
        try {
          await el.play();
          return { mode: 'local', trackName: track.name };
        } catch (err) {
          const name = err instanceof Error ? err.name : '';
          if (name === 'NotAllowedError') {
            return { mode: 'local', blocked: true, trackName: track.name };
          }
          throw err;
        }
      } catch {
        // Only fall back to synth if audio file fails to load/decode
        this.audioEl = null;
      }
    }

    if (track.kind === 'stream' && track.streamUrl) {
      try {
        const el = new Audio(track.streamUrl);
        el.crossOrigin = 'anonymous';
        el.volume = safeVol;
        el.loop = loop;
        this.audioEl = el;
        const playPromise = el.play();
        if (playPromise) {
          await Promise.race([
            playPromise,
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3500)),
          ]);
        }
        return { mode: 'stream', trackName: track.name };
      } catch {
        // Seamless offline/blocked fallback to maqam synth
        this.audioEl = null;
      }
    }

    // Play synthesized tone (e.g. calm-fajr or fallback if media file cannot decode)
    const style = track.synthStyle || 'calm';
    this.playMaqamPhrase(style, safeVol);
    if (loop && this.isPlaying) {
      const intervalMs = style === 'calm' ? 5800 : 7200;
      this.synthInterval = window.setInterval(() => {
        if (this.isPlaying) {
          this.playMaqamPhrase(style, safeVol);
        }
      }, intervalMs);
    }
    return { mode: 'synth', trackName: track.name };
  }

  public async resumeBlockedAudio(volume: number): Promise<boolean> {
    if (!this.audioEl) return false;
    try {
      this.audioEl.volume = Math.max(0.05, Math.min(1, volume));
      await this.audioEl.play();
      return true;
    } catch {
      return false;
    }
  }

  public setVolume(volume: number) {
    const safeVol = Math.max(0, Math.min(1, volume));
    if (this.audioEl) {
      this.audioEl.volume = safeVol;
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.synthInterval !== null) {
      window.clearInterval(this.synthInterval);
      this.synthInterval = null;
    }
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.audioEl = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.activeNodes.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeNodes = [];
  }
}

export const adhanPlayer = new AdhanPlayer();

export const SHIA_ADHAN_LINES = [
  'اللَّهُ أَكْبَرُ · اللَّهُ أَكْبَرُ · اللَّهُ أَكْبَرُ · اللَّهُ أَكْبَرُ',
  'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ · أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ',
  'أَشْهَدُ أَنَّ مُحَمَّداً رَسُولُ اللَّهِ · أَشْهَدُ أَنَّ مُحَمَّداً رَسُولُ اللَّهِ',
  'أَشْهَدُ أَنَّ عَلِيّاً وَلِيُّ اللَّهِ · أَشْهَدُ أَنَّ عَلِيّاً وَلِيُّ اللَّهِ',
  'حَيَّ عَلَى الصَّلَاةِ · حَيَّ عَلَى الصَّلَاةِ',
  'حَيَّ عَلَى الْفَلَاحِ · حَيَّ عَلَى الْفَلَاحِ',
  'حَيَّ عَلَى خَيْرِ الْعَمَلِ · حَيَّ عَلَى خَيْرِ الْعَمَلِ',
  'اللَّهُ أَكْبَرُ · اللَّهُ أَكْبَرُ',
  'لَا إِلَهَ إِلَّا اللَّهُ · لَا إِلَهَ إِلَّا اللَّهُ',
];

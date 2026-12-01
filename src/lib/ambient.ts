export type AmbientTrackId =
  | "off"
  | "rain"
  | "forest"
  | "cafe"
  | "whitenoise"
  | "pinknoise"
  | "brownnoise";

export interface AmbientTrackOption {
  id: Exclude<AmbientTrackId, "off">;
  label: string;
  subtitle: string;
  src?: string;
}

export const AMBIENT_TRACKS: readonly AmbientTrackOption[] = [
  { id: "rain", label: "Rain", subtitle: "Gentle rainfall", src: "/sounds/rain.m4a" },
  { id: "forest", label: "Forest", subtitle: "Canopy ambience", src: "/sounds/forest.m4a" },
  { id: "cafe", label: "Study Café", subtitle: "Low ambient chatter", src: "/sounds/kofi.m4a" },
  { id: "whitenoise", label: "White Noise", subtitle: "Steady focus masking", src: "/sounds/whitenoise.m4a" },
  { id: "pinknoise", label: "Pink Noise", subtitle: "Balanced 1/f synth" },
  { id: "brownnoise", label: "Brown Noise", subtitle: "Deep warm hum" },
];

export function playCompletionAlert(sessionType: "focus" | "break", spokenAlert: boolean): void {
  if (typeof window === "undefined") return;

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const notes = sessionType === "focus" ? [523.25, 659.25, 783.99] : [659.25, 523.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.4);
      });
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 1200);
    }
  } catch {
    // Ignore audio context restrictions
  }

  if (spokenAlert && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
      const message =
        sessionType === "focus"
          ? "Focus session complete. Great work, take a short break!"
          : "Break complete. Ready to get back into focus!";
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore speech synthesis failures
    }
  }
}

/** Synthesize continuous procedural pink or brown noise via Web Audio API. */
export function startProceduralNoise(
  kind: "pinknoise" | "brownnoise",
  volume: number,
): { setVolume: (v: number) => void; stop: () => void } | null {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const bufferSize = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);

  if (kind === "brownnoise") {
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.2;
    }
  } else {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const gain = ctx.createGain();
  gain.gain.value = Math.max(0, Math.min(1, volume));
  source.connect(gain);
  gain.connect(ctx.destination);
  source.start();

  return {
    setVolume: (v: number) => {
      gain.gain.value = Math.max(0, Math.min(1, v));
    },
    stop: () => {
      try {
        source.stop();
      } catch {
        // already stopped
      }
      void ctx.close().catch(() => {});
    },
  };
}

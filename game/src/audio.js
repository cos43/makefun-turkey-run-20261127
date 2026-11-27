// All sound is synthesized with Web Audio: no audio files, nothing fetched.
// Each effect is a few oscillators / filtered noise bursts, kept short so the
// game never sounds busy. Safe to call before any user gesture: the context
// simply stays suspended until the first key press or click.
let ctx = null;
let muted = false;
let alarmTimer = null;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, cutoff) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff || 900;
  const g = c.createGain();
  g.gain.setValueAtTime(vol || 0.15, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  jump() {
    tone(320, 0.16, 'square', 0.07, 640);
  },
  doubleJump() {
    tone(420, 0.14, 'square', 0.07, 840);
  },
  dash() {
    noiseBurst(0.18, 0.1, 2400);
    tone(180, 0.18, 'sawtooth', 0.05, 520);
  },
  corn() {
    tone(880, 0.09, 'sine', 0.1);
    setTimeout(() => tone(1320, 0.12, 'sine', 0.09), 55);
  },
  feather() {
    [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.09), i * 60));
  },
  pie() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.1), i * 70));
  },
  hit() {
    noiseBurst(0.22, 0.22, 500);
    tone(140, 0.3, 'sawtooth', 0.14, 55);
  },
  caught() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'sawtooth', 0.1), i * 160));
  },
  escaped() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 110));
  },
  click() {
    tone(700, 0.06, 'sine', 0.08);
  },
  startAlarm() {
    if (alarmTimer) return;
    alarmTimer = setInterval(() => {
      if (!muted) {
        tone(520, 0.1, 'square', 0.05);
        setTimeout(() => tone(392, 0.1, 'square', 0.05), 130);
      }
    }, 320);
  },
  stopAlarm() {
    if (alarmTimer) {
      clearInterval(alarmTimer);
      alarmTimer = null;
    }
  },
};

export function toggleMute() {
  muted = !muted;
  if (muted) sfx.stopAlarm();
  return muted;
}

export function isMuted() {
  return muted;
}

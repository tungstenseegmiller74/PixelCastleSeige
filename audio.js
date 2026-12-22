const SFX = (() => {
  let audioCtx = null, noiseBuf = null, masterGain = null, musicGain = null;
  let enabled = true, musicEnabled = true, musicPlaying = false, musicTimer = null, musicStep = 0;

  function init() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(0.85, audioCtx.currentTime);
        masterGain.connect(audioCtx.destination);
        musicGain = audioCtx.createGain();
        musicGain.gain.setValueAtTime(0.28, audioCtx.currentTime);
        musicGain.connect(masterGain);

        const len = audioCtx.sampleRate * 1.5;
        noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playNoise(t, dur, type, f1, f2, vol, q = 1.0) {
    if (!noiseBuf || !masterGain) return;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    const f = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    f.type = type; f.Q.setValueAtTime(q, t); f.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(masterGain);
    src.start(t, Math.random() * 0.4, dur + 0.04);
    src.stop(t + dur + 0.05);
  }

  function playTone(t, dur, wave, f1, f2, vol, atk = 0.01, dest = null) {
    if (!audioCtx || !masterGain) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = wave; osc.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(dest || masterGain);
    osc.start(t); osc.stop(t + dur + 0.03);
  }

  function shoot(type) {
    if (!enabled) return; init(); if (!audioCtx) return;
    const now = audioCtx.currentTime;
    if (type === 2) {
      playTone(now, 0.24, "sawtooth", 118, 44, 0.15, 0.015);
      playNoise(now + 0.03, 0.26, "lowpass", 310, 85, 0.2, 1.2);
    } else {
      const count = type === 3 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        playTone(now + i * 0.045, 0.11, "triangle", 190, 64, 0.14, 0.004);
        playNoise(now + i * 0.045, 0.12, "bandpass", 2800, 1100, 0.08, 2.0);
      }
    }
  }

  function impact(heavy) {
    if (!enabled) return; init(); if (!audioCtx) return;
    const now = audioCtx.currentTime;
    if (heavy) {
      playTone(now, 0.36, "sine", 96, 24, 0.3, 0.005);
      playNoise(now, 0.34, "lowpass", 520, 85, 0.26, 0.9);
    } else {
      playTone(now, 0.11, "triangle", 215, 68, 0.14, 0.003);
      playNoise(now, 0.1, "bandpass", 1250, 380, 0.12, 1.6);
    }
  }

  function chime() {
    if (!enabled) return; init(); if (!audioCtx) return;
    const now = audioCtx.currentTime;
    playTone(now, 0.24, "triangle", 392, 392, 0.075);
    playTone(now + 0.055, 0.32, "sine", 587.33, 587.33, 0.07);
  }

  function heroFanfare() {
    if (!enabled) return; init(); if (!audioCtx) return;
    const now = audioCtx.currentTime;
    [293.66, 440, 587.33].forEach((f, idx) => playTone(now + idx * 0.11, 0.35, "triangle", f, f, 0.13));
  }

  function victory() {
    if (!enabled) return; init(); if (!audioCtx) return;
    const now = audioCtx.currentTime;
    [293.66, 369.99, 440, 587.33, 739.99].forEach((f, idx) => playTone(now + idx * 0.14, 0.55, "triangle", f, f, 0.13));
  }

  function thunder() {
    if (!enabled) return; init(); if (!audioCtx) return;
    const now = audioCtx.currentTime;
    playTone(now + 0.04, 1.0, "sawtooth", 78, 26, 0.22, 0.03);
    playNoise(now + 0.06, 1.2, "lowpass", 280, 65, 0.3, 0.8);
  }

  function excalibur() {
    if (!enabled) return; init(); if (!audioCtx) return;
    const now = audioCtx.currentTime;
    playTone(now, 0.32, "sawtooth", 82, 34, 0.2);
    [146.83, 293.66, 440, 587.33, 739.99].forEach((f, idx) => playTone(now + 0.16 + idx * 0.06, 1.1, "triangle", f, f, 0.09, 0.06));
  }

  const BARS = [
    [146.83, 220, 293.66, 369.99, 440, 369.99, 293.66, 220],
    [98, 146.83, 196, 246.94, 293.66, 246.94, 196, 146.83],
    [110, 164.81, 220, 277.18, 329.63, 277.18, 220, 164.81],
    [146.83, 220, 293.66, 369.99, 440, 587.33, 440, 369.99]
  ];
  const MELODY = { 0: 587.33, 2: 659.25, 3: 739.99, 5: 587.33, 6: 440, 8: 493.88, 10: 587.33, 11: 493.88, 13: 440, 16: 659.25, 18: 739.99, 19: 880, 21: 739.99, 22: 659.25, 24: 587.33, 28: 440, 30: 587.33 };

  function stepMusic() {
    if (!musicPlaying || !enabled || !musicEnabled) return;
    init(); if (!audioCtx || !musicGain) return;
    const now = audioCtx.currentTime + 0.02;
    const bar = BARS[Math.floor(musicStep / 8) % 4];
    const note = bar[musicStep % 8];
    playTone(now, 0.55, "triangle", note, note, 0.09, 0.015, musicGain);
    if (musicStep % 8 === 0) playTone(now, 1.2, "sine", note * 0.5, note * 0.5, 0.14, 0.05, musicGain);
    if (MELODY[musicStep]) playTone(now, 0.42, "triangle", MELODY[musicStep], MELODY[musicStep], 0.15, 0.03, musicGain);
    musicStep = (musicStep + 1) % 32;
  }

  function startMusic() {
    if (musicPlaying) return;
    init(); musicPlaying = true; musicStep = 0; stepMusic();
    musicTimer = setInterval(stepMusic, 225);
  }

  return {
    toggle() { enabled = !enabled; return enabled; },
    toggleMusic() { musicEnabled = !musicEnabled; return musicEnabled; },
    isMusicEnabled() { return musicEnabled; },
    shoot, impact, chime, heroFanfare, victory, thunder, excalibur, startMusic, stopMusic() { musicPlaying = false; clearInterval(musicTimer); }
  };
})();

window.addEventListener("pointerdown", () => SFX.startMusic(), { passive: true });
window.addEventListener("keydown", () => SFX.startMusic(), { passive: true });
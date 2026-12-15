// Theme sound effects, synthesized live with the Web Audio API (no audio files).
// spider: a quick web "thwip" · doom: a dark brass drone with electric crackle
(function () {
  'use strict';
  const KEY = 'portfolio_sound';
  let ctx = null, enabled = true;
  try { enabled = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* storage blocked */ }

  function noiseBuffer(c, secs) {
    const n = Math.max(1, Math.floor(c.sampleRate * secs)), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function env(c, g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function tone(c, out, type, f0, f1, t, dur, peak, attack = 0.01) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(c, g, t, peak, attack, dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + attack + 0.05);
    return o;
  }
  function noise(c, out, t, dur, filterType, f0, f1, q, peak, attack) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuffer(c, dur + 0.1);
    f.type = filterType; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(c, g, t, peak, attack, dur - attack);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.1);
  }

  // ---- Spider-Man: thwip ----
  function spider(c, out, t) {
    noise(c, out, t, 0.24, 'bandpass', 500, 5200, 3.5, 0.9, 0.012);
    tone(c, out, 'triangle', 1200, 3800, t, 0.11, 0.12, 0.005);
    tone(c, out, 'sine', 190, 60, t + 0.1, 0.12, 0.45, 0.004);
    noise(c, out, t + 0.1, 0.05, 'highpass', 2500, 4000, 0.7, 0.18, 0.002);
  }

  // ---- Doctor Doom: brass drone, sub boom, electric crackle ----
  function doom(c, out, t) {
    tone(c, out, 'sine', 72, 30, t, 1.0, 0.95, 0.01);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4;
    lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(1700, t + 0.45); lp.frequency.exponentialRampToValueAtTime(240, t + 1.4);
    const dg = c.createGain(); env(c, dg, t, 0.38, 0.25, 1.15);
    lp.connect(dg); dg.connect(out);
    [55, 55.8, 82.4].forEach((f) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(t); o.stop(t + 1.5); });
    const bl = c.createBiquadFilter(); bl.type = 'lowpass'; bl.frequency.value = 950; bl.connect(out);
    [110, 164.8].forEach((f) => tone(c, bl, 'sawtooth', f, f * 0.99, t + 0.08, 0.5, 0.16, 0.03));
    for (let i = 0; i < 14; i++) noise(c, out, t + 0.04 + Math.random() * 0.95, 0.03, 'highpass', 3200, 3600, 0.7, 0.22, 0.002);
  }

  const VOICES = { spider, doom };
  const LENGTH = { spider: 0.5, doom: 1.9 };

  function master(c) {
    const g = c.createGain(); g.gain.value = 0.55;
    const comp = c.createDynamicsCompressor();
    g.connect(comp); comp.connect(c.destination);
    return g;
  }

  function play(theme) {
    if (!enabled || !VOICES[theme]) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      VOICES[theme](ctx, master(ctx), ctx.currentTime + 0.02);
    } catch (e) { /* audio is optional */ }
  }

  // render a voice offline (used for self-tests): resolves to { peak, rms, seconds }
  async function render(theme) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const secs = LENGTH[theme], c = new OAC(1, Math.ceil(44100 * secs), 44100);
    VOICES[theme](c, master(c), 0.02);
    const buf = await c.startRendering(), d = buf.getChannelData(0);
    let peak = 0, sum = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; }
    return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), seconds: secs };
  }

  function setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) { /* ignore */ }
  }

  window.PortfolioSound = { play, render, setEnabled, isEnabled: () => enabled };
})();

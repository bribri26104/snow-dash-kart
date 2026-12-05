// Web Audio API 기반 제로-에셋 레이싱 BGM(1라운드 초원 / 2라운드 북극 연말) & 효과음 엔진
(function (global) {
  const MELODY_MEADOW = [
    523, 659, 784, 659, 880, 784, 659, 587,
    523, 587, 659, 784, 659, 0,   587, 0,
    659, 784, 880, 784, 1046, 880, 784, 659,
    587, 659, 784, 659, 523, 0,   0,   0
  ];

  // 경쾌한 연말 겨울 징글벨풍 오리지널 루프
  const MELODY_ARCTIC = [
    659, 659, 659, 0,   659, 659, 659, 0,
    659, 784, 523, 587, 659, 0,   0,   0,
    698, 698, 698, 698, 698, 659, 659, 659,
    659, 587, 587, 659, 587, 0,   784, 0
  ];

  const MELODY_EGYPT = [
    587, 622, 740, 784, 740, 622, 587, 0,
    740, 784, 880, 932, 880, 784, 740, 0,
    880, 784, 740, 622, 587, 622, 740, 587,
    523, 587, 622, 587, 587, 0,   0,   0
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bgmEnabled = true;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.currentTheme = null;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }

    tone(freq, dur, type = 'sine', vol = 0.11, endFreq = null) {
      const ctx = this.ensure();
      if (!ctx || !freq) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    }

    startBgm(theme) {
      if (this.currentTheme === theme && this.bgmTimer) return;
      this.stopBgm();
      this.currentTheme = theme;
      this.bgmStep = 0;
      if (!this.bgmEnabled || this.muted) return;

      const notes = theme === 'arctic_aurora' ? MELODY_ARCTIC : (theme === 'egypt_desert' ? MELODY_EGYPT : MELODY_MEADOW);
      const tempoMs = theme === 'arctic_aurora' ? 210 : 185;
      this.bgmTimer = setInterval(() => {
        if (this.muted || !this.bgmEnabled) return;
        const note = notes[this.bgmStep % notes.length];
        if (note > 0) {
          this.tone(note, 0.14, theme === 'arctic_aurora' ? 'triangle' : 'square', 0.032);
          if (this.bgmStep % 4 === 0) {
            this.tone(note * 0.5, 0.16, 'sine', 0.035);
          }
        }
        this.bgmStep += 1;
      }, tempoMs);
    }

    stopBgm() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }

    toggleBgm() {
      this.bgmEnabled = !this.bgmEnabled;
      if (!this.bgmEnabled) this.stopBgm();
      else if (this.currentTheme) {
        const th = this.currentTheme;
        this.currentTheme = null;
        this.startBgm(th);
      }
      return this.bgmEnabled;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) this.stopBgm();
      else if (this.bgmEnabled && this.currentTheme) {
        const th = this.currentTheme;
        this.currentTheme = null;
        this.startBgm(th);
      }
      return this.muted;
    }

    playBoost()   { this.tone(240, 0.35, 'sawtooth', 0.09, 680); }
    playJump()    { this.tone(300, 0.28, 'triangle', 0.12, 740); }
    playSplash()  { this.tone(180, 0.25, 'square', 0.07, 90); }
    playItem()    { this.tone(520, 0.12, 'sine', 0.12, 880); }
    playLap()     { this.tone(523, 0.14, 'triangle', 0.14, 784); }
    playBeep(go = false) { this.tone(go ? 880 : 440, go ? 0.35 : 0.14, 'triangle', 0.13); }
    playSheep()   { this.tone(420, 0.16, 'sawtooth', 0.09, 540); setTimeout(() => this.tone(510, 0.18, 'sawtooth', 0.08, 360), 110); }
    playMummy()   { this.tone(195, 0.24, 'sawtooth', 0.1, 130); setTimeout(() => this.tone(155, 0.26, 'sawtooth', 0.09, 105), 140); }
    playFanfare() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, 0.26, 'triangle', 0.13), i * 120)); }
  }

  global.SoundEngine = SoundEngine;
})(window);

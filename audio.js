(() => {
  'use strict';

  const unit = value => Math.max(0, Math.min(1, value));
  const cache = new Map(), loading = new Map();
  let ctx, live, selected, playing, volume = 0.65, effects = 0.75;
  let meter, bins;

  // The offline check and game share hit sounds, noise, routing and dynamics.
  function mixer(context) {
    const sources = new Set();
    const mix = context.createGain(), fx = context.createGain(), output = context.createGain();
    const guard = context.createWaveShaper();
    // Unity below the knee. Keep headroom for the music and two simultaneous hits.
    mix.gain.value = 0.5;
    guard.curve = Float32Array.from({ length: 4097 }, (_, i) => {
      const x = i / 1024 - 2;
      return Math.abs(x) <= 0.65 ? x : Math.sign(x) * (0.65 + 0.30 * Math.tanh((Math.abs(x) - 0.65) / 0.30));
    });
    mix.connect(guard).connect(output).connect(context.destination);
    fx.connect(mix);

    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    let seed = 1887;
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[i] = seed / 2147483648 - 1;
    }

    function start(source, when, length) {
      if (context === ctx) {
        sources.add(source);
        source.onended = () => sources.delete(source);
      }
      source.start(when);
      if (length) source.stop(when + length);
    }

    function stop() {
      for (const source of sources) source.stop();
      sources.clear();
    }

    function envelope(t, length, level, attack, sustain, bus) {
      const amp = context.createGain(), gain = amp.gain;
      gain.setValueAtTime(0, t);
      gain.linearRampToValueAtTime(level, t + Math.min(attack, length * 0.7));
      if (sustain) gain.exponentialRampToValueAtTime(level * sustain, t + length * 0.78);
      gain.exponentialRampToValueAtTime(0.0001, t + length);
      amp.connect(bus);
      return amp;
    }

    function tone(type, frequency, t, length, level, opts = {}) {
      const osc = context.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, t);
      if (opts.sweep) osc.frequency.exponentialRampToValueAtTime(opts.sweep, t + length * (opts.ramp ?? 0.32));
      const amp = envelope(t, length, level, opts.attack ?? 0.003, opts.sustain, opts.bus ?? mix);
      if (opts.cutoff) {
        const filter = context.createBiquadFilter();
        filter.frequency.setValueAtTime(opts.cutoff, t);
        filter.frequency.exponentialRampToValueAtTime(opts.cutoff * 0.38, t + length);
        filter.Q.value = 0.52;
        osc.connect(filter).connect(amp);
      } else osc.connect(amp);
      start(osc, t, length);
    }

    function hiss(type, cutoff, t, length, level, bus = mix, rise = false) {
      const node = context.createBufferSource(), filter = context.createBiquadFilter();
      node.buffer = noise;
      node.loop = length > noise.duration;
      filter.type = type;
      filter.Q.value = rise ? 1.9 : 0.74;
      filter.frequency.setValueAtTime(cutoff, t);
      if (rise) filter.frequency.exponentialRampToValueAtTime(9000, t + length);
      node.connect(filter).connect(envelope(t, length, level, rise ? length * 0.7 : 0.001, rise ? 1.3 : 0, bus));
      start(node, t, length);
    }

    function clap(t, level, bus) {
      for (let i = 0; i < 3; i++) {
        hiss('bandpass', 1340 + i * 320, t + 0.011 * i, i === 2 ? 0.2 : 0.026, level, bus);
      }
    }

    function hit(name, lane) {
      const t = context.currentTime;
      if (name === 'spark') {
        tone('sine', lane ? 880 : 1320, t, 0.085, 0.105, { bus: fx });
      } else if (name === 'fever') {
        [660, 990, 1320, 1980].forEach((f, i) =>
          tone('triangle', f, t + i * 0.045, 0.22, 0.15, { bus: fx }));
      } else if (name === 'hazard') {
        tone('sawtooth', 210, t, 0.16, 0.28, { sweep: 76, ramp: 0.45, attack: 0.002, cutoff: 1400, bus: fx });
        tone('square', 138, t, 0.12, 0.14, { sweep: 64, ramp: 0.5, attack: 0.002, bus: fx });
        hiss('bandpass', 2450, t, 0.11, 0.34, fx);
      } else if (name === 'click') {
        tone('triangle', 2370, t, 0.027, 0.24, { sweep: 1270, attack: 0.001, bus: fx });
        hiss('highpass', 3700, t, 0.034, 0.31, fx);
        hiss('bandpass', 1800, t + 0.029, 0.021, 0.24, fx);
      } else if (name === 'arcade') {
        const f = lane === 1 ? 440 : 660;
        tone('triangle', f * 2.5, t, 0.125, 0.34, { sweep: f, ramp: 0.14, attack: 0.001, bus: fx });
        tone('sine', 265, t, 0.14, 0.29, { sweep: 92, bus: fx });
        hiss('bandpass', 3300, t, 0.082, 0.56, fx);
      } else if (name === 'clap') clap(t, 0.62, fx);
      else if (name === 'tambourine') {
        hiss('highpass', 6250, t, 0.26, 0.44, fx);
        for (const f of [5400, 6750, 8580]) tone('sine', f, t, 0.24, 0.069, { bus: fx });
      }
    }

    function local(song, when) {
      const player = context.createBufferSource();
      player.buffer = song.buffer;
      player.connect(mix);
      start(player, when);
    }
    const tick = (when, accent) => tone('sine', accent ? 1420 : 960, when, 0.085, 0.36);
    return { output, fx, stop, tick, hit, local };
  }

  async function unlock() {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: 44100 });
      live = mixer(ctx);
      // Tap the live signal without changing the path to the speakers.
      meter = ctx.createAnalyser();
      meter.fftSize = 1024;
      meter.smoothingTimeConstant = 0.64;
      bins = new Uint8Array(meter.frequencyBinCount);
      live.output.connect(meter);
      live.output.gain.value = volume;
      live.fx.gain.value = effects;
    }
    if (ctx.state !== 'running') await ctx.resume();
  }

  function remember(song, keep) {
    cache.delete(song);
    cache.set(song, song.buffer);
    if (cache.size > 3) {
      for (const old of cache.keys()) {
        if (old === keep || old === selected || old === playing) continue;
        cache.delete(old);
        old.buffer = null;
        break;
      }
    }
  }

  function load(song, keep) {
    if (!song?.audio || song.custom) return song?.buffer || null;
    if (song.buffer) {
      remember(song, keep);
      return song.buffer;
    }
    if (location.protocol === 'file:') throw Error('请双击 start_game.bat 启动游戏以加载内置曲库');
    if (!loading.has(song)) {
      const request = fetch(song.audio).then(async res => {
        if (!res.ok) throw Error('HTTP ' + res.status);
        const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
        song.buffer = buffer;
        remember(song, keep);
        return buffer;
      }).catch(err => {
        throw Error('无法加载《' + song.title + '》，请检查本地音频后重试（' + err.message + '）');
      }).finally(() => loading.delete(song));
      loading.set(song, request);
    }
    return loading.get(song);
  }

  function stop() {
    playing = null;
    live?.stop();
  }

  function play(song, when) {
    if (!song?.buffer) return;
    stop();
    playing = song;
    live.local(song, when ?? ctx.currentTime);
  }

  async function render(song, rate = 44100) {
    if (!song?.buffer) return null;
    const offline = new OfflineAudioContext(2, Math.ceil(song.duration * rate), rate);
    mixer(offline).local(song, 0);
    return offline.startRendering();
  }

  globalThis.Sound = {
    get ctx() { return ctx; },
    select(song) { selected = song; },
    unlock, load, play, stop, render,
    spectrum() {
      meter?.getByteFrequencyData(bins);
      return bins;
    },
    tick(when, accent) { live?.tick(when, accent); },
    hit(name, lane = 0) { live?.hit(name, lane); },
    volume(value) {
      volume = unit(value);
      if (live) live.output.gain.setTargetAtTime(volume, ctx.currentTime, 0.012);
    },
    effects(value) {
      effects = unit(value);
      if (live) live.fx.gain.setTargetAtTime(effects, ctx.currentTime, 0.012);
    }
  };
})();

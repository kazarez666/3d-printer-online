const EFFECTS = {
  click: [[720, 0, 0.038, 0.11]],
  start: [[261.6, 0, 0.13, 0.22], [392, 0.09, 0.2, 0.24], [523.3, 0.19, 0.26, 0.19]],
  finish: [[523.3, 0, 0.3, 0.18], [659.3, 0.08, 0.3, 0.22], [783.9, 0.17, 0.45, 0.21]],
  collect: [[587.3, 0, 0.3, 0.22], [880, 0.06, 0.34, 0.19], [1174.7, 0.15, 0.45, 0.19]],
  sell: [[784, 0, 0.09, 0.18], [1046.5, 0.06, 0.12, 0.24], [1568, 0.11, 0.22, 0.16]],
  buy: [[196, 0, 0.12, 0.22], [293.7, 0.07, 0.22, 0.2], [392, 0.12, 0.3, 0.19]],
  order: [[392, 0, 0.21, 0.2], [523.3, 0.07, 0.31, 0.2], [659.3, 0.14, 0.33, 0.23], [784, 0.21, 0.46, 0.19]],
  line: [[164.8, 0, 0.16, 0.2], [329.6, 0.1, 0.25, 0.16]],
  pack: [[160, 0, 0.08, 0.17], [205, 0.07, 0.13, 0.15]],
  unlock: [[261.6, 0, 0.28, 0.2], [329.6, 0.09, 0.31, 0.2], [392, 0.17, 0.37, 0.2], [587.3, 0.24, 0.5, 0.2]],
  rare: [[440, 0, 0.26, 0.18], [554.4, 0.08, 0.3, 0.18], [659.3, 0.17, 0.37, 0.21], [1108.7, 0.24, 0.55, 0.16]],
  error: [[220, 0, 0.13, 0.17], [174.6, 0.09, 0.16, 0.12]],
};

const ALIASES = {
  print: 'start',
  complete: 'finish',
  done: 'finish',
  money: 'sell',
  purchase: 'buy',
  success: 'order',
  stage: 'unlock',
  button: 'click',
  upgrade: 'unlock',
  packaging: 'pack',
  factory: 'line',
};

const CHORDS = [
  [48, 55, 59, 62],
  [45, 52, 55, 60],
  [41, 48, 52, 57],
  [43, 50, 55, 59],
];
const ARPEGGIO = [0, 2, 1, 3, 2, null, 3, 1];
const BEAT = 0.47;
const midi = n => 440 * 2 ** ((n - 69) / 12);

export function createAudio(browser = globalThis) {
  let context;
  let master;
  let effects;
  let soundtrack;
  let ambience;
  let motorFilter;
  let scheduler;
  let nextBeat = 0;
  let beatIndex = 0;
  let printing = false;
  let paused = false;
  let sound = true;
  let music = true;
  let volume = 0.75;
  let soundVolume = 0.5;
  let musicVolume = 0.3;

  function gain(value, target) {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(target);
    return node;
  }

  function voice(frequency, time, duration, level, target, oscillatorType = 'sine', attack = 0.012) {
    const oscillator = context.createOscillator();
    const envelope = gain(0.0001, target);
    oscillator.type = oscillatorType;
    oscillator.frequency.value = frequency;
    oscillator.connect(envelope);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(level, time + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.01);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
  }

  function schedule() {
    if (paused || context.state !== 'running') return;
    const now = context.currentTime;
    if (nextBeat < now - 0.08) nextBeat = now + 0.04;
    while (nextBeat < now + 0.15) {
      const beat = beatIndex % ARPEGGIO.length;
      const chord = CHORDS[Math.floor(beatIndex / ARPEGGIO.length) % CHORDS.length];
      if (music) {
        if (!beat) {
          voice(midi(chord[0] - 12), nextBeat, BEAT * 7.9, 0.18, soundtrack, 'sine', 0.18);
          voice(midi(chord[1]), nextBeat, BEAT * 7.5, 0.048, soundtrack, 'triangle', 0.32);
          voice(midi(chord[2]), nextBeat, BEAT * 7.3, 0.041, soundtrack, 'sine', 0.40);
        }
        const note = ARPEGGIO[beat];
        if (note !== null) {
          voice(midi(chord[note] + 12), nextBeat, BEAT * 2.25, beat % 2 ? 0.065 : 0.092, soundtrack);
          voice(midi(chord[note] + 24), nextBeat, BEAT * 0.7, 0.012, soundtrack);
        }
      }
      if (printing) {
        const speed = beat % 4 === 0 ? 290 : 170 + beat % 3 * 42;
        motorFilter.frequency.setTargetAtTime(speed, nextBeat, 0.09);
      }
      beatIndex++;
      nextBeat += BEAT;
    }
  }

  function initialize() {
    const AudioContext = browser.AudioContext ?? browser.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    master = gain(volume, context.destination);
    effects = gain(sound ? soundVolume : 0, master);
    soundtrack = gain(music ? musicVolume : 0, master);
    ambience = gain(0, effects);
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let filteredNoise = 0;
    for (let i = 0; i < samples.length; i++) {
      filteredNoise = (filteredNoise + (Math.random() - 0.5) * 0.05) / 1.05;
      samples[i] = filteredNoise * 5;
    }
    const fan = context.createBufferSource();
    fan.buffer = buffer;
    fan.loop = true;
    motorFilter = context.createBiquadFilter();
    motorFilter.type = 'bandpass';
    motorFilter.frequency.value = 260;
    motorFilter.Q.value = 0.75;
    fan.connect(motorFilter);
    motorFilter.connect(ambience);
    fan.start();
    const motor = context.createOscillator();
    motor.type = 'triangle';
    motor.frequency.value = 91;
    const motorLevel = gain(0.052, ambience);
    motor.connect(motorLevel);
    const flutter = context.createOscillator();
    flutter.frequency.value = 6;
    flutter.connect(gain(1.9, motor.frequency));
    motor.start();
    flutter.start();
    scheduler = browser.setInterval(schedule, 90);
    applyLevels();
    return true;
  }

  function applyLevels() {
    if (!context) return;
    const at = context.currentTime;
    master.gain.setTargetAtTime(paused ? 0 : volume, at, 0.022);
    effects.gain.setTargetAtTime(sound ? soundVolume : 0, at, 0.023);
    soundtrack.gain.setTargetAtTime(music ? musicVolume : 0, at, 0.035);
    ambience.gain.setTargetAtTime(printing ? 0.42 : 0, at, 0.14);
  }

  function unlock() {
    if (paused) return;
    try {
      if (!context && !initialize()) return;
      if (context.state !== 'running') {
        context.resume().then(schedule).catch(() => {});
      } else {
        schedule();
      }
    } catch {
      // Audio is optional on browsers or devices without an output channel.
    }
  }

  browser.addEventListener?.('pointerdown', unlock, { passive: true });
  browser.addEventListener?.('keydown', unlock);

  function setLevel(value, previous) {
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : previous;
  }

  return {
    configure(options = {}) {
      if (typeof options.sound === 'boolean') sound = options.sound;
      if (typeof options.music === 'boolean') music = options.music;
      soundVolume = setLevel(options.soundVolume, setLevel(options.sound, soundVolume));
      musicVolume = setLevel(options.musicVolume, setLevel(options.music, musicVolume));
      volume = setLevel(options.volume, volume);
      applyLevels();
    },
    play(name) {
      if (!sound || paused) return;
      const notes = EFFECTS[name] ?? EFFECTS[ALIASES[name]];
      if (!notes) return;
      if (!context || context.state !== 'running') unlock();
      if (context?.state !== 'running') return;
      const now = context.currentTime + 0.01;
      for (const [frequency, delay, duration, level] of notes) {
        voice(frequency, now + delay, duration, level, effects, name === 'pack' ? 'triangle' : 'sine');
      }
    },
    setPrinting(active) {
      if (printing === Boolean(active)) return;
      printing = Boolean(active);
      applyLevels();
    },
    pause() {
      if (paused) return;
      paused = true;
      applyLevels();
      context?.suspend().catch(() => {});
    },
    resume() {
      if (!paused) return;
      paused = false;
      applyLevels();
      if (context) unlock();
    },
    dispose() {
      browser.clearInterval?.(scheduler);
      browser.removeEventListener?.('pointerdown', unlock);
      browser.removeEventListener?.('keydown', unlock);
      context?.close().catch(() => {});
    },
  };
}

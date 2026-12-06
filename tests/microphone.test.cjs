const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = name => readFileSync(join(__dirname, '..', name), 'utf8');
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};
const namedError = name => Object.assign(new Error(name), { name });

function environment({ capture, resume, secure = true } = {}) {
  const events = [];
  const contexts = [];
  const tracks = [];
  function stream() {
    const track = {
      stopped: false, listeners: {},
      stop() { this.stopped = true; },
      addEventListener(name, handler) { this.listeners[name] = handler; }
    };
    tracks.push(track);
    return { getTracks: () => [track], getAudioTracks: () => [track] };
  }
  const node = type => ({
    type, gain: { value: 1 }, connections: [],
    connect(target) { this.connections.push(target); },
    disconnect() { this.connections.length = 0; },
    getFloatTimeDomainData(buffer) { buffer.fill(0); }
  });
  class AudioContext {
    constructor() { this.state = 'suspended'; this.sampleRate = 48000; this.destination = node('output'); contexts.push(this); }
    resume() { events.push('resume'); if (resume) return resume(this); this.state = 'running'; return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    createMediaStreamSource() { return node('source'); }
    createAnalyser() { return node('analyser'); }
    createGain() { return node('gain'); }
  }
  const sandbox = vm.createContext({
    window: { AudioContext, isSecureContext: secure },
    navigator: {
      userAgent: 'iPhone CriOS/143', maxTouchPoints: 5,
      mediaDevices: { getUserMedia(options) { events.push('capture'); return capture ? capture(options, stream) : Promise.resolve(stream()); } }
    },
    performance: { now: () => 1000 },
    setTimeout, clearTimeout,
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}
  });
  vm.runInContext(read('audio.js') + '\nglobalThis.PitchDetector = PitchDetector;', sandbox);
  return { sandbox, detector: new sandbox.PitchDetector(), events, contexts, tracks, stream };
}

test('starts audio and capture synchronously before waiting for mobile permission', async () => {
  const pending = deferred();
  const env = environment({ capture: () => pending.promise });
  const starting = env.detector.start(() => {});
  assert.deepEqual(env.events, ['resume', 'capture']);
  assert.equal(env.detector.isStarting, true);
  pending.resolve(env.stream());
  assert.equal(await starting, true);
  assert.equal(env.detector.isRunning, true);
  assert.equal(env.detector.silentGain.gain.value, 0);
  assert.equal(env.detector.analyser.connections[0], env.detector.silentGain);
  assert.equal(env.detector.silentGain.connections[0], env.detector.ctx.destination);
  env.detector.stop();
});

test('permission rejection cleans up and permits an explicit retry without an automatic second prompt', async () => {
  let denied = true;
  const env = environment({ capture: (_, stream) => denied ? Promise.reject(namedError('NotAllowedError')) : Promise.resolve(stream()) });
  await assert.rejects(env.detector.start(() => {}), { name: 'NotAllowedError' });
  assert.equal(env.events.filter(e => e === 'capture').length, 1);
  assert.equal(env.contexts[0].state, 'closed');
  assert.equal(env.detector.isStarting, false);
  assert.equal(env.detector.ctx, null);
  denied = false;
  assert.equal(await env.detector.start(() => {}), true);
  env.detector.stop();
  assert.equal(env.tracks[0].stopped, true);
});

test('only incompatible audio constraints fall back to the default microphone', async () => {
  const options = [];
  const env = environment({ capture: (value, stream) => {
    options.push(value);
    return options.length === 1 ? Promise.reject(namedError('OverconstrainedError')) : Promise.resolve(stream());
  } });
  assert.equal(await env.detector.start(() => {}), true);
  assert.equal(options.length, 2);
  assert.equal(options[1].audio, true);
  assert.equal(options[1].video, false);
  env.detector.stop();
});

test('leaving while permission is pending releases a late microphone stream', async () => {
  const pending = deferred();
  const env = environment({ capture: () => pending.promise });
  const starting = env.detector.start(() => {});
  env.detector.stop();
  pending.resolve(env.stream());
  assert.equal(await starting, false);
  assert.equal(env.tracks[0].stopped, true);
  assert.equal(env.detector.isRunning, false);
  assert.equal(env.contexts[0].state, 'closed');
});

test('double taps do not open multiple capture sessions', async () => {
  const pending = deferred();
  const env = environment({ capture: () => pending.promise });
  const first = env.detector.start(() => {});
  assert.equal(await env.detector.start(() => {}), false);
  assert.equal(env.events.filter(e => e === 'capture').length, 1);
  pending.resolve(env.stream());
  await first;
  env.detector.stop();
});

test('a Web Audio startup failure releases the granted microphone', async () => {
  const env = environment({ resume: () => Promise.reject(namedError('NotAllowedError')) });
  await assert.rejects(env.detector.start(() => {}), { name: 'AudioContextError' });
  assert.equal(env.tracks[0].stopped, true);
  assert.equal(env.contexts[0].state, 'closed');
});

test('losing the microphone notifies the UI and releases the audio graph', async () => {
  const env = environment();
  let ended = 0;
  await env.detector.start(() => {}, () => ended++);
  env.tracks[0].listeners.ended();
  assert.equal(ended, 1);
  assert.equal(env.detector.isRunning, false);
  assert.equal(env.detector.ctx, null);
  assert.equal(env.tracks[0].stopped, true);
});

test('an insecure page does not attempt microphone access', async () => {
  const env = environment({ secure: false });
  await assert.rejects(env.detector.start(() => {}), /HTTPS/);
  assert.equal(env.events.length, 0);
});

test('iPhone Chrome denial shows system settings and Safari recovery, with no raw English error', () => {
  const { sandbox } = environment();
  const help = sandbox.microphoneErrorHelp(namedError('NotAllowedError'), 'iPhone CriOS/143');
  assert.match(help.title, /权限/);
  assert.match(help.steps.join(' '), /设置 → App → Chrome/);
  assert.match(help.steps.join(' '), /Safari/);
  assert.doesNotMatch(help.message, /NotAllowedError/);
  const safari = sandbox.microphoneErrorHelp(namedError('NotAllowedError'), 'iPhone Safari/605');
  assert.match(safari.steps.join(' '), /网站设置/);
  assert.doesNotMatch(safari.steps.join(' '), /App → Chrome/);
});

test('pitch detection still recognizes a 440 Hz reference signal', () => {
  const { detector } = environment();
  const buffer = Float32Array.from({ length: 4096 }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 440 * i / 48000));
  const result = detector._detectYin(buffer, 48000);
  assert.ok(Math.abs(result.freq - 440) < 1);
  assert.ok(result.probability > 0.9);
});

function appEnvironment(capture) {
  const env = environment({ capture });
  const nodes = new Map();
  function element() {
    const classes = new Set();
    return {
      textContent: '', value: '', dataset: {}, children: [], disabled: false, attrs: {}, handlers: {},
      classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c), toggle: (c, on) => on ? classes.add(c) : classes.delete(c) },
      addEventListener(name, handler) { this.handlers[name] = handler; },
      setAttribute(name, value) { this.attrs[name] = value; },
      appendChild(child) { this.children.push(child); },
      replaceChildren(...children) { this.children = children; },
      getContext: () => ({ setTransform() {} })
    };
  }
  env.sandbox.document = {
    hidden: false, handlers: {},
    getElementById(id) { if (!nodes.has(id)) nodes.set(id, element()); return nodes.get(id); },
    createElement: element,
    addEventListener(name, handler) { this.handlers[name] = handler; }
  };
  Object.assign(env.sandbox.window, { location: { href: 'https://instrument-tuning.pages.dev/' }, handlers: {},
    scrollTo() {}, addEventListener(name, handler) { this.handlers[name] = handler; } });
  env.sandbox.INSTRUMENTS = [{ id: 'violin', name: '小提琴', notes: [{ id: 'a4', fullName: 'A4' }] }];
  env.sandbox.InstrumentViews = { renderThumbnail: () => '', renderStage() {}, setSelectedNote() {}, updateLiveFeedback() {} };
  vm.runInContext(read('app.js'), env.sandbox);
  return { ...env, nodes, mic: nodes.get('btn-mic') };
}

test('UI shows permission recovery, re-enables retry, and can start after permission changes', async () => {
  let denied = true;
  const env = appEnvironment((_, stream) => denied ? Promise.reject(namedError('NotAllowedError')) : Promise.resolve(stream()));
  env.nodes.get('instrument-grid').children[0].handlers.click();
  await env.mic.handlers.click();
  assert.equal(env.mic.disabled, false);
  assert.match(env.nodes.get('btn-mic-text').textContent, /重新开启/);
  assert.match(env.nodes.get('mic-error-title').textContent, /权限/);
  assert.equal(env.nodes.get('mic-error-steps').children.length, 4);
  denied = false;
  await env.mic.handlers.click();
  assert.equal(env.mic.attrs['aria-pressed'], 'true');
  assert.equal(env.nodes.get('mic-error').classList.contains('hidden'), true);
  env.nodes.get('btn-back').handlers.click();
  assert.equal(env.tracks[0].stopped, true);
});

test('returning home during authorization cannot later switch the UI to recording', async () => {
  const pending = deferred();
  const env = appEnvironment(() => pending.promise);
  env.nodes.get('instrument-grid').children[0].handlers.click();
  const start = env.mic.handlers.click();
  assert.equal(env.mic.disabled, true);
  env.nodes.get('btn-back').handlers.click();
  pending.resolve(env.stream());
  await start;
  assert.equal(env.mic.disabled, false);
  assert.equal(env.mic.attrs['aria-pressed'], 'false');
  assert.equal(env.tracks[0].stopped, true);
});

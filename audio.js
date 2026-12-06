/**
 * 音频引擎模块（物理建模独立乐器音色版）
 * 1. ReferenceSynth:
 *    - violin  : 弓弦锯齿波 + 三段琴箱木质共振峰 + 松香擦弦微噪 + 轻柔揉弦
 *    - yangqin : 双复弦 Karplus-Strong 钢丝物理建模 + 琴竹击弦瞬态 + 珠玉金属泛音
 *    - guitar  : Karplus-Strong 木吉他拨弦物理建模 + 音孔低频共鸣 + 温暖衰减
 *    - guzheng : Karplus-Strong 古筝义甲近码拨弦 + 微弱张力滑音 + 桐木空灵余韵
 *    - ukulele : Karplus-Strong 尼龙弦物理建模 + 高频快速柔化 + 小琴箱轻快共鸣
 * 2. PitchDetector: 基于 YIN 算法的高精度实时麦克风音高检测器
 */

class ReferenceSynth {
  constructor() {
    this.ctx = null;
    this.activeVoices = [];
    this.repeatTimer = null;
    this.masterGain = null;
    this.volume = 0.6;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  stopAll(fadeTime = 0.06) {
    if (this.repeatTimer) {
      clearInterval(this.repeatTimer);
      this.repeatTimer = null;
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    while (this.activeVoices.length > 0) {
      const voice = this.activeVoices.pop();
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
        voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeTime);
        voice.nodes.forEach(node => {
          try { node.stop(now + fadeTime + 0.03); } catch (_) {}
        });
      } catch (_) {}
    }
  }

  /**
   * 播放指定乐器的专属标准音色
   */
  play(freq, timbre = 'violin', sustain = false, onEnded = null) {
    const ctx = this.ensureContext();
    this.stopAll(0.05);

    if (timbre === 'violin') {
      this._playViolin(ctx, freq, sustain, onEnded);
      return;
    }

    // 弹拨/击弦乐器（扬琴、吉他、古筝、尤克里里）
    const triggerOnce = (cb) => {
      if (timbre === 'yangqin') this._playYangqin(ctx, freq, cb);
      else if (timbre === 'guitar') this._playGuitar(ctx, freq, cb);
      else if (timbre === 'guzheng') this._playGuzheng(ctx, freq, cb);
      else if (timbre === 'ukulele') this._playUkulele(ctx, freq, cb);
      else this._playGuitar(ctx, freq, cb);
    };

    if (sustain) {
      // 弹拨/击弦乐器在“持续长音”模式下，模拟乐手均匀重复拨弦/击弦，保持真实乐器质感
      triggerOnce(null);
      const intervalMs = timbre === 'ukulele' ? 1150 : 1550;
      this.repeatTimer = setInterval(() => {
        triggerOnce(null);
      }, intervalMs);
    } else {
      triggerOnce(onEnded);
    }
  }

  // =========================================================================
  // 1. 小提琴：弓弦拉奏物理建模（琴箱三段共振峰 + 松香弓噪 + 自然揉弦）
  // =========================================================================
  _playViolin(ctx, freq, sustain, onEnded) {
    const now = ctx.currentTime;
    const voiceGain = ctx.createGain();
    voiceGain.connect(this.masterGain);

    // 琴箱三段木质共振峰滤波器
    const bodyAir = ctx.createBiquadFilter();
    bodyAir.type = 'peaking';
    bodyAir.frequency.value = 285;
    bodyAir.Q.value = 2.2;
    bodyAir.gain.value = 5.5;

    const bodyWood = ctx.createBiquadFilter();
    bodyWood.type = 'peaking';
    bodyWood.frequency.value = 520;
    bodyWood.Q.value = 1.8;
    bodyWood.gain.value = 4.5;

    const bridgeHill = ctx.createBiquadFilter();
    bridgeHill.type = 'peaking';
    bridgeHill.frequency.value = 2550;
    bridgeHill.Q.value = 2.0;
    bridgeHill.gain.value = 5.0;

    const silkLpf = ctx.createBiquadFilter();
    silkLpf.type = 'lowpass';
    silkLpf.frequency.value = Math.min(Math.max(freq * 6.5, 3200), 6200);
    silkLpf.Q.value = 0.7;

    bodyAir.connect(bodyWood);
    bodyWood.connect(bridgeHill);
    bridgeHill.connect(silkLpf);
    silkLpf.connect(voiceGain);

    // 亥姆霍兹弓弦运动（主锯齿波 + 轻微失谐副锯齿波增加弓弦厚度）
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.0008, now);

    const g1 = ctx.createGain();
    g1.gain.value = 0.36;
    const g2 = ctx.createGain();
    g2.gain.value = 0.14;

    // 极其轻柔的延迟揉弦（前 0.35s 音高完全稳定，之后微微揉弦呈现拉弦活感）
    const vibOsc = ctx.createOscillator();
    vibOsc.frequency.value = 5.3;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0028, now + 0.55);
    vibOsc.connect(vibGain);
    vibGain.connect(osc1.frequency);
    vibGain.connect(osc2.frequency);

    // 弓毛松香擦弦微噪
    const noiseLen = Math.floor(ctx.sampleRate * 0.22);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.06));
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 2800;
    noiseFilter.Q.value = 1.6;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.11;
    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(voiceGain);

    osc1.connect(g1); g1.connect(bodyAir);
    osc2.connect(g2); g2.connect(bodyAir);

    // 运弓起音包络
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(0.72, now + 0.16);

    osc1.start(now);
    osc2.start(now);
    vibOsc.start(now);
    noiseSrc.start(now);

    const nodes = [osc1, osc2, vibOsc, noiseSrc];
    this.activeVoices.push({ gain: voiceGain, nodes });

    if (!sustain) {
      const dur = 2.5;
      voiceGain.gain.setValueAtTime(0.72, now + dur - 0.45);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      nodes.forEach(n => { try { n.stop(now + dur + 0.05); } catch (_) {} });
      this._scheduleEnd(voiceGain, dur, onEnded);
    }
  }

  // =========================================================================
  // 2. 扬琴：双复弦钢丝 Karplus-Strong + 琴竹清脆击弦瞬态
  // =========================================================================
  _playYangqin(ctx, freq, onEnded) {
    const now = ctx.currentTime;
    const dur = 2.6;
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.95, now);
    voiceGain.connect(this.masterGain);

    // 扬琴核心特征：同音多根钢丝复弦，彼此有极其细微的拍频（±1.6 音分）
    const bufA = this._createKarplusStrongBuffer(ctx, freq * 0.9991, dur, {
      decay: 0.9965,
      brightness: 0.88,
      pluckPos: 0.14,
      excitationType: 'hammer'
    });
    const bufB = this._createKarplusStrongBuffer(ctx, freq * 1.0009, dur, {
      decay: 0.9962,
      brightness: 0.86,
      pluckPos: 0.16,
      excitationType: 'hammer'
    });

    const srcA = ctx.createBufferSource();
    srcA.buffer = bufA;
    const srcB = ctx.createBufferSource();
    srcB.buffer = bufB;

    // 桐木共鸣箱 + 金属高音明亮滤波
    const shimmer = ctx.createBiquadFilter();
    shimmer.type = 'peaking';
    shimmer.frequency.value = Math.min(freq * 3, 4200);
    shimmer.Q.value = 1.4;
    shimmer.gain.value = 4.5;

    const mixA = ctx.createGain(); mixA.gain.value = 0.56;
    const mixB = ctx.createGain(); mixB.gain.value = 0.52;
    srcA.connect(mixA); mixA.connect(shimmer);
    srcB.connect(mixB); mixB.connect(shimmer);
    shimmer.connect(voiceGain);

    // 琴竹敲击钢丝的短促“哒”清脆木竹声
    const clickLen = Math.floor(ctx.sampleRate * 0.025);
    const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const cd = clickBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      cd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.004));
    }
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.value = 4200;
    clickFilter.Q.value = 2.2;
    const clickGain = ctx.createGain();
    clickGain.gain.value = 0.32;
    clickSrc.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(voiceGain);

    srcA.start(now);
    srcB.start(now + 0.002);
    clickSrc.start(now);

    const nodes = [srcA, srcB, clickSrc];
    this.activeVoices.push({ gain: voiceGain, nodes });
    this._scheduleEnd(voiceGain, dur, onEnded);
  }

  // =========================================================================
  // 3. 吉他：温暖民谣木吉他拨弦 + 音孔低频木箱共鸣
  // =========================================================================
  _playGuitar(ctx, freq, onEnded) {
    const now = ctx.currentTime;
    const dur = 2.8;
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.95, now);
    voiceGain.connect(this.masterGain);

    const buf = this._createKarplusStrongBuffer(ctx, freq, dur, {
      decay: 0.9968,
      brightness: 0.62,
      pluckPos: 0.22, // 在弦长约 1/5 处拨弦，温暖饱满
      excitationType: 'finger'
    });

    const src = ctx.createBufferSource();
    src.buffer = buf;

    // 木吉他音孔共振 (115Hz) + 面板温暖中低频 (240Hz)
    const bodyLow = ctx.createBiquadFilter();
    bodyLow.type = 'peaking';
    bodyLow.frequency.value = 115;
    bodyLow.Q.value = 1.6;
    bodyLow.gain.value = 5.0;

    const bodyWarm = ctx.createBiquadFilter();
    bodyWarm.type = 'peaking';
    bodyWarm.frequency.value = 240;
    bodyWarm.Q.value = 1.4;
    bodyWarm.gain.value = 3.5;

    const warmLpf = ctx.createBiquadFilter();
    warmLpf.type = 'lowpass';
    warmLpf.frequency.value = 3600;

    src.connect(bodyLow);
    bodyLow.connect(bodyWarm);
    bodyWarm.connect(warmLpf);
    warmLpf.connect(voiceGain);

    src.start(now);
    const nodes = [src];
    this.activeVoices.push({ gain: voiceGain, nodes });
    this._scheduleEnd(voiceGain, dur, onEnded);
  }

  // =========================================================================
  // 4. 古筝：义甲近岳山清亮拨弦 + 微张力落音 + 空灵丝弦余韵
  // =========================================================================
  _playGuzheng(ctx, freq, onEnded) {
    const now = ctx.currentTime;
    const dur = 3.3;
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.95, now);
    voiceGain.connect(this.masterGain);

    const buf = this._createKarplusStrongBuffer(ctx, freq, dur, {
      decay: 0.9978,
      brightness: 0.80,
      pluckPos: 0.11, // 靠近岳山拨弦，明亮清透、古筝韵味极强
      excitationType: 'pick'
    });

    const src = ctx.createBufferSource();
    src.buffer = buf;

    // 古筝标志性微张力落音（拨弦瞬间略高约 14 音分，35ms 内自然回落到精准标准音）
    src.playbackRate.setValueAtTime(1.008, now);
    src.playbackRate.exponentialRampToValueAtTime(1.0, now + 0.038);

    // 桐木筝体共鸣
    const bodyMid = ctx.createBiquadFilter();
    bodyMid.type = 'peaking';
    bodyMid.frequency.value = 420;
    bodyMid.Q.value = 1.5;
    bodyMid.gain.value = 4.0;

    const airShine = ctx.createBiquadFilter();
    airShine.type = 'peaking';
    airShine.frequency.value = 1850;
    airShine.Q.value = 1.8;
    airShine.gain.value = 4.5;

    src.connect(bodyMid);
    bodyMid.connect(airShine);
    airShine.connect(voiceGain);

    src.start(now);
    const nodes = [src];
    this.activeVoices.push({ gain: voiceGain, nodes });
    this._scheduleEnd(voiceGain, dur, onEnded);
  }

  // =========================================================================
  // 5. 尤克里里：轻快圆润、短促明亮的尼龙弦小琴箱音色
  // =========================================================================
  _playUkulele(ctx, freq, onEnded) {
    const now = ctx.currentTime;
    const dur = 1.55;
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.95, now);
    voiceGain.connect(this.masterGain);

    const buf = this._createKarplusStrongBuffer(ctx, freq, dur, {
      decay: 0.9915,   // 尼龙弦衰减更快更轻快
      brightness: 0.42, // 高频柔和圆润，不刺耳
      pluckPos: 0.28,
      excitationType: 'nylon'
    });

    const src = ctx.createBufferSource();
    src.buffer = buf;

    // 尤克里里小桃花心木琴箱标志性中频“咚”感
    const smallBody = ctx.createBiquadFilter();
    smallBody.type = 'peaking';
    smallBody.frequency.value = 460;
    smallBody.Q.value = 2.0;
    smallBody.gain.value = 6.0;

    const nylonLpf = ctx.createBiquadFilter();
    nylonLpf.type = 'lowpass';
    nylonLpf.frequency.value = 2400;

    src.connect(smallBody);
    smallBody.connect(nylonLpf);
    nylonLpf.connect(voiceGain);

    src.start(now);
    const nodes = [src];
    this.activeVoices.push({ gain: voiceGain, nodes });
    this._scheduleEnd(voiceGain, dur, onEnded);
  }

  /**
   * 带一阶全通分数延迟校正的高精度 Karplus-Strong 弦振动合成器
   * 保证从 D2 (73Hz) 到 D6 (1175Hz) 全音域音高误差 < 0.2 音分
   */
  _createKarplusStrongBuffer(ctx, freq, duration, opts) {
    const sr = ctx.sampleRate;
    const totalSamples = Math.floor(sr * duration);
    const buffer = ctx.createBuffer(1, totalSamples, sr);
    const out = buffer.getChannelData(0);

    const decay = opts.decay ?? 0.996;
    const brightness = opts.brightness ?? 0.7; // 0.3(闷/尼龙) ~ 0.9(亮/钢丝)
    const pluckPos = opts.pluckPos ?? 0.2;

    // 环路二点 FIR 阻尼滤波器 y[n] = a*x[n] + (1-a)*x[n-1]，其相延迟精确为 (1 - a) 采样
    const lpCoeff = Math.max(0.35, Math.min(0.92, brightness)); // 越大越明亮（钢丝），越小越圆润（尼龙）
    const filterPhaseDelay = 1 - lpCoeff;
    const exactPeriod = sr / freq - filterPhaseDelay;
    const N = Math.max(2, Math.floor(exactPeriod));
    const frac = exactPeriod - N;
    // Thiran 一阶全通滤波器系数（精确补足小数采样延迟，确保音高误差 < 0.2 音分）
    const allpassC = (1 - frac) / (1 + frac);

    // 1. 生成初始拨弦/击弦激励波形
    const delayLine = new Float32Array(N);
    let prevRand = 0;
    for (let i = 0; i < N; i++) {
      const white = Math.random() * 2 - 1;
      if (opts.excitationType === 'nylon' || opts.excitationType === 'finger') {
        // 柔和低通激励（指弹/尼龙弦）
        prevRand = prevRand * 0.55 + white * 0.45;
        delayLine[i] = prevRand;
      } else if (opts.excitationType === 'hammer') {
        // 琴竹击弦：偏明亮但带柔和包络的宽带脉冲
        const env = Math.sin((Math.PI * i) / N);
        delayLine[i] = white * (0.45 + 0.55 * env);
      } else {
        // 义甲/拨片激励
        delayLine[i] = white;
      }
    }

    // 模拟拨弦位置梳状滤波（决定吉他 vs 古筝的核心泛音比例）
    const combDelay = Math.max(1, Math.floor(N * pluckPos));
    const excited = new Float32Array(N);
    let mean = 0;
    for (let i = 0; i < N; i++) {
      const val = delayLine[i] - delayLine[(i - combDelay + N) % N] * 0.72;
      excited[i] = val;
      mean += val;
    }
    mean /= N;
    for (let i = 0; i < N; i++) {
      delayLine[i] = excited[i] - mean;
    }

    // 2. Karplus-Strong 反馈循环
    let ptr = 0;
    let prevApOut = 0;
    let apPrevIn = 0;
    let apPrevOut = 0;
    let peak = 0.0001;

    // 针对高音微调衰减，防止高音衰减太快而低音过长
    const freqNorm = Math.max(0.5, Math.min(2.5, freq / 330));
    const effectiveDecay = Math.pow(decay, 1 / Math.sqrt(freqNorm));

    for (let i = 0; i < totalSamples; i++) {
      const cur = delayLine[ptr];

      // 一阶全通分数延迟保证精准音高
      const apOut = allpassC * (cur - apPrevOut) + apPrevIn;
      apPrevIn = cur;
      apPrevOut = apOut;

      // 二点 FIR 弦阻尼低通滤波
      const filtered = lpCoeff * apOut + (1 - lpCoeff) * prevApOut;
      prevApOut = apOut;

      delayLine[ptr] = filtered * effectiveDecay;
      out[i] = apOut;
      if (Math.abs(apOut) > peak) peak = Math.abs(apOut);

      ptr++;
      if (ptr >= N) ptr = 0;
    }

    // 3. 归一化并施加尾部平滑淡出，消除爆音
    const norm = 0.85 / peak;
    const fadeSamples = Math.min(Math.floor(sr * 0.08), totalSamples);
    for (let i = 0; i < totalSamples; i++) {
      let s = out[i] * norm;
      if (i > totalSamples - fadeSamples) {
        s *= (totalSamples - i) / fadeSamples;
      }
      out[i] = s;
    }

    return buffer;
  }

  _scheduleEnd(voiceGain, dur, onEnded) {
    setTimeout(() => {
      const idx = this.activeVoices.findIndex(v => v.gain === voiceGain);
      if (idx !== -1) {
        this.activeVoices.splice(idx, 1);
        if (onEnded) onEnded();
      }
    }, dur * 1000 + 40);
  }
}

/**
 * 基于 YIN 算法的麦克风实时音高检测器
 */
function microphoneErrorHelp(error, userAgent = navigator.userAgent) {
  const name = error?.name;
  const isIOS = /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    let steps;
    if (isIOS && /CriOS/.test(userAgent)) {
      steps = [
        '打开 iPhone「设置 → App → Chrome」（旧版系统为「设置 → Chrome」），开启「麦克风」。',
        '如果地址栏有麦克风图标，点开后也要允许本网站使用麦克风。',
        '回到网页，点击「重新开启麦克风」；弹出权限提示时选择「允许」。',
        '如果没有麦克风开关或仍然无法开启，可复制网址，在 Safari 中打开并允许麦克风。'
      ];
    } else if (isIOS) {
      steps = [
        '在 Safari 地址栏打开网站菜单，进入「网站设置」，将「麦克风」设为「询问」或「允许」。',
        '回到网页，点击「重新开启麦克风」，并在权限提示中选择「允许」。',
        '如果在微信等 App 内打开，请复制网址，改用 Safari 打开。'
      ];
    } else {
      steps = [
        '点地址栏旁的网站权限图标，允许本网站使用麦克风。',
        '在手机或电脑的系统设置中，检查浏览器的麦克风权限是否已开启。',
        '回到网页，点击「重新开启麦克风」；若仍被拦截，请刷新页面后再试。'
      ];
    }
    return { title: '麦克风权限被拦截', message: '浏览器或系统未允许录音。网页无法替你打开权限，请按下面的步骤恢复。', steps };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return { title: '没有找到麦克风', message: '请检查手机或电脑的麦克风是否可用，再重新开启。', steps: [] };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return { title: '麦克风暂时无法使用', message: '请结束通话或关闭正在录音的应用，再重新开启；若仍然失败，请关闭浏览器后重新打开。', steps: [] };
  }
  if (name === 'AudioContextError') {
    return { title: '声音处理未能启动', message: '请保持网页在前台，再点击「重新开启麦克风」；若仍然失败，请刷新页面。', steps: [] };
  }
  const message = /[\u3400-\u9fff]/.test(error?.message || '')
    ? error.message : '请保持网页在前台，使用 Safari 或 Chrome 打开 HTTPS 网址后重试。';
  return { title: '无法开启麦克风', message, steps: [] };
}

class PitchDetector {
  constructor() {
    this.ctx = null;
    this.stream = null;
    this.source = null;
    this.analyser = null;
    this.buffer = null;
    this.isRunning = false;
    this.isStarting = false;
    this.startId = 0;
    this.silentGain = null;
    this.rafId = null;

    this.pitchHistory = [];
    this.smoothedFreq = null;
    this.lastValidTime = 0;
    this.onPitch = null;
  }

  async start(onPitch, onEnded) {
    if (this.isRunning) return true;
    if (this.isStarting) return false;

    if (window.isSecureContext === false) {
      throw new Error('麦克风需要安全连接，请通过 HTTPS 网址打开此页面。');
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('当前浏览器无法访问麦克风，请复制网址，在 Safari 或 Chrome 中打开。');
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error('当前浏览器不支持声音处理，请使用 Safari 或 Chrome 打开。');
    }

    const startId = ++this.startId;
    this.isStarting = true;
    this.onPitch = onPitch;
    try {
      // 在点击事件的同步阶段唤醒音频，避免等待手机权限弹窗后丢失用户手势。
      const ctx = new AudioCtx();
      this.ctx = ctx;
      const resumed = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
      // 权限请求期间也可能拒绝恢复音频，先收集结果，避免未处理的 Promise 拒绝。
      const audioReady = resumed.then(() => null, () => new Error('声音处理未能启动'));
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
          video: false
        });
      } catch (error) {
        // 仅在音频约束不兼容时降级；权限被拒绝时不重复弹窗。
        if (startId !== this.startId) return false;
        if (error.name !== 'OverconstrainedError') throw error;
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
      // 等待授权时可能已经返回首页或离开页面，迟到的麦克风流必须立即释放。
      if (startId !== this.startId) {
        stream.getTracks().forEach(track => track.stop());
        return false;
      }
      this.stream = stream;
      let resumeTimeout;
      let audioError;
      try {
        audioError = await Promise.race([
          audioReady,
          new Promise(resolve => {
            resumeTimeout = setTimeout(() => resolve(new Error('声音处理未能启动')), 5000);
          })
        ]);
      } finally {
        clearTimeout(resumeTimeout);
      }
      if (startId !== this.startId) return false;
      if (audioError || ctx.state !== 'running') {
        const error = audioError || new Error('声音处理未能启动');
        error.name = 'AudioContextError';
        throw error;
      }

      this.source = ctx.createMediaStreamSource(stream);
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 4096;
      this.analyser.smoothingTimeConstant = 0;
      this.source.connect(this.analyser);
      // 保持 WebKit 音频图持续处理，但不把麦克风声音播放出来。
      this.silentGain = ctx.createGain();
      this.silentGain.gain.value = 0;
      this.analyser.connect(this.silentGain);
      this.silentGain.connect(ctx.destination);

      this.buffer = new Float32Array(this.analyser.fftSize);
      this.pitchHistory = [];
      this.smoothedFreq = null;
      this.lastValidTime = 0;
      this.isRunning = true;
      stream.getAudioTracks().forEach(track => track.addEventListener('ended', () => {
        if (startId !== this.startId) return;
        this.stop();
        if (onEnded) onEnded();
      }, { once: true }));

      this._loop();
      return true;
    } catch (error) {
      if (startId !== this.startId) return false;
      this.stop();
      throw error;
    } finally {
      if (startId === this.startId) this.isStarting = false;
    }
  }

  stop() {
    this.startId++;
    this.isStarting = false;
    this.isRunning = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.source) {
      try { this.source.disconnect(); } catch (_) {}
      this.source = null;
    }
    if (this.analyser) {
      try { this.analyser.disconnect(); } catch (_) {}
      this.analyser = null;
    }
    if (this.silentGain) {
      try { this.silentGain.disconnect(); } catch (_) {}
      this.silentGain = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
    if (this.ctx) {
      try { this.ctx.close().catch(() => {}); } catch (_) {}
      this.ctx = null;
    }
    this.buffer = null;
    this.onPitch = null;
    this.pitchHistory = [];
    this.smoothedFreq = null;
  }

  _loop() {
    if (!this.isRunning) return;
    this.analyser.getFloatTimeDomainData(this.buffer);

    const rms = this._computeRMS(this.buffer);
    const now = performance.now();

    let detected = null;
    if (rms > 0.01) {
      const result = this._detectYin(this.buffer, this.ctx.sampleRate);
      if (result && result.freq >= 55 && result.freq <= 2200 && result.probability > 0.8) {
        this.pitchHistory.push(result.freq);
        if (this.pitchHistory.length > 5) this.pitchHistory.shift();

        const sorted = [...this.pitchHistory].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];

        if (this.smoothedFreq === null || Math.abs(getCentsDiff(median, this.smoothedFreq)) > 120) {
          this.smoothedFreq = median;
        } else {
          this.smoothedFreq = this.smoothedFreq * 0.65 + median * 0.35;
        }

        this.lastValidTime = now;
        detected = {
          freq: this.smoothedFreq,
          clarity: result.probability
        };
      }
    }

    if (!detected && now - this.lastValidTime > 450) {
      this.pitchHistory = [];
      this.smoothedFreq = null;
    } else if (!detected && this.smoothedFreq !== null) {
      detected = {
        freq: this.smoothedFreq,
        clarity: 0.85,
        holding: true
      };
    }

    if (this.onPitch) {
      this.onPitch({
        detected,
        rms,
        buffer: this.buffer
      });
    }

    this.rafId = requestAnimationFrame(() => this._loop());
  }

  _computeRMS(buf) {
    let sum = 0;
    for (let i = 0; i < buf.length; i++) {
      sum += buf[i] * buf[i];
    }
    return Math.sqrt(sum / buf.length);
  }

  _detectYin(buf, sampleRate) {
    const threshold = 0.14;
    const halfLen = Math.floor(buf.length / 2);
    const minTau = Math.max(2, Math.floor(sampleRate / 2200));
    const maxTau = Math.min(halfLen - 1, Math.floor(sampleRate / 55));

    const yinBuf = new Float32Array(maxTau + 1);

    for (let tau = 1; tau <= maxTau; tau++) {
      let sum = 0;
      for (let i = 0; i < halfLen; i++) {
        const delta = buf[i] - buf[i + tau];
        sum += delta * delta;
      }
      yinBuf[tau] = sum;
    }

    yinBuf[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau <= maxTau; tau++) {
      runningSum += yinBuf[tau];
      yinBuf[tau] = runningSum > 0 ? (yinBuf[tau] * tau) / runningSum : 1;
    }

    let tauEstimate = -1;
    for (let tau = minTau; tau < maxTau; tau++) {
      if (yinBuf[tau] < threshold) {
        while (tau + 1 < maxTau && yinBuf[tau + 1] < yinBuf[tau]) {
          tau++;
        }
        tauEstimate = tau;
        break;
      }
    }

    if (tauEstimate === -1) return null;

    let betterTau = tauEstimate;
    if (tauEstimate > 1 && tauEstimate < maxTau) {
      const s0 = yinBuf[tauEstimate - 1];
      const s1 = yinBuf[tauEstimate];
      const s2 = yinBuf[tauEstimate + 1];
      const denom = 2 * (2 * s1 - s2 - s0);
      if (Math.abs(denom) > 1e-8) {
        betterTau = tauEstimate + (s2 - s0) / denom;
      }
    }

    const freq = sampleRate / betterTau;
    const probability = 1 - yinBuf[tauEstimate];
    return { freq, probability };
  }
}

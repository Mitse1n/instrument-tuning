/**
 * 主控制器：极简拟物化乐器交互、LED 实体音准条与零乐理调音指导
 */

(() => {
  const state = {
    a4: 440,
    instrument: null,
    selectedNote: null,
    micActive: false,
    micStarting: false,
    micRequestId: 0,

    // LED 滑块平滑动画状态
    meterCents: 0,
    targetMeterCents: 0,
    hasSignal: false,
    meterStatus: 'idle' // 'idle' | 'good' | 'warn' | 'off'
  };

  const synth = new ReferenceSynth();
  const detector = new PitchDetector();

  // ---------------- DOM 引用 ----------------
  const elSelectionView = document.getElementById('selection-view');
  const elTunerView = document.getElementById('tuner-view');
  const elInstrumentGrid = document.getElementById('instrument-grid');
  const elBtnBack = document.getElementById('btn-back');

  const elActiveName = document.getElementById('active-inst-name');
  const elInstrumentStage = document.getElementById('instrument-stage');

  const elMeterCanvas = document.getElementById('tuner-meter');

  const elBtnMic = document.getElementById('btn-mic');
  const elBtnMicText = document.getElementById('btn-mic-text');
  const elMicError = document.getElementById('mic-error');
  const elMicErrorTitle = document.getElementById('mic-error-title');
  const elMicErrorMessage = document.getElementById('mic-error-message');
  const elMicErrorSteps = document.getElementById('mic-error-steps');
  const elCopySite = document.getElementById('btn-copy-site');
  const elSiteAddress = document.getElementById('site-address');
  elSiteAddress.value = window.location.href;

  // ---------------- 初始化 ----------------
  function init() {
    renderSelectionCards();
    bindEvents();
    setupHiDPI(elMeterCanvas, 440, 92);
    startMeterLoop();
  }

  function setupHiDPI(canvas, lw, lh) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = lw * dpr;
    canvas.height = lh * dpr;
    canvas.dataset.lw = lw;
    canvas.dataset.lh = lh;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------------- 乐器选择页 ----------------
  function renderSelectionCards() {
    elInstrumentGrid.innerHTML = '';
    INSTRUMENTS.forEach(inst => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'inst-card';
      card.innerHTML = `
        <div class="inst-thumb-stage">${InstrumentViews.renderThumbnail(inst.id)}</div>
        <h2>${inst.name}</h2>
        <p>${inst.tagline}</p>
        <span class="inst-cta">点此进入调音 →</span>
      `;
      card.addEventListener('click', () => enterInstrument(inst.id));
      elInstrumentGrid.appendChild(card);
    });
  }

  function enterInstrument(instId) {
    const inst = INSTRUMENTS.find(i => i.id === instId);
    if (!inst) return;

    synth.stopAll(0.05);
    state.instrument = inst;
    elMicError.classList.add('hidden');
    elActiveName.textContent = inst.name;

    // 渲染大型交互式拟物乐器图
    InstrumentViews.renderStage(elInstrumentStage, inst, (note) => {
      selectAndPlayNote(note);
    });

    // 默认选中标志基准音（如 A4）或第一根弦
    const defaultNote = inst.notes.find(n => n.isAnchor || n.fullName === 'A4') || inst.notes[0];
    state.selectedNote = defaultNote;
    InstrumentViews.setSelectedNote(elInstrumentStage, defaultNote.id);

    resetMeterDisplay();

    elSelectionView.classList.add('hidden');
    elTunerView.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function returnHome() {
    synth.stopAll(0.05);
    stopMic();
    state.instrument = null;
    elTunerView.classList.add('hidden');
    elSelectionView.classList.remove('hidden');
  }

  // ---------------- 点击乐器音位 / 播放标准音 ----------------
  function selectAndPlayNote(note) {
    if (!note || !state.instrument) return;

    state.selectedNote = note;
    InstrumentViews.setSelectedNote(elInstrumentStage, note.id);
    InstrumentViews.triggerPluck(elInstrumentStage, note.id);

    const freq = midiToFreq(note.midi, state.a4);
    synth.play(freq, state.instrument.timbre, false, null);
  }

  // ---------------- 麦克风控制与音高反馈 ----------------
  async function toggleMic() {
    if (state.micStarting) return;
    if (state.micActive) {
      stopMic();
    } else {
      await startMic();
    }
  }

  async function startMic() {
    const requestId = ++state.micRequestId;
    state.micStarting = true;
    elBtnMic.disabled = true;
    elBtnMic.setAttribute('aria-busy', 'true');
    elBtnMicText.textContent = '等待麦克风授权…';
    elMicError.classList.add('hidden');
    synth.stopAll(0.05);

    try {
      const started = await detector.start(onPitchFrame, () => {
        stopMic();
        showMicError(new Error('麦克风连接已中断，请保持网页在前台并重新开启。'));
      });
      if (!started || requestId !== state.micRequestId) return;
      state.micActive = true;
      elBtnMic.classList.add('active');
      elBtnMic.setAttribute('aria-pressed', 'true');
      elBtnMicText.textContent = '正在听音… 点击关闭';
    } catch (err) {
      if (requestId !== state.micRequestId) return;
      showMicError(err);
      elBtnMicText.textContent = '重新开启麦克风';
    } finally {
      if (requestId === state.micRequestId) {
        state.micStarting = false;
        elBtnMic.disabled = false;
        elBtnMic.setAttribute('aria-busy', 'false');
      }
    }
  }

  function showMicError(error) {
    const help = microphoneErrorHelp(error);
    elMicErrorTitle.textContent = help.title;
    elMicErrorMessage.textContent = help.message;
    elMicErrorSteps.replaceChildren(...help.steps.map(step => {
      const item = document.createElement('li');
      item.textContent = step;
      return item;
    }));
    elMicErrorSteps.classList.toggle('hidden', help.steps.length === 0);
    elMicError.classList.remove('hidden');
  }

  function stopMic() {
    state.micRequestId++;
    detector.stop();
    state.micActive = false;
    state.micStarting = false;
    elBtnMic.disabled = false;
    elBtnMic.setAttribute('aria-busy', 'false');
    elBtnMic.setAttribute('aria-pressed', 'false');
    elBtnMic.classList.remove('active');
    elBtnMicText.textContent = '打开麦克风';

    resetMeterDisplay();
    if (state.instrument && state.selectedNote) {
      InstrumentViews.updateLiveFeedback(elInstrumentStage, state.instrument.id, state.selectedNote.id, 'idle', '');
    }
  }

  function resetMeterDisplay() {
    state.hasSignal = false;
    state.targetMeterCents = 0;
    state.meterStatus = 'idle';
  }

  function onPitchFrame({ detected }) {
    if (!detected || !state.instrument || !state.selectedNote) {
      if (state.hasSignal) {
        state.hasSignal = false;
        state.targetMeterCents = 0;
        state.meterStatus = 'idle';
        if (state.micActive) {
          elBtnMicText.textContent = '正在听音… 点击关闭';
        }
        if (state.instrument && state.selectedNote) {
          InstrumentViews.updateLiveFeedback(elInstrumentStage, state.instrument.id, state.selectedNote.id, 'idle', '');
        }
      }
      return;
    }

    const freq = detected.freq;
    const targetNote = state.selectedNote;
    const targetFreq = midiToFreq(targetNote.midi, state.a4);
    const cents = getCentsDiff(freq, targetFreq);
    const absCents = Math.abs(cents);

    state.hasSignal = true;
    state.targetMeterCents = Math.max(-50, Math.min(50, cents));
    elBtnMicText.textContent = '已收到声音 · 点击关闭';

    const isGuzheng = state.instrument.id === 'guzheng';

    if (absCents <= 5) {
      state.meterStatus = 'good';
      InstrumentViews.updateLiveFeedback(elInstrumentStage, state.instrument.id, targetNote.id, 'good', '✓ 准了');
    } else if (cents < 0) {
      const isClose = absCents <= 18;
      state.meterStatus = isClose ? 'warn' : 'off';
      const badgeText = isGuzheng ? '→ 筝码右移' : (isClose ? '↻ 轻拧紧' : '↻ 拧紧');
      InstrumentViews.updateLiveFeedback(elInstrumentStage, state.instrument.id, targetNote.id, state.meterStatus, badgeText);
    } else {
      const isClose = absCents <= 18;
      state.meterStatus = isClose ? 'warn' : 'off';
      const badgeText = isGuzheng ? '← 筝码左移' : (isClose ? '↺ 轻放松' : '↺ 放松');
      InstrumentViews.updateLiveFeedback(elInstrumentStage, state.instrument.id, targetNote.id, state.meterStatus, badgeText);
    }
  }

  // ---------------- 实体 LED 灯槽音准条绘制 ----------------
  function startMeterLoop() {
    function tick() {
      state.meterCents += (state.targetMeterCents - state.meterCents) * 0.22;
      drawLEDMeter(state.meterCents, state.hasSignal, state.meterStatus);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function drawLEDMeter(cents, active, status) {
    const ctx = elMeterCanvas.getContext('2d');
    const w = Number(elMeterCanvas.dataset.lw || 440);
    const h = Number(elMeterCanvas.dataset.lh || 92);
    ctx.clearRect(0, 0, w, h);

    const padX = 24;
    const trackW = w - padX * 2;
    const centerY = h / 2 + 2;

    const totalLeds = 21;
    const ledGap = trackW / (totalLeds - 1);
    const activeIndex = Math.round(((cents + 50) / 100) * (totalLeds - 1));

    for (let i = 0; i < totalLeds; i++) {
      const x = padX + i * ledGap;
      const distFromCenter = Math.abs(i - 10);
      const isCenter = i === 10;
      const barH = isCenter ? 38 : distFromCenter <= 1 ? 30 : distFromCenter % 5 === 0 ? 26 : 18;
      const barW = isCenter ? 7 : 5;

      let isLit = false;
      if (active) {
        if (i === activeIndex) isLit = true;
        else if ((activeIndex < 10 && i >= activeIndex && i < 10) || (activeIndex > 10 && i <= activeIndex && i > 10)) {
          isLit = true;
        }
      }

      let baseColor = 'rgba(255, 232, 198, 0.1)';
      if (isCenter) baseColor = 'rgba(46, 204, 113, 0.28)';

      let litColor = '#2ecc71';
      if (distFromCenter >= 4) litColor = '#ff5e4d';
      else if (distFromCenter >= 2) litColor = '#f5a623';

      ctx.save();
      if (isLit) {
        ctx.shadowColor = litColor;
        ctx.shadowBlur = 10;
        ctx.fillStyle = litColor;
      } else {
        ctx.fillStyle = baseColor;
      }

      ctx.beginPath();
      ctx.roundRect(x - barW / 2, centerY - barH / 2, barW, barH, 3);
      ctx.fill();
      ctx.restore();
    }

    const orbX = padX + ((cents + 50) / 100) * trackW;
    const orbColor = !active
      ? '#7c7063'
      : status === 'good'
        ? '#2ecc71'
        : status === 'warn'
          ? '#f5a623'
          : '#ff5e4d';

    ctx.save();
    if (active) {
      ctx.shadowColor = orbColor;
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.arc(orbX, centerY, 10, 0, Math.PI * 2);
    ctx.fillStyle = orbColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(orbX - 3, centerY - 3, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fill();
    ctx.restore();
  }

  // ---------------- 事件绑定 ----------------
  function bindEvents() {
    elBtnBack.addEventListener('click', returnHome);
    elBtnMic.addEventListener('click', toggleMic);
    elCopySite.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(elSiteAddress.value);
        elCopySite.textContent = '网址已复制';
      } catch (_) {
        elSiteAddress.focus();
        elSiteAddress.select();
        elCopySite.textContent = '请长按下方网址复制';
      }
    });
    window.addEventListener('pagehide', stopMic);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state.micActive) stopMic();
    });
  }

  init();
})();

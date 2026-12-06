/**
 * 乐器配置与音高数据模块（零乐理门槛 · 拟物化交互版）
 */

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SOLFEGE_MAP = {
  'C': 'Do', 'C#': 'Do#', 'D': 'Re', 'D#': 'Re#',
  'E': 'Mi', 'F': 'Fa', 'F#': 'Fa#', 'G': 'Sol',
  'G#': 'Sol#', 'A': 'La', 'A#': 'La#', 'B': 'Si'
};

function midiToFreq(midi, a4 = 440) {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

function freqToMidiFloat(freq, a4 = 440) {
  return 69 + 12 * Math.log2(freq / a4);
}

function noteNameToMidi(name) {
  const match = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!match) return 69;
  const [, letter, accidental, octaveStr] = match;
  const octave = parseInt(octaveStr, 10);
  let idx = NOTE_NAMES.indexOf(letter);
  if (accidental === '#') idx += 1;
  if (accidental === 'b') idx -= 1;
  return (octave + 1) * 12 + idx;
}

function midiToNoteInfo(midi) {
  const rounded = Math.round(midi);
  const noteIdx = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  const name = NOTE_NAMES[noteIdx];
  return {
    midi: rounded,
    name,
    octave,
    fullName: `${name}${octave}`,
    solfege: SOLFEGE_MAP[name]
  };
}

function getCentsDiff(detectedFreq, targetFreq) {
  return 1200 * Math.log2(detectedFreq / targetFreq);
}

function makeNote(id, fullName, displayTitle, simpleHint, extra = {}) {
  const midi = noteNameToMidi(fullName);
  const info = midiToNoteInfo(midi);
  return {
    id,
    midi,
    name: info.name,
    octave: info.octave,
    fullName,
    solfege: info.solfege,
    displayTitle, // 给不懂乐理的用户看的直观名称，如 "第2弦" 或 "中音 5"
    simpleHint,   // 辅助提示，如 "最粗的弦"、"中音码"
    ...extra
  };
}

const INSTRUMENTS = [
  {
    id: 'violin',
    name: '小提琴',
    tagline: '点一下琴弦听标准音，看着发光的弦轴调准',
    timbre: 'violin',
    defaultSustain: true,
    adjustAction: {
      tightenShort: '往紧里拧',
      loosenShort: '往松里拧',
      flatLarge: '声音偏低较多：请握住高亮标注的【弦轴】，朝琴头上方缓慢拧紧。',
      flatSmall: '只差一点点低：顺时针轻轻拧紧底部高亮的【微调螺丝】即可。',
      sharpLarge: '声音偏高较多：请先将高亮【弦轴】稍微放松一点，再慢慢往上拧准。',
      sharpSmall: '只差一点点高：逆时针轻轻旋松底部高亮的【微调螺丝】即可。',
      inTune: '太棒了！这根弦已经完全准了，点下一根弦继续调吧。'
    },
    notes: [
      makeNote('v-g3', 'G3', '第 4 弦（最粗）', '最左边 · 低音 G', { stringNum: 4, pegSide: 'left-low', thickness: 3.6 }),
      makeNote('v-d4', 'D4', '第 3 弦', '左数第2根 · D 弦', { stringNum: 3, pegSide: 'left-high', thickness: 2.8 }),
      makeNote('v-a4', 'A4', '第 2 弦', '右数第2根 · A 弦', { stringNum: 2, pegSide: 'right-high', thickness: 2.1 }),
      makeNote('v-e5', 'E5', '第 1 弦（最细）', '最右边 · 高音 E', { stringNum: 1, pegSide: 'right-low', thickness: 1.4 })
    ]
  },
  {
    id: 'yangqin',
    name: '扬琴（402型）',
    tagline: '直接点琴面上的音位点，哪里不准调哪里',
    timbre: 'yangqin',
    defaultSustain: false,
    adjustAction: {
      tightenShort: '扳手顺时针拧紧',
      loosenShort: '扳手逆时针放松',
      flatLarge: '声音偏低较多：用调音扳手套稳对应弦轴，顺时针慢慢拧紧琴弦。',
      flatSmall: '只差一点点低：顺时针极轻微地转动扳手（同组几根弦逐一敲齐）。',
      sharpLarge: '声音偏高较多：逆时针放松弦轴略低于准音，再顺时针微调拉准。',
      sharpSmall: '只差一点点高：逆时针轻轻回调一点，或轻按琴弦泄一点力。',
      inTune: '这组音已经准了！记得同音槽里的几根复弦都敲一下确认齐音。'
    },
    // 按真实 402 扬琴从左到右、从上到下的 4 排码布局（常用核心音位，零乐理直接看简谱点位置）
    notes: [
      // 左侧：高音码 (col: 0, 从上到下由低到高或真实排布：扬琴下方为高音还是上方为高音？
      // 真实402扬琴：靠近演奏者(下方)是低音，远离演奏者(上方)是高音！
      // 码条分布从左到右：变音码(最左) | 高音码(中左) | 中音码(中右) | 低音码(最右)
      // 让我们严格按照真实 402 扬琴演奏者视角排布！
      // 中音码 (中右，最常用，D调/C调基准)：下到上为 C4 D4 E4 F4 G4 A4 B4 C5 D5
      makeNote('y-c4', 'C4', '中音码 · 1 (C4)', '中右排码 · 第1档', { bridge: 'alto', col: 2, row: 7, jianpu: '1', dot: 0 }),
      makeNote('y-d4', 'D4', '中音码 · 2 (D4)', '中右排码 · 第2档', { bridge: 'alto', col: 2, row: 6, jianpu: '2', dot: 0 }),
      makeNote('y-e4', 'E4', '中音码 · 3 (E4)', '中右排码 · 第3档', { bridge: 'alto', col: 2, row: 5, jianpu: '3', dot: 0 }),
      makeNote('y-f4', 'F4', '中音码 · 4 (F4)', '中右排码 · 第4档', { bridge: 'alto', col: 2, row: 4, jianpu: '4', dot: 0 }),
      makeNote('y-g4', 'G4', '中音码 · 5 (G4)', '中右排码 · 第5档', { bridge: 'alto', col: 2, row: 3, jianpu: '5', dot: 0 }),
      makeNote('y-a4', 'A4', '中音码 · 6 (A4)', '中右排码 · 第6档（基准音）', { bridge: 'alto', col: 2, row: 2, jianpu: '6', dot: 0, isAnchor: true }),
      makeNote('y-b4', 'B4', '中音码 · 7 (B4)', '中右排码 · 第7档', { bridge: 'alto', col: 2, row: 1, jianpu: '7', dot: 0 }),
      makeNote('y-c5', 'C5', '中音码 · 高音1 (C5)', '中右排码 · 第8档', { bridge: 'alto', col: 2, row: 0, jianpu: '1', dot: 1 }),

      // 高音码 (中左)：下到上为 D5 E5 F5 G5 A5 B5 C6 D6
      makeNote('y-d5', 'D5', '高音码 · 高音2 (D5)', '中左排码 · 第1档', { bridge: 'treble', col: 1, row: 7, jianpu: '2', dot: 1 }),
      makeNote('y-e5', 'E5', '高音码 · 高音3 (E5)', '中左排码 · 第2档', { bridge: 'treble', col: 1, row: 6, jianpu: '3', dot: 1 }),
      makeNote('y-f5', 'F5', '高音码 · 高音4 (F5)', '中左排码 · 第3档', { bridge: 'treble', col: 1, row: 5, jianpu: '4', dot: 1 }),
      makeNote('y-g5', 'G5', '高音码 · 高音5 (G5)', '中左排码 · 第4档', { bridge: 'treble', col: 1, row: 4, jianpu: '5', dot: 1 }),
      makeNote('y-a5', 'A5', '高音码 · 高音6 (A5)', '中左排码 · 第5档', { bridge: 'treble', col: 1, row: 3, jianpu: '6', dot: 1 }),
      makeNote('y-b5', 'B5', '高音码 · 高音7 (B5)', '中左排码 · 第6档', { bridge: 'treble', col: 1, row: 2, jianpu: '7', dot: 1 }),
      makeNote('y-c6', 'C6', '高音码 · 倍高1 (C6)', '中左排码 · 第7档', { bridge: 'treble', col: 1, row: 1, jianpu: '1', dot: 2 }),
      makeNote('y-d6', 'D6', '高音码 · 倍高2 (D6)', '中左排码 · 第8档', { bridge: 'treble', col: 1, row: 0, jianpu: '2', dot: 2 }),

      // 低音码 (最右)：下到上为 G2 A2 B2 C3 D3 E3 G3 A3
      makeNote('y-g2', 'G2', '低音码 · 倍低5 (G2)', '最右排码 · 第1档', { bridge: 'bass', col: 3, row: 7, jianpu: '5', dot: -2 }),
      makeNote('y-a2', 'A2', '低音码 · 倍低6 (A2)', '最右排码 · 第2档', { bridge: 'bass', col: 3, row: 6, jianpu: '6', dot: -2 }),
      makeNote('y-b2', 'B2', '低音码 · 倍低7 (B2)', '最右排码 · 第3档', { bridge: 'bass', col: 3, row: 5, jianpu: '7', dot: -2 }),
      makeNote('y-c3', 'C3', '低音码 · 低音1 (C3)', '最右排码 · 第4档', { bridge: 'bass', col: 3, row: 4, jianpu: '1', dot: -1 }),
      makeNote('y-d3', 'D3', '低音码 · 低音2 (D3)', '最右排码 · 第5档', { bridge: 'bass', col: 3, row: 3, jianpu: '2', dot: -1 }),
      makeNote('y-e3', 'E3', '低音码 · 低音3 (E3)', '最右排码 · 第6档', { bridge: 'bass', col: 3, row: 2, jianpu: '3', dot: -1 }),
      makeNote('y-g3', 'G3', '低音码 · 低音5 (G3)', '最右排码 · 第7档', { bridge: 'bass', col: 3, row: 1, jianpu: '5', dot: -1 }),
      makeNote('y-a3', 'A3', '低音码 · 低音6 (A3)', '最右排码 · 第8档', { bridge: 'bass', col: 3, row: 0, jianpu: '6', dot: -1 }),

      // 变音码 (最左，常用半音)：下到上 F#3 C#4 F#4 G#4 C#5 F#5
      makeNote('y-fs3', 'F#3', '变音码 · #4 (F#3)', '最左排码 · 低音升4', { bridge: 'chromatic', col: 0, row: 6, jianpu: '#4', dot: -1 }),
      makeNote('y-cs4', 'C#4', '变音码 · #1 (C#4)', '最左排码 · 中音升1', { bridge: 'chromatic', col: 0, row: 5, jianpu: '#1', dot: 0 }),
      makeNote('y-fs4', 'F#4', '变音码 · #4 (F#4)', '最左排码 · 中音升4', { bridge: 'chromatic', col: 0, row: 4, jianpu: '#4', dot: 0 }),
      makeNote('y-gs4', 'G#4', '变音码 · #5 (G#4)', '最左排码 · 中音升5', { bridge: 'chromatic', col: 0, row: 3, jianpu: '#5', dot: 0 }),
      makeNote('y-cs5', 'C#5', '变音码 · 高#1 (C#5)', '最左排码 · 高音升1', { bridge: 'chromatic', col: 0, row: 2, jianpu: '#1', dot: 1 }),
      makeNote('y-fs5', 'F#5', '变音码 · 高#4 (F#5)', '最左排码 · 高音升4', { bridge: 'chromatic', col: 0, row: 1, jianpu: '#4', dot: 1 })
    ]
  },
  {
    id: 'guitar',
    name: '吉他',
    tagline: '点一下琴弦试听，跟着琴头亮起的弦钮拧',
    timbre: 'guitar',
    defaultSustain: false,
    adjustAction: {
      tightenShort: '拧紧琴头弦钮',
      loosenShort: '放松琴头弦钮',
      flatLarge: '声音偏低较多：找到琴头上发光的【弦钮】，往拉紧琴弦的方向多拧几下。',
      flatSmall: '只差一点点低：轻轻拧紧发光的【弦钮】，边拨弦边看琴弦变绿。',
      sharpLarge: '声音偏高较多：先把发光【弦钮】放松一点，再慢慢拧紧到变绿。',
      sharpSmall: '只差一点点高：轻轻往松的方向回转一点发光的【弦钮】。',
      inTune: '这根弦完美准音！继续点下一根弦吧。'
    },
    notes: [
      makeNote('g-e2', 'E2', '第 6 弦（最粗）', '最左边 · 低音 E', { stringNum: 6, pegPos: 'L3', thickness: 3.8 }),
      makeNote('g-a2', 'A2', '第 5 弦', '左数第2根 · A 弦', { stringNum: 5, pegPos: 'L2', thickness: 3.2 }),
      makeNote('g-d3', 'D3', '第 4 弦', '左数第3根 · D 弦', { stringNum: 4, pegPos: 'L1', thickness: 2.6 }),
      makeNote('g-g3', 'G3', '第 3 弦', '右数第3根 · G 弦', { stringNum: 3, pegPos: 'R1', thickness: 2.1 }),
      makeNote('g-b3', 'B3', '第 2 弦', '右数第2根 · B 弦', { stringNum: 2, pegPos: 'R2', thickness: 1.6 }),
      makeNote('g-e4', 'E4', '第 1 弦（最细）', '最右边 · 高音 E', { stringNum: 1, pegPos: 'R3', thickness: 1.2 })
    ]
  },
  {
    id: 'guzheng',
    name: '古筝（D调21弦）',
    tagline: '直接点琴面上的任意一根弦，看筝码往哪边移',
    timbre: 'guzheng',
    defaultSustain: false,
    adjustAction: {
      tightenShort: '筝码向右移 / 扳手拧紧',
      loosenShort: '筝码向左移 / 扳手放松',
      flatLarge: '声音偏低较多：请把这根弦上的【筝码】向右（琴头方向）移动，或用扳手拧紧弦轴。',
      flatSmall: '只差一点点低：把高亮的【筝码】向右轻轻挪动几毫米即可。',
      sharpLarge: '声音偏高较多：请把这根弦上的【筝码】向左（琴尾方向）移动，或用扳手放松。',
      sharpSmall: '只差一点点高：把高亮的【筝码】向左轻轻挪动几毫米，或在左侧轻按琴弦。',
      inTune: '这根弦准了！可以点按下一根弦（绿色是第3/8/13/18标志弦）。'
    },
    notes: [
      makeNote('gz-1',  'D6',  '第 1 弦（最细）', '高音 1', { stringNum: 1,  jianpu: '1', isGreen: false }),
      makeNote('gz-2',  'B5',  '第 2 弦',         '高音 6', { stringNum: 2,  jianpu: '6', isGreen: false }),
      makeNote('gz-3',  'A5',  '第 3 弦（绿弦）', '高音 5', { stringNum: 3,  jianpu: '5', isGreen: true  }),
      makeNote('gz-4',  'F#5', '第 4 弦',         '高音 3', { stringNum: 4,  jianpu: '3', isGreen: false }),
      makeNote('gz-5',  'E5',  '第 5 弦',         '高音 2', { stringNum: 5,  jianpu: '2', isGreen: false }),
      makeNote('gz-6',  'D5',  '第 6 弦',         '中音 1', { stringNum: 6,  jianpu: '1', isGreen: false }),
      makeNote('gz-7',  'B4',  '第 7 弦',         '中音 6', { stringNum: 7,  jianpu: '6', isGreen: false }),
      makeNote('gz-8',  'A4',  '第 8 弦（绿弦）', '中音 5（基准）', { stringNum: 8,  jianpu: '5', isGreen: true, isAnchor: true }),
      makeNote('gz-9',  'F#4', '第 9 弦',         '中音 3', { stringNum: 9,  jianpu: '3', isGreen: false }),
      makeNote('gz-10', 'E4',  '第 10 弦',        '中音 2', { stringNum: 10, jianpu: '2', isGreen: false }),
      makeNote('gz-11', 'D4',  '第 11 弦',        '低音 1', { stringNum: 11, jianpu: '1', isGreen: false }),
      makeNote('gz-12', 'B3',  '第 12 弦',        '低音 6', { stringNum: 12, jianpu: '6', isGreen: false }),
      makeNote('gz-13', 'A3',  '第 13 弦（绿弦）','低音 5', { stringNum: 13, jianpu: '5', isGreen: true  }),
      makeNote('gz-14', 'F#3', '第 14 弦',        '低音 3', { stringNum: 14, jianpu: '3', isGreen: false }),
      makeNote('gz-15', 'E3',  '第 15 弦',        '低音 2', { stringNum: 15, jianpu: '2', isGreen: false }),
      makeNote('gz-16', 'D3',  '第 16 弦',        '倍低 1', { stringNum: 16, jianpu: '1', isGreen: false }),
      makeNote('gz-17', 'B2',  '第 17 弦',        '倍低 6', { stringNum: 17, jianpu: '6', isGreen: false }),
      makeNote('gz-18', 'A2',  '第 18 弦（绿弦）','倍低 5', { stringNum: 18, jianpu: '5', isGreen: true  }),
      makeNote('gz-19', 'F#2', '第 19 弦',        '倍低 3', { stringNum: 19, jianpu: '3', isGreen: false }),
      makeNote('gz-20', 'E2',  '第 20 弦',        '倍低 2', { stringNum: 20, jianpu: '2', isGreen: false }),
      makeNote('gz-21', 'D2',  '第 21 弦（最粗）','倍低 1', { stringNum: 21, jianpu: '1', isGreen: false })
    ]
  },
  {
    id: 'ukulele',
    name: '尤克里里',
    tagline: '四根尼龙弦清晰展示，点哪根拨哪根',
    timbre: 'ukulele',
    defaultSustain: false,
    adjustAction: {
      tightenShort: '拧紧琴头弦钮',
      loosenShort: '放松琴头弦钮',
      flatLarge: '声音偏低较多：把琴头上发光的【弦钮】往紧的方向多转几下。',
      flatSmall: '只差一点点低：轻轻拧紧发光的【弦钮】，直到琴弦变绿。',
      sharpLarge: '声音偏高较多：把发光【弦钮】先放松一点，再慢慢拧准。',
      sharpSmall: '只差一点点高：轻轻往松的方向回转一点即可。',
      inTune: '太准了！点下一根弦继续调吧。'
    },
    notes: [
      makeNote('u-g4', 'G4', '第 4 弦', '最左边 · G 弦', { stringNum: 4, pegPos: 'L2', thickness: 2.2 }),
      makeNote('u-c4', 'C4', '第 3 弦（最粗）', '左数第2根 · C 弦', { stringNum: 3, pegPos: 'L1', thickness: 3.1 }),
      makeNote('u-e4', 'E4', '第 2 弦', '右数第2根 · E 弦', { stringNum: 2, pegPos: 'R1', thickness: 2.4 }),
      makeNote('u-a4', 'A4', '第 1 弦（最细）', '最右边 · A 弦', { stringNum: 1, pegPos: 'R2', thickness: 1.7 })
    ]
  }
];

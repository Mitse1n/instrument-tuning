/**
 * 完全拟物化乐器交互视图渲染模块
 * 直接在乐器实物图上点击琴弦 / 音位点即可试听标准音并锁定校音目标，
 * 麦克风检测时直接在乐器图上实时高亮琴弦状态与弦轴/筝码调节方向。
 */

const InstrumentViews = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /**
   * 乐器选择页使用的彩色拟物缩略图
   */
  function renderThumbnail(instId) {
    if (instId === 'violin') {
      return `<svg viewBox="0 0 120 120" xmlns="${SVG_NS}">
        <defs>
          <linearGradient id="th-v-wood" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#d47a2f"/>
            <stop offset="55%" stop-color="#9e4716"/>
            <stop offset="100%" stop-color="#5e2308"/>
          </linearGradient>
        </defs>
        <g transform="translate(60,60) rotate(32) translate(-60,-60)">
          <rect x="57" y="10" width="6" height="44" rx="2" fill="#231c18"/>
          <circle cx="60" cy="11" r="5" fill="#8b3d12"/>
          <rect x="50" y="16" width="8" height="3" rx="1.5" fill="#1d1815"/>
          <rect x="62" y="18" width="8" height="3" rx="1.5" fill="#1d1815"/>
          <rect x="50" y="23" width="8" height="3" rx="1.5" fill="#1d1815"/>
          <rect x="62" y="25" width="8" height="3" rx="1.5" fill="#1d1815"/>
          <path d="M60 44 C73 44, 79 53, 74 63 C71 67, 71 71, 76 76 C84 85, 80 105, 60 106 C40 105, 36 85, 44 76 C49 71, 49 67, 46 63 C41 53, 47 44, 60 44 Z" fill="url(#th-v-wood)" stroke="#3d1706" stroke-width="2"/>
          <path d="M56 36 L64 36 L66 72 L54 72 Z" fill="#191614"/>
          <rect x="53" y="79" width="14" height="2.6" rx="1" fill="#e6c68a"/>
          <path d="M55 88 L65 88 L63 103 L57 103 Z" fill="#1c1714"/>
          <line x1="57" y1="20" x2="57" y2="96" stroke="#f0d9a8" stroke-width="0.9"/>
          <line x1="59" y1="20" x2="59" y2="96" stroke="#f0d9a8" stroke-width="0.8"/>
          <line x1="61" y1="20" x2="61" y2="96" stroke="#f0d9a8" stroke-width="0.7"/>
          <line x1="63" y1="20" x2="63" y2="96" stroke="#f0d9a8" stroke-width="0.6"/>
        </g>
      </svg>`;
    }
    if (instId === 'yangqin') {
      return `<svg viewBox="0 0 120 120" xmlns="${SVG_NS}">
        <defs>
          <linearGradient id="th-y-wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e4be82"/>
            <stop offset="100%" stop-color="#c29252"/>
          </linearGradient>
        </defs>
        <polygon points="24,30 96,30 110,90 10,90" fill="#5b2814" stroke="#2d1208" stroke-width="2.5"/>
        <polygon points="28,35 92,35 103,85 17,85" fill="url(#th-y-wood)"/>
        <line x1="22" y1="45" x2="98" y2="45" stroke="#8a6e4b" stroke-width="0.9" opacity="0.6"/>
        <line x1="20" y1="56" x2="100" y2="56" stroke="#8a6e4b" stroke-width="0.9" opacity="0.6"/>
        <line x1="18" y1="67" x2="102" y2="67" stroke="#8a6e4b" stroke-width="0.9" opacity="0.6"/>
        <line x1="17" y1="78" x2="103" y2="78" stroke="#8a6e4b" stroke-width="0.9" opacity="0.6"/>
        <rect x="33" y="39" width="4" height="42" rx="1.5" fill="#4f2210"/>
        <rect x="50" y="38" width="4" height="44" rx="1.5" fill="#4f2210"/>
        <rect x="67" y="38" width="4" height="44" rx="1.5" fill="#4f2210"/>
        <rect x="83" y="39" width="4" height="42" rx="1.5" fill="#4f2210"/>
        <circle cx="52" cy="56" r="3" fill="#ffd166"/>
        <circle cx="69" cy="67" r="3" fill="#ffd166"/>
        <line x1="16" y1="18" x2="48" y2="49" stroke="#f0cfa0" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="104" y1="18" x2="72" y2="49" stroke="#f0cfa0" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
    }
    if (instId === 'guitar') {
      return `<svg viewBox="0 0 120 120" xmlns="${SVG_NS}">
        <defs>
          <linearGradient id="th-g-wood" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e5a95c"/>
            <stop offset="65%" stop-color="#b86c28"/>
            <stop offset="100%" stop-color="#7a3e12"/>
          </linearGradient>
        </defs>
        <g transform="translate(60,60) rotate(32) translate(-60,-60)">
          <rect x="55" y="8" width="10" height="16" rx="2" fill="#3a2010"/>
          <rect x="56" y="23" width="8" height="36" fill="#2a1d17"/>
          <path d="M60 48 C74 48, 80 57, 75 66 C73 70, 74 74, 79 79 C87 88, 82 108, 60 109 C38 108, 33 88, 41 79 C46 74, 47 70, 45 66 C40 57, 46 48, 60 48 Z" fill="url(#th-g-wood)" stroke="#4c230a" stroke-width="2"/>
          <circle cx="60" cy="70" r="8.5" fill="#23140b" stroke="#f0cc8b" stroke-width="1.6"/>
          <rect x="50" y="88" width="20" height="5" rx="1.5" fill="#261710"/>
          <line x1="57" y1="14" x2="57" y2="90" stroke="#f2dfb8" stroke-width="0.8"/>
          <line x1="59" y1="14" x2="59" y2="90" stroke="#f2dfb8" stroke-width="0.7"/>
          <line x1="61" y1="14" x2="61" y2="90" stroke="#f2dfb8" stroke-width="0.7"/>
          <line x1="63" y1="14" x2="63" y2="90" stroke="#f2dfb8" stroke-width="0.6"/>
        </g>
      </svg>`;
    }
    if (instId === 'guzheng') {
      return `<svg viewBox="0 0 120 120" xmlns="${SVG_NS}">
        <defs>
          <linearGradient id="th-gz-wood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#9e5a2b"/>
            <stop offset="50%" stop-color="#c98548"/>
            <stop offset="100%" stop-color="#8b4820"/>
          </linearGradient>
        </defs>
        <path d="M10 42 C36 37, 86 37, 110 43 L110 79 C86 83, 36 83, 10 77 Z" fill="url(#th-gz-wood)" stroke="#4a210c" stroke-width="2.2"/>
        <rect x="14" y="42" width="5" height="35" rx="1.5" fill="#3a1b0c"/>
        <rect x="101" y="43" width="5" height="35" rx="1.5" fill="#3a1b0c"/>
        <line x1="18" y1="49" x2="102" y2="49" stroke="#f7e8cc" stroke-width="1"/>
        <line x1="18" y1="55" x2="102" y2="55" stroke="#45d191" stroke-width="1.4"/>
        <line x1="18" y1="61" x2="102" y2="61" stroke="#f7e8cc" stroke-width="1"/>
        <line x1="18" y1="67" x2="102" y2="67" stroke="#45d191" stroke-width="1.4"/>
        <line x1="18" y1="73" x2="102" y2="73" stroke="#f7e8cc" stroke-width="1"/>
        <polygon points="75,46 79,52 71,52" fill="#47210d"/>
        <polygon points="65,52 69,58 61,58" fill="#47210d"/>
        <polygon points="56,58 60,64 52,64" fill="#47210d"/>
        <polygon points="48,64 52,70 44,70" fill="#47210d"/>
        <polygon points="40,70 44,76 36,76" fill="#47210d"/>
      </svg>`;
    }
    // ukulele
    return `<svg viewBox="0 0 120 120" xmlns="${SVG_NS}">
      <defs>
        <linearGradient id="th-u-wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#c97442"/>
          <stop offset="100%" stop-color="#7c3818"/>
        </linearGradient>
      </defs>
      <g transform="translate(60,60) rotate(32) translate(-60,-60)">
        <rect x="55" y="16" width="10" height="14" rx="2.5" fill="#4e2310"/>
        <rect x="56.5" y="29" width="7" height="28" fill="#2c1b12"/>
        <path d="M60 51 C72 51, 77 59, 73 67 C71 71, 72 74, 76 79 C82 87, 78 103, 60 104 C42 103, 38 87, 44 79 C48 74, 49 71, 47 67 C43 59, 48 51, 60 51 Z" fill="url(#th-u-wood)" stroke="#401a0a" stroke-width="2"/>
        <circle cx="60" cy="70" r="7" fill="#25130a" stroke="#e9c18a" stroke-width="1.4"/>
        <rect x="52" y="86" width="16" height="4.5" rx="1.2" fill="#2d1910"/>
        <line x1="57.5" y1="22" x2="57.5" y2="88" stroke="#fff4e0" stroke-width="0.9"/>
        <line x1="59.2" y1="22" x2="59.2" y2="88" stroke="#fff4e0" stroke-width="1"/>
        <line x1="60.8" y1="22" x2="60.8" y2="88" stroke="#fff4e0" stroke-width="0.9"/>
        <line x1="62.5" y1="22" x2="62.5" y2="88" stroke="#fff4e0" stroke-width="0.8"/>
      </g>
    </svg>`;
  }

  /**
   * 渲染完整的交互式拟物乐器图
   */
  function renderStage(container, inst, onSelectNote) {
    container.innerHTML = '';
    if (inst.id === 'violin') {
      renderViolin(container, inst, onSelectNote);
    } else if (inst.id === 'yangqin') {
      renderYangqin(container, inst, onSelectNote);
    } else if (inst.id === 'guitar') {
      renderGuitar(container, inst, onSelectNote);
    } else if (inst.id === 'guzheng') {
      renderGuzheng(container, inst, onSelectNote);
    } else if (inst.id === 'ukulele') {
      renderUkulele(container, inst, onSelectNote);
    }
  }

  // =========================================================================
  // 1. 小提琴拟物交互图
  // =========================================================================
  function renderViolin(container, inst, onSelectNote) {
    const stringXs = [184, 198, 212, 226]; // G3, D4, A4, E5
    const pegMap = {
      'v-g3': { x: 146, y: 120, side: 'left',  labelX: 82,  labelY: 120, fineX: 189 },
      'v-d4': { x: 146, y: 88,  side: 'left',  labelX: 82,  labelY: 88,  fineX: 199 },
      'v-a4': { x: 264, y: 94,  side: 'right', labelX: 328, labelY: 94,  fineX: 211 },
      'v-e5': { x: 264, y: 126, side: 'right', labelX: 328, labelY: 126, fineX: 221 }
    };

    const html = `
      <svg class="inst-svg violin-svg" viewBox="0 0 410 620" xmlns="${SVG_NS}">
        <defs>
          <radialGradient id="v-body-grad" cx="42%" cy="38%" r="65%">
            <stop offset="0%" stop-color="#e38833"/>
            <stop offset="45%" stop-color="#b45318"/>
            <stop offset="85%" stop-color="#7c2e0a"/>
            <stop offset="100%" stop-color="#4d1904"/>
          </radialGradient>
          <linearGradient id="v-gloss" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="rgba(255,235,195,0.32)"/>
            <stop offset="40%" stop-color="rgba(255,235,195,0.03)"/>
            <stop offset="100%" stop-color="rgba(0,0,0,0.2)"/>
          </linearGradient>
          <linearGradient id="v-ebony" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#2c2724"/>
            <stop offset="50%" stop-color="#141210"/>
            <stop offset="100%" stop-color="#292420"/>
          </linearGradient>
          <linearGradient id="v-maple" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#c99352"/>
            <stop offset="50%" stop-color="#e8be84"/>
            <stop offset="100%" stop-color="#b57d3e"/>
          </linearGradient>
          <filter id="v-shadow" x="-15%" y="-10%" width="130%" height="125%">
            <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000" flood-opacity="0.55"/>
          </filter>
        </defs>

        <!-- 琴身阴影与主体 -->
        <g filter="url(#v-shadow)">
          <!-- 琴头卷首 (Scroll) -->
          <path d="M192 52 C192 24, 218 24, 218 52 L218 148 L192 148 Z" fill="url(#v-maple)" stroke="#5b3112" stroke-width="2"/>
          <circle cx="205" cy="40" r="14" fill="#9c4816" stroke="#4f1e06" stroke-width="2"/>
          <circle cx="205" cy="40" r="6" fill="#632609"/>
          <!-- 弦槽 -->
          <rect x="198" y="66" width="14" height="74" rx="4" fill="#171210"/>

          <!-- 琴颈 -->
          <rect x="193" y="146" width="24" height="106" fill="url(#v-maple)"/>

          <!-- 琴箱经典8字曲线 -->
          <path d="M205 232
                   C258 232, 292 268, 286 318
                   C283 336, 266 346, 262 358
                   C258 372, 264 388, 276 398
                   C308 424, 314 480, 296 524
                   C280 562, 246 582, 205 582
                   C164 582, 130 562, 114 524
                   C96 480, 102 424, 134 398
                   C146 388, 152 372, 148 358
                   C144 346, 127 336, 124 318
                   C118 268, 152 232, 205 232 Z"
                fill="url(#v-body-grad)" stroke="#3b1504" stroke-width="3.5"/>

          <!-- 内嵌饰边线 (Purfling) -->
          <path d="M205 241
                   C252 241, 282 273, 277 318
                   C274 333, 258 343, 254 358
                   C250 374, 256 392, 269 403
                   C298 427, 303 477, 287 519
                   C272 554, 242 572, 205 572
                   C168 572, 138 554, 123 519
                   C107 477, 112 427, 141 403
                   C154 392, 160 374, 156 358
                   C152 343, 136 333, 133 318
                   C128 273, 158 241, 205 241 Z"
                fill="url(#v-gloss)" stroke="#2c1003" stroke-width="1.4" opacity="0.85"/>
        </g>

        <!-- 左/右 F 音孔 -->
        <g fill="#1c0d06" opacity="0.92">
          <path d="M158 380 C150 398, 145 430, 141 452 C140 457, 144 459, 146 454 C150 434, 156 402, 163 384 C165 379, 160 376, 158 380 Z"/>
          <circle cx="162" cy="380" r="4.2"/>
          <circle cx="141" cy="454" r="5"/>
          <path d="M252 380 C260 398, 265 430, 269 452 C270 457, 266 459, 264 454 C260 434, 254 402, 247 384 C245 379, 250 376, 252 380 Z"/>
          <circle cx="248" cy="380" r="4.2"/>
          <circle cx="269" cy="454" r="5"/>
        </g>

        <!-- 腮托 (Chinrest) -->
        <ellipse cx="152" cy="542" rx="34" ry="22" transform="rotate(-18 152 542)" fill="#1d1815" stroke="#3b312a" stroke-width="2"/>

        <!-- 乌木指板 (Fingerboard) -->
        <polygon points="191,148 219,148 231,392 179,392" fill="url(#v-ebony)" stroke="#0d0b0a" stroke-width="1.5"/>

        <!-- 枫木琴码 (Bridge) -->
        <path d="M174 434 Q205 424 236 434 L234 443 L176 443 Z" fill="#ebd09e" stroke="#8a602e" stroke-width="1.5"/>

        <!-- 拉弦板 (Tailpiece) -->
        <polygon points="184,484 226,484 216,568 194,568" fill="url(#v-ebony)" stroke="#3d342d" stroke-width="1.5"/>
        <circle cx="205" cy="574" r="5" fill="#181412" stroke="#5a4939" stroke-width="1.5"/>

        <!-- 4个弦轴 (可点击，随选中弦发光) -->
        <g id="violin-pegs">
          ${inst.notes.map(n => {
            const p = pegMap[n.id];
            const isLeft = p.side === 'left';
            const shaftX1 = isLeft ? p.x + 14 : 218;
            const shaftX2 = isLeft ? 192 : p.x - 14;
            return `
              <g class="peg-group" data-note-id="${n.id}" style="cursor:pointer">
                <line x1="${shaftX1}" y1="${p.y}" x2="${shaftX2}" y2="${p.y}" stroke="#231c18" stroke-width="6" stroke-linecap="round"/>
                <ellipse class="peg-head" cx="${p.x}" cy="${p.y}" rx="17" ry="11" fill="#211a16" stroke="#6b5643" stroke-width="2"/>
                <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="#e8c88c" font-size="11" font-weight="700" pointer-events="none">${n.stringNum}弦</text>
              </g>
            `;
          }).join('')}
        </g>

        <!-- 4个微调螺丝 (Fine Tuners) -->
        <g id="violin-finetuners">
          ${inst.notes.map(n => {
            const p = pegMap[n.id];
            return `
              <circle class="fine-tuner" data-note-id="${n.id}" cx="${p.fineX}" cy="496" r="5.5" fill="#c99c4a" stroke="#2c2114" stroke-width="1.4" style="cursor:pointer"/>
            `;
          }).join('')}
        </g>

        <!-- 4根可点击琴弦 -->
        <g id="violin-strings">
          ${inst.notes.map((n, idx) => {
            const x = stringXs[idx];
            const p = pegMap[n.id];
            return `
              <g class="string-group" data-note-id="${n.id}" style="cursor:pointer">
                <!-- 可视金属弦 -->
                <line class="string-line" x1="${x}" y1="146" x2="${x}" y2="492"
                      stroke="#ece2cf" stroke-width="${n.thickness}" stroke-linecap="round"/>
                <!-- 琴弦下方小标签圆钮，零乐理直接点按 -->
                <g class="string-pill" transform="translate(${x + (idx - 1.5) * 26}, 602)">
                  <rect x="-20" y="-12" width="40" height="24" rx="12" fill="#27211c" stroke="rgba(212,168,83,0.45)" stroke-width="1.3"/>
                  <text x="0" y="4" text-anchor="middle" fill="#f5ede0" font-size="11.5" font-weight="700">${n.stringNum}弦</text>
                </g>
                <!-- 宽大隐形点击热区 -->
                <line x1="${x}" y1="146" x2="${x}" y2="492" stroke="transparent" stroke-width="16"/>
              </g>
            `;
          }).join('')}
        </g>

        <!-- 实时调弦方向浮动提示（跟随高亮弦轴动态显示） -->
        <g id="violin-direction-badge" class="direction-badge hidden" pointer-events="none">
          <rect x="-52" y="-18" width="104" height="36" rx="18" fill="#181410" stroke="#2ecc71" stroke-width="2"/>
          <text x="0" y="5" text-anchor="middle" fill="#fff" font-size="13" font-weight="700"></text>
        </g>
      </svg>
    `;

    container.innerHTML = html;

    // 绑定琴弦、弦轴、微调点击事件
    container.querySelectorAll('[data-note-id]').forEach(el => {
      el.addEventListener('click', () => {
        const note = inst.notes.find(n => n.id === el.dataset.noteId);
        if (note) onSelectNote(note);
      });
    });

    // 保存弦轴坐标给实时提示使用
    container._pegMap = pegMap;
  }

  // =========================================================================
  // 2. 扬琴（402型）拟物交互图
  // =========================================================================
  function renderYangqin(container, inst, onSelectNote) {
    // 4排码 X 坐标（从左到右：变音码、高音码、中音码、低音码）
    const bridgeXs = [132, 232, 344, 448];
    const bridgeNames = ['变音码', '高音码', '中音码', '低音码'];
    const bridgeHalfW = 5;
    const rowTop = 104;
    const rowStep = 34;
    const rowCount = 8;

    // 桐木面板梯形左右边界（对应 polygon: 104,70 476,70 526,362 54,362）
    const boardLeftAtY = (y) => 104 - ((y - 70) / 292) * 50;
    const boardRightAtY = (y) => 476 + ((y - 70) / 292) * 50;

    // 背景装饰复弦（仅展示琴面完整钢丝走向，不拦截点击）
    const baseStringsMarkup = Array.from({ length: rowCount }).map((_, row) => {
      const cy = rowTop + row * rowStep;
      const x1 = Number((boardLeftAtY(cy) + 2).toFixed(1));
      const x2 = Number((boardRightAtY(cy) - 2).toFixed(1));
      return `<line x1="${x1}" y1="${cy}" x2="${x2}" y2="${cy}" stroke="rgba(255,244,218,0.16)" stroke-width="1.4"/>`;
    }).join('');

    const noteCoords = {};

    const notesMarkup = inst.notes.map(n => {
      const bx = bridgeXs[n.col];
      // 击弦点位于码条左侧紧邻处（符合真实击弦位置）
      const cx = bx - 22;
      const cy = rowTop + n.row * rowStep;
      // 每段琴弦严格限定在相邻琴码之间（或左琴边到变音码之间），互不跨码重叠
      const segX1 = n.col === 0
        ? Number((boardLeftAtY(cy) + 2).toFixed(1))
        : bridgeXs[n.col - 1] + bridgeHalfW;
      const segX2 = bx - bridgeHalfW;
      const segWidth = Number((segX2 - segX1).toFixed(1));
      noteCoords[n.id] = { x: cx, y: cy, bx, segX1, segX2 };

      // 简谱上下加点
      let dotsMarkup = '';
      if (n.dot === 1) {
        dotsMarkup = `<circle cx="${cx}" cy="${cy - 11.5}" r="1.7" fill="currentColor"/>`;
      } else if (n.dot === 2) {
        dotsMarkup = `<circle cx="${cx}" cy="${cy - 10.5}" r="1.5" fill="currentColor"/><circle cx="${cx}" cy="${cy - 14}" r="1.5" fill="currentColor"/>`;
      } else if (n.dot === -1) {
        dotsMarkup = `<circle cx="${cx}" cy="${cy + 11.5}" r="1.7" fill="currentColor"/>`;
      } else if (n.dot === -2) {
        dotsMarkup = `<circle cx="${cx}" cy="${cy + 10.5}" r="1.5" fill="currentColor"/><circle cx="${cx}" cy="${cy + 14}" r="1.5" fill="currentColor"/>`;
      }

      return `
        <g class="yq-note-group" data-note-id="${n.id}" data-col="${n.col}" data-row="${n.row}" style="cursor:pointer">
          <!-- 独立琴弦段热区：点这段琴弦任意位置都只响这段琴弦 -->
          <rect class="yq-hit-area" x="${segX1}" y="${cy - 17}" width="${segWidth}" height="34" fill="transparent"/>
          <!-- 当前音位对应的独立琴弦段 -->
          <line class="yq-course-line" x1="${segX1}" y1="${cy}" x2="${segX2}" y2="${cy}"
                stroke="rgba(255,244,218,0.42)" stroke-width="2.2" stroke-linecap="round"/>
          <!-- 击弦波纹环（不拦截点击） -->
          <circle class="yq-ripple" cx="${cx}" cy="${cy}" r="15" fill="none" stroke="#ffd166" stroke-width="2" opacity="0" pointer-events="none"/>
          <!-- 拟物音位圆点（类似琴面贴纸） -->
          <circle class="yq-dot-bg" cx="${cx}" cy="${cy}" r="14.5"
                  fill="${n.isAnchor ? '#3b2e18' : '#251c15'}"
                  stroke="${n.isAnchor ? '#e8c274' : 'rgba(232,194,116,0.45)'}"
                  stroke-width="${n.isAnchor ? '2' : '1.4'}"/>
          <g class="yq-label" fill="#f7efe2" pointer-events="none">
            <text x="${cx}" y="${cy + 4.5}" text-anchor="middle" font-size="${n.jianpu.length > 1 ? '10.5' : '12.5'}" font-weight="700">${n.jianpu}</text>
            ${dotsMarkup}
          </g>
        </g>
      `;
    }).join('');

    const html = `
      <svg class="inst-svg yangqin-svg" viewBox="0 0 580 420" xmlns="${SVG_NS}">
        <defs>
          <linearGradient id="yq-frame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6c2d16"/>
            <stop offset="50%" stop-color="#4e1d0d"/>
            <stop offset="100%" stop-color="#331106"/>
          </linearGradient>
          <linearGradient id="yq-board" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#deb474"/>
            <stop offset="50%" stop-color="#cfa05d"/>
            <stop offset="100%" stop-color="#b58342"/>
          </linearGradient>
          <filter id="yq-shadow" x="-8%" y="-8%" width="116%" height="120%">
            <feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#000" flood-opacity="0.5"/>
          </filter>
        </defs>

        <!-- 梯形红木琴框 -->
        <g filter="url(#yq-shadow)">
          <polygon points="84,48 496,48 562,382 18,382" fill="url(#yq-frame)" stroke="#240c04" stroke-width="3" stroke-linejoin="round"/>
          <!-- 桐木面板 -->
          <polygon points="104,70 476,70 526,362 54,362" fill="url(#yq-board)" stroke="#7a4c1e" stroke-width="2"/>
        </g>

        <!-- 装饰性镂空音窗 -->
        <g opacity="0.22" fill="#3a1c0b">
          <circle cx="182" cy="215" r="24"/>
          <circle cx="396" cy="215" r="24"/>
        </g>

        <!-- 左右两侧金属弦轴排（装饰与拟物感） -->
        <g fill="#c9a563" stroke="#3c2612" stroke-width="0.8">
          ${Array.from({ length: 12 }).map((_, i) => {
            const y = 84 + i * 24;
            const lx = 94 - i * 3.4;
            const rx = 486 + i * 3.4;
            return `<circle cx="${lx}" cy="${y}" r="3.2"/><circle cx="${rx}" cy="${y}" r="3.2"/>`;
          }).join('')}
        </g>

        <!-- 背景完整复弦（仅装饰，不拦截点击） -->
        <g class="yq-base-strings" pointer-events="none">${baseStringsMarkup}</g>

        <!-- 4排红木琴码 -->
        <g pointer-events="none">
          ${bridgeXs.map((bx, i) => `
            <g>
              <rect x="${bx - bridgeHalfW}" y="82" width="${bridgeHalfW * 2}" height="272" rx="4" fill="#4f200e" stroke="#240d05" stroke-width="1.5"/>
              <line x1="${bx}" y1="86" x2="${bx}" y2="350" stroke="#e4c288" stroke-width="1.4" opacity="0.7"/>
              <rect x="${bx - 30}" y="22" width="60" height="22" rx="11" fill="#231c17" stroke="rgba(212,168,83,0.45)" stroke-width="1.2"/>
              <text x="${bx}" y="37" text-anchor="middle" fill="#e8c274" font-size="11" font-weight="600">${bridgeNames[i]}</text>
            </g>
          `).join('')}
        </g>

        <!-- 音位击弦点 -->
        <g id="yq-notes">${notesMarkup}</g>

        <!-- 底部方向提示 -->
        <text x="290" y="405" text-anchor="middle" fill="#9c9082" font-size="12">
          👆 点击任意一段琴弦或简谱圆点即可敲响该段琴弦 · 两侧弦轴用调音扳手微调
        </text>

        <!-- 实时调弦方向浮动提示 -->
        <g id="yq-direction-badge" class="direction-badge hidden" pointer-events="none">
          <rect x="-58" y="-17" width="116" height="34" rx="17" fill="#181410" stroke="#2ecc71" stroke-width="2"/>
          <text x="0" y="5" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="700"></text>
        </g>
      </svg>
    `;

    container.innerHTML = html;
    container._noteCoords = noteCoords;

    container.querySelectorAll('.yq-note-group').forEach(el => {
      el.addEventListener('click', () => {
        const note = inst.notes.find(n => n.id === el.dataset.noteId);
        if (note) onSelectNote(note);
      });
    });
  }

  // =========================================================================
  // 3. 吉他拟物交互图
  // =========================================================================
  function renderGuitar(container, inst, onSelectNote) {
    const stringXs = [165, 181, 197, 213, 229, 245]; // 6弦 -> 1弦
    const pegMap = {
      'g-e2': { x: 136, y: 128, labelX: 74 },
      'g-a2': { x: 136, y: 92,  labelX: 74 },
      'g-d3': { x: 136, y: 56,  labelX: 74 },
      'g-g3': { x: 274, y: 56,  labelX: 336 },
      'g-b3': { x: 274, y: 92,  labelX: 336 },
      'g-e4': { x: 274, y: 128, labelX: 336 }
    };

    const html = `
      <svg class="inst-svg guitar-svg" viewBox="0 0 410 620" xmlns="${SVG_NS}">
        <defs>
          <radialGradient id="g-body-grad" cx="45%" cy="40%" r="65%">
            <stop offset="0%" stop-color="#ecc07b"/>
            <stop offset="55%" stop-color="#c9843b"/>
            <stop offset="100%" stop-color="#874818"/>
          </radialGradient>
          <linearGradient id="g-neck" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#382418"/>
            <stop offset="50%" stop-color="#22160f"/>
            <stop offset="100%" stop-color="#382418"/>
          </linearGradient>
          <filter id="g-shadow" x="-12%" y="-8%" width="124%" height="120%">
            <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000" flood-opacity="0.5"/>
          </filter>
        </defs>

        <g filter="url(#g-shadow)">
          <!-- 琴头 -->
          <path d="M168 24 L242 24 L236 154 L174 154 Z" fill="#3a2012" stroke="#1e0f07" stroke-width="2.5" stroke-linejoin="round"/>
          <!-- 琴箱上半部 -->
          <path d="M205 316 C284 316, 344 364, 344 452 C344 534, 294 584, 205 584 C116 584, 66 534, 66 452 C66 364, 126 316, 205 316 Z"
                fill="url(#g-body-grad)" stroke="#4c230a" stroke-width="3.5"/>
        </g>

        <!-- 音孔与花纹 -->
        <circle cx="205" cy="434" r="56" fill="#1e110a" stroke="#f0cc8b" stroke-width="5"/>
        <circle cx="205" cy="434" r="62" fill="none" stroke="#5b2c10" stroke-width="2" stroke-dasharray="4 3"/>

        <!-- 护板 -->
        <path d="M254 402 C292 418, 304 468, 286 508 C272 522, 250 512, 248 490 C258 464, 260 430, 254 402 Z" fill="#38180c" opacity="0.88"/>

        <!-- 指板与品丝 -->
        <polygon points="164,154 246,154 252,386 158,386" fill="url(#g-neck)" stroke="#140c07" stroke-width="1.5"/>
        <rect x="164" y="152" width="82" height="6" rx="2" fill="#efe4cf"/>
        ${[192, 228, 262, 294, 324, 352].map(y => `<line x1="162" y1="${y}" x2="248" y2="${y}" stroke="#b8a58c" stroke-width="1.5" opacity="0.65"/>`).join('')}
        <circle cx="205" cy="245" r="4" fill="#efe2c8" opacity="0.75"/>
        <circle cx="205" cy="309" r="4" fill="#efe2c8" opacity="0.75"/>

        <!-- 琴桥 -->
        <rect x="142" y="518" width="126" height="24" rx="5" fill="#2c1910" stroke="#140a05" stroke-width="1.5"/>
        <rect x="158" y="523" width="94" height="4" rx="1.5" fill="#f3e6cc"/>

        <!-- 6个弦钮 -->
        <g id="guitar-pegs">
          ${inst.notes.map(n => {
            const p = pegMap[n.id];
            const isLeft = p.x < 205;
            return `
              <g class="peg-group" data-note-id="${n.id}" style="cursor:pointer">
                <line x1="${isLeft ? p.x + 12 : 240}" y1="${p.y}" x2="${isLeft ? 170 : p.x - 12}" y2="${p.y}" stroke="#c9b48d" stroke-width="5"/>
                <rect class="peg-head" x="${p.x - 16}" y="${p.y - 11}" width="32" height="22" rx="7" fill="#d4b885" stroke="#5b4322" stroke-width="2"/>
                <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="#22170c" font-size="11" font-weight="800" pointer-events="none">${n.stringNum}弦</text>
              </g>
            `;
          }).join('')}
        </g>

        <!-- 6根可点击琴弦 -->
        <g id="guitar-strings">
          ${inst.notes.map((n, idx) => {
            const x = stringXs[idx];
            const isBronze = idx < 4;
            return `
              <g class="string-group" data-note-id="${n.id}" style="cursor:pointer">
                <line class="string-line" x1="${x}" y1="154" x2="${x}" y2="525"
                      stroke="${isBronze ? '#e2b578' : '#e8eef5'}" stroke-width="${n.thickness}" stroke-linecap="round"/>
                <g class="string-pill" transform="translate(${x + (idx - 2.5) * 14}, 600)">
                  <rect x="-15" y="-11" width="30" height="22" rx="11" fill="#27211c" stroke="rgba(212,168,83,0.45)" stroke-width="1.2"/>
                  <text x="0" y="4" text-anchor="middle" fill="#f5ede0" font-size="10.5" font-weight="700">${n.stringNum}弦</text>
                </g>
                <line x1="${x}" y1="154" x2="${x}" y2="525" stroke="transparent" stroke-width="14"/>
              </g>
            `;
          }).join('')}
        </g>

        <!-- 实时方向浮动提示 -->
        <g id="guitar-direction-badge" class="direction-badge hidden" pointer-events="none">
          <rect x="-52" y="-18" width="104" height="36" rx="18" fill="#181410" stroke="#2ecc71" stroke-width="2"/>
          <text x="0" y="5" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="700"></text>
        </g>
      </svg>
    `;

    container.innerHTML = html;
    container._pegMap = pegMap;

    container.querySelectorAll('[data-note-id]').forEach(el => {
      el.addEventListener('click', () => {
        const note = inst.notes.find(n => n.id === el.dataset.noteId);
        if (note) onSelectNote(note);
      });
    });
  }

  // =========================================================================
  // 4. 古筝（21弦D调）拟物交互图
  // =========================================================================
  function renderGuzheng(container, inst, onSelectNote) {
    const startY = 44;
    const stepY = 17.5;
    const bridgeCoords = {};

    const stringsMarkup = inst.notes.map((n, idx) => {
      const y = startY + idx * stepY;
      // 经典 S 形筝码排布：1弦(高音)在右侧，21弦(低音)在左侧
      const bx = 435 - idx * 14.5 + Math.sin(idx * 0.35) * 10;
      bridgeCoords[n.id] = { x: bx, y };

      const strokeColor = n.isGreen ? '#3ed48e' : '#f0e2c6';
      const thickness = 1.0 + (idx / 20) * 1.4;

      return `
        <g class="string-group gz-string-group" data-note-id="${n.id}" style="cursor:pointer">
          <line class="string-line" x1="56" y1="${y}" x2="538" y2="${y}"
                stroke="${strokeColor}" stroke-width="${thickness}"/>
          <!-- 左侧弦号 -->
          <text x="34" y="${y + 4}" text-anchor="end" fill="${n.isGreen ? '#4ee39d' : '#a89c8e'}" font-size="10.5" font-weight="${n.isGreen ? '700' : '500'}">${n.stringNum}</text>
          <!-- 右侧简谱提示 -->
          <text x="556" y="${y + 4}" text-anchor="start" fill="${n.isGreen ? '#4ee39d' : '#c7baa8'}" font-size="10.5" font-weight="${n.isGreen ? '700' : '500'}">${n.jianpu}</text>
          <!-- 拟物木质筝码 -->
          <g class="gz-bridge" transform="translate(${bx}, ${y})">
            <polygon points="0,-7 7,6 -7,6" fill="#47200c" stroke="#d8a862" stroke-width="1"/>
          </g>
          <!-- 宽大透明热区 -->
          <line x1="40" y1="${y}" x2="555" y2="${y}" stroke="transparent" stroke-width="14"/>
        </g>
      `;
    }).join('');

    const html = `
      <svg class="inst-svg guzheng-svg" viewBox="0 0 590 442" xmlns="${SVG_NS}">
        <defs>
          <linearGradient id="gz-wood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#8b461f"/>
            <stop offset="25%" stop-color="#c37d41"/>
            <stop offset="75%" stop-color="#b97236"/>
            <stop offset="100%" stop-color="#7c3b18"/>
          </linearGradient>
          <filter id="gz-shadow" x="-5%" y="-5%" width="110%" height="115%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" flood-color="#000" flood-opacity="0.45"/>
          </filter>
        </defs>

        <!-- 古筝琴身 -->
        <g filter="url(#gz-shadow)">
          <path d="M44 26 C180 18, 420 18, 548 26 L548 412 C420 420, 180 420, 44 412 Z"
                fill="url(#gz-wood)" stroke="#3e1908" stroke-width="3"/>
          <!-- 左岳山（琴尾）与右岳山（琴头） -->
          <rect x="52" y="28" width="10" height="382" rx="4" fill="#3a190a" stroke="#d4a459" stroke-width="1.2"/>
          <rect x="530" y="28" width="10" height="382" rx="4" fill="#3a190a" stroke="#d4a459" stroke-width="1.2"/>
        </g>

        <!-- 21根弦与筝码 -->
        <g id="gz-strings">${stringsMarkup}</g>

        <text x="295" y="434" text-anchor="middle" fill="#9c9082" font-size="11.5">
          👆 点击任意一根琴弦试听（绿色为 3 / 8 / 13 / 18 标志弦）· 偏低右移筝码，偏高左移筝码
        </text>

        <!-- 实时方向浮动提示 -->
        <g id="gz-direction-badge" class="direction-badge hidden" pointer-events="none">
          <rect x="-56" y="-16" width="112" height="32" rx="16" fill="#181410" stroke="#2ecc71" stroke-width="2"/>
          <text x="0" y="5" text-anchor="middle" fill="#fff" font-size="12" font-weight="700"></text>
        </g>
      </svg>
    `;

    container.innerHTML = html;
    container._bridgeCoords = bridgeCoords;

    container.querySelectorAll('.gz-string-group').forEach(el => {
      el.addEventListener('click', () => {
        const note = inst.notes.find(n => n.id === el.dataset.noteId);
        if (note) onSelectNote(note);
      });
    });
  }

  // =========================================================================
  // 5. 尤克里里拟物交互图
  // =========================================================================
  function renderUkulele(container, inst, onSelectNote) {
    const stringXs = [176, 195, 215, 234]; // 4弦 -> 1弦
    const pegMap = {
      'u-g4': { x: 140, y: 120 },
      'u-c4': { x: 140, y: 78 },
      'u-e4': { x: 270, y: 78 },
      'u-a4': { x: 270, y: 120 }
    };

    const html = `
      <svg class="inst-svg ukulele-svg" viewBox="0 0 410 580" xmlns="${SVG_NS}">
        <defs>
          <radialGradient id="u-body-grad" cx="44%" cy="38%" r="65%">
            <stop offset="0%" stop-color="#da8952"/>
            <stop offset="55%" stop-color="#a85327"/>
            <stop offset="100%" stop-color="#692b10"/>
          </radialGradient>
          <filter id="u-shadow" x="-12%" y="-8%" width="124%" height="120%">
            <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000" flood-opacity="0.5"/>
          </filter>
        </defs>

        <g filter="url(#u-shadow)">
          <!-- 琴头 -->
          <path d="M172 44 L238 44 L232 146 L178 146 Z" fill="#522410" stroke="#281006" stroke-width="2.5" stroke-linejoin="round"/>
          <!-- 琴身 -->
          <path d="M205 292 C276 292, 326 338, 326 420 C326 496, 282 544, 205 544 C128 544, 84 496, 84 420 C84 338, 134 292, 205 292 Z"
                fill="url(#u-body-grad)" stroke="#3f1909" stroke-width="3.5"/>
        </g>

        <!-- 音孔 -->
        <circle cx="205" cy="404" r="46" fill="#201009" stroke="#f0c88c" stroke-width="4"/>

        <!-- 指板 -->
        <polygon points="168,146 242,146 248,358 162,358" fill="#2c1a11" stroke="#140b06" stroke-width="1.5"/>
        <rect x="168" y="144" width="74" height="6" rx="2" fill="#f4ebd8"/>
        ${[184, 222, 258, 292, 324].map(y => `<line x1="166" y1="${y}" x2="244" y2="${y}" stroke="#bba78f" stroke-width="1.4" opacity="0.65"/>`).join('')}

        <!-- 琴桥 -->
        <rect x="150" y="482" width="110" height="22" rx="5" fill="#2b170e"/>

        <!-- 4个弦钮 -->
        <g id="ukulele-pegs">
          ${inst.notes.map(n => {
            const p = pegMap[n.id];
            const isLeft = p.x < 205;
            return `
              <g class="peg-group" data-note-id="${n.id}" style="cursor:pointer">
                <line x1="${isLeft ? p.x + 12 : 236}" y1="${p.y}" x2="${isLeft ? 174 : p.x - 12}" y2="${p.y}" stroke="#e2d4be" stroke-width="5"/>
                <circle class="peg-head" cx="${p.x}" cy="${p.y}" r="14" fill="#f3ead8" stroke="#6b5234" stroke-width="2"/>
                <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="#24170c" font-size="11" font-weight="800" pointer-events="none">${n.stringNum}弦</text>
              </g>
            `;
          }).join('')}
        </g>

        <!-- 4根尼龙弦 -->
        <g id="ukulele-strings">
          ${inst.notes.map((n, idx) => {
            const x = stringXs[idx];
            return `
              <g class="string-group" data-note-id="${n.id}" style="cursor:pointer">
                <line class="string-line" x1="${x}" y1="146" x2="${x}" y2="490"
                      stroke="#fff7e8" stroke-width="${n.thickness}" stroke-linecap="round"/>
                <g class="string-pill" transform="translate(${x + (idx - 1.5) * 24}, 562)">
                  <rect x="-18" y="-11" width="36" height="22" rx="11" fill="#27211c" stroke="rgba(212,168,83,0.45)" stroke-width="1.2"/>
                  <text x="0" y="4" text-anchor="middle" fill="#f5ede0" font-size="11" font-weight="700">${n.stringNum}弦</text>
                </g>
                <line x1="${x}" y1="146" x2="${x}" y2="490" stroke="transparent" stroke-width="18"/>
              </g>
            `;
          }).join('')}
        </g>

        <!-- 实时方向浮动提示 -->
        <g id="ukulele-direction-badge" class="direction-badge hidden" pointer-events="none">
          <rect x="-52" y="-18" width="104" height="36" rx="18" fill="#181410" stroke="#2ecc71" stroke-width="2"/>
          <text x="0" y="5" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="700"></text>
        </g>
      </svg>
    `;

    container.innerHTML = html;
    container._pegMap = pegMap;

    container.querySelectorAll('[data-note-id]').forEach(el => {
      el.addEventListener('click', () => {
        const note = inst.notes.find(n => n.id === el.dataset.noteId);
        if (note) onSelectNote(note);
      });
    });
  }

  // =========================================================================
  // 交互高亮、拨弦振动与实时调音着色
  // =========================================================================

  function setSelectedNote(container, noteId) {
    container.querySelectorAll('[data-note-id]').forEach(el => {
      el.classList.toggle('is-selected', el.dataset.noteId === noteId);
      el.classList.remove('status-good', 'status-warn', 'status-off');
    });
    hideDirectionBadge(container);
  }

  function triggerPluck(container, noteId) {
    const targets = container.querySelectorAll(`[data-note-id="${noteId}"]`);
    targets.forEach(el => {
      el.classList.remove('is-plucking');
      // 强制重排以重新触发动画
      void el.getBoundingClientRect();
      el.classList.add('is-plucking');
    });
  }

  function hideDirectionBadge(container) {
    const badge = container.querySelector('.direction-badge');
    if (badge) badge.classList.add('hidden');
  }

  /**
   * 麦克风识别到音高时，直接把颜色和调节方向画在乐器图上
   */
  function updateLiveFeedback(container, instId, noteId, status, directionText) {
    container.querySelectorAll('[data-note-id]').forEach(el => {
      el.classList.remove('status-good', 'status-warn', 'status-off');
      if (noteId && el.dataset.noteId === noteId && status && status !== 'idle') {
        el.classList.add(`status-${status}`);
      }
    });

    const badge = container.querySelector('.direction-badge');
    if (!badge) return;

    if (!noteId || !status || status === 'idle' || !directionText) {
      badge.classList.add('hidden');
      return;
    }

    const colorMap = {
      good: '#2ecc71',
      warn: '#f39c12',
      off: '#e85d4a'
    };
    const stroke = colorMap[status] || '#d4a853';

    let bx = 205;
    let by = 90;

    if ((instId === 'violin' || instId === 'guitar' || instId === 'ukulele') && container._pegMap && container._pegMap[noteId]) {
      const p = container._pegMap[noteId];
      bx = p.x < 205 ? Math.max(66, p.x - 56) : Math.min(344, p.x + 56);
      by = Math.max(28, p.y - 30);
    } else if (instId === 'yangqin' && container._noteCoords && container._noteCoords[noteId]) {
      const c = container._noteCoords[noteId];
      bx = Math.max(70, Math.min(510, c.x));
      by = Math.max(30, c.y - 32);
    } else if (instId === 'guzheng' && container._bridgeCoords && container._bridgeCoords[noteId]) {
      const b = container._bridgeCoords[noteId];
      bx = Math.max(76, Math.min(514, b.x));
      by = b.y > 70 ? b.y - 26 : b.y + 28;
    }

    badge.setAttribute('transform', `translate(${bx}, ${by})`);
    badge.querySelector('rect').setAttribute('stroke', stroke);
    const txt = badge.querySelector('text');
    txt.textContent = directionText;
    txt.setAttribute('fill', status === 'good' ? '#4ef095' : '#ffffff');
    badge.classList.remove('hidden');
  }

  return {
    renderThumbnail,
    renderStage,
    setSelectedNote,
    triggerPluck,
    updateLiveFeedback
  };
})();

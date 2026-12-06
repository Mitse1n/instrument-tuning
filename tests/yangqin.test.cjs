const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = name => readFileSync(join(__dirname, '..', name), 'utf8');

function loadYangqinStage() {
  const sandbox = vm.createContext({});
  vm.runInContext(
    read('instruments.js') + '\n' +
    read('instrument-views.js') + '\n' +
    'globalThis.INSTRUMENTS = INSTRUMENTS; globalThis.InstrumentViews = InstrumentViews;',
    sandbox
  );

  const yangqin = sandbox.INSTRUMENTS.find(i => i.id === 'yangqin');
  assert.ok(yangqin, 'yangqin instrument definition should exist');

  const clickedNotes = [];
  const clickHandlers = new Map();
  const container = {
    innerHTML: '',
    querySelectorAll(selector) {
      if (selector !== '.yq-note-group') return [];
      const matches = [...this.innerHTML.matchAll(/<g class="yq-note-group" data-note-id="([^"]+)"/g)];
      return matches.map(([, noteId]) => ({
        dataset: { noteId },
        addEventListener(type, fn) {
          if (type === 'click') clickHandlers.set(noteId, fn);
        }
      }));
    }
  };

  sandbox.InstrumentViews.renderStage(container, yangqin, note => clickedNotes.push(note));
  return { yangqin, container, clickedNotes, clickHandlers };
}

function parseNoteGroups(svg) {
  const groups = [];
  const regex = /<g class="yq-note-group" data-note-id="([^"]+)" data-col="(\d+)" data-row="(\d+)"[^>]*>([\s\S]*?)<\/g>\s*<\/g>/g;
  let match;
  while ((match = regex.exec(svg)) !== null) {
    const [, id, col, row, body] = match;
    const hitMatch = body.match(/<rect class="yq-hit-area" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/);
    const lineMatch = body.match(/<line class="yq-course-line" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/);
    const dotMatch = body.match(/<circle class="yq-dot-bg" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/);
    const rippleMatch = body.match(/<circle class="yq-ripple"[^>]*pointer-events="none"/);

    assert.ok(hitMatch, `missing hit area for ${id}`);
    assert.ok(lineMatch, `missing course line for ${id}`);
    assert.ok(dotMatch, `missing dot for ${id}`);
    assert.ok(rippleMatch, `ripple for ${id} must have pointer-events="none"`);

    groups.push({
      id,
      col: Number(col),
      row: Number(row),
      hit: {
        x1: Number(hitMatch[1]),
        y1: Number(hitMatch[2]),
        x2: Number(hitMatch[1]) + Number(hitMatch[3]),
        y2: Number(hitMatch[2]) + Number(hitMatch[4])
      },
      line: {
        x1: Number(lineMatch[1]),
        y1: Number(lineMatch[2]),
        x2: Number(lineMatch[3]),
        y2: Number(lineMatch[4])
      },
      dot: {
        cx: Number(dotMatch[1]),
        cy: Number(dotMatch[2]),
        r: Number(dotMatch[3])
      }
    });
  }
  return groups;
}

test('each yangqin string segment and hit area stays strictly within its own bridge section with no overlap', () => {
  const { yangqin, container } = loadYangqinStage();
  const groups = parseNoteGroups(container.innerHTML);

  assert.equal(groups.length, yangqin.notes.length);
  assert.match(container.innerHTML, /<g class="yq-base-strings" pointer-events="none">/);

  // Group by row and verify segments are strictly ordered and non-overlapping
  const byRow = new Map();
  for (const g of groups) {
    assert.equal(g.hit.x1, g.line.x1, `${g.id} hit area x1 should match segment x1`);
    assert.equal(Number(g.hit.x2.toFixed(1)), g.line.x2, `${g.id} hit area x2 should match segment x2`);
    assert.ok(g.dot.cx - g.dot.r >= g.line.x1, `${g.id} dot left edge should be inside segment`);
    assert.ok(g.dot.cx + g.dot.r <= g.line.x2, `${g.id} dot right edge should be inside segment`);

    if (!byRow.has(g.row)) byRow.set(g.row, []);
    byRow.get(g.row).push(g);
  }

  for (const [row, rowGroups] of byRow.entries()) {
    rowGroups.sort((a, b) => a.col - b.col);
    for (let i = 1; i < rowGroups.length; i++) {
      const prev = rowGroups[i - 1];
      const curr = rowGroups[i];
      assert.ok(
        prev.hit.x2 < curr.hit.x1,
        `row ${row}: ${prev.id} (x2=${prev.hit.x2}) must not overlap ${curr.id} (x1=${curr.hit.x1})`
      );
    }
  }
});

test('clicking different yangqin segments on the same row plays each segment note directly', () => {
  const { clickedNotes, clickHandlers } = loadYangqinStage();

  // Row 2 has y-cs5 (col 0), y-b5 (col 1), y-a4 (col 2), y-e3 (col 3)
  clickHandlers.get('y-a4')();
  clickHandlers.get('y-b5')();
  clickHandlers.get('y-e3')();
  clickHandlers.get('y-cs5')();

  assert.deepEqual(
    clickedNotes.map(n => n.id),
    ['y-a4', 'y-b5', 'y-e3', 'y-cs5']
  );
});

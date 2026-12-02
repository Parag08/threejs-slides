import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const grader = fileURLToPath(new URL('./check-deck.mjs', import.meta.url));
const runtime = fileURLToPath(new URL('../skills/threejs-slides/assets/runtime/', import.meta.url));

test('--no-numbers rejects data charts but allows numeric visual settings', (t) => {
  const deck = mkdtempSync(path.join(os.tmpdir(), 'check-deck-'));
  t.after(() => rmSync(deck, { recursive: true, force: true }));
  symlinkSync(runtime, path.join(deck, 'lib'), 'junction');

  const cases = [
    ['bars', '', true],
    ['line', { labels: ['Before', 'After'], series: [{ values: [4, 9] }] }, true],
    ['waterfall', { data: [{ label: 'Baseline', value: 10 }] }, true],
    ['scatter', { items: [{ label: 'Observation', x: 3, y: 8 }] }, true],
    ['matrix', { items: [{ label: 'Option', x: 0.2, y: 0.8 }] }, true],
    ['gantt', { rows: [{ label: 'Build', start: 0, end: 2 }] }, true],
    ['orbit', { radius: 2.5 }, false],
  ];

  for (const [scene, params, isChart] of cases) {
    const data = params ? ` data-params='${JSON.stringify(params)}'` : '';
    writeFileSync(path.join(deck, 'index.html'), `<html data-theme="nebula"><!-- Bricolage -->
      <main class="deck"><section data-scene="${scene}"${data}><h1>Show the change</h1></section></main>
      <script type="module">createDeck();</script></html>`);
    const { status, stdout, stderr } = spawnSync(process.execPath, [grader, deck, '--no-numbers'], { encoding: 'utf8' });
    assert.equal(status, isChart ? 1 : 0, `${scene}: ${stdout}${stderr}`);
    assert.deepEqual(JSON.parse(stdout.trim().split('\n').at(-1)).failed, isChart ? ['no invented numbers'] : [], scene);
    if (isChart) assert.ok(stdout.includes(`no invented numbers — ${scene} chart`), scene);
  }
});

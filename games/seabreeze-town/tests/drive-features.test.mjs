import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/drive.js', import.meta.url), 'utf8');

test('scenic drive has a free loop and three delivery routes', () => {
  for (const route of ['lighthouse', 'harbor', 'forest', 'free']) assert.match(source, new RegExp(`${route}:`));
  assert.match(source, /closed: true/);
});

test('scenic renderer includes water, sky, procedural terrain and weather', () => {
  for (const marker of ['makeSky', 'makeWater', 'makeTerrain', 'makeTreeInstances', 'weatherForDay', 'makeRain']) {
    assert.ok(source.includes(marker), `Missing system: ${marker}`);
  }
});

test('driving controls expose camera, cruise and MAX modes', () => {
  for (const marker of ['data-drive="camera"', 'data-drive="cruise"', 'data-drive="max"', "e.code === 'KeyC'", "e.code === 'KeyP'", "e.code === 'KeyF'"]) {
    assert.ok(source.includes(marker), `Missing control: ${marker}`);
  }
});

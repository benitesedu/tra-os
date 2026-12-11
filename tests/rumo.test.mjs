import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const days = JSON.parse(await readFile(new URL('../content/rumo/season-01/week-01/days.json', import.meta.url), 'utf8'));
const illustration = JSON.parse(await readFile(new URL('../content/rumo/season-01/week-01/illustration.json', import.meta.url), 'utf8'));

test('Rumo has five ordered daily challenges', () => {
  assert.deepEqual(days.map((day) => day.day), [1, 2, 3, 4, 5]);
  assert.equal(new Set(days.map((day) => day.layer)).size, 5);
  assert.deepEqual(new Set(days.map((day) => day.type)), new Set(['pattern', 'sequence', 'path', 'ordering', 'deduction']));
});

test('each Rumo challenge has exactly one valid answer', () => {
  for (const day of days) {
    assert.ok(day.options.some((option) => option.id === day.answer));
    assert.equal(new Set(day.options.map((option) => option.id)).size, day.options.length);
    for (const option of day.options) assert.ok(option.label.pt && option.label.en && option.label.es);
  }
});

test('Rumo illustration reveals a cumulative layer per day', () => {
  assert.equal(illustration.revealByDay['1'].length, 4);
  assert.equal(illustration.revealByDay['5'].length, illustration.layers.length);
  for (let day = 2; day <= 5; day += 1)
    assert.ok(illustration.revealByDay[String(day)].length > illustration.revealByDay[String(day - 1)].length);
});

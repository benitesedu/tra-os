import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateGuess } from '../packages/word-engine/index.mjs';

test('word feedback marks correct and present letters', () => {
  assert.deepEqual(evaluateGuess('BENGO', 'BENTO'), ['correct', 'correct', 'correct', 'absent', 'correct']);
  assert.deepEqual(evaluateGuess('NOGUE', 'BENTO'), ['present', 'present', 'absent', 'absent', 'present']);
});

test('word feedback handles repeated letters', () => {
  assert.deepEqual(evaluateGuess('LLAMA', 'ALADO'), ['absent', 'correct', 'correct', 'absent', 'present']);
});

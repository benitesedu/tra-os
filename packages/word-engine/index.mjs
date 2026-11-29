import { normalize } from '../game-engine/index.mjs';

export function evaluateGuess(guess, answer) {
  const normalizedGuess = normalize(guess);
  const normalizedAnswer = normalize(answer);
  const result = Array.from({ length: normalizedGuess.length }, () => 'absent');
  const remaining = {};
  for (let index = 0; index < normalizedAnswer.length; index += 1) {
    if (normalizedGuess[index] === normalizedAnswer[index]) result[index] = 'correct';
    else remaining[normalizedAnswer[index]] = (remaining[normalizedAnswer[index]] || 0) + 1;
  }
  for (let index = 0; index < normalizedGuess.length; index += 1) {
    if (result[index] === 'correct') continue;
    if (remaining[normalizedGuess[index]]) {
      result[index] = 'present';
      remaining[normalizedGuess[index]] -= 1;
    }
  }
  return result;
}

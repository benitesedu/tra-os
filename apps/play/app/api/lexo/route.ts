import { NextResponse } from 'next/server';
import { brazilDay } from '../../../../../packages/game-engine/calendar';
import { normalize } from '../../../../../packages/game-engine/index.mjs';
import { evaluateGuess } from '../../../../../packages/word-engine/index.mjs';
import { isVocabularyWord, lexoEntryForDay } from '../../../../../packages/word-engine/vocabulary';

const MAX_ATTEMPTS = 6;

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const locale = ['pt', 'en', 'es'].includes(body.locale) ? body.locale : 'pt';
  const day = brazilDay();
  const selected = lexoEntryForDay(day, locale);
  const answer = selected.word;
  const action = body.action === 'guess' ? 'guess' : 'start';
  if (action === 'start') return NextResponse.json({ day, locale, wordLength: normalize(answer).length, maxAttempts: MAX_ATTEMPTS, statuses: [], attempts: 0, won: false, failed: false });

  const guess = typeof body.guess === 'string' ? body.guess.trim() : '';
  if (normalize(guess).length !== normalize(answer).length) return NextResponse.json({ error: `A palavra deve ter ${normalize(answer).length} letras.` }, { status: 400 });
  if (!(await isVocabularyWord(guess, locale))) return NextResponse.json({ error: 'Essa palavra não existe no vocabulário.' }, { status: 400 });
  const statuses = evaluateGuess(guess, answer);
  const attempts = Math.max(0, Number(body.attempts) || 0) + 1;
  const won = statuses.every((status) => status === 'correct');
  const failed = !won && attempts >= MAX_ATTEMPTS;
  const definitionKey = locale === 'pt' ? 'pt-BR' : locale;
  const definition = (selected.entry.definitions as Record<string, string>)[definitionKey];
  return NextResponse.json({ day, locale, statuses, attempts, won, failed, answer: won || failed ? answer : null, definition: won || failed ? definition : null, translations: won || failed ? selected.entry.translations : null });
}

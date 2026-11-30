import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { brazilDay } from '../../../../../packages/game-engine/calendar';
import { normalize, score } from '../../../../../packages/game-engine/index.mjs';
import { evaluateGuess } from '../../../../../packages/word-engine/index.mjs';
import { lexoEntryForDay, vocabularyWordForInput } from '../../../../../packages/word-engine/vocabulary';
import { admin, currentUser, saveGameScore, SESSION_COOKIE } from '../../../lib/auth';

const MAX_ATTEMPTS = 6;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const locale = ['pt', 'en', 'es'].includes(body.locale) ? body.locale : 'pt';
    const day = brazilDay();
    const selected = lexoEntryForDay(day, locale);
    const answer = selected.word;
    const action = body.action === 'guess' ? 'guess' : 'start';
    if (action === 'start') {
      let completed = null;
      try {
        const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
        if (user) {
          const { data } = await admin().from('game_scores').select('points,won,errors').eq('user_id', user.id).eq('game_key', 'lexo').eq('challenge_date', day).eq('language_code', locale).maybeSingle();
          completed = data;
        }
      } catch {
        completed = null;
      }
      const finished = Boolean(completed);
      const definitionKey = locale === 'pt' ? 'pt-BR' : locale;
      return NextResponse.json({ day, locale, wordLength: normalize(answer).length, maxAttempts: MAX_ATTEMPTS, attempts: completed?.errors ? completed.errors + 1 : 0, errors: completed?.errors || 0, points: completed?.points ?? 100, statuses: [], won: completed?.won || false, failed: completed ? !completed.won : false, completed: finished, answer: finished ? answer : null, definition: finished ? (selected.entry.definitions as Record<string, string>)[definitionKey] : null, translations: finished ? selected.entry.translations : null });
    }

    const guess = typeof body.guess === 'string' ? body.guess.trim() : '';
    if (normalize(guess).length !== normalize(answer).length) return NextResponse.json({ error: `A palavra deve ter ${normalize(answer).length} letras.` }, { status: 400 });
    const canonicalGuess = await vocabularyWordForInput(guess, locale);
    if (!canonicalGuess) return NextResponse.json({ error: 'Essa palavra não existe no vocabulário.' }, { status: 400 });
    const statuses = evaluateGuess(canonicalGuess, answer);
    const attempts = Math.max(0, Number(body.attempts) || 0) + 1;
    const won = statuses.every((status) => status === 'correct');
    const failed = !won && attempts >= MAX_ATTEMPTS;
    const errors = Math.min(MAX_ATTEMPTS, won ? Math.max(0, attempts - 1) : attempts);
    const points = score(0, errors, true);
    const definitionKey = locale === 'pt' ? 'pt-BR' : locale;
    const definition = (selected.entry.definitions as Record<string, string>)[definitionKey];
    if (won || failed) {
      try {
        const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
        if (user) await saveGameScore(user, { gameKey: 'lexo', challengeDate: day, languageCode: locale, points, won, hints: 0, errors });
      } catch (error) {
        console.error('Lexo score persistence failed', error);
      }
    }
    return NextResponse.json({ day, locale, guess: canonicalGuess, statuses, attempts, errors, points, won, failed, answer: won || failed ? answer : null, definition: won || failed ? definition : null, translations: won || failed ? selected.entry.translations : null });
  } catch (error) {
    console.error('Lexo request failed', error);
    return NextResponse.json({ error: 'Não foi possível carregar o Lexo agora.' }, { status: 500 });
  }
}

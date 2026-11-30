import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { brazilDay } from '../../../../../packages/game-engine/calendar';
import { normalize, score } from '../../../../../packages/game-engine/index.mjs';
import { evaluateGuess } from '../../../../../packages/word-engine/index.mjs';
import { elosEntriesForDay, vocabularyWordForInput } from '../../../../../packages/word-engine/vocabulary';
import { admin, currentUser, saveGameScore, SESSION_COOKIE } from '../../../lib/auth';

const MAX_ATTEMPTS = 7;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const locale = ['pt', 'en', 'es'].includes(body.locale) ? body.locale : 'pt';
    const day = brazilDay();
    const pair = elosEntriesForDay(day, locale);
    const answers = pair.map((item) => item.word);
    const action = body.action === 'guess' ? 'guess' : 'start';
    if (action === 'start') {
      let completed = null;
      try {
        const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
        if (user) {
          const { data } = await admin().from('game_scores').select('points,won,errors').eq('user_id', user.id).eq('game_key', 'elos').eq('challenge_date', day).eq('language_code', locale).maybeSingle();
          completed = data;
        }
      } catch {
        completed = null;
      }
      const finished = Boolean(completed);
      const definitionKey = locale === 'pt' ? 'pt-BR' : locale;
      return NextResponse.json({ day, locale, wordLength: normalize(answers[0]).length, maxAttempts: MAX_ATTEMPTS, attempts: completed?.errors ? completed.errors + 1 : 0, errors: completed?.errors || 0, points: completed?.points ?? 100, statuses: [[], []], won: completed?.won || false, failed: completed ? !completed.won : false, completed: finished, details: finished ? pair.map((item) => ({ answer: item.word, definition: item.entry.definitions[definitionKey], translations: item.entry.translations })) : null });
    }

    const guess = typeof body.guess === 'string' ? body.guess.trim() : '';
    if (normalize(guess).length !== normalize(answers[0]).length) return NextResponse.json({ error: `A palavra deve ter ${normalize(answers[0]).length} letras.` }, { status: 400 });
    const canonicalGuess = await vocabularyWordForInput(guess, locale);
    if (!canonicalGuess) return NextResponse.json({ error: 'Essa palavra não existe no vocabulário.' }, { status: 400 });
    const statuses = [evaluateGuess(canonicalGuess, answers[0]), evaluateGuess(canonicalGuess, answers[1])] as [string[], string[]];
    const previouslySolved = Array.isArray(body.solved) && body.solved.length === 2
      ? body.solved.map((value: unknown) => value === true) as [boolean, boolean]
      : [false, false];
    const solved = statuses.map((result, index) => previouslySolved[index] || result.every((status) => status === 'correct')) as [boolean, boolean];
    const attempts = Math.max(0, Number(body.attempts) || 0) + 1;
    const won = solved.every(Boolean);
    const failed = !won && attempts >= MAX_ATTEMPTS;
    const errors = Math.min(MAX_ATTEMPTS, won ? Math.max(0, attempts - 1) : attempts);
    const points = score(0, errors, true);
    const details = (won || failed) ? pair.map((item, index) => ({ answer: answers[index], definition: item.entry.definitions[locale === 'pt' ? 'pt-BR' : locale], translations: item.entry.translations })) : null;
    if (won || failed) {
      try {
        const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
        if (user) await saveGameScore(user, { gameKey: 'elos', challengeDate: day, languageCode: locale, points, won, hints: 0, errors });
      } catch (error) {
        console.error('Elos score persistence failed', error);
      }
    }
    return NextResponse.json({ day, locale, guess: canonicalGuess, statuses, solved, attempts, errors, points, won, failed, details });
  } catch (error) {
    console.error('[api/elos]', error);
    return NextResponse.json({ error: 'Não foi possível carregar o desafio do Elos.' }, { status: 503 });
  }
}

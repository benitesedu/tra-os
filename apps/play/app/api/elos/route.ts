import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { brazilDay } from '../../../../../packages/game-engine/calendar';
import { normalize, score } from '../../../../../packages/game-engine/index.mjs';
import { evaluateGuess } from '../../../../../packages/word-engine/index.mjs';
import { elosEntriesForDay, isVocabularyWord } from '../../../../../packages/word-engine/vocabulary';
import { currentUser, saveGameScore, SESSION_COOKIE } from '../../../lib/auth';

const MAX_ATTEMPTS = 6;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const locale = ['pt', 'en', 'es'].includes(body.locale) ? body.locale : 'pt';
    const day = brazilDay();
    const pair = elosEntriesForDay(day, locale);
    const answers = pair.map((item) => item.word);
    const action = body.action === 'guess' ? 'guess' : 'start';
    if (action === 'start') return NextResponse.json({ day, locale, wordLength: normalize(answers[0]).length, maxAttempts: MAX_ATTEMPTS, attempts: 0, statuses: [[], []], won: false, failed: false });

    const guess = typeof body.guess === 'string' ? body.guess.trim() : '';
    if (normalize(guess).length !== normalize(answers[0]).length) return NextResponse.json({ error: `A palavra deve ter ${normalize(answers[0]).length} letras.` }, { status: 400 });
    if (!(await isVocabularyWord(guess, locale))) return NextResponse.json({ error: 'Essa palavra não existe no vocabulário.' }, { status: 400 });
    const statuses = [evaluateGuess(guess, answers[0]), evaluateGuess(guess, answers[1])] as [string[], string[]];
    const attempts = Math.max(0, Number(body.attempts) || 0) + 1;
    const won = statuses.every((result) => result.every((status) => status === 'correct'));
    const failed = !won && attempts >= MAX_ATTEMPTS;
    const errors = Math.min(5, Math.max(0, attempts - 1));
    const points = score(0, errors, won);
    const details = (won || failed) ? pair.map((item, index) => ({ answer: answers[index], definition: item.entry.definitions[locale === 'pt' ? 'pt-BR' : locale], translations: item.entry.translations })) : null;
    if (won || failed) {
      try {
        const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
        if (user) await saveGameScore(user, { gameKey: 'elos', challengeDate: day, languageCode: locale, points, won, hints: 0, errors });
      } catch (error) {
        console.error('Elos score persistence failed', error);
      }
    }
    return NextResponse.json({ day, locale, statuses, attempts, errors, points, won, failed, details });
  } catch (error) {
    console.error('[api/elos]', error);
    return NextResponse.json({ error: 'Não foi possível carregar o desafio do Elos.' }, { status: 503 });
  }
}

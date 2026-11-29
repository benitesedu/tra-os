import { library } from '../../../../../packages/database/content';
import { dailyIndex, normalize, score } from '../../../../../packages/game-engine/index.mjs';
import { brazilDay } from '../../../../../packages/game-engine/calendar';
import { gameRegistry } from '../../../../../packages/platform';
import { cookies } from 'next/headers';
import { admin, clearGameProgress, currentUser, getGameProgress, saveGameProgress, saveGameScore, SESSION_COOKIE } from '../../../lib/auth';

type Feedback = 'correct' | 'present' | 'absent';

function evaluate(guess: string, answer: string): Feedback[] {
  const feedback: Feedback[] = Array.from({ length: guess.length }, () => 'absent');
  const remaining: Record<string, number> = {};
  for (let i = 0; i < answer.length; i++) if (i >= guess.length || guess[i] !== answer[i]) remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
  for (let i = 0; i < guess.length; i++) if (i < answer.length && guess[i] === answer[i]) feedback[i] = 'correct';
  for (let i = 0; i < guess.length; i++) if (feedback[i] === 'absent' && remaining[guess[i]]) { feedback[i] = 'present'; remaining[guess[i]]--; }
  return feedback;
}

async function availableLibrary() {
  try {
    const { data, error } = await admin().from('content_availability').select('concept_id').eq('game_key', 'tracos').eq('enabled', false);
    if (error) return library;
    const disabled = new Set((data || []).map((item) => item.concept_id));
    return library.filter((item) => !disabled.has(item.id));
  } catch { return library; }
}

async function gameIsEnabled() {
  const game = gameRegistry.find((item) => item.id === 'tracos');
  try {
    const { data, error } = await admin().from('game_availability').select('enabled').eq('game_key', 'tracos').maybeSingle();
    return error ? game?.enabled ?? true : data?.enabled ?? game?.enabled ?? true;
  } catch { return game?.enabled ?? true; }
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!(await gameIsEnabled())) return Response.json({ error: 'Este jogo está temporariamente indisponível.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const locale = ['pt', 'en', 'es'].includes(body.locale) ? body.locale : 'pt';
  const day = brazilDay();
  const catalog = await availableLibrary();
  if (catalog.length === 0) return Response.json({ error: 'Nenhum desenho está disponível no momento.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const concept = catalog[dailyIndex(day, locale, catalog.length)];
  const answer = normalize(concept.translations[locale]);
  const guess = typeof body.guess === 'string' ? normalize(body.guess) : '';
  const action = ['start', 'hint', 'guess'].includes(body.action) ? body.action : 'start';
  let level = Math.max(1, Math.min(5, Number(body.level) || 1));
  let errors = Math.max(0, Math.min(5, Number(body.errors) || 0));
  let user = null;
  try {
    user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
    if (user) {
      const saved = await getGameProgress(user.id, day, locale);
      level = saved?.level || 1;
      errors = saved?.errors || 0;
      if (action === 'hint') { level = Math.min(5, level + 1); await saveGameProgress(user.id, day, locale, level, errors); }
    }
  } catch { user = null; }
  const won = action === 'guess' && guess.length > 0 && guess === answer;
  const nextErrors = Math.min(5, errors + (action === 'guess' && guess.length > 0 && !won ? 1 : 0));
  const failed = action === 'guess' && !won && guess.length > 0 && nextErrors >= 5;
  const points = score(level - 1, nextErrors, won);
  if (user && action === 'guess') {
    try {
      if (won || failed) { await saveGameScore(user, { gameKey: 'tracos', challengeDate: day, languageCode: locale, points, won, hints: level - 1, errors: nextErrors }); await clearGameProgress(user.id, day, locale); }
      else await saveGameProgress(user.id, day, locale, level, nextErrors);
    } catch { /* Keep the game response available if persistence is temporarily unavailable. */ }
  }
  return Response.json({ day, locale, wordLength: answer.length, feedback: guess ? evaluate(guess, answer) : [], drawing: { ...concept.drawing, layers: won ? concept.drawing.layers : concept.drawing.layers.slice(0, level) }, won, failed, errors: nextErrors, points, answer: won || failed ? concept.translations[locale] : null }, { headers: { 'Cache-Control': 'no-store' } });
}

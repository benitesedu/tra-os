import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { gameRegistry } from '../../../../../packages/platform';
import { admin, currentUser, SESSION_COOKIE } from '../../../lib/auth';

const eventPattern = /^[a-z0-9][a-z0-9_.-]{0,95}$/;

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const game = gameRegistry.find((item) => item.id === body.gameId);
  const eventName = typeof body.eventName === 'string' ? body.eventName : '';
  if (!game || !eventPattern.test(eventName)) return NextResponse.json({ error: 'Evento inválido.' }, { status: 400 });

  const cookieStore = await cookies();
  const anonymousId = cookieStore.get('kurio_anonymous_id')?.value || randomUUID();
  const sessionId = cookieStore.get('kurio_analytics_session')?.value || randomUUID();
  const user = await currentUser(cookieStore.get(SESSION_COOKIE)?.value).catch(() => null);
  const client = admin();
  const { error: sessionError } = await client.from('analytics_sessions').upsert({ id: sessionId, user_id: user?.id || null, anonymous_id: user ? null : anonymousId, last_seen_at: new Date().toISOString(), entry_path: new URL(request.url).pathname, app_version: 'kurio-foundation-v1' }, { onConflict: 'id' });
  if (sessionError) return NextResponse.json({ ok: false }, { status: 503 });
  const { error } = await client.from('analytics_events').insert({ user_id: user?.id || null, anonymous_id: user ? null : anonymousId, session_id: sessionId, game_key: game.id, game_version: 'foundation-v1', event_name: eventName, screen_key: typeof body.screen === 'string' ? body.screen.slice(0, 96) : null, challenge_key: typeof body.challengeId === 'string' ? body.challengeId.slice(0, 96) : null, locale: typeof body.language === 'string' ? body.language.slice(0, 12) : null, request_id: randomUUID(), event_data: body.eventData && typeof body.eventData === 'object' ? body.eventData : {} });
  if (error) return NextResponse.json({ ok: false }, { status: 503 });
  const response = NextResponse.json({ ok: true });
  if (!cookieStore.get('kurio_anonymous_id')) response.cookies.set('kurio_anonymous_id', anonymousId, { httpOnly: true, sameSite: 'lax', maxAge: 31536000, path: '/' });
  if (!cookieStore.get('kurio_analytics_session')) response.cookies.set('kurio_analytics_session', sessionId, { httpOnly: true, sameSite: 'lax', maxAge: 86400, path: '/' });
  return response;
}

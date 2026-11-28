import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { admin, currentUser, SESSION_COOKIE } from '../../../lib/auth';

const scopes = ['overall', 'international', 'national', 'language', 'game'] as const;
type Scope = typeof scopes[number];

export async function GET(request: Request) {
  try {
    const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
    if (!user) return NextResponse.json({ error: 'Login required.' }, { status: 401 });
    const url = new URL(request.url);
    const scope = (scopes.includes(url.searchParams.get('scope') as Scope) ? url.searchParams.get('scope') : 'overall') as Scope;
    const language = url.searchParams.get('language') || 'pt';
    const table = scope === 'national' ? 'national_score_totals' : scope === 'language' ? 'language_score_totals' : scope === 'game' ? 'game_score_totals' : scope === 'international' ? 'international_score_totals' : 'profile_score_totals';
    const columns = scope === 'overall' ? 'user_id,total_points' : 'user_id,total_points,games_played';
    let query = admin().from(table).select(columns).order('total_points', { ascending: false }).limit(1000);
    if (scope === 'national') query = query.eq('country_code', user.country);
    if (scope === 'language') query = query.eq('language_code', language);
    if (scope === 'game') query = query.eq('game_key', 'tracos');
    const { data, error } = await query;
    if (error) throw error;
    const entries = (data || []) as unknown as { user_id: string; total_points: number; games_played?: number }[];
    const ids = entries.map((entry) => entry.user_id);
    const { data: profiles } = await admin().from('profiles').select('id,nickname').in('id', ids);
    const names = new Map((profiles || []).map((profile) => [profile.id, profile.nickname]));
    return NextResponse.json({ scope, entries: entries.map((entry, index) => ({ rank: index + 1, nickname: names.get(entry.user_id) || 'Jogador', points: entry.total_points, games: entry.games_played || 0 })) });
  } catch {
    return NextResponse.json({ error: 'Ranking unavailable.' }, { status: 503 });
  }
}

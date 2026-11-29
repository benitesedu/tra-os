import { NextResponse } from 'next/server';
import { admin, requireAdmin } from '../../../../lib/admin';

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const client = admin();
    const params = new URL(request.url).searchParams;
    const game = params.get('game');
    const language = params.get('language');
    const from = params.get('from');
    const to = params.get('to');
    const applyFilters = (query: any) => { if (game) query = query.eq('game_key', game); if (language) query = query.eq('locale', language); if (from) query = query.gte('occurred_at', from); if (to) query = query.lte('occurred_at', `${to}T23:59:59.999Z`); return query; };
    const [{ count: sessionCount, error: sessionError }, { count: eventCount, error: countError }, { data: events, error: eventError }] = await Promise.all([
      client.from('analytics_sessions').select('id', { count: 'exact', head: true }),
      applyFilters(client.from('analytics_events').select('id', { count: 'exact', head: true })),
      applyFilters(client.from('analytics_events').select('event_name,game_key,screen_key,occurred_at,locale').order('occurred_at', { ascending: false }).limit(5000)),
    ]);
    if (sessionError || countError || eventError) throw new Error(sessionError?.message || countError?.message || eventError?.message);
    const eventRows = (events || []) as { event_name: string; game_key: string; screen_key: string | null; occurred_at: string; locale: string | null }[];
    const by = (key: 'event_name' | 'game_key' | 'screen_key') => Object.entries(eventRows.reduce((result, event) => { const value = event[key] || '(sem tela)'; result[value] = (result[value] || 0) + 1; return result; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, count]) => ({ label, count }));
    return NextResponse.json({ sessions: sessionCount || 0, events: eventCount || 0, eventTypes: by('event_name'), games: by('game_key'), screens: by('screen_key'), latest: eventRows.slice(0, 8) }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 503;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Telemetria indisponível. Verifique Supabase e a migration 0004.' }, { status });
  }
}

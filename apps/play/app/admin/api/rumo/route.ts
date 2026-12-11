import { NextResponse } from 'next/server';
import { admin, requireAdmin } from '../../../../lib/admin';

type Row = { date: string; day: number; started: number; attempts: number; successes: number; failures: number; averageAttempts: number; averagePoints: number };

export async function GET() {
  try {
    await requireAdmin();
    const client = admin();
    const [{ data: weeks, error: weeksError }, { data: attempts, error: attemptsError }, { data: scores, error: scoresError }] = await Promise.all([
      client.from('rumo_weeks').select('id,season_key,week_number,start_date,final_date,close_date,status').order('week_number'),
      client.from('rumo_attempts').select('challenge_date,day_number,user_id,attempt_number,is_correct').order('challenge_date'),
      client.from('game_scores').select('challenge_date,points,won,errors').eq('game_key', 'rumo').order('challenge_date'),
    ]);
    if (weeksError || attemptsError || scoresError) throw new Error(weeksError?.message || attemptsError?.message || scoresError?.message);

    const grouped = new Map<string, { dates: Set<string>; users: Set<string>; attempts: number; successes: number; failures: number; points: number; scoreCount: number }>();
    for (const item of attempts || []) {
      const key = `${item.challenge_date}:${item.day_number}`;
      const group = grouped.get(key) || { dates: new Set(), users: new Set(), attempts: 0, successes: 0, failures: 0, points: 0, scoreCount: 0 };
      group.dates.add(item.challenge_date);
      group.users.add(item.user_id);
      group.attempts += 1;
      grouped.set(key, group);
    }
    for (const item of scores || []) {
      const group = Array.from(grouped.entries()).find(([entryKey]) => entryKey.startsWith(`${item.challenge_date}:`))?.[1];
      if (!group) continue;
      if (item.won) group.successes += 1;
      else group.failures += 1;
      group.points += item.points || 0;
      group.scoreCount += 1;
    }
    const daily: Row[] = Array.from(grouped.entries()).map(([key, value]) => {
      const [date, day] = key.split(':');
      return { date, day: Number(day), started: value.users.size, attempts: value.attempts, successes: value.successes, failures: value.failures, averageAttempts: value.users.size ? Math.round((value.attempts / value.users.size) * 10) / 10 : 0, averagePoints: value.scoreCount ? Math.round(value.points / value.scoreCount) : 0 };
    }).sort((a, b) => a.date.localeCompare(b.date));
    return NextResponse.json({ weeks: weeks || [], daily }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === 'Unauthorized';
    return NextResponse.json({ error: unauthorized ? 'Não autorizado.' : 'Métricas do Rumo indisponíveis. Aplique a migration 0007.' }, { status: unauthorized ? 401 : 503 });
  }
}

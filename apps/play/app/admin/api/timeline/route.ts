import { NextResponse } from 'next/server';
import { dailyIndex } from '../../../../../../packages/game-engine/index.mjs';
import { addDays, brazilDay } from '../../../../../../packages/game-engine/calendar';
import { library } from '../../../../../../packages/database/content';
import { lexoEntryForDay } from '../../../../../../packages/word-engine/vocabulary';
import { requireAdmin } from '../../../../lib/admin';

export async function GET() {
  try {
    await requireAdmin();
    const client = (await import('../../../../lib/auth')).admin();
    const { data, error } = await client.from('content_availability').select('concept_id,enabled').eq('game_key', 'tracos');
    if (error) throw error;

    const disabled = new Set((data || []).filter((item) => item.enabled === false).map((item) => item.concept_id));
    const active = library.filter((item) => !disabled.has(item.id));
    const start = brazilDay();
    const days = Array.from({ length: 365 }, (_, offset) => {
      const date = addDays(start, offset);
      const item = active.length > 0 ? active[dailyIndex(date, 'pt', active.length)] : null;
      const lexo = lexoEntryForDay(date, 'pt');
      return { date, item: item ? { id: item.id, category: item.category, translations: item.translations } : null, lexo: { id: lexo.entry.id, word: lexo.word, translations: lexo.entry.translations } };
    });

    return NextResponse.json({ timeZone: 'America/Sao_Paulo', start, total: library.length, active: active.length, vocabularyTotal: 365, days }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('[admin/timeline]', error);
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 503;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Timeline indisponível. Verifique a migration 0005_content_availability.sql.' }, { status });
  }
}

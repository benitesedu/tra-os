import { NextResponse } from 'next/server';
import { library } from '../../../../../../packages/database/content';
import { requireAdmin } from '../../../../lib/admin';

export async function GET() {
  try {
    await requireAdmin();
    const client = (await import('../../../../lib/auth')).admin();
    const { data } = await client.from('content_availability').select('concept_id,enabled').eq('game_key', 'tracos');
    const availability = new Map((data || []).map((item) => [item.concept_id, item.enabled]));
    return NextResponse.json(library.map(({ id, category, translations, drawing }) => ({ id, category, translations, drawing, enabled: availability.get(id) ?? true })), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Catálogo indisponível.' }, { status });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const id = typeof body.id === 'string' ? body.id : '';
    const enabled = body.enabled === true;
    if (!library.some((item) => item.id === id)) return NextResponse.json({ error: 'Desenho inválido.' }, { status: 400 });
    const client = (await import('../../../../lib/auth')).admin();
    const { error } = await client.from('content_availability').upsert({ game_key: 'tracos', concept_id: id, enabled, updated_at: new Date().toISOString() }, { onConflict: 'game_key,concept_id' });
    if (error) throw error;
    return NextResponse.json({ id, enabled });
  } catch (error) {
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 503;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Não foi possível salvar a disponibilidade.' }, { status });
  }
}

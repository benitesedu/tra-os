import { NextResponse } from 'next/server';
import { library } from '../../../../../../packages/database/content';
import { requireAdmin } from '../../../../lib/admin';

export async function GET() {
  try {
    await requireAdmin();
    const client = (await import('../../../../lib/auth')).admin();
    const { data, error } = await client.from('content_availability').select('concept_id,enabled').eq('game_key', 'tracos');
    if (error) throw error;
    const availability = new Map((data || []).map((item) => [item.concept_id, item.enabled]));
    return NextResponse.json(library.map(({ id, category, translations, drawing }) => ({ id, category, translations, drawing, enabled: availability.get(id) ?? true })), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('[admin/catalog]', error);
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Catálogo indisponível. Verifique a migration 0005_content_availability.sql.' }, { status });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const id = typeof body.id === 'string' ? body.id : '';
    if (!library.some((item) => item.id === id) || typeof body.enabled !== 'boolean') return NextResponse.json({ error: 'Desenho ou disponibilidade inválidos.' }, { status: 400 });
    const enabled = body.enabled;
    const client = (await import('../../../../lib/auth')).admin();
    const { error } = await client.from('content_availability').upsert({ game_key: 'tracos', concept_id: id, enabled, updated_at: new Date().toISOString() }, { onConflict: 'game_key,concept_id' });
    if (error) throw error;
    return NextResponse.json({ id, enabled });
  } catch (error) {
    console.error('[admin/catalog PATCH]', error);
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 503;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Não foi possível salvar. Verifique a migration 0005_content_availability.sql.' }, { status });
  }
}

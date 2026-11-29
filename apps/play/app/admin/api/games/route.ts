import { NextResponse } from 'next/server';
import { gameRegistry } from '../../../../../../packages/platform';
import { admin } from '../../../../lib/auth';
import { requireAdmin } from '../../../../lib/admin';

async function listGames() {
  const { data, error } = await admin().from('game_availability').select('game_key,enabled,updated_at');
  if (error) return gameRegistry.map((game) => ({ ...game, updatedAt: null }));
  const availability = new Map((data || []).map((item) => [item.game_key, item]));
  return gameRegistry.map((game) => ({ ...game, enabled: availability.get(game.id)?.enabled ?? game.enabled, updatedAt: availability.get(game.id)?.updated_at ?? null }));
}

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json(await listGames(), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 503;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Jogos indisponíveis. Aplique a migration 0006.' }, { status });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const game = gameRegistry.find((item) => item.id === body.gameId);
    if (!game || typeof body.enabled !== 'boolean') return NextResponse.json({ error: 'Jogo inválido.' }, { status: 400 });
    const { error } = await admin().from('game_availability').upsert({ game_key: game.id, enabled: body.enabled, updated_at: new Date().toISOString() }, { onConflict: 'game_key' });
    if (error) throw error;
    return NextResponse.json({ gameId: game.id, enabled: body.enabled });
  } catch (error) {
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 503;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Não foi possível salvar a disponibilidade do jogo.' }, { status });
  }
}

import { NextResponse } from 'next/server';
import { gameRegistry } from '../../../../../packages/platform';
import { admin } from '../../../lib/auth';

export async function GET() {
  const availability = new Map<string, boolean>();
  try {
    const { data } = await admin().from('game_availability').select('game_key,enabled');
    for (const item of data || []) availability.set(item.game_key, item.enabled);
  } catch {
    // The registry remains usable before the proposed migration is applied.
  }
  return NextResponse.json(gameRegistry.map((game) => ({ ...game, enabled: availability.get(game.id) ?? game.enabled })), { headers: { 'Cache-Control': 'no-store' } });
}

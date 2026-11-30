import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { library } from '../../../../../packages/database/content';
import { dailyIndex } from '../../../../../packages/game-engine/index.mjs';
import { admin, currentUser, SESSION_COOKIE } from '../../../lib/auth';

async function availableLibrary() {
  try {
    const { data, error } = await admin()
      .from('content_availability')
      .select('concept_id')
      .eq('game_key', 'tracos')
      .eq('enabled', false);
    if (error) return library;
    const disabled = new Set((data || []).map((item) => item.concept_id));
    return library.filter((item) => !disabled.has(item.id));
  } catch {
    return library;
  }
}

export async function GET() {
  try {
    const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
    if (!user) return NextResponse.json({ error: 'Login required.' }, { status: 401 });
    const { data, error } = await admin().from('game_scores').select('game_key,challenge_date,language_code,points,won,hints,errors,completed_at').eq('user_id', user.id).eq('game_key', 'tracos').order('challenge_date', { ascending: false }).order('completed_at', { ascending: false }).limit(1000);
    if (error) throw error;
    const catalog = await availableLibrary();
    const entries = (data || []).map((entry) => ({
      ...entry,
      drawing:
        entry.game_key === 'tracos'
          ? catalog[dailyIndex(entry.challenge_date, entry.language_code, catalog.length)]?.drawing || null
          : null,
    }));
    return NextResponse.json({ entries });
  } catch {
    return NextResponse.json({ error: 'History unavailable.' }, { status: 503 });
  }
}

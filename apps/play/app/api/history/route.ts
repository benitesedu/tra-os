import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { admin, currentUser, SESSION_COOKIE } from '../../../lib/auth';

export async function GET() {
  try {
    const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
    if (!user) return NextResponse.json({ error: 'Login required.' }, { status: 401 });
    const { data, error } = await admin().from('game_scores').select('challenge_date,language_code,points,won,hints,errors,completed_at').eq('user_id', user.id).order('challenge_date', { ascending: false }).order('completed_at', { ascending: false }).limit(1000);
    if (error) throw error;
    return NextResponse.json({ entries: data || [] });
  } catch {
    return NextResponse.json({ error: 'History unavailable.' }, { status: 503 });
  }
}

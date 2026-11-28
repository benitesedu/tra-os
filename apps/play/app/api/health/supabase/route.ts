import { NextResponse } from 'next/server';
import '../../../../lib/auth';

export async function GET() {
  const hasUrl = Boolean(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
  const hasServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!hasUrl || !hasServiceKey) {
    return NextResponse.json({ configured: false, connected: false, message: 'Variáveis do Supabase ausentes no servidor.' });
  }

  try {
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    const response = await fetch(`${url}/rest/v1/profiles?select=id&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' });
    const body = await response.text();
    if (!response.ok) return NextResponse.json({ configured: true, connected: false, message: `Supabase REST respondeu HTTP ${response.status}.`, details: body.slice(0, 500) });
    const tables = ['account_credentials', 'auth_sessions', 'game_scores', 'game_progress'];
    for (const table of tables) {
      const tableResponse = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' });
      if (!tableResponse.ok) return NextResponse.json({ configured: true, connected: false, message: `Tabela ${table} indisponível (HTTP ${tableResponse.status}).`, details: (await tableResponse.text()).slice(0, 500) });
    }
    return NextResponse.json({ configured: true, connected: true, message: 'Supabase conectado e tabelas de conta e pontuação acessíveis.' });
  } catch (error) {
    return NextResponse.json({ configured: true, connected: false, message: error instanceof Error ? error.message : 'Não foi possível conectar ao Supabase.' });
  }
}

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSession, currentUser, hashPassword, normalizeNickname, removeSession, SESSION_COOKIE, sessionCookie, verifyPassword } from '../../../lib/auth';
import { createClient } from '@supabase/supabase-js';

function db() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase server credentials are not configured');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  try {
    const user = await currentUser((await cookies()).get(SESSION_COOKIE)?.value);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ user: null });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = body.action === 'register' ? 'register' : body.action === 'logout' ? 'logout' : 'login';
    const cookieStore = await cookies();
    const existingToken = cookieStore.get(SESSION_COOKIE)?.value;

    if (action === 'logout') {
      await removeSession(existingToken);
      const response = NextResponse.json({ user: null });
      response.cookies.delete(SESSION_COOKIE);
      return response;
    }

    const nickname = normalizeNickname(String(body.nickname || ''));
    const password = String(body.password || '');
    if (!/^[a-z0-9_]{3,20}$/.test(nickname)) return fail('Nickname: 3 a 20 caracteres, apenas letras, numeros e _.');
    if (password.length < 4) return fail('A senha precisa ter pelo menos 4 caracteres.');

    if (action === 'login') {
      const { data: account } = await db().from('account_credentials').select('user_id,password_hash').eq('nickname', nickname).maybeSingle();
      if (!account || !verifyPassword(password, account.password_hash)) return fail('Nickname ou senha invalidos.', 401);
      const token = await createSession(account.user_id);
      const user = await currentUser(token);
      const response = NextResponse.json({ user });
      response.cookies.set(sessionCookie(token));
      return response;
    }

    const fullName = String(body.fullName || '').trim();
    const country = String(body.country || '').trim().toUpperCase();
    if (fullName.length < 3 || fullName.split(/\s+/).length < 2) return fail('Informe nome e sobrenome.');
    if (!/^[A-Z]{2}$/.test(country)) return fail('Informe o pais com duas letras.');

    const client = db();
    const { data: profile, error: profileError } = await client.from('profiles').insert({ nickname, full_name: fullName, country_code: country }).select('id').single();
    if (profileError) return fail(profileError.code === '23505' ? 'Esse nickname ja esta em uso.' : process.env.NODE_ENV === 'development' ? `Falha ao criar perfil: ${profileError.message}` : 'Nao foi possivel criar o perfil.');
    const { error: credentialError } = await client.from('account_credentials').insert({ user_id: profile.id, nickname, password_hash: hashPassword(password) });
    if (credentialError) {
      await client.from('profiles').delete().eq('id', profile.id);
      return fail(process.env.NODE_ENV === 'development' && credentialError ? `Falha ao salvar credenciais: ${credentialError.message}` : 'Nao foi possivel concluir o cadastro.');
    }
    const token = await createSession(profile.id);
    const user = await currentUser(token);
    const response = NextResponse.json({ user }, { status: 201 });
    response.cookies.set(sessionCookie(token));
    return response;
  } catch (error) {
    console.error('auth route error', error);
    const message = process.env.NODE_ENV === 'development' && error instanceof Error ? error.message : 'Servico de conta indisponivel. Configure o Supabase e tente novamente.';
    return fail(message, 503);
  }
}

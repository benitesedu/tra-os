import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, isAdminToken } from '../../../../lib/admin';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  if (!isAdminToken(typeof body.token === 'string' ? body.token : null)) return NextResponse.json({ error: 'Token administrativo inválido.' }, { status: 401 });
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(ADMIN_COOKIE, body.token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 8, path: '/' });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 0, path: '/' });
  return response;
}

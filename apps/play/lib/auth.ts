import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const SESSION_COOKIE = 'tracos_session';
const SESSION_DAYS = 30;

function loadLocalEnv() {
  const files = [resolve(process.cwd(), '.env.local'), resolve(process.cwd(), '.env'), resolve(process.cwd(), 'apps/play/.env.local'), resolve(process.cwd(), 'apps/play/.env'), resolve(process.cwd(), '../../.env')];
  for (const file of files) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match || match[1].startsWith('#')) continue;
      process.env[match[1]] ??= match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

loadLocalEnv();

export type AuthUser = {
  id: string;
  nickname: string;
  fullName: string;
  country: string;
};

export function admin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase server credentials are not configured');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export function normalizeNickname(value: string) {
  return value.trim().toLowerCase();
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const target = Buffer.from(expected, 'hex');
  return target.length === actual.length && timingSafeEqual(actual, target);
}

function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function sessionCookie(token: string) {
  return { name: SESSION_COOKIE, value: token, httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_DAYS * 24 * 60 * 60 };
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const { error } = await admin().from('auth_sessions').insert({ user_id: userId, token_hash: tokenHash(token), expires_at: new Date(Date.now() + SESSION_DAYS * 86400000).toISOString() });
  if (error) throw error;
  return token;
}

export async function currentUser(token: string | undefined): Promise<AuthUser | null> {
  if (!token) return null;
  const { data, error } = await admin().from('auth_sessions').select('user_id, expires_at, profiles!inner(id,nickname,full_name,country_code)').eq('token_hash', tokenHash(token)).gt('expires_at', new Date().toISOString()).maybeSingle();
  if (error || !data) return null;
  const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
  if (!profile) return null;
  return { id: profile.id, nickname: profile.nickname, fullName: profile.full_name, country: profile.country_code };
}

export async function removeSession(token: string | undefined) {
  if (token) await admin().from('auth_sessions').delete().eq('token_hash', tokenHash(token));
}

export async function saveGameScore(user: AuthUser, result: { gameKey?: string; challengeDate: string; languageCode: string; points: number; won: boolean; hints: number; errors: number }) {
  const { error } = await admin().from('game_scores').upsert({ user_id: user.id, game_key: result.gameKey || 'tracos', challenge_date: result.challengeDate, language_code: result.languageCode, country_code: user.country, points: result.points, won: result.won, hints: result.hints, errors: result.errors }, { onConflict: 'user_id,game_key,challenge_date,language_code' });
  if (error) throw error;
}

export async function getGameProgress(userId: string, challengeDate: string, languageCode: string) {
  const { data } = await admin().from('game_progress').select('level,errors').eq('user_id', userId).eq('game_key', 'tracos').eq('challenge_date', challengeDate).eq('language_code', languageCode).maybeSingle();
  return data;
}

export async function saveGameProgress(userId: string, challengeDate: string, languageCode: string, level: number, errors: number) {
  const { error } = await admin().from('game_progress').upsert({ user_id: userId, game_key: 'tracos', challenge_date: challengeDate, language_code: languageCode, level, errors, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function clearGameProgress(userId: string, challengeDate: string, languageCode: string) {
  const { error } = await admin().from('game_progress').delete().eq('user_id', userId).eq('game_key', 'tracos').eq('challenge_date', challengeDate).eq('language_code', languageCode);
  if (error) throw error;
}

export { SESSION_COOKIE };

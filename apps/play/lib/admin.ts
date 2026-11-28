import { createHash, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE = 'tracos_studio_admin';

function loadLocalEnv() {
  for (const file of [resolve(process.cwd(), '.env.local'), resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')]) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
      if (match) process.env[match[1]] ??= match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

loadLocalEnv();

function configuredToken() {
  return process.env.STUDIO_ADMIN_TOKEN?.trim() || '';
}

export function isAdminToken(value: string | null | undefined) {
  const expected = configuredToken();
  if (!expected || !value) return false;
  const actualHash = createHash('sha256').update(value).digest();
  const expectedHash = createHash('sha256').update(expected).digest();
  return timingSafeEqual(actualHash, expectedHash);
}

export async function requireAdmin() {
  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!isAdminToken(value)) throw new Error('Unauthorized');
}

export function admin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase server credentials are not configured');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

import { NextResponse } from 'next/server';
import { library } from '../../../../../../packages/database/content';
import { requireAdmin } from '../../../../lib/admin';

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json(library.map(({ id, category, translations, drawing }) => ({ id, category, translations, drawing })), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const status = error instanceof Error && error.message === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? 'Não autorizado.' : 'Catálogo indisponível.' }, { status });
  }
}

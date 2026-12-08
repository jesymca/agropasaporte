import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import { configuracionSistema } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
  getDemoDatasetSummary,
  purgeDemoDataset,
  seedDemoDataset,
} from '@/db/demo-seed';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const [config, summary] = await Promise.all([
    db.query.configuracionSistema.findFirst({ where: eq(configuracionSistema.id, 'global') }),
    getDemoDatasetSummary(),
  ]);

  return NextResponse.json({
    modoProduccion: Boolean(config?.modoProduccion),
    ...summary,
  });
}

export async function POST(request: Request) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const body = await request.json();

  if (body?.action === 'enable_production') {
    const result = await purgeDemoDataset({ clearBitacora: Boolean(body.clearBitacora) });
    const summary = await getDemoDatasetSummary();
    return NextResponse.json({
      ok: true,
      modoProduccion: true,
      ...result,
      ...summary,
    });
  }

  if (body?.action === 'restore_demo') {
    await db
      .update(configuracionSistema)
      .set({ modoProduccion: false, updatedAt: new Date() })
      .where(eq(configuracionSistema.id, 'global'));
    await seedDemoDataset({ upgradeExistingLogos: true });
    const summary = await getDemoDatasetSummary();
    return NextResponse.json({
      ok: true,
      modoProduccion: false,
      ...summary,
    });
  }

  return NextResponse.json({ error: 'Acción inválida.' }, { status: 400 });
}

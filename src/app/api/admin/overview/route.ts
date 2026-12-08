import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { db } from '@/db';
import { ensureDatabaseReady } from '@/db/bootstrap';
import {
  users,
  empresas,
  lotes,
  loteOrigenes,
  configuracionSistema,
  planesMonetizacion,
  emisionesPasaporte,
  bitacoraVisitas,
} from '@/db/schema';
import { asc, desc, eq } from 'drizzle-orm';

export async function GET() {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();

  const [allUsers, allEmpresas, allLotes, allOrigenes, config, allPlanes, allEmisiones, recentVisits] =
    await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(empresas).orderBy(desc(empresas.createdAt)),
      db.select().from(lotes).orderBy(desc(lotes.createdAt)),
      db.select().from(loteOrigenes).orderBy(asc(loteOrigenes.orden)),
      db.query.configuracionSistema.findFirst({ where: eq(configuracionSistema.id, 'global') }),
      db.select().from(planesMonetizacion).orderBy(desc(planesMonetizacion.createdAt)),
      db.select().from(emisionesPasaporte).orderBy(desc(emisionesPasaporte.createdAt)),
      db.select().from(bitacoraVisitas).orderBy(desc(bitacoraVisitas.createdAt)).limit(500),
    ]);

  const ingresosPagadosUsd = allEmisiones
    .filter((e) => e.estadoPago === 'PAGADO')
    .reduce((acc, e) => acc + (e.montoUsd || 0), 0);

  return NextResponse.json({
    users: allUsers,
    empresas: allEmpresas,
    lotes: allLotes,
    loteOrigenes: allOrigenes,
    config,
    planes: allPlanes,
    emisiones: allEmisiones,
    kpis: {
      totalUsers: allUsers.length,
      totalEmpresas: allEmpresas.length,
      totalLotes: allLotes.length,
      lotesNorven: allLotes.filter((l) => l.certificadoNorven).length,
      ingresosPagadosUsd,
      totalVisitas: recentVisits.length,
      ipsUnicas: new Set(recentVisits.map((v) => v.ipAddress)).size,
    },
  });
}

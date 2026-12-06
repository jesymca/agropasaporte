import { db } from '@/db';
import { loteOrigenes } from '@/db/schema';
import { eq } from 'drizzle-orm';

export interface OrigenInput {
  empresaId: string;
  porcentaje: number;
  aporteSensorial?: string | null;
}

export function normalizeAndValidateOrigenes(
  rawOrigenes: unknown,
  fallbackEmpresaId: string
): { ok: true; origenes: OrigenInput[] } | { ok: false; error: string } {
  if (!Array.isArray(rawOrigenes) || rawOrigenes.length === 0) {
    return {
      ok: true,
      origenes: [{ empresaId: fallbackEmpresaId, porcentaje: 100, aporteSensorial: null }],
    };
  }

  const parsed: OrigenInput[] = rawOrigenes.map((item) => ({
    empresaId: String((item as OrigenInput).empresaId || '').trim(),
    porcentaje: Number((item as OrigenInput).porcentaje) || 0,
    aporteSensorial: (item as OrigenInput).aporteSensorial
      ? String((item as OrigenInput).aporteSensorial).trim()
      : null,
  }));

  if (parsed.some((o) => !o.empresaId)) {
    return { ok: false, error: 'Cada origen debe tener una finca o empresa seleccionada.' };
  }

  if (parsed.some((o) => o.porcentaje <= 0 || o.porcentaje > 100)) {
    return { ok: false, error: 'Cada porcentaje de origen debe estar entre 1% y 100%.' };
  }

  const uniqueEmpresas = new Set(parsed.map((o) => o.empresaId));
  if (uniqueEmpresas.size !== parsed.length) {
    return { ok: false, error: 'No repitas la misma finca en el desglose de mezcla.' };
  }

  const total = parsed.reduce((acc, o) => acc + o.porcentaje, 0);
  if (Math.abs(total - 100) > 0.01) {
    return {
      ok: false,
      error: `La suma de porcentajes debe ser exactamente 100% (actual: ${total.toFixed(1)}%).`,
    };
  }

  return { ok: true, origenes: parsed };
}

export async function replaceLoteOrigenes(loteId: string, origenes: OrigenInput[]) {
  await db.delete(loteOrigenes).where(eq(loteOrigenes.loteId, loteId));

  await db.insert(loteOrigenes).values(
    origenes.map((o, index) => ({
      id: crypto.randomUUID(),
      loteId,
      empresaId: o.empresaId,
      porcentaje: o.porcentaje,
      aporteSensorial: o.aporteSensorial || null,
      orden: index + 1,
    }))
  );
}

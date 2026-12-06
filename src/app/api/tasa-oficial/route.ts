import { NextResponse } from 'next/server';
import { getTasaDolarOficial } from '@/lib/dolar-oficial';

export const dynamic = 'force-dynamic';

export async function GET() {
  const tasa = await getTasaDolarOficial();
  return NextResponse.json(tasa);
}

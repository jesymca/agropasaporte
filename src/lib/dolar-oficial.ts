export interface TasaOficialResult {
  ok: boolean;
  promedio: number | null;
  nombre: string;
  fuente: string;
  fechaActualizacion: string | null;
}

export async function getTasaDolarOficial(): Promise<TasaOficialResult> {
  const url = process.env.DOLAR_API_URL || 'https://ve.dolarapi.com/v1/dolares/oficial';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 1800 },
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const promedio = typeof data.promedio === 'number' ? data.promedio : Number(data.promedio);
    if (!Number.isFinite(promedio) || promedio <= 0) {
      throw new Error('Valor de tasa inválido');
    }

    return {
      ok: true,
      promedio,
      nombre: data.nombre || 'Oficial (BCV)',
      fuente: data.fuente || 've.dolarapi.com',
      fechaActualizacion: data.fechaActualizacion || null,
    };
  } catch {
    return {
      ok: false,
      promedio: null,
      nombre: 'Oficial (BCV)',
      fuente: 've.dolarapi.com',
      fechaActualizacion: null,
    };
  }
}

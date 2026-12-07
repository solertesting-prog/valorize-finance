import { NextResponse } from 'next/server';

// Resultados públicos de Valorize Bot (modo simulado) para la página /bot.
// Lee la página pública del bot (BOT_PUBLICO_URL = https://bot.…/p/<código>) en el
// servidor y devuelve solo cifras agregadas en porcentaje: nunca importes.
// Dinámica: la variable BOT_PUBLICO_URL solo existe en ejecución (no al compilar);
// la caché de 5 minutos la lleva el propio fetch.
export const dynamic = 'force-dynamic';

type Punto = [number, number];

function reducir(serie: Punto[] | null | undefined, max = 160): Punto[] {
  if (!Array.isArray(serie) || serie.length <= max) return serie ?? [];
  const paso = (serie.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => serie[Math.round(i * paso)]);
}

export async function GET() {
  const base = process.env.BOT_PUBLICO_URL;
  if (!base) return NextResponse.json({ disponible: false });
  try {
    const r = await fetch(`${base.replace(/\/+$/, '')}/data`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    return NextResponse.json(
      {
        disponible: true,
        modo: d.mode,
        enMarcha: d.running,
        desde: d.since,
        actualizado: d.updated,
        rentabilidad: d.return,
        btc: d.benchmark_return,
        caidaMaxima: d.max_drawdown,
        operaciones: d.trades_count,
        aciertos: d.win_rate,
        posicionesAbiertas: d.open_positions,
        estrategia: d.strategy,
        monedas: Array.isArray(d.symbols) ? d.symbols.length : null,
        curva: reducir(d.curve),
        curvaBtc: reducir(d.benchmark),
        enlace: base,
      },
      { headers: { 'Cache-Control': 'public, max-age=300' } }
    );
  } catch {
    return NextResponse.json({ disponible: false });
  }
}

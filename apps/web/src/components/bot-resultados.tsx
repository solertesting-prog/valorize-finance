'use client';

import { useEffect, useState } from 'react';

type Datos = {
  disponible: boolean;
  modo?: string;
  enMarcha?: boolean;
  desde?: number;
  actualizado?: number;
  rentabilidad?: number | null;
  btc?: number | null;
  caidaMaxima?: number | null;
  operaciones?: number;
  aciertos?: number | null;
  posicionesAbiertas?: number;
  estrategia?: string;
  monedas?: number | null;
  curva?: [number, number][];
  curvaBtc?: [number, number][];
  enlace?: string;
};

const pct = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : `${v >= 0 ? '+' : ''}${(v * 100).toFixed(2).replace('.', ',')} %`;
const fecha = (t?: number) => (t ? new Date(t * 1000).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');

function Grafica({ bot, btc }: { bot: [number, number][]; btc: [number, number][] }) {
  const W = 640;
  const H = 220;
  const pad = { l: 40, r: 10, t: 10, b: 22 };
  const todos = [...bot, ...btc];
  if (bot.length < 2) return null;
  const t0 = Math.min(...todos.map((p) => p[0]));
  const t1 = Math.max(...todos.map((p) => p[0]));
  const vs = todos.map((p) => p[1]);
  const lo = Math.min(...vs, 100) * 0.995;
  const hi = Math.max(...vs, 100) * 1.005;
  const x = (t: number) => pad.l + ((t - t0) / Math.max(1, t1 - t0)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + ((hi - v) / Math.max(0.0001, hi - lo)) * (H - pad.t - pad.b);
  const linea = (s: [number, number][]) => s.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ');
  const marcas = [lo, (lo + hi) / 2, hi];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bot-grafica" role="img" aria-label="Evolución del bot frente a comprar y mantener BTC, en base 100">
      {marcas.map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--line)" />
          <text x={pad.l - 6} y={y(v) + 3} textAnchor="end" fontSize="10" fill="var(--fog)">
            {v.toFixed(0)}
          </text>
        </g>
      ))}
      <line x1={pad.l} x2={W - pad.r} y1={y(100)} y2={y(100)} stroke="var(--fog)" strokeDasharray="3 3" opacity={0.6} />
      {btc.length > 1 && <path d={linea(btc)} fill="none" stroke="var(--amber)" strokeWidth={1.8} opacity={0.85} />}
      <path d={linea(bot)} fill="none" stroke="var(--mint)" strokeWidth={2.4} />
      <text x={pad.l} y={H - 6} fontSize="10" fill="var(--fog)">
        {fecha(t0)}
      </text>
      <text x={W - pad.r} y={H - 6} fontSize="10" fill="var(--fog)" textAnchor="end">
        {fecha(t1)}
      </text>
    </svg>
  );
}

/** Resultados en vivo del bot (simulado), con comparación con BTC. Solo porcentajes. */
export function BotResultados() {
  const [d, setD] = useState<Datos | null>(null);
  useEffect(() => {
    fetch('/api/bot-resultados')
      .then((r) => r.json())
      .then(setD)
      .catch(() => setD({ disponible: false }));
  }, []);
  if (!d) return <p className="center muted">Cargando resultados…</p>;
  if (!d.disponible) return <p className="center muted">Los resultados en directo no están disponibles en este momento.</p>;
  const simulado = d.modo === 'paper';
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="s-stats">
        <div>
          <div className="n" style={{ color: (d.rentabilidad ?? 0) >= 0 ? 'var(--mint)' : 'var(--coral)' }}>{pct(d.rentabilidad)}</div>
          <div className="l">Resultado del bot</div>
        </div>
        <div>
          <div className="n">{pct(d.btc)}</div>
          <div className="l">Comprar y mantener BTC</div>
        </div>
        <div>
          <div className="n">{pct(d.caidaMaxima)}</div>
          <div className="l">Caída máxima</div>
        </div>
        <div>
          <div className="n">{d.operaciones ?? 0}</div>
          <div className="l">Operaciones cerradas{d.aciertos != null ? ` · ${Math.round(d.aciertos * 100)} % con beneficio` : ''}</div>
        </div>
      </div>
      <div className="card" style={{ padding: 16 }}>
        <div className="row between" style={{ marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
          <strong>Evolución desde el {fecha(d.desde)} (base 100)</strong>
          <span className="small muted">
            <span style={{ color: 'var(--mint)' }}>━</span> Bot&nbsp;&nbsp;<span style={{ color: 'var(--amber)' }}>━</span> BTC
          </span>
        </div>
        <Grafica bot={d.curva ?? []} btc={d.curvaBtc ?? []} />
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        {simulado ? (
          <>
            <b>Resultados en modo simulado</b>: precios reales del mercado y dinero ficticio, con comisiones y deslizamiento estimados.{' '}
          </>
        ) : null}
        {d.monedas ? `${d.monedas} monedas · ` : ''}
        {d.estrategia}. {d.enMarcha ? 'El bot está en marcha.' : 'El bot está parado.'} Se actualiza cada pocos minutos. Los resultados pasados, reales o simulados,
        no garantizan resultados futuros y no son una recomendación de inversión.
      </p>
    </div>
  );
}

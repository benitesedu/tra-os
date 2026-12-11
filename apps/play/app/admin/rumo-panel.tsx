import type { CSSProperties } from 'react';

type RumoData = {
  weeks: { id: string; week_number: number; start_date: string; final_date: string; close_date: string; status: string }[];
  daily: { date: string; day: number; started: number; attempts: number; successes: number; failures: number; averageAttempts: number; averagePoints: number }[];
};

export function RumoAdminPanel({ data }: { data: RumoData | null }) {
  if (!data) return <p className="muted">Métricas do Rumo ainda não carregadas.</p>;
  return <>
    <section className="intro"><div><span className="eyebrow">RUMO / OPERAÇÕES</span><h1>Temporada e comportamento diário</h1><p className="muted">Acompanhe capítulos, tentativas, conclusões e pontuação sem expor respostas individuais.</p></div></section>
    <div className="rumo-admin-weeks">{data.weeks.map((week) => <article key={week.id}><span className="eyebrow">SEMANA {week.week_number}</span><strong>{week.start_date} → {week.final_date}</strong><small>{week.status} · fecha em {week.close_date}</small></article>)}</div>
    <section className="metric-list rumo-admin-daily"><div className="section-heading"><h2>Desempenho por dia</h2><span className="eyebrow">RUMO</span></div>{data.daily.length === 0 ? <p className="muted">Ainda não há tentativas persistidas.</p> : data.daily.map((day) => <article className="rumo-admin-row" key={`${day.date}-${day.day}`}><div><strong>{day.date} · dia {day.day}</strong><small>{day.started} jogadores · {day.attempts} tentativas · média {day.averageAttempts}</small></div><div className="rumo-admin-stats"><span>{day.successes} sucessos</span><span>{day.failures} falhas</span><b>{day.averagePoints} pts</b></div><i style={{ '--metric-width': `${Math.min(100, day.started ? (day.successes / day.started) * 100 : 0)}%` } as CSSProperties} /></article>)}</section>
  </>;
}

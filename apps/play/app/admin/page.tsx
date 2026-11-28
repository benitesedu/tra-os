'use client';

import { useEffect, useState } from 'react';
import { DrawingView } from '../../../../packages/drawing-engine';
import type { Drawing } from '../../../../packages/drawing-schema';

type CatalogItem = { id: string; category: string; translations: Record<string, string>; drawing: Drawing; enabled: boolean };
type Metric = { label: string; count: number };
type Telemetry = { sessions: number; events: number; eventTypes: Metric[]; games: Metric[]; screens: Metric[]; latest: { event_name: string; game_key: string; screen_key: string | null; occurred_at: string }[] };

function MetricList({ title, items }: { title: string; items: Metric[] }) {
  const max = Math.max(...items.map((item) => item.count), 1);
  return <section className="metric-list"><div className="section-heading"><h2>{title}</h2><span className="eyebrow">TOP 8</span></div>{items.length === 0 ? <p className="muted">Ainda sem eventos.</p> : items.map((item) => <div className="metric-row" key={item.label}><div className="metric-label"><span>{item.label}</span><strong>{item.count}</strong></div><div className="metric-bar"><i style={{ width: `${Math.max(5, item.count / max * 100)}%` }} /></div></div>)}</section>;
}

function DrawingCard({ item, onToggle }: { item: CatalogItem; onToggle: (id: string, enabled: boolean) => void }) {
  const [level, setLevel] = useState(5);
  return <article className={`drawing-card${item.enabled ? '' : ' disabled'}`}><div className="drawing-card-head"><div><span className="eyebrow">{item.category}</span><h3>{item.translations.pt || item.id}</h3><p className="muted">{item.id}</p></div><span className="layer-count">{level}/5</span></div><div className="drawing-frame"><DrawingView drawing={item.drawing} level={level} /></div><label className="layer-control"><span>Variantes de traços</span><input type="range" min="1" max="5" value={level} onChange={(event) => setLevel(Number(event.target.value))} aria-label={`Variantes de traços de ${item.id}`} /><span className="muted">{level === 1 ? 'essencial' : level === 5 ? 'completo' : `camada ${level}`}</span></label><button className={`availability-toggle${item.enabled ? ' enabled' : ''}`} type="button" onClick={() => onToggle(item.id, !item.enabled)}><span className="toggle-track"><i /></span><span>{item.enabled ? 'Ativado para usuários' : 'Desativado para usuários'}</span></button></article>;
}

export default function Studio() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'overview' | 'gallery'>('overview');
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadData() {
    setLoading(true);
    setError('');
    const [catalogResponse, telemetryResponse] = await Promise.all([fetch('/admin/api/catalog'), fetch('/admin/api/telemetry')]);
    if (catalogResponse.status === 401 || telemetryResponse.status === 401) { setAuthenticated(false); setLoading(false); return; }
    if (!catalogResponse.ok || !telemetryResponse.ok) { setError('Não foi possível carregar o painel. Verifique a configuração do Supabase.'); setLoading(false); return; }
    setCatalog(await catalogResponse.json());
    setTelemetry(await telemetryResponse.json());
    setAuthenticated(true);
    setLoading(false);
  }

  useEffect(() => { void loadData(); }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const response = await fetch('/admin/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
    if (!response.ok) { setError((await response.json()).error || 'Token inválido.'); setLoading(false); return; }
    setToken('');
    await loadData();
  }

  async function logout() { await fetch('/admin/api/auth', { method: 'DELETE' }); setAuthenticated(false); setCatalog([]); setTelemetry(null); }

  async function toggleAvailability(id: string, enabled: boolean) {
    setCatalog((items) => items.map((item) => item.id === id ? { ...item, enabled } : item));
    const response = await fetch('/admin/api/catalog', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, enabled }) });
    if (!response.ok) { setCatalog((items) => items.map((item) => item.id === id ? { ...item, enabled: !enabled } : item)); setError('Não foi possível salvar a disponibilidade.'); }
  }

  if (authenticated !== true) return <main className="admin-root login-shell"><div className="login-mark"><img src="/logo.svg" alt="Traços" /><span>TRAÇOS / ADMIN</span></div><section className="login-card"><span className="eyebrow">ÁREA RESTRITA</span><h1>Entrar no Admin</h1><p className="muted">Acesse a telemetria e a revisão visual do catálogo.</p><form onSubmit={login}><label>Token administrativo<input type="password" value={token} onChange={(event) => setToken(event.target.value)} autoComplete="current-password" required /></label>{error && <p className="notice error">{error}</p>}<button type="submit" disabled={loading}>{loading ? 'Validando...' : 'Abrir painel'}</button></form><small>Configure `STUDIO_ADMIN_TOKEN` no ambiente do servidor.</small></section></main>;

  const filtered = catalog.filter((item) => `${item.id} ${item.translations.pt} ${item.translations.en} ${item.translations.es}`.toLowerCase().includes(query.toLowerCase()));
  return <main className="admin-root studio-shell"><header className="studio-header"><div className="brand"><img src="/logo.svg" alt="Traços" /><div><span className="eyebrow">OPERAÇÕES</span><strong>TRAÇOS ADMIN</strong></div></div><div className="header-actions"><span className="live-dot">LIVE DATA</span><button className="text-button" onClick={logout}>Sair</button></div></header><div className="studio-nav"><button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>Visão geral</button><button className={tab === 'gallery' ? 'active' : ''} onClick={() => setTab('gallery')}>Galeria <span>{catalog.length}</span></button></div>{error && <p className="notice error">{error}</p>}{tab === 'overview' && telemetry && <><section className="intro"><div><span className="eyebrow">PAINEL DE TELEMETRIA</span><h1>O que está acontecendo no jogo?</h1><p className="muted">Acompanhe acessos, navegação e atividade dos jogos em um só lugar.</p></div><button className="refresh" onClick={loadData} disabled={loading}>{loading ? 'Atualizando...' : 'Atualizar dados'}</button></section><div className="stat-grid"><article><span className="eyebrow">ACESSOS</span><strong>{telemetry.sessions.toLocaleString('pt-BR')}</strong><p className="muted">sessões registradas</p></article><article><span className="eyebrow">EVENTOS</span><strong>{telemetry.events.toLocaleString('pt-BR')}</strong><p className="muted">eventos registrados</p></article><article><span className="eyebrow">CATÁLOGO</span><strong>{catalog.length}</strong><p className="muted">desenhos disponíveis</p></article></div><div className="telemetry-grid"><MetricList title="Eventos por tipo" items={telemetry.eventTypes} /><MetricList title="Telas mais acessadas" items={telemetry.screens} /><MetricList title="Atividade por jogo" items={telemetry.games} /></div><section className="recent"><div className="section-heading"><h2>Eventos recentes</h2><span className="eyebrow">ÚLTIMOS 8</span></div>{telemetry.latest.length === 0 ? <p className="muted">Nenhum evento registrado ainda.</p> : <div className="event-table">{telemetry.latest.map((event, index) => <div className="event-row" key={`${event.occurred_at}-${index}`}><strong>{event.event_name}</strong><span>{event.screen_key || 'sem tela'}</span><span>{event.game_key}</span><time>{new Date(event.occurred_at).toLocaleString('pt-BR')}</time></div>)}</div>}</section></>}{tab === 'gallery' && <><section className="intro gallery-intro"><div><span className="eyebrow">REVISÃO VISUAL</span><h1>Galeria de desenhos</h1><p className="muted">Varie as camadas para revisar cada leitura possível do desenho.</p></div><div className="gallery-tools"><strong>{filtered.length}</strong><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar conceito..." aria-label="Buscar conceito" /></div></section><div className="gallery-grid">{filtered.map((item) => <DrawingCard item={item} onToggle={toggleAvailability} key={item.id} />)}</div></>}</main>;
}

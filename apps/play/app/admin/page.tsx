'use client';

import { useEffect, useState } from 'react';
import { DrawingView } from '../../../../packages/drawing-engine';
import type { Drawing } from '../../../../packages/drawing-schema';
import type { GameDefinition } from '../../../../packages/platform';
import { RumoAdminPanel } from './rumo-panel';

type CatalogItem = { id: string; category: string; translations: Record<string, string>; drawing: Drawing; enabled: boolean };
type Metric = { label: string; count: number };
type Telemetry = { sessions: number; events: number; eventTypes: Metric[]; games: Metric[]; screens: Metric[]; latest: { event_name: string; game_key: string; screen_key: string | null; occurred_at: string }[] };
type TimelineDay = { date: string; item: { id: string; category: string; translations: Record<string, string> } | null; lexo: { id: string; word: string; translations: Record<string, string> } };
type TimelineData = { timeZone: string; start: string; total: number; active: number; vocabularyTotal: number; days: TimelineDay[] };
type GalleryLanguage = 'all' | 'pt' | 'en' | 'es';
type RumoAdminData = { weeks: { id: string; week_number: number; start_date: string; final_date: string; close_date: string; status: string }[]; daily: { date: string; day: number; started: number; attempts: number; successes: number; failures: number; averageAttempts: number; averagePoints: number }[] };
const galleryLanguageLabels: Record<GalleryLanguage, string> = { all: 'Todos os idiomas', pt: 'Português', en: 'English', es: 'Español' };

function MetricList({ title, items }: { title: string; items: Metric[] }) {
  const max = Math.max(...items.map((item) => item.count), 1);
  return <section className="metric-list"><div className="section-heading"><h2>{title}</h2><span className="eyebrow">TOP 8</span></div>{items.length === 0 ? <p className="muted">Ainda sem eventos.</p> : items.map((item) => <div className="metric-row" key={item.label}><div className="metric-label"><span>{item.label}</span><strong>{item.count}</strong></div><div className="metric-bar"><i style={{ width: `${Math.max(5, item.count / max * 100)}%` }} /></div></div>)}</section>;
}

function DrawingCard({ item, language, onToggle, saving }: { item: CatalogItem; language: GalleryLanguage; onToggle: (id: string, enabled: boolean) => void; saving: boolean }) {
  const [level, setLevel] = useState(5);
  const word = language === 'all' ? item.translations.pt || item.translations.en || item.id : item.translations[language] || item.id;
  return <article className={`drawing-card${item.enabled ? '' : ' disabled'}`}><div className="drawing-card-head"><div><span className="eyebrow">{item.category}</span><h3>{word}</h3><p className="muted">{item.id}{language !== 'all' && ` · ${galleryLanguageLabels[language]}`}</p></div><span className="layer-count">{level}/5</span></div><div className="drawing-frame"><DrawingView drawing={item.drawing} level={level} /></div><label className="layer-control"><span>Variantes de traços</span><input type="range" min="1" max="5" value={level} onChange={(event) => setLevel(Number(event.target.value))} aria-label={`Variantes de traços de ${item.id}`} /><span className="muted">{level === 1 ? 'essencial' : level === 5 ? 'completo' : `camada ${level}`}</span></label><button className={`availability-toggle${item.enabled ? ' enabled' : ''}`} type="button" disabled={saving} onClick={() => onToggle(item.id, !item.enabled)}><span className="toggle-track"><i /></span><span>{saving ? 'Salvando...' : item.enabled ? 'Ativado para usuários' : 'Desativado para usuários'}</span></button></article>;
}

function GameAvailabilityCard({ game, onToggle }: { game: GameDefinition; onToggle: (id: string, enabled: boolean) => void }) {
  return <article className="game-availability-card" style={{ borderColor: game.color }}><img src={game.asset} alt="" /><div><span className="eyebrow">{game.engine === 'drawing' ? 'DESENHO' : game.engine === 'logic' ? 'LÓGICA' : 'PALAVRAS'}</span><h3>{game.name}</h3><p className="muted">{game.description}</p></div><button className={`availability-toggle${game.enabled ? ' enabled' : ''}`} type="button" onClick={() => onToggle(game.id, !game.enabled)}><span className="toggle-track"><i /></span><span>{game.enabled ? 'Ativado na Home' : 'Desativado na Home'}</span></button></article>;
}

function Timeline({ data }: { data: TimelineData }) {
  const dateFormatter = new Intl.DateTimeFormat('pt-BR', { timeZone: data.timeZone, weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
  return <section className="timeline-panel"><div className="timeline-summary"><div><span className="eyebrow">AGENDA ATIVA</span><strong>{data.active}/{data.total} desenhos · {data.vocabularyTotal} palavras</strong></div><span className="muted">Meia-noite em Brasília · 365 dias</span></div><div className="timeline-list">{data.days.map((day) => <article className={`timeline-row${day.date === data.start ? ' today' : ''}`} key={day.date}><time dateTime={day.date}>{dateFormatter.format(new Date(`${day.date}T12:00:00Z`))}{day.date === data.start && <b>Hoje</b>}</time><div className="timeline-items">{day.item ? <div className="timeline-drawing"><div><span className="eyebrow">TRAÇOS · {day.item.category}</span><strong>{day.item.translations.pt || day.item.id}</strong><span className="muted">{day.item.id}</span></div><div className="timeline-words"><span>PT: {day.item.translations.pt || '—'}</span><span>EN: {day.item.translations.en || '—'}</span><span>ES: {day.item.translations.es || '—'}</span></div></div> : <p className="muted">Nenhum desenho ativo</p>}<div className="timeline-lexo"><div><span className="eyebrow">LEXO · PALAVRA DO DIA</span><strong>{day.lexo.word}</strong><span className="muted">{day.lexo.id}</span></div><div className="timeline-words"><span>PT: {day.lexo.translations['pt-BR'] || '—'}</span><span>EN: {day.lexo.translations.en || '—'}</span><span>ES: {day.lexo.translations.es || '—'}</span><span>FR: {day.lexo.translations.fr || '—'}</span></div></div></div></article>)}</div></section>;
}

export default function Studio() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'overview' | 'gallery' | 'timeline' | 'games' | 'rumo'>('overview');
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [platformGames, setPlatformGames] = useState<GameDefinition[]>([]);
  const [timeline, setTimeline] = useState<TimelineData | null>(null);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [rumoData, setRumoData] = useState<RumoAdminData | null>(null);
  const [query, setQuery] = useState('');
  const [galleryLanguage, setGalleryLanguage] = useState<GalleryLanguage>('all');
  const [telemetryFilters, setTelemetryFilters] = useState({ game: '', language: '', from: '', to: '' });
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  async function loadData() {
    setLoading(true); setError('');
    const filterQuery = new URLSearchParams(Object.entries(telemetryFilters).filter(([, value]) => value));
    const [catalogResponse, telemetryResponse, gamesResponse, timelineResponse, rumoResponse] = await Promise.all([fetch('/admin/api/catalog'), fetch(`/admin/api/telemetry?${filterQuery}`), fetch('/admin/api/games'), fetch('/admin/api/timeline'), fetch('/admin/api/rumo')]);
    if ([catalogResponse, telemetryResponse, gamesResponse, timelineResponse].some((response) => response.status === 401)) { setAuthenticated(false); setLoading(false); return; }
    if (![catalogResponse, telemetryResponse, gamesResponse, timelineResponse].every((response) => response.ok)) { setError('Não foi possível carregar o painel.'); setLoading(false); return; }
    setCatalog(await catalogResponse.json()); setTelemetry(await telemetryResponse.json()); setPlatformGames(await gamesResponse.json()); setTimeline(await timelineResponse.json()); if (rumoResponse.ok) setRumoData(await rumoResponse.json()); setAuthenticated(true); setLoading(false);
  }

  useEffect(() => { void loadData(); }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError('');
    const response = await fetch('/admin/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
    if (!response.ok) { setError((await response.json()).error || 'Token inválido.'); setLoading(false); return; }
    setToken(''); await loadData();
  }

  async function logout() { await fetch('/admin/api/auth', { method: 'DELETE' }); setAuthenticated(false); setCatalog([]); setTelemetry(null); setTimeline(null); setPlatformGames([]); setRumoData(null); }

  async function toggleAvailability(id: string, enabled: boolean) {
    if (savingId) return;
    const previous = catalog.find((item) => item.id === id)?.enabled;
    if (previous === undefined) return;
    setSavingId(id);
    setError('');
    setCatalog((items) => items.map((item) => item.id === id ? { ...item, enabled } : item));
    try {
      const response = await fetch('/admin/api/catalog', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, enabled }) });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Não foi possível salvar a disponibilidade.');
      }
      const timelineResponse = await fetch('/admin/api/timeline');
      if (timelineResponse.ok) setTimeline(await timelineResponse.json());
    } catch (error) {
      setCatalog((items) => items.map((item) => item.id === id ? { ...item, enabled: previous } : item));
      setError(error instanceof Error ? error.message : 'Não foi possível salvar a disponibilidade.');
    } finally {
      setSavingId(null);
    }
  }

  async function toggleGame(id: string, enabled: boolean) {
    setPlatformGames((items) => items.map((item) => item.id === id ? { ...item, enabled } : item));
    const response = await fetch('/admin/api/games', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gameId: id, enabled }) });
    if (!response.ok) { setPlatformGames((items) => items.map((item) => item.id === id ? { ...item, enabled: !enabled } : item)); setError('Não foi possível salvar. Aplique a migration 0006.'); }
  }

  if (authenticated !== true) return <main className="admin-root login-shell"><div className="login-mark"><img src="/kurio/kurio.svg" alt="Kurio" /><span>KURIO / ADMIN</span></div><section className="login-card"><span className="eyebrow">ÁREA RESTRITA</span><h1>Entrar no Admin</h1><p className="muted">Acesse a telemetria, jogos e catálogo.</p><form onSubmit={login}><label>Token administrativo<input type="password" value={token} onChange={(event) => setToken(event.target.value)} autoComplete="current-password" required /></label>{error && <p className="notice error">{error}</p>}<button type="submit" disabled={loading}>{loading ? 'Validando...' : 'Abrir painel'}</button></form><small>Configure `STUDIO_ADMIN_TOKEN` no ambiente do servidor.</small></section></main>;

  const filtered = catalog.filter((item) => {
    const matchesLanguage = galleryLanguage === 'all' || Boolean(item.translations[galleryLanguage]);
    const searchable = `${item.id} ${Object.values(item.translations).join(' ')}`.toLowerCase();
    return matchesLanguage && searchable.includes(query.toLowerCase());
  }).sort((left, right) => {
    const leftWord = galleryLanguage === 'all' ? left.translations.pt || left.translations.en || left.id : left.translations[galleryLanguage] || left.id;
    const rightWord = galleryLanguage === 'all' ? right.translations.pt || right.translations.en || right.id : right.translations[galleryLanguage] || right.id;
    return leftWord.localeCompare(rightWord, galleryLanguage === 'pt' || galleryLanguage === 'all' ? 'pt-BR' : galleryLanguage, { sensitivity: 'base' });
  });
  return <main className="admin-root studio-shell"><header className="studio-header"><div className="brand"><img src="/kurio/kurio.svg" alt="Kurio" /><div><span className="eyebrow">OPERAÇÕES</span><strong>KURIO ADMIN</strong></div></div><div className="header-actions"><span className="live-dot">LIVE DATA</span><button className="text-button" onClick={logout}>Sair</button></div></header><div className="studio-nav"><button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>Visão geral</button><button className={tab === 'gallery' ? 'active' : ''} onClick={() => setTab('gallery')}>Galeria <span>{catalog.length}</span></button><button className={tab === 'timeline' ? 'active' : ''} onClick={() => setTab('timeline')}>Timeline</button><button className={tab === 'rumo' ? 'active' : ''} onClick={() => setTab('rumo')}>Rumo</button><button className={tab === 'games' ? 'active' : ''} onClick={() => setTab('games')}>Jogos <span>{platformGames.length}</span></button></div>{error && <p className="notice error">{error}</p>}
    {tab === 'overview' && telemetry && <><section className="intro"><div><span className="eyebrow">PAINEL DE TELEMETRIA</span><h1>O que está acontecendo no Kurio?</h1><p className="muted">Acompanhe acessos, navegação e atividade dos jogos em um só lugar.</p></div><button className="refresh" onClick={loadData} disabled={loading}>{loading ? 'Atualizando...' : 'Atualizar dados'}</button></section><div className="telemetry-filters"><select value={telemetryFilters.game} onChange={(event) => setTelemetryFilters((old) => ({ ...old, game: event.target.value }))}><option value="">Todos os jogos</option>{platformGames.map((game) => <option key={game.id} value={game.id}>{game.name}</option>)}</select><select value={telemetryFilters.language} onChange={(event) => setTelemetryFilters((old) => ({ ...old, language: event.target.value }))}><option value="">Todos os idiomas</option><option value="pt">Português</option><option value="en">English</option><option value="es">Español</option><option value="fr">Français</option></select><input type="date" value={telemetryFilters.from} onChange={(event) => setTelemetryFilters((old) => ({ ...old, from: event.target.value }))} /><input type="date" value={telemetryFilters.to} onChange={(event) => setTelemetryFilters((old) => ({ ...old, to: event.target.value }))} /><button className="refresh" onClick={loadData}>Aplicar filtros</button></div><div className="stat-grid"><article><span className="eyebrow">ACESSOS</span><strong>{telemetry.sessions.toLocaleString('pt-BR')}</strong><p className="muted">sessões registradas</p></article><article><span className="eyebrow">EVENTOS</span><strong>{telemetry.events.toLocaleString('pt-BR')}</strong><p className="muted">eventos registrados</p></article><article><span className="eyebrow">CATÁLOGO</span><strong>{catalog.length}</strong><p className="muted">desenhos disponíveis</p></article></div><div className="telemetry-grid"><MetricList title="Eventos por tipo" items={telemetry.eventTypes} /><MetricList title="Telas mais acessadas" items={telemetry.screens} /><MetricList title="Atividade por jogo" items={telemetry.games} /></div><section className="recent"><div className="section-heading"><h2>Eventos recentes</h2><span className="eyebrow">ÚLTIMOS 8</span></div>{telemetry.latest.length === 0 ? <p className="muted">Ainda sem eventos.</p> : telemetry.latest.map((event, index) => <div className="event-row" key={`${event.occurred_at}-${index}`}><span>{event.event_name}</span><strong>{event.game_key}</strong><small>{event.screen_key || '—'} · {new Date(event.occurred_at).toLocaleString('pt-BR')}</small></div>)}</section></>}
     {tab === 'gallery' && <><section className="intro"><div><span className="eyebrow">REVISÃO VISUAL</span><h1>Galeria de desenhos</h1><p className="muted">Varie as camadas para revisar cada leitura possível do desenho.</p></div><div className="gallery-filters"><label><span>Idioma das palavras</span><select value={galleryLanguage} onChange={(event) => setGalleryLanguage(event.target.value as GalleryLanguage)} aria-label="Filtrar galeria por idioma">{Object.entries(galleryLanguageLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><input className="gallery-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar desenho ou palavra" /></div></section><div className="gallery-result-count">{filtered.length} desenho{filtered.length === 1 ? '' : 's'}</div><div className="drawing-grid">{filtered.map((item) => <DrawingCard key={item.id} item={item} language={galleryLanguage} onToggle={toggleAvailability} saving={savingId === item.id} />)}</div></>}
     {tab === 'timeline' && <><section className="intro"><div><span className="eyebrow">CALENDÁRIO DE DESAFIOS</span><h1>Timeline</h1><p className="muted">O desenho e a palavra do dia mudam à meia-noite no horário de Brasília e são iguais para todos.</p></div><button className="refresh" onClick={loadData} disabled={loading}>{loading ? 'Atualizando...' : 'Atualizar timeline'}</button></section>{timeline && <Timeline data={timeline} />}</>}
      {tab === 'rumo' && <RumoAdminPanel data={rumoData} />}
      {tab === 'games' && <><section className="intro"><div><span className="eyebrow">CATÁLOGO DE JOGOS</span><h1>Jogos da plataforma</h1><p className="muted">Ative ou desative quais jogos aparecem na Home. A disponibilidade não torna motores futuros jogáveis.</p></div></section><div className="game-availability-grid">{platformGames.map((game) => <GameAvailabilityCard key={game.id} game={game} onToggle={toggleGame} />)}</div></>}
  </main>;
}

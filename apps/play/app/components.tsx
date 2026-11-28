import { ArrowRight, CalendarDays, Check, CircleHelp, Flame, History, Home, LockKeyhole, Minus, Settings, Share2, Trophy, UserRound, WandSparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { DrawingView } from '../../../packages/drawing-engine';
import type { Drawing } from '../../../packages/drawing-schema';

export function AppHeader({ onHelp, onSettings, helpLabel, settingsLabel }: { onHelp: () => void; onSettings: () => void; helpLabel: string; settingsLabel: string }) {
  return <header className="app-header">
    <div className="brand"><img src="/logo.svg" alt="Traços" /><strong>TRAÇOS</strong></div>
    <div className="header-actions">
      <button className="icon-button" onClick={onHelp} aria-label={helpLabel}><CircleHelp size={20} strokeWidth={1.8} /></button>
      <button className="icon-button" onClick={onSettings} aria-label={settingsLabel}><Settings size={20} strokeWidth={1.8} /></button>
    </div>
  </header>;
}

export function DailyChallengeHeader({ date, title, subtitle, language, challenge, streak, labels }: { date: string; title: string; subtitle?: string; language: string; challenge: string; streak: number; labels: { daysFollowed: string } }) {
  return <div className={`daily-header ${subtitle ? 'home-header' : ''}`}>
    <div className="daily-copy"><small>{date}</small><h1>{title}</h1>{subtitle && <p className="daily-subtitle">{subtitle}</p>}<div className="daily-meta"><span>{language}</span><span>{challenge}</span></div></div>
    <div className="streak-indicator" aria-label={`${streak} ${labels.daysFollowed}`}><Flame size={16} /><strong>{streak}</strong><small>{labels.daysFollowed}</small></div>
  </div>;
}

export function ScoreIndicator({ points, label }: { points: number; label: string }) {
  return <div className="score-indicator"><small>{label}</small><strong key={points}>{points}</strong><span>/ 100</span></div>;
}

export function AttemptsIndicator({ errors, label }: { errors: number; label: string }) {
  return <div className="attempts-indicator" aria-label={`${label}: ${errors}`}><small>{label}</small><div>{Array.from({ length: 5 }, (_, index) => <span className={index < errors ? 'has-error' : ''} key={index} />)}</div></div>;
}

export function LayerProgress({ level, total = 5, label, progressiveLabel }: { level: number; total?: number; label: string; progressiveLabel: string }) {
  return <div className="layer-progress"><div className="progress-track" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>{Array.from({ length: total }, (_, index) => <span className={index < level ? 'filled' : ''} key={index} />)}</div><div className="progress-caption"><span>{label} {level} de {total}</span><span>{progressiveLabel}</span></div></div>;
}

export function DrawingCard({ children, points, scoreLabel, errors, attemptsLabel, level, layerTotal = 5, layerLabel, progressiveLabel, hint, success = false }: { children: ReactNode; points: number; scoreLabel: string; errors: number; attemptsLabel: string; level: number; layerTotal?: number; layerLabel: string; progressiveLabel: string; hint: ReactNode; success?: boolean }) {
  return <section className={`drawing-card ${success ? 'drawing-card-success' : ''}`}>{success && <div className="success-burst" aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <span key={index} style={{ '--angle': `${index * 45}deg` } as CSSProperties} />)}</div>}<div className="card-metrics"><ScoreIndicator points={points} label={scoreLabel} /><AttemptsIndicator errors={errors} label={attemptsLabel} /></div>{children}<LayerProgress level={level} total={layerTotal} label={layerLabel} progressiveLabel={progressiveLabel} />{hint && <><div className="card-divider" />{hint}</>}</section>;
}

export function DrawingLoading() {
  return <div className="drawing-loading" aria-label="Carregando desenho" role="status"><span /><span /><span /></div>;
}

export function AnswerInput({ value, onChange, onSubmit, disabled, label, placeholder }: { value: string; onChange: (value: string) => void; onSubmit: () => void; disabled: boolean; label: string; placeholder: string }) {
  return <div className="answer-field"><label className="sr-only" htmlFor="answer-input">{label}</label><input id="answer-input" className="answer-input" value={value} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') onSubmit(); }} disabled={disabled} /></div>;
}

export function PrimaryButton({ onClick, disabled, children }: { onClick: () => void; disabled: boolean; children: string }) {
  return <button className="primary-button" onClick={onClick} disabled={disabled}>{children}<ArrowRight size={18} strokeWidth={1.8} /></button>;
}

export function HintButton({ onClick, disabled, allRevealed, label, disabledLabel, cost }: { onClick: () => void; disabled: boolean; allRevealed: boolean; label: string; disabledLabel: string; cost: string }) {
  return <button className="hint-button" onClick={onClick} disabled={disabled}><WandSparkles size={18} strokeWidth={1.8} /><span>{allRevealed ? disabledLabel : label}</span>{!allRevealed && <strong>{cost}</strong>}</button>;
}

export function GameResult({ answer, points, answerLabel, pointsLabel, shareLabel, backLabel, onShare, onBack, showShare = true, won = false, successLabel = '' }: { answer: string | null; points: number; answerLabel: string; pointsLabel: string; shareLabel: string; backLabel: string; onShare: () => void; onBack: () => void; showShare?: boolean; won?: boolean; successLabel?: string }) {
  return <div className={`game-result ${won ? 'game-result-success' : ''}`} aria-live={won ? 'polite' : undefined}>{won && <strong className="success-label">{successLabel}</strong>}<p>{answerLabel}: <strong>{answer}</strong></p><strong className="result-points">{points} {pointsLabel}</strong><div className="game-result-actions">{showShare && <button className="share-button" onClick={onShare}><Share2 size={19} strokeWidth={2} />{shareLabel}</button>}<button className="secondary-button" onClick={onBack}>{backLabel}</button></div></div>;
}

export function AppNavigation({ screen, onHome, onHistory, onRanking, onProfile, labels }: { screen: string; onHome: () => void; onHistory: () => void; onRanking: () => void; onProfile: () => void; labels: { home: string; history: string; ranking: string; profile: string } }) {
  const items = [{ key: 'home', label: labels.home, icon: Home, action: onHome }, { key: 'history', label: labels.history, icon: History, action: onHistory }, { key: 'ranking', label: labels.ranking, icon: Trophy, action: onRanking }, { key: 'settings', label: labels.profile, icon: UserRound, action: onProfile }];
  return <footer className="app-footer"><SupabaseStatus /><nav className="bottom-nav">{items.map(({ key, label, icon: Icon, action }) => <button className={screen === key || (key === 'home' && screen === 'game') ? 'active' : ''} onClick={action} key={key}><Icon size={20} strokeWidth={1.7} /><span>{label}</span></button>)}</nav></footer>;
}

export function LanguageSelector({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: Record<string, string>; label: string }) {
  return <label>{label}<select value={value} onChange={(event) => onChange(event.target.value)}>{Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>;
}

type WeeklyStatus = 'resolved' | 'notResolved' | 'notPlayed' | 'future';
type WeeklyDay = { date: string; weekday: string; number: number; status: WeeklyStatus; current: boolean };

export function WeeklyProgressCalendar({ days, range, completed, total, labels }: { days: WeeklyDay[]; range: string; completed: number; total: number; labels: { title: string; completed: string; resolved: string; notResolved: string; notPlayed: string; future: string; current: string } }) {
  const statusIcon = { resolved: Check, notResolved: X, notPlayed: Minus, future: LockKeyhole };
  return <section className="weekly-card"><div className="section-heading"><div><h2>{labels.title}</h2><small>{range}</small></div><CalendarDays size={18} /></div><div className="week-days">{days.map((day) => { const Icon = statusIcon[day.status]; return <div className={`week-day ${day.status} ${day.current ? 'current' : ''}`} key={day.date} aria-label={`${day.weekday} ${day.number}: ${labels[day.status]}`}><span>{day.weekday}</span><strong>{day.number}</strong><Icon size={13} /></div>; })}</div><div className="week-summary"><span>{completed} / {total} {labels.completed}</span><span>{Math.round((completed / Math.max(total, 1)) * 100)}%</span></div><div className="week-progress"><span style={{ width: `${(completed / Math.max(total, 1)) * 100}%` }} /></div></section>;
}

export function DailyChallengeCard({ actionLabel, onPlay, accountPrompt, accountLabel, onCreateAccount }: { actionLabel: string; onPlay: () => void; accountPrompt?: string; accountLabel?: string; onCreateAccount?: () => void }) {
  return <section className="daily-card daily-card-compact"><button className="primary-button" onClick={onPlay}>{actionLabel}<ArrowRight size={18} strokeWidth={1.8} /></button>{accountPrompt && accountLabel && onCreateAccount && <div className="daily-account-prompt"><span>{accountPrompt}</span><button onClick={onCreateAccount}>{accountLabel}</button></div>}</section>;
}

export function PlayerStats({ stats, labels }: { stats: { accuracy: number; points: number; streak: number }; labels: { accuracy: string; points: string; streak: string } }) {
  const items = [{ value: `${stats.accuracy}%`, label: labels.accuracy, icon: Check }, { value: stats.points, label: labels.points, icon: Trophy }, { value: stats.streak, label: labels.streak, icon: Flame }];
  return <section className="stats-grid">{items.map(({ value, label, icon: Icon }) => <div className="stat-card" key={label}><Icon size={17} /><strong>{value}</strong><small>{label}</small></div>)}</section>;
}

export function LanguageChallengeCard({ language, status, actionLabel, onPlay }: { language: string; status: string; actionLabel: string; onPlay: () => void }) {
  return <article className="language-card"><div><strong>{language}</strong><small>{status}</small></div><button className="language-card-action" onClick={onPlay}><span>{actionLabel}</span><ArrowRight size={18} /></button></article>;
}

export function NavigationCard({ icon: Icon, title, description, onClick }: { icon: typeof History; title: string; description: string; onClick: () => void }) {
  return <button className="navigation-card" onClick={onClick}><Icon size={19} /><span><strong>{title}</strong><small>{description}</small></span><ArrowRight size={17} /></button>;
}

export type AuthUser = { id: string; nickname: string; fullName: string; country: string };

export function SupabaseStatus() {
  const [status, setStatus] = useState<{ configured: boolean; connected: boolean; message: string; code?: string | null; details?: string | null; hint?: string | null } | null>(null);
  useEffect(() => { void fetch('/api/health/supabase').then((response) => response.json()).then(setStatus).catch(() => setStatus({ configured: false, connected: false, message: 'Não foi possível consultar o status.' })); }, []);
  if (!status) return <div className="supabase-status pending">Verificando conexão...</div>;
  return <div className={`supabase-status ${status.connected ? 'connected' : 'disconnected'}`}><span aria-hidden="true" /> <strong>{status.connected ? 'Supabase conectado' : 'Supabase não conectado'}</strong><small>{status.message}{status.details ? ` ${status.details}` : ''}{status.hint ? ` ${status.hint}` : ''}</small></div>;
}

export function AuthScreen({ labels, startInRegister = false, onAuthenticated }: { labels: { title: string; login: string; register: string; nickname: string; fullName: string; country: string; password: string; submitLogin: string; submitRegister: string; switchToLogin: string; switchToRegister: string }; startInRegister?: boolean; onAuthenticated: (user: AuthUser) => void }) {
  const [registering, setRegistering] = useState(startInRegister);
  const [nickname, setNickname] = useState('');
  const [fullName, setFullName] = useState('');
  const [country, setCountry] = useState('BR');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: registering ? 'register' : 'login', nickname, fullName, country, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível entrar.');
      onAuthenticated(data.user);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível entrar.'); } finally { setBusy(false); }
  }

  return <section className="simple-screen auth-screen"><h2>{labels.title}</h2><div className="auth-tabs"><button className={!registering ? 'active' : ''} onClick={() => setRegistering(false)} type="button">{labels.login}</button><button className={registering ? 'active' : ''} onClick={() => setRegistering(true)} type="button">{labels.register}</button></div><form onSubmit={submit}><label>{labels.nickname}<input value={nickname} onChange={(event) => setNickname(event.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())} autoComplete="username" maxLength={20} pattern="[a-zA-Z0-9_]{3,20}" required /></label>{registering && <><label>{labels.fullName}<input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required /></label><label>{labels.country}<select value={country} onChange={(event) => setCountry(event.target.value)} autoComplete="country" required><option value="BR">🇧🇷 Brasil</option><option value="US">🇺🇸 Estados Unidos</option><option value="ES">🇪🇸 Espanha</option><option value="PT">🇵🇹 Portugal</option><option value="AR">🇦🇷 Argentina</option><option value="MX">🇲🇽 México</option><option value="XX">🌎 Outro país</option></select></label></>}<label>{labels.password}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={registering ? 'new-password' : 'current-password'} minLength={4} required /></label>{error && <p className="notice error-notice" role="alert">{error}</p>}<button className="primary-button auth-submit" disabled={busy}>{registering ? labels.submitRegister : labels.submitLogin}<ArrowRight size={18} /></button></form><button className="auth-switch" onClick={() => setRegistering((value) => !value)} type="button">{registering ? labels.switchToLogin : labels.switchToRegister}</button></section>;
}

export function RankingPanel({ labels, country, language }: { labels: { overall: string; international: string; national: string; language: string; login: string; empty: string }; country: string; language: string }) {
  const [scope, setScope] = useState('overall');
  const [entries, setEntries] = useState<{ rank: number; nickname: string; points: number; games: number }[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const names: Record<string, string> = { overall: labels.overall, international: labels.international, national: labels.national, language: labels.language };

  useEffect(() => {
    setLoading(true);
    setError('');
    void fetch(`/api/ranking?scope=${scope}&language=${language}&country=${country}`).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); setEntries(data.entries || []); }).catch((cause) => setError(cause instanceof Error ? cause.message : labels.login)).finally(() => setLoading(false));
  }, [country, language, scope, labels.login]);

  return <section className="simple-screen ranking-screen"><h2>{labels.overall}</h2><div className="ranking-tabs">{Object.entries(names).map(([key, label]) => <button key={key} className={scope === key ? 'active' : ''} onClick={() => setScope(key)}>{label}</button>)}</div>{loading ? <div className="ranking-list ranking-skeleton" aria-label="Carregando ranking">{Array.from({ length: 5 }, (_, index) => <div className="ranking-row" key={index}><i /><span /><b /></div>)}</div> : error ? <p className="notice error-notice">{error}</p> : entries.length === 0 ? <p>{labels.empty}</p> : <div className="ranking-list">{entries.map((entry) => <div className="ranking-row" key={`${entry.rank}-${entry.nickname}`}><strong>{entry.rank}</strong><span>{entry.nickname}</span><b>{entry.points}</b></div>)}</div>}</section>;
}

export function TutorialProgress({ step, label }: { step: number; label: string }) {
  return <div className="tutorial-progress"><div>{Array.from({ length: 4 }, (_, index) => <span className={index < step ? 'filled' : ''} key={index} />)}</div><small>{step}/4 {label}</small></div>;
}

export type TutorialLabels = { stepOne: string; stepOneHint: string; stepTwo: string; stepTwoHint: string; stepThree: string; stepThreeHint: string; stepFour: string; stepFourHint: string; training: string; skip: string; continue: string; finish: string; points: string; attempts: string; layer: string; progressive: string; reveal: string; allRevealed: string; answer: string; typeAnswer: string; confirm: string; correct: string; share: string; back: string; noRanking: string; progress: string; answerValue: string };

export function TutorialGame({ step, level, points, drawing, guess, notice, labels, onGuess, onReveal, onContinue, onSubmit, onFinish, onSkip }: { step: number; level: number; points: number; drawing: Drawing; guess: string; notice: string; labels: TutorialLabels; onGuess: (value: string) => void; onReveal: () => void; onContinue: () => void; onSubmit: () => void; onFinish: () => void; onSkip: () => void }) {
  const titles = [labels.stepOne, labels.stepTwo, labels.stepThree, labels.stepFour];
  const hints = [labels.stepOneHint, labels.stepTwoHint, labels.stepThreeHint, labels.stepFourHint];
  const canReveal = step < 3 && level < 3;
  return <section className="tutorial-game"><div className="tutorial-top"><span>{labels.training}</span><button className="tutorial-skip" onClick={onSkip}>{labels.skip}</button></div><TutorialProgress step={step} label={labels.progress} /><h2>{titles[step - 1]}</h2><p className="tutorial-hint">{hints[step - 1]}</p><DrawingCard points={points} scoreLabel={labels.points} errors={0} attemptsLabel={labels.attempts} level={Math.min(level, 3)} layerTotal={3} layerLabel={labels.layer} progressiveLabel={labels.progressive} hint={canReveal ? <HintButton onClick={onReveal} disabled={false} allRevealed={false} label={labels.reveal} disabledLabel={labels.allRevealed} cost="-15 pts" /> : null}><DrawingView drawing={drawing} level={Math.min(level, 3)} /></DrawingCard>{step === 2 && level >= 3 && <PrimaryButton onClick={onContinue} disabled={false}>{labels.continue}</PrimaryButton>}{step === 3 && <><AnswerInput value={guess} onChange={onGuess} onSubmit={onSubmit} disabled={false} label={labels.answer} placeholder={labels.typeAnswer} /><PrimaryButton onClick={onSubmit} disabled={guess.trim().length === 0}>{labels.confirm}</PrimaryButton>{notice && <p className="notice error-notice" role="status">{notice}</p>}</>}{step === 4 && <div className="tutorial-result"><GameResult answer={labels.answerValue} points={points} answerLabel={labels.answer} pointsLabel={labels.points} shareLabel={labels.share} backLabel={labels.finish} onShare={() => undefined} onBack={onFinish} showShare={false} /><p className="tutorial-note">{labels.noRanking}</p></div>}</section>;
}

export type GameId = 'tracos' | 'lexo' | 'elos' | 'nexos';
export type Language = 'pt-BR' | 'en' | 'es' | 'fr';
export type Status = 'available' | 'in_progress' | 'completed_success' | 'completed_failure' | 'unavailable';
export interface Preferences { interfaceLanguage: Language; primaryLanguage: Language; extraLanguages: Language[] }
export interface ChallengeSummary { gameId: GameId; challengeId: string; date: string; language: Language; status: Status; score?: number; length?: 5|6|7 }
export function enabledLanguages(p: Preferences): Language[] { return [...new Set([p.primaryLanguage,...p.extraLanguages])]; }
export function nextChallenge(items: ChallengeSummary[], current: Language) { return items.find(x=>x.language!==current && x.status==='in_progress') ?? items.find(x=>x.language!==current && x.status==='available'); }
export function isFinished(s: Status) { return s==='completed_success'||s==='completed_failure'; }

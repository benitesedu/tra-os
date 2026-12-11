import rawRegistry from './game-registry.json';

export type GameId = 'tracos' | 'lexo' | 'elos' | 'nexos' | 'rumo';
export type PlatformLanguage = 'pt' | 'en' | 'es' | 'fr';
export type GameEngine = 'drawing' | 'word' | 'logic';
export type ChallengeStatus = 'available' | 'in_progress' | 'completed_success' | 'completed_failure' | 'unavailable';

export type GameDefinition = {
  id: GameId;
  name: string;
  description: string;
  asset: string;
  color: string;
  route: string;
  enabled: boolean;
  playable: boolean;
  maxScore: number;
  engine: GameEngine;
  languages: PlatformLanguage[];
};

export type GameAvailability = Pick<GameDefinition, 'id' | 'enabled'>;
export type GameChallengeSummary = { gameId: GameId; challengeId: string; date: string; language: PlatformLanguage; status: ChallengeStatus; score?: number; attempts?: number };

export const gameRegistry = rawRegistry as GameDefinition[];
export const platformLanguages: PlatformLanguage[] = ['pt', 'en', 'es', 'fr'];
export const approvedLanguages: PlatformLanguage[] = ['pt', 'en', 'es'];

export function enabledLanguages(primary: PlatformLanguage, extras: PlatformLanguage[]) {
  return [...new Set([primary, ...extras])];
}

export function isFinished(status: ChallengeStatus) {
  return status === 'completed_success' || status === 'completed_failure';
}

export function nextChallenge(items: GameChallengeSummary[], current: PlatformLanguage) {
  return items.find((item) => item.language !== current && item.status === 'in_progress') ?? items.find((item) => item.language !== current && item.status === 'available');
}

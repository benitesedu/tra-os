import rawDays from '../../content/rumo/season-01/week-01/days.json';
import rawIllustration from '../../content/rumo/season-01/week-01/illustration.json';
import rawWeek from '../../content/rumo/season-01/week-01/week.json';
import type { RumoDay, RumoIllustration, RumoLocale, RumoPublicDay, RumoWeek } from './types';

export const RUMO_MAX_ATTEMPTS = 5;
export const RUMO_TEST_START = '2026-12-14';
export const rumoWeek = rawWeek as RumoWeek;
export const rumoDays = rawDays as RumoDay[];
export const rumoIllustration = rawIllustration as RumoIllustration;

export function rumoScore(errors: number, won: boolean) {
  return won ? Math.max(0, 100 - errors * 5) : 0;
}

export function publicDay(day: RumoDay): RumoPublicDay {
  const { answer: _answer, explanation: _explanation, ...safeDay } = day;
  return safeDay;
}

export function localeOrDefault(value: unknown): RumoLocale {
  return value === 'en' || value === 'es' || value === 'fr' ? value : 'pt';
}

export function dayForStage(stage: number) {
  return `${RUMO_TEST_START.slice(0, 8)}${String(14 + stage).padStart(2, '0')}`;
}

export function stageForDay(day: string) {
  const date = new Date(`${day}T12:00:00Z`);
  const weekday = date.getUTCDay();
  return weekday >= 1 && weekday <= 6 ? Math.min(5, weekday) : null;
}

export function getRumoDay(stage: number) {
  return rumoDays[Math.max(0, Math.min(rumoDays.length - 1, stage - 1))];
}

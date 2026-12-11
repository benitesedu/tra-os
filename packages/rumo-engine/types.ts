export type RumoLocale = 'pt' | 'en' | 'es' | 'fr';
export type RumoChallengeType = 'pattern' | 'sequence' | 'path' | 'ordering' | 'deduction';

export type RumoOption = {
  id: string;
  label: Record<RumoLocale, string>;
};

export type RumoDay = {
  day: number;
  layer: string;
  type: RumoChallengeType;
  kind: Record<RumoLocale, string>;
  title: Record<RumoLocale, string>;
  story: Record<RumoLocale, string>;
  clue: Record<RumoLocale, string>;
  question: Record<RumoLocale, string>;
  options: RumoOption[];
  answer: string;
  explanation: Record<RumoLocale, string>;
};

export type RumoPublicDay = Omit<RumoDay, 'answer' | 'explanation'>;

export type RumoWeek = {
  id: string;
  weekNumber: number;
  title: Record<RumoLocale, string>;
  subtitle: Record<RumoLocale, string>;
  startDate: string;
  finalDate: string;
  closeDate: string;
  illustration: string;
};

export type RumoIllustration = {
  id: string;
  viewBox: string;
  layers: string[];
  revealByDay: Record<string, string[]>;
};

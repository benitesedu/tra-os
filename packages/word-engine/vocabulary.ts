import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadModule } from 'hunspell-asm';
import { dailyIndex } from '../game-engine/index.mjs';
import ptVocabulary from '../../content/vocabulary/pt-BR.json';
import enVocabulary from '../../content/vocabulary/en.json';
import esVocabulary from '../../content/vocabulary/es.json';

const bundledVocabulary: Record<string, VocabularyEntry[]> = {
  pt: ptVocabulary as VocabularyEntry[],
  en: enVocabulary as VocabularyEntry[],
  es: esVocabulary as VocabularyEntry[],
};

export type VocabularyEntry = { id: string; word: string; translations: Record<string, string>; definitions: Record<string, string>; category?: string };
const normalizedLength = (word: string) => word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '').length;
const normalizedWord = (word: string) => word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '').toLocaleLowerCase();
const spellcheckers = new Map<string, { spell: (word: string) => boolean; suggest: (word: string) => string[] }>();
const normalizedDictionaryWords = new Map<string, Map<string, string>>();
let hunspellFactory: ReturnType<typeof loadModule> | undefined;

function dictionaryFiles(locale: string) {
  const baseName = locale === 'pt' ? 'pt-BR' : locale;
  const candidates = [
    [resolve(process.cwd(), 'content', 'dictionaries', `${baseName}.aff`), resolve(process.cwd(), 'content', 'dictionaries', `${baseName}.dic`)],
    [resolve(process.cwd(), '..', '..', 'content', 'dictionaries', `${baseName}.aff`), resolve(process.cwd(), '..', '..', 'content', 'dictionaries', `${baseName}.dic`)],
    [resolve(process.cwd(), '.next', 'server', 'content', 'dictionaries', `${baseName}.aff`), resolve(process.cwd(), '.next', 'server', 'content', 'dictionaries', `${baseName}.dic`)],
  ];
  return candidates.find(([aff, dic]) => existsSync(aff) && existsSync(dic));
}

function normalizedWordsFromDictionary(dicPath: string) {
  const words = new Map<string, string>();
  const lines = readFileSync(dicPath, 'utf8').split(/\r?\n/);
  for (const line of lines.slice(1)) {
    const word = line.split('/', 1)[0].trim();
    const normalized = normalizedWord(word);
    if (normalized) words.set(normalized, word);
  }
  return words;
}

function dictionaryWordsFor(locale: string) {
  const existing = normalizedDictionaryWords.get(locale);
  if (existing) return existing;
  const files = dictionaryFiles(locale);
  if (!files) return undefined;
  const words = normalizedWordsFromDictionary(files[1]);
  normalizedDictionaryWords.set(locale, words);
  return words;
}

function readFile(locale: string) {
  const bundled = bundledVocabulary[locale];
  if (bundled) return bundled;
  const fileName = locale === 'pt' ? 'pt-BR.json' : `${locale}.json`;
  const candidates = [
    resolve(process.cwd(), 'content', 'vocabulary', fileName),
    resolve(process.cwd(), '..', '..', 'content', 'vocabulary', fileName),
  ];
  const file = candidates.find((candidate) => existsSync(candidate));
  if (!file) throw new Error(`Missing Lexo vocabulary: ${fileName}`);
  const value = JSON.parse(readFileSync(file, 'utf8')) as unknown;
  if (!Array.isArray(value) || value.length === 0) throw new Error(`Invalid Lexo vocabulary: ${fileName}`);
  return value as VocabularyEntry[];
}

async function spellcheckerFor(locale: string) {
  const existing = spellcheckers.get(locale);
  if (existing) return existing;
  const baseName = locale === 'pt' ? 'pt-BR' : locale;
  const files = dictionaryFiles(locale);
  if (!files) throw new Error(`Missing word dictionary: ${baseName}`);
  hunspellFactory ||= loadModule();
  const factory = await hunspellFactory;
  const affPath = factory.mountBuffer(readFileSync(files[0]), `${baseName}.aff`);
  const dicPath = factory.mountBuffer(readFileSync(files[1]), `${baseName}.dic`);
  const spellchecker = factory.create(affPath, dicPath);
  spellcheckers.set(locale, spellchecker);
  return spellchecker;
}

export function lexoEntryForDay(day: string, locale: string) {
  const canonical = readFile('pt');
  const localized = readFile(locale);
  const byId = new Map(localized.map((entry) => [entry.id, entry]));
  const concept = canonical[dailyIndex(day, locale, canonical.length)];
  const localizedConcept = byId.get(concept.id);
  if (!localizedConcept) throw new Error(`Missing Lexo translation: ${concept.id}/${locale}`);
  return { entry: concept, word: localizedConcept.word };
}

export async function isVocabularyWord(word: string, locale: string) {
  return (await vocabularyWordForInput(word, locale)) !== null;
}

export async function vocabularyWordForInput(word: string, locale: string) {
  const normalized = normalizedWord(word);
  if (!normalized) return null;
  const entries = readFile(locale);
  const entry = entries.find((item) => normalizedWord(item.word) === normalized);
  try {
    const spellchecker = await spellcheckerFor(locale);
    if (spellchecker.spell(word)) return word;
    const suggestion = spellchecker.suggest(word).find((item) => normalizedWord(item) === normalized);
    if (suggestion) return suggestion;
  } catch {
    // The dictionary files are optional in serverless deployments.
  }
  return entry?.word || dictionaryWordsFor(locale)?.get(normalized) || null;
}

export function elosEntriesForDay(day: string, locale: string) {
  const canonical = readFile('pt');
  const localized = readFile(locale);
  const byId = new Map(localized.map((entry) => [entry.id, entry]));
  const localizedEntries = canonical
    .map((entry) => ({ entry, word: byId.get(entry.id)?.word || '' }))
    .filter((item) => typeof item.word === 'string' && normalizedLength(item.word) > 0);
  const groups = new Map<number, typeof localizedEntries>();
  for (const item of localizedEntries) {
    const length = normalizedLength(item.word);
    const group = groups.get(length) || [];
    group.push(item);
    groups.set(length, group);
  }
  const availableGroups = [...groups.entries()].filter(([, group]) => group.length >= 2).sort(([left], [right]) => left - right).map(([, group]) => group);
  if (availableGroups.length === 0) throw new Error(`No Elos word pair available for ${locale}`);
  const group = availableGroups[dailyIndex(day, locale, availableGroups.length)];
  const start = (Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000) * 2) % group.length;
  return [group[start], group[(start + 1) % group.length]] as const;
}

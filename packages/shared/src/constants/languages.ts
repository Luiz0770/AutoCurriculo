import type { LanguageLevel } from '../types/resume.types';

/**
 * 33 idiomas suportados pela Gupy. O `key` bate exatamente com o
 * atributo `data-key` do <li> no dropdown da Gupy e é o que armazenamos
 * na coluna `languages.language`. O `label` é só apresentação (pt-BR).
 *
 * Notas de grafia (sic):
 *   - 'japonese' (e não 'japanese') é a chave real da Gupy.
 *   - 'uzbekistan' (e não 'uzbek') é a chave real da Gupy.
 * Português NÃO está na lista — Gupy não oferece pt-BR como idioma adicionável.
 */
export const GUPY_LANGUAGE_OPTIONS: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'arabic',         label: 'Árabe' },
  { key: 'bengali',        label: 'Bengali' },
  { key: 'kazakh',         label: 'Cazaque' },
  { key: 'chinese',        label: 'Chinês' },
  { key: 'korean',         label: 'Coreano' },
  { key: 'haitian_creole', label: 'Crioulo Haitiano' },
  { key: 'kurdish',        label: 'Curdo' },
  { key: 'spanish',        label: 'Espanhol' },
  { key: 'french',         label: 'Francês' },
  { key: 'greek',          label: 'Grego' },
  { key: 'hindi',          label: 'Hindi' },
  { key: 'hungarian',      label: 'Húngaro' },
  { key: 'english',        label: 'Inglês' },
  { key: 'italian',        label: 'Italiano' },
  { key: 'japonese',       label: 'Japonês' },
  { key: 'javanese',       label: 'Javanês' },
  { key: 'lahnda',         label: 'Lahnda' },
  { key: 'malay',          label: 'Malaio' },
  { key: 'dutch',          label: 'Holandês' },
  { key: 'nepali',         label: 'Nepalês' },
  { key: 'persian',        label: 'Persa' },
  { key: 'polish',         label: 'Polonês' },
  { key: 'romanian',       label: 'Romeno' },
  { key: 'russian',        label: 'Russo' },
  { key: 'serbo_croatian', label: 'Servo-Croata' },
  { key: 'somali',         label: 'Somali' },
  { key: 'swedish',        label: 'Sueco' },
  { key: 'thai',           label: 'Tailandês' },
  { key: 'czech',          label: 'Tcheco' },
  { key: 'turkish',        label: 'Turco' },
  { key: 'ukrainian',      label: 'Ucraniano' },
  { key: 'uzbekistan',     label: 'Uzbeque' },
  { key: 'vietnamese',     label: 'Vietnamita' },
];

/** Lookup label-por-key (UI: lista de idiomas cadastrados). */
export const GUPY_LANGUAGE_LABEL: Record<string, string> = Object.fromEntries(
  GUPY_LANGUAGE_OPTIONS.map((o) => [o.key, o.label]),
);

/** Mapeia o nível em pt-BR (enum do banco) para o `data-key` da Gupy. */
export const GUPY_LEVEL_KEY: Record<LanguageLevel, string> = {
  basico: 'basic',
  intermediario: 'intermediate',
  avancado: 'advanced',
  fluente: 'fluent',
};

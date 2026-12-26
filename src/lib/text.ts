const COMBINING_DIACRITICS = /[̀-ͯ]/g;

export function foldDiacritics(text: string): string {
  return text.normalize("NFD").replace(COMBINING_DIACRITICS, "");
}

export function normalizeText(text: string): string {
  return foldDiacritics(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const SYMBOL_NAMES = [
  { label: "C#", word: "csharp", pattern: /\bc(?:#|[ -]?sharp\b)/gi },
  { label: "F#", word: "fsharp", pattern: /\bf(?:#|[ -]?sharp\b)/gi },
  { label: "C++", word: "cpp", pattern: /\bc\+\+/gi },
  { label: ".NET", word: "dotnet", pattern: /\.net\b|\bnet(?=\s+(?:core|framework|developer|engineer|v[yý]voj|program))/gi },
];
const LONGEST_WHOLE_WORD_ONLY_TERM = 2;
const JAVA = "java";
const JAVA_BUT_NOT_JAVASCRIPT = /java(?!script)/;

export function normalizeTechText(text: string): string {
  return normalizeText(SYMBOL_NAMES.reduce((spelled, { pattern, word }) => spelled.replace(pattern, ` ${word} `), text));
}

export const techLabel = (word: string): string => SYMBOL_NAMES.find((name) => name.word === word)?.label ?? word;

export function mentionsTerm(normalizedText: string, normalizedTerm: string): boolean {
  if (!normalizedTerm) return false;
  if (normalizedTerm === JAVA) return JAVA_BUT_NOT_JAVASCRIPT.test(normalizedText);
  if (normalizedTerm.length > LONGEST_WHOLE_WORD_ONLY_TERM) return normalizedText.includes(normalizedTerm);
  const spellings = [normalizedTerm, `${normalizedTerm}lang`];
  return normalizedText.split(" ").some((word) => spellings.includes(word));
}

const UNGROUPED_AMOUNT = /\d{5,}/g;
const THOUSANDS_BOUNDARY = /\B(?=(\d{3})+$)/g;
const HYPHEN_BETWEEN_AMOUNTS = /(\d)\s*-\s*(?=\d)/g;
const NO_BREAK_SPACE = "\u00a0";

export function readableSalary(salary: string): string {
  return salary
    .replace(UNGROUPED_AMOUNT, (amount) => amount.replace(THOUSANDS_BOUNDARY, NO_BREAK_SPACE))
    .replace(HYPHEN_BETWEEN_AMOUNTS, "$1–");
}

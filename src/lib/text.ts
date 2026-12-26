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

const UNGROUPED_AMOUNT = /\d{5,}/g;
const THOUSANDS_BOUNDARY = /\B(?=(\d{3})+$)/g;
const HYPHEN_BETWEEN_AMOUNTS = /(\d)\s*-\s*(?=\d)/g;
const NO_BREAK_SPACE = "\u00a0";

export function readableSalary(salary: string): string {
  return salary
    .replace(UNGROUPED_AMOUNT, (amount) => amount.replace(THOUSANDS_BOUNDARY, NO_BREAK_SPACE))
    .replace(HYPHEN_BETWEEN_AMOUNTS, "$1–");
}

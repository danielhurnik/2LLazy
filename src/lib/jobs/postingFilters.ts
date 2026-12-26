export const ALL_OPTION = "ALL";

export interface PostingFilters {
  source: string;
  position: string;
  hasSalary: boolean;
}

export interface FilterablePosting {
  title: string;
  company: string;
  source: string;
  salary?: string | null;
}

export function matchesPosting(posting: FilterablePosting, { source, position, hasSalary }: PostingFilters): boolean {
  if (source !== ALL_OPTION && posting.source !== source) return false;
  if (hasSalary && !posting.salary) return false;
  const term = position.trim().toLowerCase();
  return !term || posting.title.toLowerCase().includes(term) || posting.company.toLowerCase().includes(term);
}

export function readPostingFilters(params: URLSearchParams): PostingFilters {
  return {
    source: params.get("source") ?? ALL_OPTION,
    position: params.get("position") ?? "",
    hasSalary: params.get("hasSalary") === "true",
  };
}

export function postingFilterParams({ source, position, hasSalary }: PostingFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (source !== ALL_OPTION) params.set("source", source);
  if (position) params.set("position", position);
  if (hasSalary) params.set("hasSalary", "true");
  return params;
}

export const distinctSources = (postings: Pick<FilterablePosting, "source">[]): string[] =>
  Array.from(new Set(postings.map(({ source }) => source))).sort();

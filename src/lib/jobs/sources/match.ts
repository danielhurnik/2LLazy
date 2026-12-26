import { mentionsTerm, normalizeTechText } from "@/lib/text";
import { tokens } from "../score";
import type { SearchRequest } from "./types";

export function titleMatches(title: string, request: Pick<SearchRequest, "query" | "intent">): boolean {
  const normalizedTitle = normalizeTechText(title);
  const wanted = [request.query, ...request.intent.includedTitles].map(normalizeTechText);
  return [...wanted, ...tokens(request.query)].some((term) => mentionsTerm(normalizedTitle, term));
}

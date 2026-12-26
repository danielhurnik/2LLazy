import * as cheerio from "cheerio";
import { normalizeText } from "@/lib/text";
import { absoluteUrl, collapseWhitespace } from "../http";
import type { Listing } from "./types";

const CARD_LINK_SELECTOR = "a[data-testid='advert-link'][href]";
const CARD_SELECTOR = "[class*='StackItem']";
const CARD_FIELD_SELECTOR = "li";
const FIELD_LABELS = { location: "lokalita", company: "nazev firmy", salary: "plat", employment: "typ uvazku" } as const;

interface CardFields {
  location?: string;
  company?: string;
  salary?: string;
  workType?: string;
}

function labelledValue(text: string): [string, string] | null {
  const separator = text.indexOf(":");
  if (separator === -1) return null;
  return [normalizeText(text.slice(0, separator)), collapseWhitespace(text.slice(separator + 1))];
}

function cardFields($: cheerio.CheerioAPI, card: cheerio.Cheerio<import("domhandler").AnyNode>): CardFields {
  const fields: CardFields = {};
  card.find(CARD_FIELD_SELECTOR).each((_, item) => {
    const parsed = labelledValue(collapseWhitespace($(item).text()));
    if (!parsed) return;
    const [label, value] = parsed;
    if (label === FIELD_LABELS.location) fields.location = value;
    else if (label === FIELD_LABELS.company) fields.company = value;
    else if (label === FIELD_LABELS.salary) fields.salary = value;
    else if (label === FIELD_LABELS.employment) fields.workType = value;
  });
  return fields;
}

export function advertCardListings($: cheerio.CheerioAPI, baseUrl: string): Listing[] {
  const listings: Listing[] = [];
  const seen = new Set<string>();
  $(CARD_LINK_SELECTOR).each((_, anchor) => {
    const link = $(anchor);
    const url = absoluteUrl(link.attr("href"), baseUrl);
    const title = collapseWhitespace(link.text());
    if (!url || !title || seen.has(url)) return;
    seen.add(url);
    listings.push({ url, title, ...cardFields($, link.closest(CARD_SELECTOR)) });
  });
  return listings;
}

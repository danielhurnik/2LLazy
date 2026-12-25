import { isPlaywrightEnabled, pwFetchHtml } from "@/lib/scrapers/playwright-browser";
import * as cheerio from "cheerio";
import { MS_PER_DAY } from "@/lib/time";
import { absoluteUrl, blockText, collapseWhitespace, fetchHtml, HttpError, mainText, robotsAllows, RobotsBlockedError } from "../http";
import { advertCardListings } from "./advertCards";
import { cityAsPathSegment } from "./citySlug";
import { emailApplyPath, emailsInHtml } from "./contact";
import { jobPostingsIn, type JsonLdJobPosting } from "./jsonld";
import type { FetchContext, JobSource, Listing, RawJob } from "./types";

const BASE = "https://www.jobs.cz";
const BETA_HOST = "beta.jobs.cz";
const QUICK_SEARCH_PAGES = 1;
const DEEP_SEARCH_PAGES = 3;
const MONTH_PREFIX_LENGTH = 3;
const MIN_COMPLETE_DESCRIPTION_LENGTH = 200;
const REMOTE = "Remote";
const GONE_STATUSES = new Set([404, 410]);

const CZECH_MONTHS = ["ledna", "února", "března", "dubna", "května", "června", "července", "srpna", "září", "října", "listopadu", "prosince"];
const CZECH_DAY_AND_MONTH = /^(\d{1,2})\.\s*([a-záéíóúůýčďěňřšťž]+)/i;
const LOCATION_HINT = /praha|brno|ostrava|plzeň|olomouc|liberec|remote|home\s?office|,/i;

const RESULT_CARD_SELECTOR = "article.SearchResultCard, article[class*='SearchResultCard']";
const BRANDED_DESCRIPTION_SELECTOR = ".cp-detail__content, .m-detail__description";
const WIDGET_DETAIL_SELECTOR = "#vacancy-detail";
const NATIVE_DESCRIPTION_SELECTOR = "[data-jobad='body'], [data-test='jd-body-richtext'], .RichContent";
const RENDERED_DETAIL_SELECTOR = `${BRANDED_DESCRIPTION_SELECTOR}, ${NATIVE_DESCRIPTION_SELECTOR}`;

export function parseCzechDate(text: string, now = new Date()): Date | undefined {
  const match = text.trim().match(CZECH_DAY_AND_MONTH);
  if (!match) return undefined;
  const [, day, monthName] = match;
  const monthPrefix = monthName.toLowerCase().slice(0, MONTH_PREFIX_LENGTH);
  const month = CZECH_MONTHS.findIndex((name) => name.startsWith(monthPrefix));
  if (month === -1) return undefined;
  const date = new Date(now.getFullYear(), month, Number(day));
  const isInTheFuture = date.getTime() > now.getTime() + MS_PER_DAY;
  if (isInTheFuture) date.setFullYear(now.getFullYear() - 1);
  return date;
}

export function searchUrl(query: string, city: string, page: number): string {
  const params = new URLSearchParams();
  params.append("q[]", query);
  if (page > 1) params.set("page", String(page));
  return `${BASE}/prace/${cityAsPathSegment(city)}?${params.toString()}`;
}

function cardListings($: cheerio.CheerioAPI): Listing[] {
  const listings: Listing[] = [];
  $(RESULT_CARD_SELECTOR).each((_, element) => {
    const card = $(element);
    const link = card.find("a[data-jobad-id]").first();
    const url = absoluteUrl(link.attr("href"), BASE);
    const title = collapseWhitespace(link.text());
    if (!url || !title) return;

    const footerItems = card
      .find("[class*='footerItem'], footer li")
      .map((_, item) => collapseWhitespace($(item).text()))
      .get();
    const company =
      card.find("[class*='companyName'], [data-test*='company' i]").first().text().trim() ||
      card.find(".SearchResultCard__logo img").attr("alt")?.trim() ||
      footerItems[0] ||
      "";
    const location =
      card.find("[data-test*='locality' i], [class*='locality' i]").first().text().trim() ||
      footerItems.find((item) => LOCATION_HINT.test(item)) ||
      "";
    const salary = collapseWhitespace(card.find("[class*='salary' i], [data-test*='salary' i]").first().text()) || undefined;
    const postedAt = parseCzechDate(card.find("[class*='status']").first().text());

    listings.push({ url, title, company, location, salary, postedAt });
  });
  return listings;
}

function isBetaPage(pageUrl: string): boolean {
  return new URL(pageUrl).hostname === BETA_HOST;
}

export function searchPageListings($: cheerio.CheerioAPI, pageUrl: string): Listing[] {
  return isBetaPage(pageUrl) ? advertCardListings($, pageUrl) : cardListings($);
}

async function assertRobotsAllowRedirectTarget(pageUrl: string): Promise<void> {
  if (isBetaPage(pageUrl) && !(await robotsAllows(pageUrl))) throw new RobotsBlockedError(pageUrl);
}

function metaDescription($: cheerio.CheerioAPI): string {
  return (
    $("meta[property='og:description']").attr("content")?.trim() ||
    $("meta[name='description']").attr("content")?.trim() ||
    ""
  );
}

function isComplete(description: string): boolean {
  return description.length >= MIN_COMPLETE_DESCRIPTION_LENGTH;
}

function descriptionBody($: cheerio.CheerioAPI): string {
  const candidates = [
    blockText($, BRANDED_DESCRIPTION_SELECTOR),
    blockText($, NATIVE_DESCRIPTION_SELECTOR),
    blockText($, WIDGET_DETAIL_SELECTOR),
  ];
  return candidates.find(isComplete) ?? "";
}

interface ServerRenderedDetail {
  body: string;
  meta: string;
  emails: string[];
  posting?: JsonLdJobPosting;
}

export function serverRenderedDetail($: cheerio.CheerioAPI): ServerRenderedDetail {
  const posting = jobPostingsIn($)[0];
  return {
    body: descriptionBody($) || (posting?.description ?? ""),
    meta: metaDescription($),
    emails: [posting?.email ?? "", ...emailsInHtml($)],
    posting,
  };
}

async function fetchServerRenderedDetail(listing: Listing, ctx: FetchContext): Promise<ServerRenderedDetail> {
  try {
    const { $ } = await fetchHtml(listing.url, { signal: ctx.signal });
    return serverRenderedDetail($);
  } catch (err) {
    if (err instanceof HttpError && GONE_STATUSES.has(err.status)) throw err;
    ctx.log(`detail fetch failed for ${listing.url}: ${String(err)}`);
    return { body: "", meta: "", emails: [] };
  }
}

async function clientRenderedDescription(listing: Listing, ctx: FetchContext): Promise<{ body: string; emails: string[] }> {
  try {
    const $ = cheerio.load(await pwFetchHtml(listing.url, RENDERED_DETAIL_SELECTOR));
    return { body: descriptionBody($) || mainText($), emails: emailsInHtml($) };
  } catch (err) {
    ctx.log(`playwright detail failed for ${listing.url}: ${String(err)}`);
    return { body: "", emails: [] };
  }
}

function listingSummary(listing: Listing): string {
  return [listing.title, listing.company, listing.location].filter(Boolean).join(" — ");
}

export const jobsczSource: JobSource = {
  id: "jobscz",
  label: "Jobs.cz",
  source: "JOBSCZ",
  countries: ["CZ"],

  async *list(ctx) {
    const { query, city, deepSearch } = ctx.request;
    const maxPages = deepSearch ? DEEP_SEARCH_PAGES : QUICK_SEARCH_PAGES;
    for (let page = 1; page <= maxPages; page++) {
      const { $, url } = await fetchHtml(searchUrl(query, city, page), { signal: ctx.signal });
      await assertRobotsAllowRedirectTarget(url);
      const listings = searchPageListings($, url);
      ctx.log(`page ${page}: ${listings.length} cards`);
      if (listings.length === 0) return;
      yield listings;
    }
  },

  async detail(listing, ctx): Promise<RawJob | null> {
    const { body, meta, emails, posting } = await fetchServerRenderedDetail(listing, ctx);
    let description = isComplete(body) ? body : "";
    if (!description && isPlaywrightEnabled()) {
      const rendered = await clientRenderedDescription(listing, ctx);
      description = rendered.body;
      emails.push(...rendered.emails);
    }

    return {
      title: listing.title,
      company: listing.company ?? "",
      location: listing.location,
      description: description || meta || listingSummary(listing),
      url: listing.url,
      source: "JOBSCZ",
      salary: listing.salary ?? posting?.salary,
      workType: posting?.remote ? REMOTE : listing.workType,
      postedAt: listing.postedAt ?? posting?.postedAt,
      applyPath: emailApplyPath(listing.url, emails),
    };
  },
};

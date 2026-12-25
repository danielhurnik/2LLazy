import { fetchHtml } from "../http";
import { advertCardListings } from "./advertCards";
import { cityAsPathSegment } from "./citySlug";
import { emailApplyPath, emailsInHtml } from "./contact";
import { jobPostingsIn } from "./jsonld";
import type { FetchContext, JobSource, Listing, RawJob } from "./types";

const BASE = "https://www.prace.cz";
const MIN_COMPLETE_DESCRIPTION_LENGTH = 200;

export function searchUrl(query: string, city: string): string {
  const params = new URLSearchParams();
  params.append("q[]", query);
  return `${BASE}/nabidky/${cityAsPathSegment(city)}?${params.toString()}`;
}

function listingSummary(listing: Listing): string {
  return [listing.title, listing.company, listing.location].filter(Boolean).join(" — ");
}

export const praceczSource: JobSource = {
  id: "pracecz",
  label: "Prace.cz",
  source: "WEB",
  countries: ["CZ"],

  async *list(ctx) {
    const { query, city } = ctx.request;
    const { $ } = await fetchHtml(searchUrl(query, city), { signal: ctx.signal });
    const listings = advertCardListings($, BASE);
    ctx.log(`${listings.length} cards`);
    if (listings.length > 0) yield listings;
  },

  async detail(listing, ctx: FetchContext): Promise<RawJob | null> {
    const { $ } = await fetchHtml(listing.url, { signal: ctx.signal });
    const posting = jobPostingsIn($)[0];
    const description = posting?.description ?? "";
    return {
      title: posting?.title || listing.title,
      company: posting?.company || listing.company || "",
      location: posting?.location || listing.location,
      description: description.length >= MIN_COMPLETE_DESCRIPTION_LENGTH ? description : description || listingSummary(listing),
      url: listing.url,
      source: "WEB",
      salary: listing.salary ?? posting?.salary,
      workType: posting?.remote ? "Remote" : listing.workType,
      postedAt: posting?.postedAt,
      applyPath: emailApplyPath(listing.url, [posting?.email ?? "", ...emailsInHtml($)]),
    };
  },
};

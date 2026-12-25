import { afterEach, describe, it, expect, vi } from "vitest";
import * as cheerio from "cheerio";
import { fetchHtml, robotsAllows } from "@/lib/jobs/http";
import { jobsczSource, searchPageListings, serverRenderedDetail } from "@/lib/jobs/sources/jobscz";
import type { FetchContext, Listing } from "@/lib/jobs/sources/types";

vi.mock("@/lib/jobs/http", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/jobs/http")>()),
  fetchHtml: vi.fn(),
  robotsAllows: vi.fn(),
}));

const BETA_SEARCH_URL = "https://beta.jobs.cz/prace/praha/?keywords%5B%5D=react";
const WWW_SEARCH_URL = "https://www.jobs.cz/prace/praha/?q%5B%5D=react";

const BETA_PAGE = `<div data-testid="search-results-section-stack">
  <div class="StackItem"><article id="advert-9588f5a1-5f6c-48f1-bf47-83d830746f6b">
    <header><h2 data-testid="job-card-title"><a data-testid="advert-link" href="/firma/avenga/nabidka/9588f5a1-5f6c-48f1-bf47-83d830746f6b/?rps=2233">PHP Senior Developer</a></h2>
    <div><span>Včerejší nabídka</span></div></header>
    <ul>
      <li><span class="accessibility-hidden">Lokalita<!-- -->:</span><span>Praha-Libeň</span></li>
      <li><span class="accessibility-hidden">Název firmy<!-- -->:</span><span>Avenga Czechia s.r.o.</span></li>
      <li><span class="accessibility-hidden">Plat<!-- -->:</span><span>70 000 – 110 000 Kč/měsíc</span></li>
      <li><span class="accessibility-hidden">Typ úvazku<!-- -->:</span><span>Plný úvazek</span></li>
    </ul>
    <ul data-testid="search-results-item-highlights"><li>Práce převážně z domova</li></ul>
    <footer><ul><li><a href="https://www.atmoskop.cz/">52 hodnocení na Atmoskop.cz</a></li></ul></footer>
  </article></div>
  <div class="StackItem"><article><h2><a data-testid="advert-link" href="https://alpiq.jobs.cz/pd/594106e9-1aff-4dc4-9cc8-3018595e9ddf?rps=2233">Scheduler</a></h2></article></div>
</div>`;

const WWW_PAGE = `<article class="SearchResultCard">
  <h2><a data-jobad-id="2001579992" href="https://www.jobs.cz/rpd/2001579992/">React Developer</a></h2>
  <footer><ul><li class="SearchResultCard__footerItem">Acme</li><li class="SearchResultCard__footerItem">Praha – Chodov</li></ul></footer>
</article>`;

const DESCRIPTION = "Hledáme vývojáře do týmu. ".repeat(12).trim();
const BETA_DETAIL_PAGE = `<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "JobPosting",
  title: ".NET Fullstack Developer",
  description: `<p>${DESCRIPTION}</p>`,
  datePosted: "2026-12-20",
  hiringOrganization: { "@type": "Organization", name: "acantha, s.r.o." },
})}</script>`;

const context: FetchContext = {
  request: {
    query: "react",
    city: "Prague",
    country: "CZ",
    skillLevel: "",
    deepSearch: false,
    salaryMin: null,
    salaryMax: null,
    intent: {} as FetchContext["request"]["intent"],
  },
  log: () => {},
};

async function listedJobs(): Promise<Listing[]> {
  const listings: Listing[] = [];
  for await (const page of jobsczSource.list(context)) listings.push(...page);
  return listings;
}

afterEach(() => vi.clearAllMocks());

describe("jobs.cz search pages", () => {
  it("reads beta cards and resolves their links against the beta host", () => {
    const listings = searchPageListings(cheerio.load(BETA_PAGE), BETA_SEARCH_URL);
    expect(listings).toEqual([
      {
        url: "https://beta.jobs.cz/firma/avenga/nabidka/9588f5a1-5f6c-48f1-bf47-83d830746f6b/?rps=2233",
        title: "PHP Senior Developer",
        company: "Avenga Czechia s.r.o.",
        location: "Praha-Libeň",
        salary: "70 000 – 110 000 Kč/měsíc",
        workType: "Plný úvazek",
      },
      { url: "https://alpiq.jobs.cz/pd/594106e9-1aff-4dc4-9cc8-3018595e9ddf?rps=2233", title: "Scheduler" },
    ]);
  });

  it("still reads the www cards", () => {
    const listings = searchPageListings(cheerio.load(WWW_PAGE), WWW_SEARCH_URL);
    expect(listings).toHaveLength(1);
    expect(listings[0]).toMatchObject({ url: "https://www.jobs.cz/rpd/2001579992/", title: "React Developer", location: "Praha – Chodov" });
  });
});

describe("jobs.cz redirect to the beta site", () => {
  it("lists beta jobs when robots.txt is opted in", async () => {
    vi.mocked(fetchHtml).mockResolvedValue({ $: cheerio.load(BETA_PAGE), url: BETA_SEARCH_URL });
    vi.mocked(robotsAllows).mockResolvedValue(true);
    expect(await listedJobs()).toHaveLength(2);
  });

  it("fails with the robots.txt reason instead of returning an empty result", async () => {
    vi.mocked(fetchHtml).mockResolvedValue({ $: cheerio.load(BETA_PAGE), url: BETA_SEARCH_URL });
    vi.mocked(robotsAllows).mockResolvedValue(false);
    await expect(listedJobs()).rejects.toThrow(/robots\.txt disallows https:\/\/beta\.jobs\.cz/);
  });
});

describe("jobs.cz beta detail pages", () => {
  it("takes the description and posting date from the schema.org data", () => {
    const { body, posting } = serverRenderedDetail(cheerio.load(BETA_DETAIL_PAGE));
    expect(body).toBe(DESCRIPTION);
    expect(posting?.postedAt).toEqual(new Date("2026-12-20"));
  });
});

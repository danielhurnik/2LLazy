"use client";

import { useState, useRef, useEffect } from "react";
import { Box, ButtonBase, LinearProgress, Skeleton, Typography } from "@mui/material";
import { JobCard } from "@/components/jobs/JobCard";
import { ALL_OPTION, JobFilterPanel, type JobFilters, DEFAULT_JOB_FILTERS } from "@/components/jobs/JobFilterBar";
import { ErrorAlertList } from "@/components/ui/ErrorAlertList";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkippedBoardsNote } from "@/components/jobs/SkippedBoardsNote";
import { useJobDismissal } from "@/components/jobs/useJobDismissal";
import type { JobItem } from "@/types";
import { useScrapeProgress, PROGRESS_DONE_EMPTY, PROGRESS_STOPPED } from "@/context/ScrapeProgressContext";
import { isSupportedCountry, type CountryCode } from "@/lib/jobs/sources/types";
import { indexLayoutSx, linkSx, listRowSx, ui } from "@/theme/tokens";
import { ANY_LEVEL, SearchForm } from "./SearchForm";

const EXAMPLE_QUERIES = ["React developer", "Data engineer", "Java backend", "QA automation"];
const SEARCH_SESSION_KEY = "job_search_session";
const STORED_DESCRIPTION_LENGTH = 300;
const SKELETON_ROW_COUNT = 3;

interface StoredSearchSession {
  jobs?: JobItem[];
  query?: string;
  city?: string;
  country?: string;
  skillLevel?: string;
  deepSearch?: boolean;
  progress?: string | null;
  errors?: string[];
}

interface FavouriteToggleResult {
  id: string;
  favourited: boolean;
}

function readSearchSession(): StoredSearchSession | null {
  try {
    const saved = sessionStorage.getItem(SEARCH_SESSION_KEY);
    return saved ? (JSON.parse(saved) as StoredSearchSession) : null;
  } catch {
    return null;
  }
}

function mergeIntoSearchSession(patch: StoredSearchSession) {
  try {
    sessionStorage.setItem(SEARCH_SESSION_KEY, JSON.stringify({ ...readSearchSession(), ...patch }));
  } catch {
    return;
  }
}

function salaryMidpoint(salary: string): number | null {
  const amounts =
    salary
      .match(/[\d\s]+/g)
      ?.map((n) => parseInt(n.replace(/\s/g, ""), 10))
      .filter((n) => !isNaN(n) && n > 0) ?? [];
  if (amounts.length === 0) return null;
  return amounts.reduce((sum, n) => sum + n, 0) / amounts.length;
}

function matchesSalaryRange(job: JobItem, { salaryMin, salaryMax }: JobFilters): boolean {
  if (!salaryMin && !salaryMax) return true;
  if (!job.salary) return false;
  const midpoint = salaryMidpoint(job.salary);
  if (midpoint === null) return true;
  if (salaryMin && midpoint < parseInt(salaryMin, 10)) return false;
  if (salaryMax && midpoint > parseInt(salaryMax, 10)) return false;
  return true;
}

function matchesFilters(job: JobItem, filters: JobFilters): boolean {
  if (filters.source !== ALL_OPTION && job.source !== filters.source) return false;
  if (filters.hasSalary && !job.salary) return false;
  if (filters.workType !== ALL_OPTION && job.workType && job.workType !== filters.workType) return false;
  if (filters.city.trim() && !job.location.toLowerCase().includes(filters.city.toLowerCase())) return false;
  if (!matchesSalaryRange(job, filters)) return false;
  if (filters.position.trim()) {
    const position = filters.position.toLowerCase();
    const matchesTitleOrCompany =
      job.title.toLowerCase().includes(position) || job.company.toLowerCase().includes(position);
    if (!matchesTitleOrCompany) return false;
  }
  return true;
}

const bySimilarityDescending = (a: JobItem, b: JobItem) => (b.similarity ?? 0) - (a.similarity ?? 0);

function describeSearchStatus(
  scraping: boolean,
  progress: string | null,
  sourceProgress: { done: number; total: number } | null,
  foundCount: number,
): string | null {
  if (!scraping) return progress === PROGRESS_STOPPED ? progress : null;
  const boardsPending = sourceProgress && sourceProgress.done < sourceProgress.total;
  return [
    progress,
    boardsPending && `${sourceProgress.done}/${sourceProgress.total} boards done`,
    foundCount > 0 && `${foundCount} found`,
  ]
    .filter(Boolean)
    .join(" · ");
}

async function requestFavouriteToggle(jobId: string): Promise<FavouriteToggleResult> {
  const res = await fetch("/api/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `mutation Fav($jobId: ID!) { toggleFavourite(jobId: $jobId) { id favourited } }`,
      variables: { jobId },
    }),
  });
  const data = await res.json();
  if (data.errors) throw new Error(data.errors[0].message);
  return data.data.toggleFavourite;
}

const describeResultCount = (count: number) => (count === 1 ? "1 result" : `${count} results`);

function ExampleQueries({ onPick }: { onPick: (query: string) => void }) {
  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 2.5, rowGap: 1 }}>
        <Typography>Try</Typography>
        {EXAMPLE_QUERIES.map((query) => (
          <ButtonBase key={query} onClick={() => onPick(query)} sx={{ ...linkSx, fontSize: "0.9375rem" }}>
            {query}
          </ButtonBase>
        ))}
      </Box>
      <Typography variant="body2" sx={{ mt: 1.5, color: ui.textMuted }}>
        A search takes about a minute and keeps running if you switch pages.
      </Typography>
    </>
  );
}

function ResultSkeletons() {
  return Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
    <Box key={index} sx={listRowSx}>
      <Skeleton variant="text" width="46%" height={26} />
      <Skeleton variant="text" width="32%" height={22} />
      <Skeleton variant="text" width="70%" height={22} sx={{ mt: 1 }} />
      <Skeleton variant="text" width="64%" height={22} />
    </Box>
  ));
}

interface SearchClientProps {
  defaultCountry: CountryCode;
  defaultCity: string;
}

export function SearchClient({ defaultCountry, defaultCity }: SearchClientProps) {
  const queryInputRef = useRef<HTMLInputElement>(null);
  const cityInputRef = useRef<HTMLInputElement>(null);
  const [country, setCountry] = useState<CountryCode>(defaultCountry);
  const [skillLevel, setSkillLevel] = useState(ANY_LEVEL);
  const [deepSearch, setDeepSearch] = useState(false);
  const {
    scraping, scrapePercent, sourceProgress, skippedSources,
    progress, setProgress, jobs, setJobs, errors, setErrors,
    startSearch, stopSearch,
  } = useScrapeProgress();
  const [dismissedSkips, setDismissedSkips] = useState<string[] | null>(null);
  const dismissal = useJobDismissal({ setJobs, setErrors });
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [filters, setFilters] = useState<JobFilters>(DEFAULT_JOB_FILTERS);

  useEffect(() => {
    const saved = readSearchSession();
    if (!saved) return;
    if (saved.query && queryInputRef.current) queryInputRef.current.value = saved.query;
    if (saved.city && cityInputRef.current) cityInputRef.current.value = saved.city;
    if (saved.country && isSupportedCountry(saved.country)) setCountry(saved.country);
    if (saved.skillLevel) setSkillLevel(saved.skillLevel);
    if (saved.deepSearch !== undefined) setDeepSearch(saved.deepSearch);
    const liveSearchStateExists = scraping || jobs.length > 0;
    if (liveSearchStateExists) return;
    if (saved.jobs?.length) {
      setJobs(saved.jobs.map((job) => ({ ...job, description: job.description ? job.description + "…" : "" })));
    }
    if (saved.progress === PROGRESS_DONE_EMPTY || saved.progress === PROGRESS_STOPPED) setProgress(saved.progress);
    if (saved.errors?.length) setErrors(saved.errors);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restore once on mount
  }, []);

  useEffect(() => {
    if (scraping || !jobs.length) return;
    mergeIntoSearchSession({
      jobs: jobs.map(({ description, ...rest }) => ({
        ...rest,
        description: description?.slice(0, STORED_DESCRIPTION_LENGTH) ?? "",
      })),
    });
  }, [jobs, scraping]);

  useEffect(() => {
    if (scraping) return;
    mergeIntoSearchSession({ skillLevel, deepSearch, progress, errors });
  }, [skillLevel, deepSearch, progress, errors, scraping]);

  const handleSearch = () => {
    const query = queryInputRef.current?.value.trim() ?? "";
    const city = cityInputRef.current?.value.trim() ?? "";
    if (scraping || !query) return;
    mergeIntoSearchSession({ query, city, country });
    setFilters(DEFAULT_JOB_FILTERS);
    dismissal.reset();
    void startSearch({ query, skillLevel, deepSearch, city, country });
  };

  const searchFor = (query: string) => {
    if (queryInputRef.current) queryInputRef.current.value = query;
    handleSearch();
  };

  const handleToggleFavourite = async (job: JobItem) => {
    setTogglingId(job.id);
    try {
      const updated = await requestFavouriteToggle(job.id);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? { ...j, favourited: updated.favourited } : j)));
    } catch (err) {
      setErrors((prev) => [...prev, `Favourite failed: ${String(err)}`]);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredJobs = jobs.filter((job) => matchesFilters(job, filters));
  const rankedJobs = filteredJobs.filter(dismissal.isListed).sort(bySimilarityDescending);
  const hiddenCount = dismissal.countHidden(filteredJobs);
  const cachedCount = filteredJobs.filter((job) => job.isStale).length;
  const statusText = describeSearchStatus(scraping, progress, sourceProgress, jobs.length);
  const listsResults = scraping || jobs.length > 0;
  const showExampleQueries = !scraping && jobs.length === 0 && !progress;
  const showNoMatches = !scraping && jobs.length === 0 && progress === PROGRESS_DONE_EMPTY;
  const showSkippedBoards = skippedSources.length > 0 && dismissedSkips !== skippedSources;

  return (
    <Box>
      <PageHeader title="Find jobs" />

      <SearchForm
        queryInputRef={queryInputRef}
        cityInputRef={cityInputRef}
        defaultCity={defaultCity}
        country={country}
        skillLevel={skillLevel}
        deepSearch={deepSearch}
        scraping={scraping}
        onCountryChange={setCountry}
        onSkillLevelChange={setSkillLevel}
        onDeepSearchChange={setDeepSearch}
        onSearch={handleSearch}
        onStop={stopSearch}
      />

      {scraping && (
        <LinearProgress
          variant={sourceProgress ? "determinate" : "indeterminate"}
          value={sourceProgress ? scrapePercent : undefined}
          aria-label="Search progress"
          sx={{ mt: 1.5 }}
        />
      )}
      <Typography role="status" variant="body2" sx={{ mt: statusText ? 1 : 0, color: ui.textMuted }}>
        {statusText}
      </Typography>

      {showSkippedBoards && (
        <SkippedBoardsNote reasons={skippedSources} onDismiss={() => setDismissedSkips(skippedSources)} />
      )}

      <Box sx={{ mt: errors.length > 0 ? 2 : 0 }}>
        <ErrorAlertList
          errors={errors}
          onDismiss={(i) => setErrors((prev) => prev.filter((_, j) => j !== i))}
        />
      </Box>

      <Box sx={{ mt: 2, pt: { xs: 2, md: 3 }, borderTop: `1px solid ${ui.line}` }}>
        {showExampleQueries && <ExampleQueries onPick={searchFor} />}

        {showNoMatches && (
          <EmptyState title="No matches">
            Try a broader title, set the level to Any level, or turn on Deep search.
          </EmptyState>
        )}

        {listsResults && (
          <Box sx={indexLayoutSx}>
            {jobs.length > 0 ? (
              <JobFilterPanel
                sources={Array.from(new Set(jobs.map((j) => j.source))).sort()}
                filters={filters}
                onChange={setFilters}
              />
            ) : (
              <Box sx={{ display: { xs: "none", md: "block" } }} />
            )}
            <Box sx={{ minWidth: 0 }}>
              {jobs.length > 0 && (
                <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 2, mb: 2 }}>
                  <Typography variant="h2">
                    {filteredJobs.length === jobs.length
                      ? describeResultCount(jobs.length)
                      : `${filteredJobs.length} of ${describeResultCount(jobs.length)}`}
                  </Typography>
                  {cachedCount > 0 && (
                    <Typography variant="body2" sx={{ color: ui.textMuted }}>
                      {filteredJobs.length - cachedCount} fresh · {cachedCount} cached
                    </Typography>
                  )}
                  {hiddenCount > 0 && (
                    <Typography variant="body2" sx={{ color: ui.textMuted }}>
                      {hiddenCount} hidden{" "}
                      <ButtonBase onClick={dismissal.toggleShowHidden} sx={{ ...linkSx, ml: 0.5 }}>
                        {dismissal.showHidden ? "hide" : "show"}
                      </ButtonBase>
                    </Typography>
                  )}
                </Box>
              )}
              <Box sx={{ borderBottom: `1px solid ${ui.line}` }}>
                {jobs.length === 0 && <ResultSkeletons />}
                {rankedJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    isToggling={togglingId === job.id}
                    onToggleFavourite={handleToggleFavourite}
                    onDismiss={dismissal.dismiss}
                    onUndismiss={dismissal.undismiss}
                  />
                ))}
              </Box>
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

"use client";

import { useCallback, useDeferredValue, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button } from "@mui/material";
import { JobFilterBar } from "@/components/jobs/JobFilterBar";
import { useUrlFilters } from "@/components/jobs/useUrlFilters";
import { ErrorAlertList } from "@/components/ui/ErrorAlertList";
import { PageHeader } from "@/components/ui/PageHeader";
import { toggleFavourite, trackJob } from "@/lib/actions/jobActions";
import { distinctSources, matchesPosting, postingFilterParams, readPostingFilters } from "@/lib/jobs/postingFilters";
import { FavouritesJobList } from "./FavouritesJobList";
import type { JobItem } from "@/types";

interface Props {
  jobs: JobItem[];
}

const URL_FORMAT = { read: readPostingFilters, write: postingFilterParams };

interface JobActionOptions {
  setBusyJobId: (jobId: string | null) => void;
  run: () => Promise<unknown>;
  describeFailure: (error: unknown) => string;
}

interface TrackRefusal {
  job: JobItem;
  reason: string;
}

interface TrackRefusalNoticeProps {
  refusal: TrackRefusal | null;
  isTracking: boolean;
  onTrackAnyway: (job: JobItem) => void;
  onDismiss: () => void;
}

function TrackRefusalNotice({ refusal, isTracking, onTrackAnyway, onDismiss }: TrackRefusalNoticeProps) {
  if (!refusal) return null;
  return (
    <Alert
      severity="info"
      onClose={onDismiss}
      sx={{ mb: 1 }}
      action={
        <Button size="small" color="inherit" disabled={isTracking} onClick={() => onTrackAnyway(refusal.job)}>
          {isTracking ? "Tracking…" : "Track anyway"}
        </Button>
      }
    >
      {refusal.job.title}: {refusal.reason}
    </Alert>
  );
}

export function FavouritesClient({ jobs }: Props) {
  const router = useRouter();
  const [filters, applyFilters] = useUrlFilters(URL_FORMAT);
  const listFilters = useDeferredValue(filters);
  const sources = useMemo(() => distinctSources(jobs), [jobs]);
  const listedJobs = useMemo(() => jobs.filter((job) => matchesPosting(job, listFilters)), [jobs, listFilters]);
  const [, startTransition] = useTransition();

  const [trackingId, setTrackingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [refusal, setRefusal] = useState<TrackRefusal | null>(null);

  const addError = useCallback((message: string) => setErrors((previous) => [...previous, message]), []);
  const dismissError = (index: number) =>
    setErrors((previous) => previous.filter((_, errorIndex) => errorIndex !== index));

  const runJobAction = useCallback((job: JobItem, { setBusyJobId, run, describeFailure }: JobActionOptions) => {
    setBusyJobId(job.id);
    startTransition(async () => {
      try {
        await run();
        router.refresh();
      } catch (err) {
        addError(describeFailure(err));
      } finally {
        setBusyJobId(null);
      }
    });
  }, [addError, router]);

  const handleToggle = useCallback((job: JobItem) =>
    runJobAction(job, {
      setBusyJobId: setTogglingId,
      run: () => toggleFavourite(job.id),
      describeFailure: (err) => `Failed: ${String(err)}`,
    }), [runJobAction]);

  const track = useCallback((job: JobItem, force: boolean) =>
    runJobAction(job, {
      setBusyJobId: setTrackingId,
      run: async () => {
        const outcome = await trackJob(job.id, { force });
        if (outcome.tracked) setRefusal(null);
        else if (outcome.canOverride) setRefusal({ job, reason: outcome.reason });
        else addError(outcome.reason);
      },
      describeFailure: (err) => `Track failed for ${job.title}: ${String(err)}`,
    }), [addError, runJobAction]);
  const trackUnlessRecent = useCallback((job: JobItem) => track(job, false), [track]);

  return (
    <Box>
      <PageHeader
        title="Saved jobs"
        meta={`${listedJobs.length} saved · Track one to move it to your dashboard`}
      />

      <ErrorAlertList errors={errors} onDismiss={dismissError} />
      <TrackRefusalNotice
        refusal={refusal}
        isTracking={trackingId !== null && trackingId === refusal?.job.id}
        onTrackAnyway={(job) => track(job, true)}
        onDismiss={() => setRefusal(null)}
      />

      <JobFilterBar
        sources={sources}
        filters={filters}
        onChange={applyFilters}
      />

      <FavouritesJobList
        jobs={listedJobs}
        trackingId={trackingId}
        togglingId={togglingId}
        onTrack={trackUnlessRecent}
        onToggleFavourite={handleToggle}
      />
    </Box>
  );
}

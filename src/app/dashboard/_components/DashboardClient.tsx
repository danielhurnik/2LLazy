"use client";

import { useCallback, useDeferredValue, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Box, Alert } from "@mui/material";
import {
  DashboardFilterBar,
  StatusIndex,
  sumStatusCounts,
  type DashboardFilters,
} from "@/components/dashboard/DashboardFilterBar";
import { useUrlFilters } from "@/components/jobs/useUrlFilters";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChangeDialog } from "@/components/dialogs/StatusChangeDialog";
import { NeedsYouBanner } from "@/components/dashboard/NeedsYouBanner";
import { BoardSignInStrip } from "@/components/dashboard/BoardSignIn";
import { updateApplicationStatus } from "@/lib/actions/applicationActions";
import { ApplicationList } from "./ApplicationList";
import {
  ALL_OPTION,
  distinctSources,
  matchesPosting,
  postingFilterParams,
  readPostingFilters,
} from "@/lib/jobs/postingFilters";
import { ALL_STATUSES, type Application, type AppStatus } from "@/types";
import { indexLayoutSx } from "@/theme/tokens";

interface Props {
  applications: Application[];
}

interface StatusChangeDraft {
  applicationId: string;
  status: AppStatus;
}

const AWAITING_REPLY_STATUSES: AppStatus[] = ["APPLIED", "INTERVIEW"];
const WAITING_ONLY_FILTERS: DashboardFilters = {
  status: "WAITING_FOR_USER",
  source: ALL_OPTION,
  position: "",
  hasSalary: false,
};

const URL_FORMAT = {
  read: (params: URLSearchParams): DashboardFilters => ({
    ...readPostingFilters(params),
    status: ALL_STATUSES.find((status) => status === params.get("status")) ?? ALL_OPTION,
  }),
  write: (filters: DashboardFilters): URLSearchParams => {
    const params = postingFilterParams(filters);
    if (filters.status !== ALL_OPTION) params.set("status", filters.status);
    return params;
  },
};

function countByStatus(applications: Application[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { status } of applications) counts[status] = (counts[status] ?? 0) + 1;
  return counts;
}

function describeTracking(trackedCount: number, awaitingReplyCount: number): string {
  if (trackedCount === 0) return "Nothing tracked yet";
  return `${trackedCount} tracked · ${awaitingReplyCount} awaiting a reply or interview`;
}

export function DashboardClient({ applications }: Props) {
  const router = useRouter();
  const [filters, applyFilters] = useUrlFilters(URL_FORMAT);
  const listFilters = useDeferredValue(filters);
  const [isPending, startTransition] = useTransition();

  const [statusChange, setStatusChange] = useState<StatusChangeDraft | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sources = useMemo(() => distinctSources(applications.map(({ job }) => job)), [applications]);
  const { statusCounts, listedApplications } = useMemo(() => {
    const matching = applications.filter(({ job }) => matchesPosting(job, listFilters));
    return {
      statusCounts: countByStatus(matching),
      listedApplications: matching.filter(
        ({ status }) => listFilters.status === ALL_OPTION || status === listFilters.status,
      ),
    };
  }, [applications, listFilters]);
  const waitingCount = applications.filter(({ status }) => status === "WAITING_FOR_USER").length;

  const trackedCount = sumStatusCounts(statusCounts);
  const awaitingReplyCount = AWAITING_REPLY_STATUSES.reduce(
    (total, status) => total + (statusCounts[status] ?? 0),
    0,
  );
  const hasActiveFilters = URL_FORMAT.write(filters).size > 0;
  const clearFilters = () => applyFilters(URL_FORMAT.read(new URLSearchParams()));
  const openStatusChange = useCallback(
    (applicationId: string, status: AppStatus) => setStatusChange({ applicationId, status }),
    [],
  );
  const isShowingOnlyWaiting =
    filters.status === WAITING_ONLY_FILTERS.status &&
    filters.source === ALL_OPTION &&
    !filters.position &&
    !filters.hasSalary;

  const saveStatusChange = ({ applicationId, status }: StatusChangeDraft) => {
    startTransition(async () => {
      try {
        await updateApplicationStatus(applicationId, status);
        router.refresh();
        setStatusChange(null);
      } catch (err) {
        setErrorMessage(`Failed to update status: ${String(err)}`);
      }
    });
  };

  return (
    <Box>
      <PageHeader
        title="Applications"
        meta={describeTracking(trackedCount, awaitingReplyCount)}
        actions={<BoardSignInStrip />}
      />

      {errorMessage && (
        <Alert severity="error" onClose={() => setErrorMessage(null)} sx={{ mb: 2 }}>
          {errorMessage}
        </Alert>
      )}

      <NeedsYouBanner
        waitingCount={waitingCount}
        onShowWaiting={isShowingOnlyWaiting ? undefined : () => applyFilters(WAITING_ONLY_FILTERS)}
      />

      <Box sx={indexLayoutSx}>
        <StatusIndex statusCounts={statusCounts} filters={filters} onChange={applyFilters} />
        <Box sx={{ minWidth: 0 }}>
          <DashboardFilterBar
            sources={sources}
            statusCounts={statusCounts}
            filters={filters}
            onChange={applyFilters}
          />
          <ApplicationList
            applications={listedApplications}
            isSaving={isPending}
            onStatusClick={openStatusChange}
            onClearFilters={hasActiveFilters ? clearFilters : undefined}
          />
        </Box>
      </Box>

      {statusChange && (
        <StatusChangeDialog
          open
          status={statusChange.status}
          isSaving={isPending}
          onStatusChange={(status) => setStatusChange({ ...statusChange, status })}
          onClose={() => setStatusChange(null)}
          onSave={() => saveStatusChange(statusChange)}
        />
      )}
    </Box>
  );
}

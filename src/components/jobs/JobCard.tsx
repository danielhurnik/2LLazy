"use client";

import { memo, useState, type ReactNode } from "react";
import { Box, Button, ButtonBase, Card, Chip, CircularProgress, IconButton, Tooltip, Typography } from "@mui/material";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import type { CrossListing, JobItem } from "@/types";
import { sourceLabel } from "@/types";
import { readableSalary } from "@/lib/text";
import { linkSx, listRowSx, ui } from "@/theme/tokens";

interface JobCardProps {
  job: JobItem;
  variant?: "search" | "favourites";
  isApplying?: boolean;
  isToggling?: boolean;
  onApply?: (job: JobItem) => void;
  onToggleFavourite: (job: JobItem) => void;
  onDismiss?: (job: JobItem) => void;
  onUndismiss?: (job: JobItem) => void;
}

const LONG_DESCRIPTION_LENGTH = 200;
const COLLAPSED_DESCRIPTION_LINES = 3;
const STRONG_MATCH_PERCENT = 60;
const BUTTON_SPINNER_SIZE = 16;
const MATCH_SCORE_HINT = "How closely the posting matches your search";
const REMOVE_FROM_SAVED_LABEL = "Remove from saved";
const CV_REASON = /\bCV\b/;

const collapsedDescriptionSx = {
  display: "-webkit-box",
  WebkitLineClamp: COLLAPSED_DESCRIPTION_LINES,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
} as const;

const plainChipSx = {
  minHeight: 0,
  backgroundColor: "transparent",
  fontWeight: 400,
  lineHeight: "22px",
  "& .MuiChip-label": { p: 0, overflow: "visible", whiteSpace: "normal" },
} as const;

const boardLinkSx = {
  ...linkSx,
  ...plainChipSx,
  position: "relative",
  "&&:hover, &&.Mui-focusVisible": { backgroundColor: ui.hover, color: ui.accent },
  "&&": { color: ui.accent },
  "&::after": { content: '""', position: "absolute", inset: { xs: "-6px 0", md: 0 } },
} as const;

const rowLayoutSx = {
  display: "grid",
  columnGap: 2,
  gridTemplateColumns: { xs: "auto minmax(0, 1fr)", md: "minmax(0, 1fr) auto" },
  gridTemplateAreas: {
    xs: `"head head" "text text" "actions primary"`,
    md: `"head primary" "text text" "actions actions"`,
  },
} as const;

interface BoardLinkProps {
  href: string;
  label: string;
  ariaLabel: string;
}

function BoardLink({ href, label, ariaLabel }: BoardLinkProps) {
  return (
    <Chip
      label={`${label} ↗`}
      component="a"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      clickable
      aria-label={ariaLabel}
      sx={boardLinkSx}
    />
  );
}

function Separator({ wideOnly = false }: { wideOnly?: boolean }) {
  return (
    <Box component="span" aria-hidden sx={{ mx: 1, display: wideOnly ? { xs: "none", md: "inline" } : "inline" }}>
      ·
    </Box>
  );
}

interface JobHeadingProps {
  job: Pick<JobItem, "title" | "company" | "location" | "source" | "sourceUrl">;
  alsoOn?: CrossListing[];
  children?: ReactNode;
}

export function JobHeading({ job, alsoOn = [], children }: JobHeadingProps) {
  const boardName = sourceLabel(job.source);
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="h6">{job.title}</Typography>
      <Box sx={{ mt: 0.5, color: ui.textMuted, fontSize: { xs: "0.875rem", md: "0.9375rem" }, lineHeight: "22px" }}>
        {job.company}
        {job.location && <Separator />}
        {job.location}
        <Separator wideOnly />
        <Box
          component="span"
          sx={{
            display: { xs: "flex", md: "inline-flex" },
            flexWrap: "wrap",
            alignItems: "baseline",
            columnGap: 1.5,
            rowGap: { xs: 1, md: 0 },
            mt: { xs: 0.75, md: 0 },
          }}
        >
          <BoardLink href={job.sourceUrl} label={boardName} ariaLabel={`Open posting on ${boardName}`} />
          {alsoOn.map((listing) => (
            <BoardLink
              key={listing.url}
              href={listing.url}
              label={`also on ${listing.label}`}
              ariaLabel={`Same posting on ${listing.label}`}
            />
          ))}
          {children}
        </Box>
      </Box>
    </Box>
  );
}

export function SalaryText({ children }: { children: string }) {
  return (
    <Typography component="span" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
      {readableSalary(children)}
    </Typography>
  );
}

const cvReasonsFirst = (reasons: string[]) => [
  ...reasons.filter((reason) => CV_REASON.test(reason)),
  ...reasons.filter((reason) => !CV_REASON.test(reason)),
];

function MatchScore({ percent, matchReasons }: { percent: number; matchReasons?: string[] }) {
  const tooltipContent = matchReasons?.length ? (
    <Box component="ul" sx={{ m: 0, pl: 2 }}>
      {cvReasonsFirst(matchReasons).map((reason) => (
        <li key={reason}>{reason}</li>
      ))}
    </Box>
  ) : (
    MATCH_SCORE_HINT
  );

  return (
    <Tooltip title={tooltipContent} describeChild>
      <Typography
        component="span"
        tabIndex={0}
        sx={{
          color: ui.textMuted,
          fontWeight: percent >= STRONG_MATCH_PERCENT ? 700 : 400,
          textDecoration: "underline dotted",
          textUnderlineOffset: "4px",
          cursor: "help",
        }}
      >
        {percent}% match
      </Typography>
    </Tooltip>
  );
}

function SalaryAndMatch({ job }: { job: JobItem }) {
  const matchPercent = Math.round((job.similarity ?? 0) * 100);
  const isPositiveMatch = matchPercent > 0;
  if (!job.salary && !isPositiveMatch) return null;
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, mt: 1 }}>
      {job.salary && <SalaryText>{job.salary}</SalaryText>}
      {isPositiveMatch && <MatchScore percent={matchPercent} matchReasons={job.matchReasons} />}
    </Box>
  );
}

function JobDescription({ text, isExpanded, onToggle }: { text: string; isExpanded: boolean; onToggle?: () => void }) {
  return (
    <Typography
      onClick={onToggle}
      sx={{
        mt: 1.25,
        maxWidth: "74ch",
        color: ui.textMuted,
        ...(onToggle && { cursor: "pointer" }),
        ...(onToggle && !isExpanded && collapsedDescriptionSx),
      }}
    >
      {text || "No description available."}
    </Typography>
  );
}

function ButtonSpinner() {
  return <CircularProgress size={BUTTON_SPINNER_SIZE} color="inherit" />;
}

interface SaveToggleButtonProps {
  isSaved?: boolean;
  isToggling?: boolean;
  onToggle: () => void;
}

function SaveToggleButton({ isSaved = false, isToggling, onToggle }: SaveToggleButtonProps) {
  const icon = isSaved ? <BookmarkIcon /> : <BookmarkBorderIcon />;
  return (
    <Button
      size="small"
      variant="outlined"
      aria-pressed={isSaved}
      aria-busy={isToggling}
      startIcon={isToggling ? <ButtonSpinner /> : icon}
      onClick={onToggle}
      disabled={isToggling}
      sx={{ minWidth: 93 }}
    >
      {isSaved ? "Saved" : "Save"}
    </Button>
  );
}

interface SavedJobActionsProps {
  isTracking?: boolean;
  isRemoving?: boolean;
  onTrack: () => void;
  onRemove: () => void;
}

function SavedJobActions({ isTracking, isRemoving, onTrack, onRemove }: SavedJobActionsProps) {
  return (
    <>
      <Button
        size="small"
        variant="contained"
        aria-busy={isTracking}
        startIcon={isTracking ? <ButtonSpinner /> : undefined}
        onClick={onTrack}
        disabled={isTracking}
      >
        {isTracking ? "Tracking…" : "Track"}
      </Button>
      <Tooltip title={REMOVE_FROM_SAVED_LABEL}>
        <span>
          <IconButton
            size="small"
            onClick={onRemove}
            disabled={isRemoving}
            aria-busy={isRemoving}
            aria-label={REMOVE_FROM_SAVED_LABEL}
          >
            {isRemoving ? <ButtonSpinner /> : <BookmarkIcon fontSize="small" />}
          </IconButton>
        </span>
      </Tooltip>
    </>
  );
}

function FreshnessChip({ isNew, isStale }: { isNew?: boolean; isStale?: boolean }) {
  if (isNew) return <Chip label="New" sx={{ ...plainChipSx, color: ui.accent, fontWeight: 700 }} />;
  if (isStale) return <Chip label="Cached" sx={plainChipSx} />;
  return null;
}

interface DismissedJobRowProps {
  job: JobItem;
  onUndo: (job: JobItem) => void;
}

function DismissedJobRow({ job, onUndo }: DismissedJobRowProps) {
  return (
    <Card
      data-testid="dismissed-job"
      sx={{ ...listRowSx, py: 1.5, display: "flex", alignItems: "baseline", gap: 2, color: ui.textMuted }}
    >
      <Typography variant="body2" sx={{ flexShrink: 0 }}>hidden</Typography>
      <Typography variant="h6" sx={{ flexGrow: 1, minWidth: 0 }}>
        {job.title}
        <Typography component="span" sx={{ letterSpacing: 0 }}> · {job.company}</Typography>
      </Typography>
      <ButtonBase onClick={() => onUndo(job)} sx={{ ...linkSx, flexShrink: 0 }}>
        Undo
      </ButtonBase>
    </Card>
  );
}

export const JobCard = memo(function JobCard({
  job,
  variant = "search",
  isApplying,
  isToggling,
  onApply,
  onToggleFavourite,
  onDismiss,
  onUndismiss,
}: JobCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const toggleFavourite = () => onToggleFavourite(job);

  if (job.dismissed && onUndismiss) return <DismissedJobRow job={job} onUndo={onUndismiss} />;

  const isLongDescription = (job.description?.length ?? 0) > LONG_DESCRIPTION_LENGTH;
  const toggleExpanded = isLongDescription ? () => setIsExpanded((expanded) => !expanded) : undefined;

  return (
    <Card data-testid="job-card" sx={{ ...listRowSx, ...rowLayoutSx }}>
      <Box sx={{ gridArea: "head", minWidth: 0 }}>
        <JobHeading job={job} alsoOn={job.alsoOn}>
          <FreshnessChip isNew={job.isNew} isStale={job.isStale} />
        </JobHeading>
        <SalaryAndMatch job={job} />
      </Box>

      <Box sx={{ gridArea: "text", minWidth: 0 }}>
        <JobDescription text={job.description} isExpanded={isExpanded} onToggle={toggleExpanded} />
      </Box>

      <Box
        sx={{ gridArea: "actions", display: "flex", alignItems: "center", gap: 2, mt: toggleExpanded || onDismiss ? 1 : 0 }}
      >
        {toggleExpanded && (
          <ButtonBase
            onClick={toggleExpanded}
            aria-expanded={isExpanded}
            sx={{ ...linkSx, minHeight: { xs: 44, md: 36 } }}
          >
            {isExpanded ? "Show less" : "Show more"}
          </ButtonBase>
        )}
        {onDismiss && (
          <Button size="small" variant="text" onClick={() => onDismiss(job)} sx={{ px: 0, color: ui.textMuted }}>
            Not interested
          </Button>
        )}
      </Box>

      <Box
        sx={{ gridArea: "primary", display: "flex", alignItems: "center", alignSelf: "start", gap: 1, mt: { xs: 1, md: 0 } }}
      >
        {variant === "search" ? (
          <SaveToggleButton isSaved={job.favourited} isToggling={isToggling} onToggle={toggleFavourite} />
        ) : (
          <SavedJobActions
            isTracking={isApplying}
            isRemoving={isToggling}
            onTrack={() => onApply?.(job)}
            onRemove={toggleFavourite}
          />
        )}
      </Box>
    </Card>
  );
});

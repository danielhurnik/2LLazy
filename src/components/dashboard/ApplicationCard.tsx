"use client";

import { memo, useState } from "react";
import { Box, Button, ButtonBase, Card, Collapse, Stack, TextField, Typography } from "@mui/material";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import StickyNote2OutlinedIcon from "@mui/icons-material/StickyNote2Outlined";
import { AUTO_APPLY_STATUSES, type Application, type AppStatus } from "@/types";
import { StatusChip } from "@/components/ui/StatusChip";
import { JobHeading, SalaryText } from "@/components/jobs/JobCard";
import { updateApplicationNotes } from "@/lib/actions/applicationActions";
import { linkSx, listRowSx, ui } from "@/theme/tokens";
import { useAutoApply, type AutoApplyRun } from "./useAutoApply";
import { EvidenceDialog } from "./EvidenceDialog";
import { AutoApplyConfirmDialog, AutoApplyPanel, evidenceUrlFor } from "./AutoApplyPanel";
import { calloutSx } from "./panelStyles";

interface ApplicationCardProps {
  application: Application;
  onStatusClick: (id: string, status: AppStatus) => void;
}

type ScheduledInterview = NonNullable<Application["interview"]>;

const DATE_LOCALE = "en-GB";
const NOTES_SAVE_FAILED_MESSAGE = "Could not save the note. Try again.";

function liveStatus(run: AutoApplyRun): AppStatus | null {
  if (run.waiting) return "WAITING_FOR_USER";
  return run.isRunning ? "APPLYING" : null;
}

const formatAppliedDate = (iso: string) =>
  new Date(iso).toLocaleDateString(DATE_LOCALE, { day: "numeric", month: "short", year: "numeric" });

const formatInterviewTime = (iso: string) =>
  new Date(iso).toLocaleString(DATE_LOCALE, {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });

interface SalaryAndAppliedLineProps {
  salary: string | null;
  appliedAt: string | null;
  wasAutoApplied: boolean;
  onShowEvidence?: () => void;
}

function SalaryAndAppliedLine({ salary, appliedAt, wasAutoApplied, onShowEvidence }: SalaryAndAppliedLineProps) {
  if (!appliedAt && !salary) return null;

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 2, mt: 1 }}>
      {salary && <SalaryText>{salary}</SalaryText>}
      {appliedAt && (
        <Typography variant="body2" sx={{ color: ui.textMuted, fontVariantNumeric: "tabular-nums" }}>
          {wasAutoApplied ? "auto-applied" : "applied"} {formatAppliedDate(appliedAt)}
        </Typography>
      )}
      {appliedAt && onShowEvidence && (
        <ButtonBase onClick={onShowEvidence} sx={linkSx}>
          evidence
        </ButtonBase>
      )}
    </Box>
  );
}

function NotePreview({ note }: { note: string }) {
  return (
    <Typography variant="body2" sx={{ mt: 1, maxWidth: "74ch", color: ui.textMuted }}>
      <Box component="span" sx={{ fontWeight: 700, mr: 1 }}>note</Box>
      {note}
    </Typography>
  );
}

interface NotesEditorProps {
  notes: string;
  isSaving: boolean;
  saveError: string | null;
  onNotesChange: (notes: string) => void;
  onSave: () => void;
}

function NotesEditor({ notes, isSaving, saveError, onNotesChange, onSave }: NotesEditorProps) {
  return (
    <Box sx={{ pt: 1 }}>
      <TextField
        multiline
        inputProps={{ "aria-label": "Notes" }}
        minRows={2}
        maxRows={5}
        fullWidth
        size="small"
        placeholder="Recruiter name, salary you asked for, what to follow up on…"
        value={notes}
        onChange={(event) => onNotesChange(event.target.value)}
      />
      <Stack direction="row" justifyContent="flex-end" alignItems="center" gap={1.5} sx={{ mt: 1 }}>
        {saveError && (
          <Typography variant="body2" role="alert" sx={{ color: ui.red }}>
            {saveError}
          </Typography>
        )}
        <Button size="small" variant="contained" onClick={onSave} disabled={isSaving}>
          {isSaving ? "Saving…" : "Save note"}
        </Button>
      </Stack>
    </Box>
  );
}

function InterviewBanner({ interview }: { interview: ScheduledInterview }) {
  return (
    <Typography variant="body2" sx={calloutSx("success")}>
      <Box component="span" sx={{ fontWeight: 700 }}>Interview</Box>{" "}
      {formatInterviewTime(interview.scheduledAt)} · {interview.durationMinutes} min
      {interview.notes && ` · ${interview.notes}`}
    </Typography>
  );
}

export const ApplicationCard = memo(function ApplicationCard({ application, onStatusClick }: ApplicationCardProps) {
  const { job, interview } = application;
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false);
  const savedNotes = application.notes ?? "";
  const [notes, setNotes] = useState(savedNotes);
  const [lastSeenSavedNotes, setLastSeenSavedNotes] = useState(savedNotes);
  if (savedNotes !== lastSeenSavedNotes) {
    setLastSeenSavedNotes(savedNotes);
    const hasUnsavedEdits = notes !== lastSeenSavedNotes;
    if (!hasUnsavedEdits) setNotes(savedNotes);
  }
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [notesSaveError, setNotesSaveError] = useState<string | null>(null);
  const [isConfirmingAutoApply, setIsConfirmingAutoApply] = useState(false);
  const [shownEvidenceUrl, setShownEvidenceUrl] = useState<string | null>(null);
  const { run, start: startAutoApply, resume, resumeState } = useAutoApply(application.id);

  const canAutoApply = run.isRunning || AUTO_APPLY_STATUSES.includes(application.status);
  const savedEvidenceUrl = evidenceUrlFor(application);
  const showAppliedEvidence =
    application.status === "APPLIED" && savedEvidenceUrl
      ? () => setShownEvidenceUrl(savedEvidenceUrl)
      : undefined;

  const confirmAutoApply = () => {
    setIsConfirmingAutoApply(false);
    void startAutoApply();
  };

  const saveNotes = async () => {
    setIsSavingNotes(true);
    setNotesSaveError(null);
    try {
      await updateApplicationNotes(application.id, notes);
      setLastSeenSavedNotes(notes);
    } catch {
      setNotesSaveError(NOTES_SAVE_FAILED_MESSAGE);
    } finally {
      setIsSavingNotes(false);
    }
  };

  return (
    <Card sx={listRowSx}>
      <Stack
        direction={{ xs: "column", md: "row-reverse" }}
        justifyContent="space-between"
        alignItems="flex-start"
        gap={{ xs: 1, md: 2 }}
      >
        <StatusChip
          status={liveStatus(run) ?? application.status}
          onClick={() => onStatusClick(application.id, application.status)}
        />
        <Box sx={{ minWidth: 0 }}>
          <JobHeading job={job} />
          <SalaryAndAppliedLine
            salary={job.salary}
            appliedAt={application.appliedAt}
            wasAutoApplied={Boolean(application.appliedVia)}
            onShowEvidence={showAppliedEvidence}
          />
        </Box>
      </Stack>

      {interview && <InterviewBanner interview={interview} />}
      {!isNotesOpen && notes && <NotePreview note={notes} />}

      <AutoApplyPanel
        application={application}
        run={run}
        resumeState={resumeState}
        onContinue={resume}
        onShowEvidence={setShownEvidenceUrl}
      />

      <Stack direction="row" alignItems="center" sx={{ mt: { xs: 0.5, md: 1.5 }, flexWrap: "wrap", columnGap: 1, ml: -1 }}>
        {job.description && (
          <Button
            size="small"
            aria-expanded={isDescriptionOpen}
            onClick={() => setIsDescriptionOpen((isOpen) => !isOpen)}
            startIcon={<ExpandMoreRoundedIcon sx={{ transform: isDescriptionOpen ? "rotate(180deg)" : "none" }} />}
            sx={{ px: 1 }}
          >
            Description
          </Button>
        )}

        <Button
          size="small"
          aria-expanded={isNotesOpen}
          onClick={() => setIsNotesOpen((isOpen) => !isOpen)}
          startIcon={<StickyNote2OutlinedIcon />}
          sx={{ px: 1 }}
        >
          {isNotesOpen ? "Close notes" : "Notes"}
        </Button>

        {canAutoApply && (
          <Button
            size="small"
            variant="outlined"
            disabled={run.isRunning}
            aria-busy={run.isRunning}
            onClick={() => setIsConfirmingAutoApply(true)}
          >
            {run.isRunning ? "Filling in…" : "Fill in form"}
          </Button>
        )}
      </Stack>

      <Collapse in={isDescriptionOpen} unmountOnExit>
        <Typography sx={{ pt: 1, maxWidth: "74ch", color: ui.textMuted }}>{job.description}</Typography>
      </Collapse>

      <Collapse in={isNotesOpen}>
        <NotesEditor
          notes={notes}
          isSaving={isSavingNotes}
          saveError={notesSaveError}
          onNotesChange={setNotes}
          onSave={saveNotes}
        />
      </Collapse>

      {isConfirmingAutoApply && (
        <AutoApplyConfirmDialog
          job={job}
          onCancel={() => setIsConfirmingAutoApply(false)}
          onConfirm={confirmAutoApply}
        />
      )}

      {shownEvidenceUrl && (
        <EvidenceDialog
          evidenceUrl={shownEvidenceUrl}
          title={`${job.title} · ${job.company}`}
          onClose={() => setShownEvidenceUrl(null)}
        />
      )}
    </Card>
  );
});

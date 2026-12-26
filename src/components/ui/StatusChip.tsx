import { Box, Chip } from "@mui/material";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import { STATUS_LABEL, type AppStatus } from "@/types";
import { ui } from "@/theme/tokens";

interface StatusTone {
  ink: string;
  fill: string;
}

const NEEDS_USER: StatusTone = { ink: ui.orange, fill: ui.warningBg };
const IN_PROGRESS: StatusTone = { ink: ui.blue, fill: ui.infoBg };
const CLOSED: StatusTone = { ink: ui.red, fill: ui.errorBg };

const STATUS_TONE: Record<AppStatus, StatusTone> = {
  PENDING: { ink: ui.textMuted, fill: ui.raised },
  APPLYING: IN_PROGRESS,
  WAITING_FOR_USER: NEEDS_USER,
  NEEDS_MANUAL: NEEDS_USER,
  APPLIED: IN_PROGRESS,
  INTERVIEW: { ink: ui.green, fill: ui.successBg },
  OFFER: { ink: ui.masthead, fill: ui.brand },
  REJECTED: CLOSED,
  FAILED: CLOSED,
};

export const statusTone = (status: AppStatus) => STATUS_TONE[status].ink;

export function StatusDot({ tone }: { tone: string }) {
  return <Box component="span" sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: tone, flexShrink: 0 }} />;
}

interface StatusChipProps {
  status: AppStatus;
  onClick: () => void;
}

export function StatusChip({ status, onClick }: StatusChipProps) {
  const { ink, fill } = STATUS_TONE[status];
  const colors = { color: ink, backgroundColor: fill };
  return (
    <Chip
      component="button"
      clickable
      onClick={onClick}
      aria-label={`Status, ${STATUS_LABEL[status]}`}
      label={
        <>
          {STATUS_LABEL[status]}
          <ExpandMoreRoundedIcon sx={{ fontSize: 20 }} />
        </>
      }
      sx={{
        position: "relative",
        flexShrink: 0,
        minHeight: 36,
        ...colors,
        "&:hover, &.Mui-focusVisible": { ...colors, boxShadow: "inset 0 0 0 1px currentColor" },
        "&::after": { content: '""', position: "absolute", inset: "-4px 0" },
        "& .MuiChip-label": { display: "flex", alignItems: "center", gap: 0.75 },
      }}
    />
  );
}

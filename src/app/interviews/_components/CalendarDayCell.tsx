import { Box, ButtonBase, Stack } from "@mui/material";
import dayjs from "dayjs";
import type { CalendarEntry } from "@/types";
import { ui } from "@/theme/tokens";

const DAYS_PER_WEEK = 7;
const DAY_BADGE_SIZE_PX = 28;
const ENTRY_TIME_FORMAT = "HH:mm";

export const ENTRY_COLORS: Record<CalendarEntry["type"], { color: string; backgroundColor: string }> = {
  interview: { color: ui.green, backgroundColor: ui.successBg },
  event: { color: ui.blue, backgroundColor: ui.infoBg },
};

interface Props {
  dayNum: number;
  dateLabel: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
  entries: CalendarEntry[];
  onEntryClick: (entry: CalendarEntry) => void;
  onDayOpen: (dayNum: number) => void;
}

interface DayButtonProps {
  dayNum: number;
  dateLabel: string;
  isToday: boolean;
  entryCount: number;
  onOpen: () => void;
}

const describeEntryCount = (count: number) => (count === 0 ? "" : `, ${count} scheduled`);

function DayButton({ dayNum, dateLabel, isToday, entryCount, onOpen }: DayButtonProps) {
  return (
    <ButtonBase
      aria-label={`Add event on ${dateLabel}${describeEntryCount(entryCount)}`}
      aria-current={isToday ? "date" : undefined}
      onClick={onOpen}
      onDoubleClick={(event) => event.stopPropagation()}
      sx={{
        flexDirection: { xs: "column", md: "row" },
        width: { xs: "100%", md: DAY_BADGE_SIZE_PX },
        minHeight: { xs: 44, md: DAY_BADGE_SIZE_PX },
        borderRadius: 1,
        fontSize: "0.875rem",
        fontVariantNumeric: "tabular-nums",
        "&.Mui-focusVisible": { outlineOffset: -2 },
      }}
    >
      <Box
        component="span"
        sx={{
          display: "grid",
          placeItems: "center",
          width: DAY_BADGE_SIZE_PX,
          height: DAY_BADGE_SIZE_PX,
          borderRadius: "50%",
          fontWeight: isToday ? 700 : 400,
          backgroundColor: isToday ? ui.masthead : "transparent",
          color: isToday ? ui.accentInk : ui.text,
          "&:hover": isToday ? {} : { backgroundColor: ui.hover },
        }}
      >
        {dayNum}
      </Box>
      {entryCount > 0 && (
        <Box
          component="span"
          sx={{ display: { md: "none" }, px: 0.75, borderRadius: 1, fontSize: "0.75rem", fontWeight: 700, ...ENTRY_COLORS.interview }}
        >
          {entryCount}
        </Box>
      )}
    </ButtonBase>
  );
}

function CalendarEntryButton({
  entry,
  onClick,
}: {
  entry: CalendarEntry;
  onClick: (entry: CalendarEntry) => void;
}) {
  const time = dayjs(entry.scheduledAt).format(ENTRY_TIME_FORMAT);
  return (
    <ButtonBase
      onClick={() => onClick(entry)}
      onDoubleClick={(event) => event.stopPropagation()}
      aria-label={`${entry.type === "interview" ? "Interview" : "Event"}, ${time} ${entry.title}`}
      sx={{
        display: "block",
        width: "100%",
        textAlign: "left",
        px: 0.75,
        py: 0.25,
        fontSize: "0.8125rem",
        lineHeight: "20px",
        overflowWrap: "anywhere",
        ...ENTRY_COLORS[entry.type],
        "&:hover": { boxShadow: "inset 0 0 0 1px currentColor" },
      }}
    >
      <Box component="span" sx={{ fontWeight: 700, mr: 0.5 }}>{time}</Box>
      {entry.title}
    </ButtonBase>
  );
}

export function CalendarDayCell({
  dayNum,
  dateLabel,
  isCurrentMonth,
  isToday,
  isWeekend,
  entries,
  onEntryClick,
  onDayOpen,
}: Props) {
  const isShadedWeekend = isWeekend && isCurrentMonth;
  return (
    <Box
      onDoubleClick={() => isCurrentMonth && onDayOpen(dayNum)}
      sx={{
        minWidth: 0,
        minHeight: { xs: 44, md: 96 },
        p: { xs: 0, md: 0.75 },
        borderRight: `1px solid ${ui.line}`,
        borderBottom: `1px solid ${ui.line}`,
        [`&:nth-of-type(${DAYS_PER_WEEK}n)`]: { borderRight: "none" },
        backgroundColor: isShadedWeekend ? `${ui.raised}66` : "transparent",
      }}
    >
      {isCurrentMonth && (
        <DayButton
          dayNum={dayNum}
          dateLabel={dateLabel}
          isToday={isToday}
          entryCount={entries.length}
          onOpen={() => onDayOpen(dayNum)}
        />
      )}
      <Stack spacing={0.5} sx={{ mt: 0.5, display: { xs: "none", md: "flex" } }}>
        {entries.map((entry) => (
          <CalendarEntryButton key={entry.id} entry={entry} onClick={onEntryClick} />
        ))}
      </Stack>
    </Box>
  );
}

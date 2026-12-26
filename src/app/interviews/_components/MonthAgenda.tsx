import { Box, ButtonBase } from "@mui/material";
import dayjs from "dayjs";
import type { CalendarEntry } from "@/types";
import { ui } from "@/theme/tokens";
import { ENTRY_COLORS } from "./CalendarDayCell";

const AGENDA_TIME_FORMAT = "ddd D MMM, HH:mm";

interface Props {
  entries: CalendarEntry[];
  onEntryClick: (entry: CalendarEntry) => void;
}

const byStartTime = (a: CalendarEntry, b: CalendarEntry) =>
  dayjs(a.scheduledAt).valueOf() - dayjs(b.scheduledAt).valueOf();

export function MonthAgenda({ entries, onEntryClick }: Props) {
  if (entries.length === 0) return null;
  return (
    <Box component="ul" aria-label="Scheduled this month" sx={{ display: { md: "none" }, m: 0, mt: 3, p: 0, listStyle: "none" }}>
      {[...entries].sort(byStartTime).map((entry) => (
        <Box component="li" key={entry.id} sx={{ borderTop: `1px solid ${ui.line}` }}>
          <ButtonBase
            onClick={() => onEntryClick(entry)}
            sx={{ display: "block", width: "100%", minHeight: 44, py: 1.25, textAlign: "left", fontSize: "0.9375rem", lineHeight: "22px" }}
          >
            <Box component="span" sx={{ display: "block", fontSize: "0.875rem", fontWeight: 700, color: ENTRY_COLORS[entry.type].color }}>
              {dayjs(entry.scheduledAt).format(AGENDA_TIME_FORMAT)}
            </Box>
            {entry.title}
          </ButtonBase>
        </Box>
      ))}
    </Box>
  );
}

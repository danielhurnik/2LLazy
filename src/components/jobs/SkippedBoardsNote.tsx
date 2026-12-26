"use client";

import { useState } from "react";
import { Box, ButtonBase, Collapse, IconButton, Stack, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { linkSx, ui } from "@/theme/tokens";

interface SkippedBoardsNoteProps {
  reasons: string[];
  onDismiss: () => void;
}

const boardCount = (count: number) => `${count} ${count === 1 ? "board" : "boards"}`;

export function SkippedBoardsNote({ reasons, onDismiss }: SkippedBoardsNoteProps) {
  const [showReasons, setShowReasons] = useState(false);

  return (
    <Box sx={{ mt: 2, pl: 1.5, backgroundColor: ui.raised }}>
      <Stack direction="row" alignItems="center" gap={1.5}>
        <Typography variant="body2">{boardCount(reasons.length)} skipped</Typography>
        <ButtonBase
          aria-expanded={showReasons}
          onClick={() => setShowReasons((isShown) => !isShown)}
          sx={linkSx}
        >
          {showReasons ? "hide reasons" : "why?"}
        </ButtonBase>
        <Box sx={{ flexGrow: 1 }} />
        <IconButton size="small" aria-label="Dismiss skipped boards note" onClick={onDismiss}>
          <CloseRoundedIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Stack>
      <Collapse in={showReasons}>
        <Box component="ul" sx={{ m: 0, pb: 1, pl: 2.25, color: ui.textMuted }}>
          {reasons.map((reason) => (
            <Typography key={reason} component="li" variant="body2" sx={{ color: ui.textMuted, py: 0.25 }}>
              {reason}
            </Typography>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}

import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { ui } from "@/theme/tokens";

interface SettingsSectionProps {
  title: string;
  description: ReactNode;
  children: ReactNode;
}

export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "280px minmax(0, 760px)" },
        columnGap: 6,
        rowGap: 2,
        py: { xs: 3, md: 4 },
        "&:first-of-type": { pt: { xs: 0, md: 1 } },
        "& + &": { borderTop: `1px solid ${ui.line}` },
        overflowWrap: "anywhere",
      }}
    >
      <Box>
        <Typography variant="h2">{title}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, color: ui.textMuted }}>{description}</Typography>
      </Box>
      <Box sx={{ minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

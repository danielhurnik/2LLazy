import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { ui } from "@/theme/tokens";

interface PageHeaderProps {
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, meta, actions }: PageHeaderProps) {
  return (
    <Box
      sx={{
        display: { xs: "block", md: "flex" },
        alignItems: "center",
        justifyContent: "space-between",
        gap: 3,
        pb: { xs: 2, md: 3.5 },
        mb: { xs: 2, md: 3 },
        borderBottom: `2px solid ${ui.text}`,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h1">{title}</Typography>
        {meta && (
          <Typography component="div" sx={{ mt: 0.5, fontSize: { xs: "0.875rem", md: "0.9375rem" }, color: ui.textMuted }}>
            {meta}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ mt: { xs: 2, md: 0 }, minWidth: 0 }}>{actions}</Box>}
    </Box>
  );
}

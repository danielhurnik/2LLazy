import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { ui } from "@/theme/tokens";

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <Box sx={{ py: 4 }}>
      <Typography variant="h2">{title}</Typography>
      {children && (
        <Typography sx={{ mt: 0.5, color: ui.textMuted, maxWidth: "74ch" }}>{children}</Typography>
      )}
      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Box>
  );
}

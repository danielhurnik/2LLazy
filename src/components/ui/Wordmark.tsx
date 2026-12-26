import { Box } from "@mui/material";
import { ui } from "@/theme/tokens";

export function Wordmark() {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        color: ui.brand,
        fontSize: "1.4375rem",
        fontWeight: 700,
        lineHeight: "26px",
        letterSpacing: "-1.2px",
        whiteSpace: "nowrap",
        "&::before": {
          content: '""',
          width: 9,
          height: 23,
          ml: "5px",
          mr: "26px",
          backgroundColor: "currentColor",
          transform: "skew(-22deg)",
          boxShadow: "13px 0",
        },
      }}
    >
      2LLAZY
    </Box>
  );
}

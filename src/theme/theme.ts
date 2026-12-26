"use client";

import { createTheme, type Components, type Theme } from "@mui/material/styles";

import { COMPACT_SCREEN, ui, fonts } from "./tokens";

type ComponentOverrides = Components<Omit<Theme, "components">>;

const BACKDROP_SCRIM = "rgba(10,32,26,0.48)";
const DIALOG_SHADOW = "0 16px 48px #103E3433";
const MENU_SHADOW = "0 4px 16px #103E3426";
const TEXT_LINE_HEIGHT = "22px";

const radius = { control: 6, dialog: 12 } as const;

const textSize = {
  caps: "0.75rem",
  sm: "0.875rem",
  body: "0.9375rem",
  phoneField: "1rem",
} as const;

const quickTransition = (...properties: string[]) =>
  properties.map((property) => `${property} 120ms ease-out`).join(", ");

const paletteColor = (main: string) => ({ main, contrastText: ui.accentInk });

const chipTone = (color: string, backgroundColor: string) => ({ color, backgroundColor });

const alertTone = (color: string, backgroundColor: string) => ({
  color,
  backgroundColor,
  "& .MuiAlert-icon": { color },
});

const focusRing = { outline: `3px solid ${ui.focus}`, outlineOffset: 3 } as const;
const disabledFill = { backgroundColor: ui.raised, color: ui.textFaint } as const;

const buttonOverrides: ComponentOverrides = {
  MuiButtonBase: {
    defaultProps: { disableRipple: true },
    styleOverrides: { root: { "&:focus-visible, &.Mui-focusVisible": focusRing } },
  },
  MuiButton: {
    defaultProps: { disableElevation: true },
    styleOverrides: {
      root: {
        borderRadius: radius.control,
        minHeight: 40,
        minWidth: 0,
        padding: "0 12px",
        lineHeight: "20px",
        flexShrink: 0,
        transition: quickTransition("background-color", "border-color", "color"),
        "&:active": { boxShadow: "inset 0 0 0 2px currentColor" },
        "&.Mui-disabled": disabledFill,
        [COMPACT_SCREEN]: { minHeight: 44 },
      },
      sizeSmall: { minHeight: 36, padding: "0 12px", fontSize: textSize.sm },
      sizeLarge: { minHeight: 48, padding: "0 20px", fontSize: textSize.sm },
      containedPrimary: {
        backgroundColor: ui.accent,
        color: ui.accentInk,
        "&:hover": { backgroundColor: ui.accentHover },
      },
      outlined: {
        borderColor: ui.lineStrong,
        color: ui.accent,
        "&:hover": { borderColor: ui.lineStrong, backgroundColor: ui.hover },
        "&.Mui-disabled": { ...disabledFill, borderColor: ui.line },
      },
      text: {
        color: ui.accent,
        "&:hover": { backgroundColor: ui.hover },
        "&.Mui-disabled": { backgroundColor: "transparent", color: ui.textFaint },
      },
      textError: { color: ui.red, "&:hover": { backgroundColor: ui.errorBg } },
      startIcon: { marginLeft: 0, marginRight: 8, "& > *:nth-of-type(1)": { fontSize: 18 } },
      endIcon: { marginLeft: 8, marginRight: 0, "& > *:nth-of-type(1)": { fontSize: 18 } },
    },
  },
  MuiIconButton: {
    styleOverrides: {
      root: {
        borderRadius: radius.control,
        color: ui.accent,
        transition: quickTransition("background-color", "color"),
        "&:hover": { backgroundColor: ui.hover },
      },
      sizeSmall: {
        width: 36,
        height: 36,
        padding: 0,
        [COMPACT_SCREEN]: { width: 44, height: 44 },
      },
    },
  },
};

const surfaceOverrides: ComponentOverrides = {
  MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
  MuiCard: {
    defaultProps: { elevation: 0, square: true },
    styleOverrides: {
      root: { backgroundColor: "transparent", overflow: "visible", overflowWrap: "anywhere" },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: {
        margin: 16,
        maxHeight: "calc(100dvh - 32px)",
        backgroundColor: ui.surface,
        borderRadius: radius.dialog,
        boxShadow: DIALOG_SHADOW,
        overflowWrap: "anywhere",
      },
      paperFullWidth: { width: "calc(100% - 32px)" },
      paperWidthXs: { maxWidth: 480 },
      paperWidthSm: { maxWidth: 480 },
      paperWidthMd: { maxWidth: 960 },
    },
  },
  MuiDialogTitle: {
    styleOverrides: {
      root: {
        fontFamily: fonts.display,
        fontSize: "1.875rem",
        fontWeight: 400,
        lineHeight: "36px",
        letterSpacing: "-0.7px",
        padding: "24px 24px 16px",
        [COMPACT_SCREEN]: { padding: "16px 16px 12px" },
      },
    },
  },
  MuiDialogContent: {
    styleOverrides: {
      root: { padding: "4px 24px 16px", [COMPACT_SCREEN]: { padding: "4px 16px 16px" } },
    },
  },
  MuiDialogActions: {
    styleOverrides: {
      root: { flexWrap: "wrap", gap: 8, padding: "8px 24px 24px", [COMPACT_SCREEN]: { padding: "8px 16px 16px" } },
      spacing: { "& > :not(style) ~ :not(style)": { marginLeft: 0 } },
    },
  },
  MuiBackdrop: {
    styleOverrides: { root: { "&:not(.MuiBackdrop-invisible)": { backgroundColor: BACKDROP_SCRIM } } },
  },
};

const formOverrides: ComponentOverrides = {
  MuiOutlinedInput: {
    defaultProps: { notched: false },
    styleOverrides: {
      root: {
        borderRadius: radius.control,
        backgroundColor: ui.surface,
        fontSize: textSize.body,
        lineHeight: TEXT_LINE_HEIGHT,
        "& .MuiOutlinedInput-notchedOutline": {
          top: 0,
          borderColor: ui.lineStrong,
          transition: quickTransition("border-color"),
          "& legend": { display: "none" },
        },
        "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: ui.text },
        "&.Mui-focused": focusRing,
        "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: ui.accent, borderWidth: 1 },
        "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: ui.red },
        "&.Mui-disabled": disabledFill,
        [COMPACT_SCREEN]: { fontSize: textSize.phoneField },
      },
      input: {
        height: 22,
        padding: "9px 12px",
        "&::placeholder": { color: ui.textFaint, opacity: 1 },
        [COMPACT_SCREEN]: { padding: "11px 12px" },
      },
      inputSizeSmall: { padding: "9px 12px", [COMPACT_SCREEN]: { padding: "11px 12px" } },
      inputAdornedStart: { paddingLeft: 0, [COMPACT_SCREEN]: { paddingLeft: 0 } },
      multiline: { padding: "9px 12px" },
      inputMultiline: { padding: 0, [COMPACT_SCREEN]: { padding: 0 } },
      adornedStart: { paddingLeft: 12 },
    },
  },
  MuiInputLabel: {
    defaultProps: { shrink: true },
    styleOverrides: {
      root: {
        position: "static",
        transform: "none",
        maxWidth: "none",
        marginBottom: 6,
        padding: 0,
        pointerEvents: "auto",
        whiteSpace: "normal",
        fontSize: textSize.sm,
        fontWeight: 700,
        lineHeight: "20px",
        color: ui.text,
        "&.Mui-focused": { color: ui.text },
      },
    },
  },
  MuiFormHelperText: {
    styleOverrides: { root: { margin: "4px 0 0", fontSize: textSize.sm, lineHeight: "22px", color: ui.textMuted } },
  },
  MuiInputAdornment: {
    styleOverrides: {
      root: { color: ui.textMuted, "& .MuiTypography-root": { fontSize: textSize.sm, color: ui.textMuted } },
    },
  },
  MuiSelect: {
    styleOverrides: { icon: { color: ui.text }, select: { minHeight: 22, "&:focus": { backgroundColor: "transparent" } } },
  },
  MuiFormControlLabel: {
    styleOverrides: {
      root: { marginLeft: 0, marginRight: 0, gap: 8, minHeight: 40, [COMPACT_SCREEN]: { minHeight: 44 } },
      label: { fontSize: textSize.sm, lineHeight: "20px", color: ui.text },
    },
  },
  MuiCheckbox: {
    defaultProps: { disableRipple: true },
    styleOverrides: {
      root: {
        margin: -3,
        padding: 0,
        color: ui.lineStrong,
        borderRadius: radius.control,
        "&:hover": { backgroundColor: "transparent", color: ui.text },
        "&.Mui-checked, &.Mui-checked:hover": { color: ui.accent },
      },
    },
  },
  MuiSwitch: {
    styleOverrides: {
      root: {
        width: 36,
        height: 20,
        padding: 0,
        overflow: "visible",
        "& .MuiSwitch-switchBase": {
          padding: 2,
          color: ui.surface,
          "&:hover": { backgroundColor: "transparent" },
          "&.Mui-checked": {
            transform: "translateX(16px)",
            color: ui.surface,
            "& + .MuiSwitch-track": { backgroundColor: ui.accent, opacity: 1 },
          },
          "&.Mui-disabled + .MuiSwitch-track": { opacity: 0.5 },
        },
        "& .MuiSwitch-thumb": { width: 16, height: 16, boxShadow: "none" },
        "& .MuiSwitch-track": { borderRadius: 10, backgroundColor: ui.lineStrong, opacity: 1 },
      },
    },
  },
};

const menuOverrides: ComponentOverrides = {
  MuiMenu: {
    styleOverrides: {
      paper: { marginTop: 4, backgroundColor: ui.surface, borderRadius: radius.control, boxShadow: MENU_SHADOW },
      list: { padding: 4 },
    },
  },
  MuiMenuItem: {
    styleOverrides: {
      root: {
        borderRadius: radius.control,
        minHeight: 40,
        padding: "8px 12px",
        fontSize: textSize.body,
        whiteSpace: "normal",
        "&:hover, &.Mui-focusVisible": { backgroundColor: ui.hover },
        "&.Mui-focusVisible": { outlineOffset: -3 },
        "&.Mui-selected": {
          fontWeight: 700,
          backgroundColor: "transparent",
          "&::after": { content: '"✓"', marginLeft: "auto", paddingLeft: 12, color: ui.accent },
          "&:hover, &.Mui-focusVisible": { backgroundColor: ui.hover },
        },
      },
    },
  },
};

const dataDisplayOverrides: ComponentOverrides = {
  MuiChip: {
    styleOverrides: {
      root: {
        height: "auto",
        minHeight: 28,
        borderRadius: radius.control,
        fontSize: textSize.sm,
        fontWeight: 700,
        ...chipTone(ui.textMuted, ui.raised),
        "&.MuiChip-colorPrimary": chipTone(ui.blue, ui.infoBg),
        "&.MuiChip-colorSuccess": chipTone(ui.green, ui.successBg),
      },
      label: { padding: "0 10px" },
      labelSmall: { padding: "0 10px" },
    },
  },
  MuiDivider: { styleOverrides: { root: { borderColor: ui.line } } },
  MuiAvatar: {
    styleOverrides: {
      root: { width: 34, height: 34, backgroundColor: ui.avatar, color: ui.masthead, fontSize: textSize.body, fontWeight: 700 },
    },
  },
};

const feedbackOverrides: ComponentOverrides = {
  MuiLinearProgress: {
    styleOverrides: {
      root: { height: 4, borderRadius: 0, backgroundColor: ui.raised },
      bar: { borderRadius: 0, backgroundColor: ui.accent },
    },
  },
  MuiSkeleton: {
    defaultProps: { animation: false },
    styleOverrides: { root: { backgroundColor: ui.raised }, rounded: { borderRadius: radius.control } },
  },
  MuiAlert: {
    styleOverrides: {
      root: { borderRadius: 0, padding: "4px 12px", fontSize: textSize.sm, lineHeight: "22px" },
      icon: { padding: "9px 0", marginRight: 10, fontSize: 18 },
      message: { padding: "8px 0", overflowWrap: "anywhere" },
      action: { paddingTop: 0, marginRight: -4, alignItems: "center" },
      standardInfo: alertTone(ui.blue, ui.infoBg),
      standardSuccess: alertTone(ui.green, ui.successBg),
      standardWarning: alertTone(ui.noticeInk, ui.noticeBg),
      standardError: alertTone(ui.red, ui.errorBg),
    },
  },
  MuiTooltip: {
    defaultProps: { enterDelay: 400, enterTouchDelay: 0 },
    styleOverrides: {
      tooltip: {
        backgroundColor: ui.masthead,
        color: ui.accentInk,
        borderRadius: radius.control,
        fontSize: textSize.sm,
        fontWeight: 400,
        lineHeight: "20px",
        padding: "8px 12px",
      },
    },
  },
};

export const theme = createTheme({
  breakpoints: { values: { xs: 0, sm: 600, md: 901, lg: 1200, xl: 1536 } },
  palette: {
    mode: "light",
    primary:   { main: ui.accent, light: ui.accent, dark: ui.accentHover, contrastText: ui.accentInk },
    secondary: paletteColor(ui.blue),
    success:   paletteColor(ui.green),
    warning:   paletteColor(ui.orange),
    error:     paletteColor(ui.red),
    info:      paletteColor(ui.blue),
    background: { default: ui.bg, paper: ui.surface },
    text: { primary: ui.text, secondary: ui.textMuted, disabled: ui.textFaint },
    divider: ui.line,
    action: { hover: ui.hover, selected: ui.hover, disabled: ui.textFaint, disabledBackground: ui.raised },
  },
  shape: { borderRadius: radius.control },
  typography: {
    fontFamily: fonts.sans,
    h1: {
      fontFamily: fonts.display,
      fontSize: "3.5rem",
      fontWeight: 400,
      lineHeight: "60px",
      letterSpacing: "-2px",
      [COMPACT_SCREEN]: { fontSize: "2.5rem", lineHeight: "44px", letterSpacing: "-1px" },
    },
    h2: { fontFamily: fonts.display, fontSize: "1.875rem", fontWeight: 400, lineHeight: "36px", letterSpacing: "-0.7px" },
    h6: { fontSize: "1.1875rem", fontWeight: 700, lineHeight: "26px", letterSpacing: "-0.35px" },
    body1: { fontSize: textSize.body, lineHeight: TEXT_LINE_HEIGHT, letterSpacing: 0 },
    body2: { fontSize: textSize.sm, lineHeight: TEXT_LINE_HEIGHT, letterSpacing: 0 },
    caption: { fontSize: textSize.sm, lineHeight: TEXT_LINE_HEIGHT, letterSpacing: 0 },
    button: { fontSize: textSize.sm, fontWeight: 700, letterSpacing: 0, textTransform: "none" },
  },
  components: {
    ...buttonOverrides,
    ...surfaceOverrides,
    ...formOverrides,
    ...menuOverrides,
    ...dataDisplayOverrides,
    ...feedbackOverrides,
  },
});

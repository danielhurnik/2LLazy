"use client";

import type { KeyboardEvent, RefObject } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  Select,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import { COUNTRY_NAMES, isSupportedCountry, type CountryCode } from "@/lib/jobs/sources/types";
import { ui } from "@/theme/tokens";

export const ANY_LEVEL = "Any";
const SKILL_LEVELS = ["Junior", "Mid", "Senior", "Lead", ANY_LEVEL];
const BOARDS = "startupjobs.cz · jobs.cz · prace.cz · nofluffjobs.com · cocuma.cz · jobstack.it · skilleto.cz · jooble.org · company career pages";
const SUPPORTED_COUNTRIES = Object.keys(COUNTRY_NAMES).filter(isSupportedCountry);

const queryGridSx = {
  display: "grid",
  gap: { xs: 1, md: 1.5 },
  gridTemplateColumns: {
    xs: "repeat(2, minmax(0, 1fr))",
    md: "minmax(0, 1fr) 90px 130px 130px 96px",
    lg: "minmax(0, 1fr) 108px 190px 160px 120px",
  },
  "& .MuiOutlinedInput-root, & > .MuiButton-root": { height: 48 },
} as const;

const skillLevelLabel = (level: string) => (level === ANY_LEVEL ? "Any level" : level);

interface SearchFormProps {
  queryInputRef: RefObject<HTMLInputElement | null>;
  cityInputRef: RefObject<HTMLInputElement | null>;
  defaultCity: string;
  country: CountryCode;
  skillLevel: string;
  deepSearch: boolean;
  scraping: boolean;
  onCountryChange: (country: CountryCode) => void;
  onSkillLevelChange: (level: string) => void;
  onDeepSearchChange: (deepSearch: boolean) => void;
  onSearch: () => void;
  onStop: () => void;
}

export function SearchForm({
  queryInputRef,
  cityInputRef,
  defaultCity,
  country,
  skillLevel,
  deepSearch,
  scraping,
  onCountryChange,
  onSkillLevelChange,
  onDeepSearchChange,
  onSearch,
  onStop,
}: SearchFormProps) {
  const searchOnEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !scraping) onSearch();
  };

  return (
    <>
      <Box sx={queryGridSx}>
        <TextField
          placeholder="Job title or stack, e.g. React"
          sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}
          inputRef={queryInputRef}
          defaultValue=""
          onKeyDown={searchOnEnter}
          size="small"
          inputProps={{ "aria-label": "Job Position" }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
        />
        <Select
          size="small"
          value={country}
          onChange={(event) => {
            if (isSupportedCountry(event.target.value)) onCountryChange(event.target.value);
          }}
          renderValue={(code) => code}
          SelectDisplayProps={{ "aria-label": "Country" }}
        >
          {SUPPORTED_COUNTRIES.map((code) => (
            <MenuItem key={code} value={code} sx={{ gap: 1.5 }}>
              {COUNTRY_NAMES[code]}
              <Box component="span" sx={{ ml: "auto", fontSize: "0.875rem", color: ui.textMuted }}>{code}</Box>
            </MenuItem>
          ))}
        </Select>
        <TextField
          placeholder="City"
          inputRef={cityInputRef}
          defaultValue={defaultCity}
          onKeyDown={searchOnEnter}
          size="small"
          inputProps={{ "aria-label": "City (optional)" }}
        />
        <Select
          size="small"
          value={skillLevel}
          onChange={(event) => onSkillLevelChange(event.target.value)}
          renderValue={skillLevelLabel}
          SelectDisplayProps={{ "aria-label": "Skill Level" }}
        >
          {SKILL_LEVELS.map((level) => (
            <MenuItem key={level} value={level}>{skillLevelLabel(level)}</MenuItem>
          ))}
        </Select>
        <Button
          size="large"
          variant={scraping ? "outlined" : "contained"}
          startIcon={scraping ? <StopRoundedIcon /> : undefined}
          onClick={scraping ? onStop : onSearch}
        >
          {scraping ? "Stop" : "Search"}
        </Button>
      </Box>

      <Box
        sx={{
          display: "flex",
          flexWrap: { xs: "wrap", lg: "nowrap" },
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 3,
          mt: 1,
        }}
      >
        <Tooltip title="Reads several result pages per board. Slower, finds more.">
          <FormControlLabel
            control={
              <Checkbox
                checked={deepSearch}
                onChange={(event) => onDeepSearchChange(event.target.checked)}
                disabled={scraping}
              />
            }
            label="Deep search"
            sx={{ flexShrink: 0 }}
          />
        </Tooltip>
        <Typography variant="body2" sx={{ color: ui.textMuted }}>{BOARDS}</Typography>
      </Box>
    </>
  );
}

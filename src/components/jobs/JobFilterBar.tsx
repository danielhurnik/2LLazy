"use client";

import { useId, useState, type ReactNode } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import { sourceLabel } from "@/types";
import { ALL_OPTION, type PostingFilters } from "@/lib/jobs/postingFilters";
import { capsLabelSx, ui } from "@/theme/tokens";

export interface JobFilters extends PostingFilters {
  workType: string;
  city: string;
  salaryMin: string;
  salaryMax: string;
}

export const DEFAULT_JOB_FILTERS: JobFilters = {
  source: ALL_OPTION,
  position: "",
  hasSalary: false,
  workType: ALL_OPTION,
  city: "",
  salaryMin: "",
  salaryMax: "",
};

interface FilterControlsProps<T extends PostingFilters> {
  sources: string[];
  filters: T;
  onChange: (filters: T) => void;
}

const WORK_TYPES = [
  { value: ALL_OPTION, label: "Any" },
  { value: "Remote", label: "Remote" },
  { value: "Hybrid", label: "Hybrid" },
  { value: "Onsite", label: "Onsite" },
];

const sourceOptionLabel = (source: string) =>
  source === ALL_OPTION ? "All boards" : sourceLabel(source);

const hasActiveFilters = (filters: JobFilters) =>
  Object.values({ ...filters, position: filters.position.trim(), city: filters.city.trim() }).some(
    (value) => value !== "" && value !== false && value !== ALL_OPTION,
  );

interface CommitOnBlurTextFieldProps {
  value: string;
  onCommit: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  startAdornment?: ReactNode;
}

function CommitOnBlurTextField({ value, onCommit, placeholder, ariaLabel, startAdornment }: CommitOnBlurTextFieldProps) {
  const [draft, setDraft] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  if (previousValue !== value) {
    setPreviousValue(value);
    setDraft(value);
  }

  const commit = () => onCommit(draft);

  return (
    <TextField
      fullWidth
      size="small"
      placeholder={placeholder}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => event.key === "Enter" && commit()}
      inputProps={{ "aria-label": ariaLabel }}
      InputProps={{ startAdornment }}
    />
  );
}

interface PositionFilterFieldProps {
  value: string;
  onCommit: (position: string) => void;
}

export function PositionFilterField({ value, onCommit }: PositionFilterFieldProps) {
  return (
    <CommitOnBlurTextField
      value={value}
      onCommit={onCommit}
      placeholder="Title or company"
      ariaLabel="Position / Company"
      startAdornment={
        <InputAdornment position="start">
          <SearchRoundedIcon sx={{ fontSize: 20 }} />
        </InputAdornment>
      }
    />
  );
}

interface SourceFilterSelectProps {
  sources: string[];
  value: string;
  onChange: (source: string) => void;
}

export function SourceFilterSelect({ sources, value, onChange }: SourceFilterSelectProps) {
  return (
    <Select
      fullWidth
      size="small"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      SelectDisplayProps={{ "aria-label": "Job board" }}
    >
      {[ALL_OPTION, ...sources].map((source) => (
        <MenuItem key={source} value={source}>
          {sourceOptionLabel(source)}
        </MenuItem>
      ))}
    </Select>
  );
}

interface HasSalaryCheckboxProps {
  checked: boolean;
  onChange: (hasSalary: boolean) => void;
}

export function HasSalaryCheckbox({ checked, onChange }: HasSalaryCheckboxProps) {
  return (
    <FormControlLabel
      control={<Checkbox checked={checked} onChange={(event) => onChange(event.target.checked)} />}
      label="Has salary"
      sx={{ whiteSpace: "nowrap" }}
    />
  );
}

interface WorkTypeToggleProps {
  value: string;
  onChange: (workType: string) => void;
}

function WorkTypeToggle({ value, onChange }: WorkTypeToggleProps) {
  return (
    <Box role="group" aria-label="Work type" sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0.5 }}>
      {WORK_TYPES.map((workType) => {
        const isActive = value === workType.value;
        return (
          <Button
            key={workType.value}
            size="small"
            variant={isActive ? "contained" : "outlined"}
            aria-pressed={isActive}
            onClick={() => onChange(workType.value)}
            sx={{ fontWeight: isActive ? 700 : 400 }}
          >
            {workType.label}
          </Button>
        );
      })}
    </Box>
  );
}

interface SalaryRangeFieldsProps {
  salaryMin: string;
  salaryMax: string;
  onSalaryMinChange: (salaryMin: string) => void;
  onSalaryMaxChange: (salaryMax: string) => void;
}

function SalaryRangeFields({ salaryMin, salaryMax, onSalaryMinChange, onSalaryMaxChange }: SalaryRangeFieldsProps) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
      <TextField
        size="small"
        type="number"
        placeholder="Min"
        value={salaryMin}
        onChange={(event) => onSalaryMinChange(event.target.value)}
        inputProps={{ "aria-label": "Minimum monthly salary in CZK" }}
      />
      <TextField
        size="small"
        type="number"
        placeholder="Max"
        value={salaryMax}
        onChange={(event) => onSalaryMaxChange(event.target.value)}
        inputProps={{ "aria-label": "Maximum monthly salary in CZK" }}
      />
    </Box>
  );
}

function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ mt: 2 }}>
      <Typography aria-hidden sx={{ mb: 0.75, fontSize: "0.875rem", fontWeight: 700, lineHeight: "20px" }}>
        {label}
      </Typography>
      {children}
    </Box>
  );
}

function useFilterUpdate<T extends PostingFilters>({ filters, onChange }: FilterControlsProps<T>) {
  return <K extends keyof T>(key: K, value: T[K]) => onChange({ ...filters, [key]: value });
}

interface FilterRowProps {
  position: PositionFilterFieldProps;
  source: SourceFilterSelectProps;
  salary: HasSalaryCheckboxProps;
  statusSelect?: ReactNode;
}

export function FilterRow({ position, source, salary, statusSelect }: FilterRowProps) {
  return (
    <Box
      sx={{
        display: "grid",
        alignItems: "center",
        columnGap: 1.5,
        rowGap: 1,
        mb: { xs: 1, md: 2.5 },
        gridTemplateColumns: { xs: "minmax(0, 1fr) minmax(0, 1fr)", md: "minmax(0, 1fr) 180px auto" },
      }}
    >
      <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}>
        <PositionFilterField {...position} />
      </Box>
      {statusSelect}
      <SourceFilterSelect {...source} />
      <HasSalaryCheckbox {...salary} />
    </Box>
  );
}

export function JobFilterBar(props: FilterControlsProps<PostingFilters>) {
  const { sources, filters } = props;
  const updateFilter = useFilterUpdate(props);
  return (
    <FilterRow
      position={{ value: filters.position, onCommit: (position) => updateFilter("position", position) }}
      source={{ sources, value: filters.source, onChange: (source) => updateFilter("source", source) }}
      salary={{ checked: filters.hasSalary, onChange: (hasSalary) => updateFilter("hasSalary", hasSalary) }}
    />
  );
}

export function JobFilterPanel(props: FilterControlsProps<JobFilters>) {
  const { sources, filters } = props;
  const updateFilter = useFilterUpdate(props);
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(() => hasActiveFilters(filters));

  return (
    <Box component="section" aria-label="Filters" sx={{ mb: { xs: 2, md: 0 } }}>
      <Typography sx={{ ...capsLabelSx, display: { xs: "none", md: "block" }, pt: 1, mb: 2 }}>Filters</Typography>
      <Button
        variant="outlined"
        fullWidth
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
        endIcon={<ExpandMoreRoundedIcon sx={{ transform: isOpen ? "rotate(180deg)" : "none" }} />}
        sx={{ display: { md: "none" }, justifyContent: "space-between" }}
      >
        Filters
      </Button>
      <Box id={panelId} sx={{ display: { xs: isOpen ? "block" : "none", md: "block" }, pt: { xs: 1.5, md: 0 } }}>
        <PositionFilterField
          value={filters.position}
          onCommit={(position) => updateFilter("position", position)}
        />
        <FilterGroup label="City">
          <CommitOnBlurTextField
            value={filters.city}
            onCommit={(city) => updateFilter("city", city)}
            placeholder="City"
            ariaLabel="City"
          />
        </FilterGroup>
        <FilterGroup label="Job board">
          <SourceFilterSelect
            sources={sources}
            value={filters.source}
            onChange={(source) => updateFilter("source", source)}
          />
        </FilterGroup>
        <FilterGroup label="Work type">
          <WorkTypeToggle value={filters.workType} onChange={(workType) => updateFilter("workType", workType)} />
        </FilterGroup>
        <FilterGroup label="Salary (Kč / month)">
          <SalaryRangeFields
            salaryMin={filters.salaryMin}
            salaryMax={filters.salaryMax}
            onSalaryMinChange={(salaryMin) => updateFilter("salaryMin", salaryMin)}
            onSalaryMaxChange={(salaryMax) => updateFilter("salaryMax", salaryMax)}
          />
        </FilterGroup>
        <Box sx={{ mt: 0.5, color: ui.text }}>
          <HasSalaryCheckbox
            checked={filters.hasSalary}
            onChange={(hasSalary) => updateFilter("hasSalary", hasSalary)}
          />
        </Box>
      </Box>
    </Box>
  );
}

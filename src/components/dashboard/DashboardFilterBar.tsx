"use client";

import { Box, ButtonBase, MenuItem, Select, Typography } from "@mui/material";
import { ALL_STATUSES, STATUS_LABEL, type AppStatus } from "@/types";
import { StatusDot, statusTone } from "@/components/ui/StatusChip";
import { FilterRow } from "@/components/jobs/JobFilterBar";
import { ALL_OPTION, type PostingFilters } from "@/lib/jobs/postingFilters";
import { capsLabelSx, ui } from "@/theme/tokens";

export interface DashboardFilters extends PostingFilters {
  status: string;
}

interface DashboardFilterBarProps {
  sources: string[];
  statusCounts: Record<string, number>;
  filters: DashboardFilters;
  onChange: (filters: DashboardFilters) => void;
}

interface StatusOption {
  key: string;
  label: string;
  count: number;
  tone: string;
}

export const sumStatusCounts = (statusCounts: Record<string, number>) =>
  Object.values(statusCounts).reduce((total, count) => total + count, 0);

const HIDDEN_WHEN_EMPTY: AppStatus[] = ["APPLYING", "WAITING_FOR_USER", "NEEDS_MANUAL"];
const STICKY_ONLY_IF_IT_FITS = "@media (min-height: 520px)";

const isStatusShown = (status: AppStatus, count: number, activeStatus: string) =>
  count > 0 || status === activeStatus || !HIDDEN_WHEN_EMPTY.includes(status);

function buildStatusOptions(statusCounts: Record<string, number>, activeStatus: string): StatusOption[] {
  const statusOptions = ALL_STATUSES.map((status) => ({
    status,
    key: status,
    label: STATUS_LABEL[status],
    count: statusCounts[status] ?? 0,
    tone: statusTone(status),
  })).filter(({ status, count }) => isStatusShown(status, count, activeStatus));

  return [
    { key: ALL_OPTION, label: "All", count: sumStatusCounts(statusCounts), tone: ui.textMuted },
    ...statusOptions,
  ];
}

interface StatusIndexButtonProps {
  option: StatusOption;
  isActive: boolean;
  onSelect: () => void;
}

function StatusIndexButton({ option, isActive, onSelect }: StatusIndexButtonProps) {
  return (
    <ButtonBase
      aria-pressed={isActive}
      onClick={onSelect}
      sx={{
        display: "flex",
        justifyContent: "flex-start",
        gap: 1.5,
        width: "100%",
        minHeight: 42,
        px: 1.5,
        borderRadius: 1,
        fontSize: "0.9375rem",
        textAlign: "left",
        fontWeight: isActive ? 700 : 400,
        color: isActive ? ui.accentInk : ui.text,
        backgroundColor: isActive ? ui.accent : "transparent",
        "&:hover": { backgroundColor: isActive ? ui.accentHover : ui.hover },
      }}
    >
      <StatusDot tone={isActive ? ui.brand : option.tone} />
      {option.label}
      <Box
        component="span"
        sx={{ ml: "auto", fontSize: "0.875rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
      >
        {option.count}
      </Box>
    </ButtonBase>
  );
}

type StatusFilterProps = Pick<DashboardFilterBarProps, "statusCounts" | "filters" | "onChange">;

export function StatusIndex({ statusCounts, filters, onChange }: StatusFilterProps) {
  return (
    <Box
      role="group"
      aria-label="Filter by status"
      sx={{ display: { xs: "none", md: "block" }, pt: 1, [STICKY_ONLY_IF_IT_FITS]: { position: "sticky", top: 24 } }}
    >
      <Typography sx={{ ...capsLabelSx, mb: 2 }}>Status</Typography>
      {buildStatusOptions(statusCounts, filters.status).map((option) => (
        <StatusIndexButton
          key={option.key}
          option={option}
          isActive={filters.status === option.key}
          onSelect={() => onChange({ ...filters, status: option.key })}
        />
      ))}
    </Box>
  );
}

function StatusSelect({ statusCounts, filters, onChange }: StatusFilterProps) {
  return (
    <Select
      fullWidth
      size="small"
      value={filters.status}
      onChange={(event) => onChange({ ...filters, status: event.target.value })}
      SelectDisplayProps={{ "aria-label": "Filter by status" }}
      sx={{ display: { md: "none" }, "& .MuiSelect-select": { whiteSpace: "normal" } }}
    >
      {buildStatusOptions(statusCounts, filters.status).map(({ key, label, count }) => (
        <MenuItem key={key} value={key}>
          {label} ({count})
        </MenuItem>
      ))}
    </Select>
  );
}

export function DashboardFilterBar({ sources, statusCounts, filters, onChange }: DashboardFilterBarProps) {
  return (
    <FilterRow
      position={{ value: filters.position, onCommit: (position) => onChange({ ...filters, position }) }}
      source={{ sources, value: filters.source, onChange: (source) => onChange({ ...filters, source }) }}
      salary={{ checked: filters.hasSalary, onChange: (hasSalary) => onChange({ ...filters, hasSalary }) }}
      statusSelect={<StatusSelect statusCounts={statusCounts} filters={filters} onChange={onChange} />}
    />
  );
}

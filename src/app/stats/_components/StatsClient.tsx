"use client";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Box, Button, Typography } from "@mui/material";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { statusTone } from "@/components/ui/StatusChip";
import type { AppStatus } from "@/types";
import { ALL_STATUSES, STATUS_LABEL, sourceLabel } from "@/types";
import { capsLabelSx, ui } from "@/theme/tokens";

interface Props {
  byStatus: { status: string; count: number }[];
  bySource: { source: string; count: number }[];
  weekly: { week: string; count: number }[];
  totalApplications: number;
  interviewRate: number;
}

interface CategoryRow {
  label: string;
  count: number;
  tone: string;
}

const CHART_HEIGHT = 220;
const SCREEN_READER_ONLY: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};
const WEEKLY_CHART_MARGIN = { top: 8, right: 0, bottom: 0, left: -28 };
const SERIES_NAME = "Applications";

const AXIS_STYLE = { tick: { fill: ui.textMuted, fontSize: 14 }, axisLine: false, tickLine: false };
const TOOLTIP_PROPS = {
  cursor: { fill: ui.hover },
  contentStyle: {
    backgroundColor: ui.surface,
    border: `1px solid ${ui.lineStrong}`,
    borderRadius: 6,
    fontSize: 14,
    padding: "8px 12px",
  },
  labelStyle: { color: ui.text, fontWeight: 700 },
  itemStyle: { color: ui.textMuted, padding: 0 },
};

const pluralSuffix = (count: number) => (count === 1 ? "" : "s");

const isAppStatus = (status: string): status is AppStatus =>
  ALL_STATUSES.some((knownStatus) => knownStatus === status);

function toStatusRow({ status, count }: { status: string; count: number }): CategoryRow {
  if (!isAppStatus(status)) return { label: status, count, tone: ui.textMuted };
  return { label: STATUS_LABEL[status], count, tone: statusTone(status) };
}

const byCountDescending = (a: CategoryRow, b: CategoryRow) => b.count - a.count;

function Figure({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <Box
      sx={{
        display: { xs: "grid", md: "block" },
        gridTemplateColumns: "1fr auto",
        alignItems: "center",
        py: { xs: 1, md: 0 },
        "& + &": { pl: { md: 5 }, borderLeft: { md: `1px solid ${ui.line}` } },
      }}
    >
      <Typography sx={{ ...capsLabelSx, mb: { md: 0.5 } }}>{label}</Typography>
      <Typography
        variant="h1"
        component="div"
        sx={{
          gridColumn: 2,
          gridRow: "1 / 3",
          color: ui.accent,
          fontSize: { md: "4rem" },
          lineHeight: { md: "68px" },
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {value}
      </Typography>
      <Typography sx={{ color: ui.textMuted }}>{note}</Typography>
    </Box>
  );
}

function CategoryBars({ title, rows, total }: { title: string; rows: CategoryRow[]; total: number }) {
  return (
    <Box component="table" sx={{ display: "block", width: "100%", minWidth: 0 }}>
      <Typography component="caption" variant="h2" sx={{ display: "block", mb: { xs: 1.5, md: 3 }, textAlign: "left" }}>
        {title}
      </Typography>
      <Box component="tbody" sx={{ display: "block" }}>
        {[...rows].sort(byCountDescending).map((row) => (
          <Box
            component="tr"
            key={row.label}
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "116px minmax(0, 1fr)", md: "128px minmax(0, 1fr)" },
              alignItems: "center",
              gap: 1.5,
              minHeight: 40,
              fontSize: "0.9375rem",
              lineHeight: "22px",
            }}
          >
            <Box component="th" scope="row" sx={{ p: 0, fontWeight: 400, textAlign: "left" }}>{row.label}</Box>
            <Box component="td" sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 0 }}>
              <Box aria-hidden sx={{ flexGrow: 1, height: 14, backgroundColor: ui.raised }}>
                <Box sx={{ height: "100%", width: `${(row.count / total) * 100}%`, backgroundColor: row.tone }} />
              </Box>
              <Box component="span" sx={{ minWidth: 20, textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {row.count}
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function WeeklyTable({ weekly }: { weekly: Props["weekly"] }) {
  return (
    <table style={SCREEN_READER_ONLY}>
      <caption>Applications per week</caption>
      <tbody>
        {weekly.map(({ week, count }) => (
          <tr key={week}>
            <th scope="row">{week}</th>
            <td>{count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function WeeklyApplications({ weekly }: { weekly: Props["weekly"] }) {
  return (
    <Box component="section" sx={{ position: "relative", pt: { xs: 2.5, md: 3.5 } }}>
      <Typography variant="h2" sx={{ mb: 1.5 }}>Applications per week</Typography>
      {weekly.length === 0 ? (
        <Typography sx={{ color: ui.textMuted }}>No weekly data available.</Typography>
      ) : (
        <>
          <Box aria-hidden>
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <BarChart data={weekly} margin={WEEKLY_CHART_MARGIN} accessibilityLayer={false}>
                <CartesianGrid vertical={false} stroke={ui.line} />
                <XAxis dataKey="week" {...AXIS_STYLE} />
                <YAxis {...AXIS_STYLE} allowDecimals={false} />
                <Tooltip {...TOOLTIP_PROPS} isAnimationActive={false} />
                <Bar dataKey="count" name={SERIES_NAME} fill={ui.accent} maxBarSize={28} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
          <WeeklyTable weekly={weekly} />
        </>
      )}
    </Box>
  );
}

function NoStatsYet() {
  return (
    <EmptyState
      title="No numbers yet"
      action={
        <Button component={Link} href="/" variant="outlined" size="small">
          Search jobs
        </Button>
      }
    >
      Charts fill in once you track your first application.
    </EmptyState>
  );
}

export function StatsClient({ byStatus, bySource, weekly, totalApplications, interviewRate }: Props) {
  const offersCount = byStatus.find((r) => r.status === "OFFER")?.count ?? 0;
  const hasData = totalApplications > 0;

  const statusRows = byStatus.map(toStatusRow);
  const sourceRows = bySource.map((r) => ({ label: sourceLabel(r.source), count: r.count, tone: ui.accent }));

  return (
    <Box>
      <PageHeader
        title="Stats"
        meta={
          hasData
            ? `Based on ${totalApplications} tracked application${pluralSuffix(totalApplications)}`
            : undefined
        }
      />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
          pt: { md: 1 },
          pb: { xs: 2, md: 4 },
          borderBottom: `1px solid ${ui.line}`,
        }}
      >
        <Figure label="Tracked" value={totalApplications} note="applications on the dashboard" />
        <Figure label="Interview rate" value={`${interviewRate}%`} note="reached an interview" />
        <Figure label="Offers" value={offersCount} note={`offer${pluralSuffix(offersCount)} so far`} />
      </Box>

      {hasData ? (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
              columnGap: 10,
              rowGap: 3,
              py: { xs: 2.5, md: 4 },
              borderBottom: `1px solid ${ui.line}`,
            }}
          >
            <CategoryBars title="By status" rows={statusRows} total={totalApplications} />
            <CategoryBars title="By board" rows={sourceRows} total={totalApplications} />
          </Box>
          <WeeklyApplications weekly={weekly} />
        </>
      ) : (
        <NoStatsYet />
      )}
    </Box>
  );
}

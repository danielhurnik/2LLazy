"use client";

import { Button } from "@mui/material";
import { EmptyState } from "@/components/ui/EmptyState";

export function PageError({ title }: { title: string }) {
  return (
    <EmptyState
      title={title}
      action={<Button variant="contained" onClick={() => window.location.reload()}>Reload page</Button>}
    >
      Something broke while showing this page. Reloading usually fixes it.
    </EmptyState>
  );
}

"use client";

import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

interface UrlFilterFormat<T> {
  read: (params: URLSearchParams) => T;
  write: (filters: T) => URLSearchParams;
}

export function useUrlFilters<T>({ read, write }: UrlFilterFormat<T>) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const [filters, setFilters] = useState(() => read(new URLSearchParams(query)));
  const [lastSeenQuery, setLastSeenQuery] = useState(query);
  if (query !== lastSeenQuery) {
    setLastSeenQuery(query);
    setFilters(read(new URLSearchParams(query)));
  }

  const applyFilters = (nextFilters: T) => {
    setFilters(nextFilters);
    const params = write(nextFilters);
    window.history.replaceState(null, "", params.size > 0 ? `${pathname}?${params.toString()}` : pathname);
  };

  return [filters, applyFilters] as const;
}

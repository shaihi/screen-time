"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { startVisibleInterval } from "@/lib/visible-interval";

const REFRESH_MS = 60_000;

// Re-fetches server data without a full reload, so client state (layout, filters) survives.
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => startVisibleInterval(() => router.refresh(), REFRESH_MS), [router]);
  return null;
}

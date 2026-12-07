"use client";

import { useLinkStatus } from "next/link";
import { Loader2 } from "lucide-react";

export function LinkPending() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Loader2 className="ml-auto animate-spin text-muted-foreground" aria-hidden="true" />;
}
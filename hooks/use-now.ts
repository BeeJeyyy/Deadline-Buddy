"use client";

import { useEffect, useState } from "react";

export function useNow(serverIso: string): Date {
  const [now, setNow] = useState(() => new Date(serverIso));
  useEffect(() => setNow(new Date()), []);
  return now;
}
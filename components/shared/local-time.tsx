"use client";

import { useEffect, useState } from "react";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const dateTimeFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function LocalTime({ iso, withTime = false }: { iso: string; withTime?: boolean }) {
  const [text, setText] = useState("");

  useEffect(() => {
    setText((withTime ? dateTimeFormat : dateFormat).format(new Date(iso)));
  }, [iso, withTime]);

  return <time dateTime={iso}>{text || "\u00A0"}</time>;
}
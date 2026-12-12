import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export function Pagination({
  basePath,
  params,
  page,
  pageSize,
  total,
}: {
  basePath: string;
  params: Record<string, string | null | undefined>;
  page: number;
  pageSize: number;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;

  const href = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `${basePath}?${text}` : basePath;
  };

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const off = "pointer-events-none opacity-50";

  return (
    <div className="flex items-center justify-between pt-4 text-sm text-muted-foreground">
      <span>
        {first}–{last} of {total}
      </span>
      <div className="flex gap-2">
        <Link href={href(page - 1)} aria-disabled={page <= 1} className={`${buttonVariants({ variant: "outline", size: "sm" })} ${page <= 1 ? off : ""}`}>
          Previous
        </Link>
        <Link href={href(page + 1)} aria-disabled={page >= pages} className={`${buttonVariants({ variant: "outline", size: "sm" })} ${page >= pages ? off : ""}`}>
          Next
        </Link>
      </div>
    </div>
  );
}
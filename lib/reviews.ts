
export type SubmissionStatus = "pending" | "approved" | "changes_requested";

export interface TaskSubmission {
  id: string;
  taskId: string;
  status: SubmissionStatus;
  adminComment: string | null;
}

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  pending: "Waiting for admin",
  approved: "Approved",
  changes_requested: "Changes requested",
};

export function friendlyError(error: { code?: string; message?: string } | null | undefined, fallback: string) {
  return error?.code === "P0001" && error.message ? error.message : fallback;
}

export function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}
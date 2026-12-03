/** Unknown/invalid progress is never presented as zero or completion. */
export function progressValue(completed: unknown, total: unknown) {
  if (
    typeof completed !== "number" ||
    typeof total !== "number" ||
    !Number.isFinite(completed) ||
    !Number.isFinite(total) ||
    completed < 0 ||
    total <= 0
  )
    return null;
  return Math.min(100, Math.max(0, Math.round((completed / total) * 100)));
}
export function displayDate(
  value: string | number | null | undefined,
  timezone?: string,
  fallback = "—",
) {
  if (value === null || value === undefined || value === "") return fallback;
  const normalized =
    typeof value === "string" && /^\d{4}-\d\d-\d\d \d\d:\d\d/.test(value)
      ? value.replace(" ", "T") + "Z"
      : value;
  const date = new Date(normalized);
  if (!Number.isFinite(date.getTime())) return fallback;
  try {
    return date.toLocaleString(undefined, timezone ? { timeZone: timezone } : undefined);
  } catch {
    return fallback;
  }
}
export function displayValue(value: string | number | null | undefined) {
  return value === null ||
    value === undefined ||
    value === "" ||
    (typeof value === "number" && !Number.isFinite(value))
    ? "—"
    : typeof value === "number"
      ? value.toLocaleString()
      : value;
}

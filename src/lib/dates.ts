/**
 * Local-timezone calendar date helpers so study streaks and pomodoro sessions
 * align consistently with the user's wall-clock day.
 */

export function toLocalYyyyMmDd(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalPastDays(count: number, referenceDate: Date = new Date()): string[] {
  const safeCount = Math.max(1, Math.floor(count));
  const result: string[] = [];
  for (let i = safeCount - 1; i >= 0; i--) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - i);
    result.push(toLocalYyyyMmDd(d));
  }
  return result;
}

export function daysUntilDate(targetYyyyMmDd: string, fromDate: Date = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetYyyyMmDd)) return null;
  const [y, m, d] = targetYyyyMmDd.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  if (!Number.isFinite(target.getTime())) return null;
  return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

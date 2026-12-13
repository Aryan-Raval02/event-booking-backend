/**
 * Returns true if the target date/time has already occurred relative to `now`.
 */
export function isPastDate(targetDate: Date, now: Date = new Date()): boolean {
  return targetDate.getTime() <= now.getTime();
}

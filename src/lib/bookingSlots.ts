/**
 * Pure slot-overlap helper (testable; used by booking calendar logic).
 * Interval overlap: A starts before B ends AND A ends after B starts.
 */
export function intervalsOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

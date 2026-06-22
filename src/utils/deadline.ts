/**
 * Global dynamic rolling registration deadline.
 *
 * Rule:
 *  - Deadline is the 30th of the current month.
 *  - If today is the 27th or later, it rolls over to the 30th of the next month.
 *
 * Returns a formatted string like "30 June 2026".
 */
export function getRegistrationDeadline(reference: Date = new Date()): string {
  const target = new Date(reference.getFullYear(), reference.getMonth(), 30);
  if (reference.getDate() >= 27) {
    target.setMonth(target.getMonth() + 1);
  }
  return target.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

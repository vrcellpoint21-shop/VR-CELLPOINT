/**
 * Computes bottom bar padding so gesture/swipe navigation stays compact
 * while 3-button navigation (larger bottom inset) pushes the bar upwards safely.
 */
export function getBottomBarPadding(
  insetBottom: number,
  defaultPadding = 8
): number {
  if (!Number.isFinite(insetBottom) || insetBottom <= 0) {
    return defaultPadding;
  }
  return Math.max(insetBottom, defaultPadding);
}

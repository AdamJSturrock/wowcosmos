export const cutawayWallHeight = 42;
export const cutawaySlabDepth = 16;

const elevation = cutawayWallHeight + cutawaySlabDepth;
const minimumSpacing = .35;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function floorStackLayout({
  floorCount, planeWidth, planeHeight, width, height, exploded = false, spacing = .85, pitch,
}) {
  const intervals = Math.max(0, floorCount - 1);
  const diagonal = Math.hypot(planeWidth, planeHeight) || 1;
  const compactWidth = width < 520;
  const availableWidth = Math.max(width * .55, width - (compactWidth ? 38 : 104));
  const availableHeight = Math.max(height * .44, height - (compactWidth ? 102 : 124));
  const spread = clamp(spacing, minimumSpacing, 1);
  const verticalEnvelope = Math.hypot(diagonal, elevation);

  if (exploded && intervals) {
    const vertical = compactWidth || availableHeight > availableWidth * 1.25;
    const rise = Math.min(.83, availableHeight / availableWidth);
    const length = Math.hypot(1, rise);
    const directionX = vertical ? 0 : 1 / length;
    const directionY = vertical ? 1 : rise / length;
    // Separate the projections along the stack axis. Its clearance uses the
    // largest silhouette and wall depth for any supported orbit angle.
    const silhouetteExtent = vertical ? verticalEnvelope : diagonal + directionY * elevation;
    const widestStep = silhouetteExtent + diagonal * .20;
    const scale = Math.min(
      availableWidth / (diagonal + intervals * directionX * widestStep),
      availableHeight / (verticalEnvelope + intervals * directionY * widestStep),
    );
    const step = scale * (silhouetteExtent + diagonal * (.08 + spread * .12));
    return { scale, xStep: step * directionX, yStep: step * directionY };
  }

  const nominalSpan = Math.min(availableHeight * .46, intervals * clamp(availableHeight * .17, 29, 92));
  // Map height grows with sin(pitch) while floor elevation and walls grow
  // with cos(pitch). Solve the maximum combined height without refitting as
  // either the pitch or the spacing control changes.
  const radiusSquared = verticalEnvelope ** 2;
  const mixedTerm = nominalSpan * elevation;
  const heightBudget = availableHeight ** 2 - nominalSpan ** 2;
  const scaleForHeight = (Math.sqrt(mixedTerm ** 2 + radiusSquared * heightBudget) - mixedTerm) / radiusSquared;
  const scale = Math.min(availableWidth / diagonal, scaleForHeight);
  const yStep = intervals ? nominalSpan / intervals * spread * Math.cos(pitch) : 0;
  return { scale, xStep: 0, yStep };
}

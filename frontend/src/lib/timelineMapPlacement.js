const MOBILE_MARKER_VIEWPORT_PADDING = 16;
const MOBILE_MARKER_OVERLAY_HALF_WIDTH = 42;

function isMarkerBubbleWithinViewport(bounds, viewportWidth, viewportPadding) {
    return (
        bounds.start >= viewportPadding
        && bounds.end <= viewportWidth - viewportPadding
    );
}

function getMarkerBubbleOverflow(bounds, viewportWidth, viewportPadding) {
    return (
        Math.max(0, viewportPadding - bounds.start)
        + Math.max(0, bounds.end - (viewportWidth - viewportPadding))
    );
}

export function determineMobileMarkerDetailsPlacement({
    pointX,
    viewportWidth,
    bubbleWidth,
    overlayHalfWidth = MOBILE_MARKER_OVERLAY_HALF_WIDTH,
    viewportPadding = MOBILE_MARKER_VIEWPORT_PADDING,
}) {
    if (
        !Number.isFinite(pointX)
        || !Number.isFinite(viewportWidth)
        || !Number.isFinite(bubbleWidth)
        || bubbleWidth <= 0
    ) {
        return 'center';
    }

    const placements = {
        center: {
            start: pointX - bubbleWidth / 2,
            end: pointX + bubbleWidth / 2,
        },
        right: {
            start: pointX - overlayHalfWidth,
            end: pointX - overlayHalfWidth + bubbleWidth,
        },
        left: {
            start: pointX + overlayHalfWidth - bubbleWidth,
            end: pointX + overlayHalfWidth,
        },
    };
    const preferredPlacements = ['center', 'right', 'left'];
    const fittingPlacement = preferredPlacements.find((placement) =>
        isMarkerBubbleWithinViewport(placements[placement], viewportWidth, viewportPadding),
    );

    if (fittingPlacement) {
        return fittingPlacement;
    }

    return preferredPlacements.reduce(
        (bestPlacement, placement) => {
            const overflow = getMarkerBubbleOverflow(
                placements[placement],
                viewportWidth,
                viewportPadding,
            );

            if (overflow < bestPlacement.overflow) {
                return { placement, overflow };
            }

            return bestPlacement;
        },
        { placement: 'center', overflow: Number.POSITIVE_INFINITY },
    ).placement;
}

const MOBILE_MAP_VIEWPORT_EDGE_BUFFER = 40;

export function shouldZoomOutForCenteredMarkers({
    points,
    viewportWidth,
    viewportHeight,
    viewportInsets,
    edgeBuffer = MOBILE_MAP_VIEWPORT_EDGE_BUFFER,
}) {
    if (!Array.isArray(points) || points.length < 2) {
        return false;
    }

    if (!Number.isFinite(viewportWidth) || !Number.isFinite(viewportHeight)) {
        return false;
    }

    const usableWidth =
        viewportWidth - (viewportInsets?.left ?? 0) - (viewportInsets?.right ?? 0);
    const usableHeight =
        viewportHeight - (viewportInsets?.top ?? 0) - (viewportInsets?.bottom ?? 0);

    if (usableWidth <= 0 || usableHeight <= 0) {
        return false;
    }

    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    points.forEach((point) => {
        if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) {
            return;
        }

        minX = Math.min(minX, point.x);
        maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y);
        maxY = Math.max(maxY, point.y);
    });

    if (
        !Number.isFinite(minX)
        || !Number.isFinite(maxX)
        || !Number.isFinite(minY)
        || !Number.isFinite(maxY)
    ) {
        return false;
    }

    const horizontalGap = (usableWidth - (maxX - minX)) / 2;
    const verticalGap = (usableHeight - (maxY - minY)) / 2;

    return horizontalGap < edgeBuffer || verticalGap < edgeBuffer;
}

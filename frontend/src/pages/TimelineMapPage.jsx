import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, MapPin, RotateCcw, Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getTimelinePosts } from '../api/timeline';
import BottomNav from '../components/layout/BottomNav';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import { formatMoney } from '../lib/formatters';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';
import { normalizeTimelinePosts } from '../lib/timelineEntries';
import { determineMobileMarkerDetailsPlacement } from '../lib/timelineMapPlacement';
import { shouldZoomOutForCenteredMarkers } from '../lib/timelineMapViewport';
import {
    filterTimelineEntries,
    getShortTimelineAddress,
    getUniqueTimelineHashtags,
    sortTimelineEntriesChronologically,
    toTimelineCardItems,
} from '../lib/timelineUiModel';
import './TimelineMapPage.css';

const DEFAULT_CENTER = {
    lat: 35.166773,
    lng: 129.135401,
};

const MOBILE_FILTER_BREAKPOINT = 640;
const BOTTOM_NAV_BREAKPOINT = 768;
const MOBILE_BOTTOM_NAV_ESTIMATED_HEIGHT = 70;
const MOBILE_BOTTOM_NAV_PANEL_GAP = 0;
const MOBILE_MAP_VIEWPORT_SIDE_PADDING = 24;
const MOBILE_MAP_VIEWPORT_TOP_PADDING = 16;
const MOBILE_MAP_VIEWPORT_BOTTOM_PADDING = 16;
const MOBILE_MAP_VIEWPORT_RELAX_PADDING = 36;
const DESKTOP_MAP_VIEWPORT_PADDING = {
    top: 140,
    right: 72,
    bottom: 72,
    left: 72,
};
const MOBILE_SHEET_COLLAPSED_HEIGHT = 56;
const MOBILE_SHEET_DEFAULT_TARGET_HEIGHT = 360;
const MOBILE_SHEET_TOP_GAP = 12;
const MOBILE_MARKER_VIEWPORT_PADDING = 16;
const MOBILE_MARKER_OVERLAY_HALF_WIDTH = 42;
const MOBILE_SELECTED_MARKER_MAX_WIDTH = 264;
const ROUTE_COLORS = ['#f47f52', '#2f7cf6', '#14b8a6', '#8b5cf6', '#f59e0b', '#ef4444'];
const ENTRY_FOCUS_LEVEL = 4;

function getTimelineImageCacheRecord(cacheStore, imageUrl) {
    if (!imageUrl) {
        return null;
    }

    return cacheStore.get(imageUrl) ?? null;
}

function getCachedTimelineMarkerImageUrl(cacheStore, imageUrl) {
    if (!imageUrl) {
        return '';
    }

    const cacheRecord = getTimelineImageCacheRecord(cacheStore, imageUrl);

    if (!cacheRecord) {
        return '';
    }

    if (cacheRecord.objectUrl) {
        return cacheRecord.objectUrl;
    }

    return cacheRecord.hasFailed ? imageUrl : '';
}

async function cacheTimelineMarkerImage(cacheStore, imageUrl) {
    if (
        !imageUrl
        || typeof fetch !== 'function'
        || typeof URL?.createObjectURL !== 'function'
    ) {
        return imageUrl || '';
    }

    const existingRecord = getTimelineImageCacheRecord(cacheStore, imageUrl);

    if (existingRecord?.objectUrl) {
        return existingRecord.objectUrl;
    }

    if (existingRecord?.hasFailed) {
        return imageUrl;
    }

    if (existingRecord?.promise) {
        return existingRecord.promise;
    }

    const nextRecord = existingRecord ?? {
        objectUrl: '',
        promise: null,
        hasFailed: false,
    };

    nextRecord.promise = fetch(imageUrl, {
        cache: 'force-cache',
        credentials: 'include',
    })
        .then((response) => {
            if (!response.ok) {
                throw new Error(`이미지 캐시 실패: ${response.status}`);
            }

            return response.blob();
        })
        .then((blob) => {
            nextRecord.objectUrl = URL.createObjectURL(blob);
            nextRecord.hasFailed = false;
            return nextRecord.objectUrl;
        })
        .catch(() => {
            nextRecord.hasFailed = true;
            return imageUrl;
        })
        .finally(() => {
            nextRecord.promise = null;
            cacheStore.set(imageUrl, nextRecord);
        });

    cacheStore.set(imageUrl, nextRecord);

    return nextRecord.promise;
}

function clearTimelineMarkerImageCache(cacheStore) {
    cacheStore.forEach((cacheRecord) => {
        if (cacheRecord.objectUrl && typeof URL?.revokeObjectURL === 'function') {
            URL.revokeObjectURL(cacheRecord.objectUrl);
        }
    });

    cacheStore.clear();
}

function hasValidLocation(entry) {
    return Number.isFinite(entry.location?.lat) && Number.isFinite(entry.location?.lng);
}

function appendMarkerVisual(container, entry, imageClass, fallbackClass, imageUrl = '') {
    if (imageUrl) {
        const image = document.createElement('img');
        image.className = imageClass;
        image.src = imageUrl;
        image.alt = entry.title;
        container.appendChild(image);
        return;
    }

    const fallback = document.createElement('span');
    fallback.className = fallbackClass;
    fallback.textContent = entry.title?.slice(0, 1) || 'T';
    container.appendChild(fallback);
}

function bindPressEvent(element, handler) {
    element.style.touchAction = 'manipulation';
    const supportsPointer = typeof window !== 'undefined' && 'PointerEvent' in window;
    let lastTouchTimestamp = 0;

    const invokeHandler = (event) => {
        if (event.type === 'pointerup') {
            if (event.pointerType === 'mouse' && event.button !== 0) {
                return;
            }

            if (event.pointerType === 'touch' || event.pointerType === 'pen') {
                lastTouchTimestamp = Date.now();
            }
        }

        if (event.type === 'touchend') {
            lastTouchTimestamp = Date.now();
        }

        if (
            event.type === 'click' &&
            lastTouchTimestamp > 0 &&
            Date.now() - lastTouchTimestamp < 500
        ) {
            return;
        }

        handler(event);
    };

    if (supportsPointer) {
        element.addEventListener('pointerup', invokeHandler);
        return;
    }

    element.addEventListener('touchend', invokeHandler, { passive: true });
    element.addEventListener('click', invokeHandler);
}

function getClusterDistance(level) {
    if (level >= 9) {
        return 84;
    }

    if (level >= 7) {
        return 72;
    }

    if (level >= 5) {
        return 58;
    }

    if (level >= 3) {
        return 46;
    }

    return 34;
}

function normalizeDateRange(startDate, endDate) {
    if (!startDate || !endDate || startDate <= endDate) {
        return {
            startDate,
            endDate,
            wasAdjusted: false,
        };
    }

    return {
        startDate: endDate,
        endDate: startDate,
        wasAdjusted: true,
    };
}

function getNextDateRange(key, value, currentStartDate, currentEndDate) {
    const nextStartDate = key === 'startDate' ? value : currentStartDate;
    const nextEndDate = key === 'endDate' ? value : currentEndDate;

    if (!nextStartDate || !nextEndDate || nextStartDate <= nextEndDate) {
        return {
            startDate: nextStartDate,
            endDate: nextEndDate,
        };
    }

    if (key === 'startDate') {
        return {
            startDate: nextStartDate,
            endDate: nextStartDate,
        };
    }

    return {
        startDate: nextEndDate,
        endDate: nextEndDate,
    };
}

function clusterTimelineEntries(entries, map, kakaoMaps) {
    if (entries.length === 0) {
        return [];
    }

    const projection = map.getProjection();
    const clusterDistance = getClusterDistance(map.getLevel());
    const clusters = [];

    entries.forEach((entry) => {
        const latlng = new kakaoMaps.LatLng(entry.location.lat, entry.location.lng);
        const point = projection.containerPointFromCoords(latlng);

        let targetCluster = null;

        for (const cluster of clusters) {
            const dx = cluster.pointX - point.x;
            const dy = cluster.pointY - point.y;

            if (Math.hypot(dx, dy) <= clusterDistance) {
                targetCluster = cluster;
                break;
            }
        }

        if (!targetCluster) {
            clusters.push({
                entries: [entry],
                pointX: point.x,
                pointY: point.y,
                latSum: entry.location.lat,
                lngSum: entry.location.lng,
            });
            return;
        }

        targetCluster.entries.push(entry);
        targetCluster.latSum += entry.location.lat;
        targetCluster.lngSum += entry.location.lng;
        targetCluster.pointX =
            (targetCluster.pointX * (targetCluster.entries.length - 1) + point.x) /
            targetCluster.entries.length;
        targetCluster.pointY =
            (targetCluster.pointY * (targetCluster.entries.length - 1) + point.y) /
            targetCluster.entries.length;
    });

    return clusters.map((cluster) => {
        const count = cluster.entries.length;
        const position = new kakaoMaps.LatLng(cluster.latSum / count, cluster.lngSum / count);

        if (count === 1) {
            return {
                type: 'single',
                entry: cluster.entries[0],
                position,
                count: 1,
                key: `single-${cluster.entries[0].id}`,
            };
        }

        return {
            type: 'cluster',
            entries: cluster.entries,
            representativeEntry: cluster.entries[0],
            position,
            count,
            key: `cluster-${cluster.entries.map((entry) => entry.id).join('-')}`,
        };
    });
}

function createMarkerPinContent({ isSelected = false, isCluster = false } = {}) {
    const root = document.createElement('div');
    root.className = `timeline-map-marker is-pin-layer${isSelected ? ' is-selected' : ''}${isCluster ? ' is-cluster' : ''
        }`;

    const pin = document.createElement('span');
    pin.className = 'timeline-map-marker-pin';
    root.appendChild(pin);

    return root;
}

function createMarkerContent(
    entry,
    {
        isSelected,
        onSelect,
        onClose,
        detailsPlacement = 'right',
        markerImageUrl = '',
    },
) {
    const root = document.createElement('div');
    root.className = `timeline-map-marker is-bubble-layer${isSelected ? ' is-selected' : ''}${isSelected ? ` is-details-placement-${detailsPlacement}` : ''
        }`;

    const bubble = document.createElement('div');
    bubble.className = 'timeline-map-marker-bubble';
    bubble.setAttribute('role', 'button');
    bubble.tabIndex = 0;

    const openDetails = (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (!isSelected) {
            onSelect();
        }
    };

    bindPressEvent(bubble, openDetails);
    bubble.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') {
            return;
        }

        openDetails(event);
    });

    const core = document.createElement('div');
    core.className = 'timeline-map-marker-core';
    appendMarkerVisual(
        core,
        entry,
        'timeline-map-marker-image',
        'timeline-map-marker-fallback',
        markerImageUrl,
    );
    bubble.appendChild(core);

    if (isSelected) {
        const details = document.createElement('div');
        details.className = 'timeline-map-marker-details';

        const detailsHeader = document.createElement('div');
        detailsHeader.className = 'timeline-map-marker-details-header';

        const titleWrap = document.createElement('div');
        titleWrap.className = 'timeline-map-marker-details-title-wrap';

        const title = document.createElement('strong');
        title.className = 'timeline-map-marker-details-title';
        title.textContent = entry.title;
        titleWrap.appendChild(title);

        const meta = document.createElement('span');
        meta.className = 'timeline-map-marker-details-meta';
        meta.textContent = `${entry.date} ${entry.time}`;
        titleWrap.appendChild(meta);

        detailsHeader.appendChild(titleWrap);

        const closeButton = document.createElement('button');
        closeButton.type = 'button';
        closeButton.className = 'timeline-map-marker-details-close';
        closeButton.textContent = 'x';
        closeButton.setAttribute('aria-label', 'Close');
        bindPressEvent(closeButton, (event) => {
            event.preventDefault();
            event.stopPropagation();
            onClose();
        });
        detailsHeader.appendChild(closeButton);

        details.appendChild(detailsHeader);

        if (entry.hashtags?.length) {
            const tags = document.createElement('div');
            tags.className = 'timeline-map-marker-details-tags';

            entry.hashtags.forEach((tag) => {
                const chip = document.createElement('span');
                chip.className = 'timeline-map-marker-details-tag';
                chip.textContent = tag;
                tags.appendChild(chip);
            });

            details.appendChild(tags);
        }

        const address = document.createElement('p');
        address.className = 'timeline-map-marker-details-address';
        address.textContent = getShortTimelineAddress(entry.displayAddress || entry.address);
        details.appendChild(address);

        bubble.appendChild(details);
    }

    root.appendChild(bubble);

    return root;
}

function createClusterContent(cluster, { onZoomIn, markerImageUrl = '' }) {
    const root = document.createElement('div');
    root.className = 'timeline-map-marker is-cluster is-bubble-layer';

    const bubble = document.createElement('div');
    bubble.className = 'timeline-map-marker-bubble is-cluster';
    bubble.setAttribute('role', 'button');
    bubble.tabIndex = 0;

    const zoomIn = (event) => {
        event.preventDefault();
        event.stopPropagation();
        onZoomIn();
    };

    bindPressEvent(bubble, zoomIn);
    bubble.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') {
            return;
        }

        zoomIn(event);
    });

    const core = document.createElement('div');
    core.className = 'timeline-map-marker-core';
    appendMarkerVisual(
        core,
        cluster.representativeEntry,
        'timeline-map-marker-image',
        'timeline-map-marker-fallback',
        markerImageUrl,
    );
    bubble.appendChild(core);

    const badge = document.createElement('span');
    badge.className = 'timeline-map-marker-badge is-cluster';
    badge.textContent = cluster.count > 99 ? '99+' : String(cluster.count);
    bubble.appendChild(badge);

    root.appendChild(bubble);

    return root;
}

function createRouteSegments(entries) {
    const groupedEntries = new Map();

    entries.forEach((entry) => {
        const existingEntries = groupedEntries.get(entry.date) ?? [];
        existingEntries.push(entry);
        groupedEntries.set(entry.date, existingEntries);
    });

    return Array.from(groupedEntries.entries()).map(([date, dateEntries], index) => ({
        date,
        color: ROUTE_COLORS[index % ROUTE_COLORS.length],
        entries: sortTimelineEntriesChronologically(dateEntries),
    }));
}

function getEntriesCenter(entries) {
    if (entries.length === 0) {
        return null;
    }

    let minLat = entries[0].location.lat;
    let maxLat = entries[0].location.lat;
    let minLng = entries[0].location.lng;
    let maxLng = entries[0].location.lng;

    entries.forEach((entry) => {
        minLat = Math.min(minLat, entry.location.lat);
        maxLat = Math.max(maxLat, entry.location.lat);
        minLng = Math.min(minLng, entry.location.lng);
        maxLng = Math.max(maxLng, entry.location.lng);
    });

    return {
        lat: (minLat + maxLat) / 2,
        lng: (minLng + maxLng) / 2,
    };
}

function getMarkerOverlayZIndex(position, isSelected) {
    const lat = typeof position?.getLat === 'function' ? position.getLat() : position?.lat ?? 0;
    const baseZIndex = Math.round((90 - lat) * 1000);

    return isSelected ? baseZIndex + 200000 : baseZIndex + 100000;
}

function getMarkerPinOverlayZIndex(position, isSelected) {
    const lat = typeof position?.getLat === 'function' ? position.getLat() : position?.lat ?? 0;
    const baseZIndex = Math.round((90 - lat) * 1000);

    return isSelected ? baseZIndex + 50000 : baseZIndex;
}

function clampNumber(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function getMobileSelectedMarkerBubbleWidth(viewportWidth) {
    if (!Number.isFinite(viewportWidth)) {
        return MOBILE_SELECTED_MARKER_MAX_WIDTH;
    }

    const availableWidth = Math.max(0, viewportWidth - MOBILE_MARKER_VIEWPORT_PADDING * 2);

    return availableWidth > 0
        ? Math.min(MOBILE_SELECTED_MARKER_MAX_WIDTH, availableWidth)
        : MOBILE_SELECTED_MARKER_MAX_WIDTH;
}

function getMarkerDetailsPlacement({
    isMobileViewport,
    isSelected,
    map,
    position,
    viewportWidth,
}) {
    if (!isSelected) {
        return 'right';
    }

    if (!isMobileViewport) {
        return 'right';
    }

    const resolvedViewportWidth =
        viewportWidth
        || (typeof window !== 'undefined' ? window.innerWidth : 0);

    if (!map || typeof map.getProjection !== 'function' || !position) {
        return 'center';
    }

    const projection = map.getProjection();
    const point = projection?.containerPointFromCoords?.(position);

    return determineMobileMarkerDetailsPlacement({
        pointX: point?.x,
        viewportWidth: resolvedViewportWidth,
        bubbleWidth: getMobileSelectedMarkerBubbleWidth(resolvedViewportWidth),
    });
}

function getSheetSnapForHeight(height, snapHeights) {
    const collapsedThreshold =
        snapHeights.collapsed + (snapHeights.default - snapHeights.collapsed) * 0.32;
    const expandedThreshold =
        snapHeights.default + (snapHeights.expanded - snapHeights.default) * 0.34;

    if (height <= collapsedThreshold) {
        return 'collapsed';
    }

    if (height >= expandedThreshold) {
        return 'expanded';
    }

    return 'default';
}

function getMapViewportInsets({
    isMobileViewport,
    toolbarBottom,
    activeSheetHeight,
    reservedBottomNavHeight,
}) {
    if (!isMobileViewport) {
        return {
            ...DESKTOP_MAP_VIEWPORT_PADDING,
            bottom: Math.max(
                DESKTOP_MAP_VIEWPORT_PADDING.bottom,
                reservedBottomNavHeight + MOBILE_MAP_VIEWPORT_BOTTOM_PADDING,
            ),
            shouldAdjustCenter: false,
        };
    }

    return {
        top: Math.max(
            DESKTOP_MAP_VIEWPORT_PADDING.bottom,
            Math.round(toolbarBottom + MOBILE_MAP_VIEWPORT_TOP_PADDING),
        ),
        right: MOBILE_MAP_VIEWPORT_SIDE_PADDING,
        bottom: Math.max(
            DESKTOP_MAP_VIEWPORT_PADDING.bottom,
            Math.round(
                (activeSheetHeight ?? MOBILE_SHEET_COLLAPSED_HEIGHT)
                + reservedBottomNavHeight
                + MOBILE_MAP_VIEWPORT_BOTTOM_PADDING,
            ),
        ),
        left: MOBILE_MAP_VIEWPORT_SIDE_PADDING,
        shouldAdjustCenter: true,
    };
}

function getAdjustedMapCenterPosition({
    map,
    kakaoMaps,
    position,
    viewportInsets,
}) {
    if (!map || !position) {
        return position;
    }

    if (!viewportInsets?.shouldAdjustCenter) {
        return position;
    }

    const offsetX = Math.round(((viewportInsets?.left ?? 0) - (viewportInsets?.right ?? 0)) / 2);
    const offsetY = Math.round(((viewportInsets?.bottom ?? 0) - (viewportInsets?.top ?? 0)) / 2);

    if (!offsetX && !offsetY) {
        return position;
    }

    const projection = map.getProjection?.();
    const pointFromCoords =
        projection?.containerPointFromCoords?.bind(projection)
        ?? projection?.pointFromCoords?.bind(projection);
    const coordsFromPoint =
        projection?.coordsFromContainerPoint?.bind(projection)
        ?? projection?.coordsFromPoint?.bind(projection);

    if (!pointFromCoords || !coordsFromPoint) {
        return position;
    }

    const currentPoint = pointFromCoords(position);

    if (!Number.isFinite(currentPoint?.x) || !Number.isFinite(currentPoint?.y)) {
        return position;
    }

    const nextPoint =
        typeof kakaoMaps?.Point === 'function'
            ? new kakaoMaps.Point(currentPoint.x + offsetX, currentPoint.y + offsetY)
            : {
                x: currentPoint.x + offsetX,
                y: currentPoint.y + offsetY,
            };

    return coordsFromPoint(nextPoint) ?? position;
}

const TimelineMapPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const {
        errorMessage: meetingErrorMessage,
        isLoading: isMeetingQueryLoading,
        searchParams,
        setSearchParams,
        selectedMeetingId,
    } = useMeetingQueryParam('groupId');
    const [entries, setEntries] = useState([]);
    const [isEntriesLoading, setIsEntriesLoading] = useState(true);
    const [entriesErrorMessage, setEntriesErrorMessage] = useState('');

    const topbarRef = useRef(null);
    const toolbarStackRef = useRef(null);
    const dateFilterToggleButtonRef = useRef(null);
    const dateFilterPopoverRef = useRef(null);
    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const markerOverlaysRef = useRef([]);
    const polylineRefs = useRef([]);
    const markerImageCacheRef = useRef(new Map());
    const lastAutoFitSignatureRef = useRef('');
    const filterDragStateRef = useRef({
        active: false,
        pointerId: null,
        moved: false,
        startY: 0,
        startHeight: 0,
    });
    const suppressFilterHandleClickRef = useRef(false);

    const [isMapReady, setIsMapReady] = useState(false);
    const [mapError, setMapError] = useState('');
    const [mapInstance, setMapInstance] = useState(null);
    const [kakaoMapsApi, setKakaoMapsApi] = useState(null);
    const [mapViewportVersion, setMapViewportVersion] = useState(0);
    const [markerImageCacheVersion, setMarkerImageCacheVersion] = useState(0);
    const [pendingClusterZoom, setPendingClusterZoom] = useState(null);
    const [hashtagQuery, setHashtagQuery] = useState('');
    const [selectedEntryId, setSelectedEntryId] = useState(null);
    const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
    const [isMobileViewport, setIsMobileViewport] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth <= MOBILE_FILTER_BREAKPOINT : false,
    );
    const [isBottomNavViewport, setIsBottomNavViewport] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth < BOTTOM_NAV_BREAKPOINT : false,
    );
    const [viewportHeight, setViewportHeight] = useState(() =>
        typeof window !== 'undefined' ? window.innerHeight : 0,
    );
    const [bottomNavHeight, setBottomNavHeight] = useState(0);
    const [toolbarBottom, setToolbarBottom] = useState(0);
    const [sheetSnap, setSheetSnap] = useState('default');
    const [dragHeightPx, setDragHeightPx] = useState(null);
    const [isFilterPanelDragging, setIsFilterPanelDragging] = useState(false);

    const selectedHashtags = useMemo(() => {
        const rawTags = searchParams.get('tags');
        return rawTags ? rawTags.split(',').filter(Boolean) : [];
    }, [searchParams]);

    useEffect(() => {
        let isMounted = true;

        async function loadEntries() {
            if (isMeetingQueryLoading) {
                if (isMounted) {
                    setIsEntriesLoading(true);
                    setEntriesErrorMessage('');
                }
                return;
            }

            if (meetingErrorMessage) {
                if (isMounted) {
                    setEntries([]);
                    setIsEntriesLoading(false);
                    setEntriesErrorMessage(meetingErrorMessage);
                }
                return;
            }

            if (!selectedMeetingId) {
                if (isMounted) {
                    setEntries([]);
                    setIsEntriesLoading(false);
                    setEntriesErrorMessage('');
                }
                return;
            }

            setIsEntriesLoading(true);
            setEntriesErrorMessage('');

            try {
                const response = await getTimelinePosts(selectedMeetingId);
                if (!isMounted) {
                    return;
                }

                const normalizedPosts = normalizeTimelinePosts(response);
                setEntries(
                    toTimelineCardItems(normalizedPosts, { formatMoney }),
                );
            } catch (error) {
                if (isMounted) {
                    setEntries([]);
                    setEntriesErrorMessage(error.message || '타임라인 지도를 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsEntriesLoading(false);
                }
            }
        }

        loadEntries();

        return () => {
            isMounted = false;
        };
    }, [isMeetingQueryLoading, meetingErrorMessage, selectedMeetingId]);

    const rawStartDate = searchParams.get('startDate') ?? '';
    const rawEndDate = searchParams.get('endDate') ?? '';
    const {
        startDate,
        endDate,
        wasAdjusted: wasDateRangeAdjusted,
    } = useMemo(
        () => normalizeDateRange(rawStartDate, rawEndDate),
        [rawEndDate, rawStartDate],
    );
    const showRoute = searchParams.get('route') !== 'off';
    const reservedBottomNavHeight = isBottomNavViewport
        ? bottomNavHeight || MOBILE_BOTTOM_NAV_ESTIMATED_HEIGHT
        : 0;
    const bottomNavPanelOffset = reservedBottomNavHeight > 0
        ? reservedBottomNavHeight + MOBILE_BOTTOM_NAV_PANEL_GAP
        : 0;
    const maxSheetHeight = Math.max(
        MOBILE_SHEET_COLLAPSED_HEIGHT,
        viewportHeight - toolbarBottom - MOBILE_SHEET_TOP_GAP - bottomNavPanelOffset,
    );
    const defaultSheetHeight = Math.min(
        maxSheetHeight,
        Math.max(
            MOBILE_SHEET_COLLAPSED_HEIGHT + 72,
            Math.min(MOBILE_SHEET_DEFAULT_TARGET_HEIGHT, Math.round(viewportHeight * 0.42)),
        ),
    );
    const sheetHeights = useMemo(
        () => ({
            collapsed: MOBILE_SHEET_COLLAPSED_HEIGHT,
            default: defaultSheetHeight,
            expanded: maxSheetHeight,
        }),
        [defaultSheetHeight, maxSheetHeight],
    );
    const normalizedSheetSnap =
        sheetSnap === 'expanded' && sheetHeights.expanded <= sheetHeights.default
            ? 'default'
            : sheetSnap;
    const effectiveDragHeight =
        dragHeightPx == null
            ? null
            : clampNumber(dragHeightPx, sheetHeights.collapsed, sheetHeights.expanded);
    const activeSheetHeight = isMobileViewport
        ? effectiveDragHeight ?? sheetHeights[normalizedSheetSnap]
        : undefined;
    const mapViewportInsets = useMemo(
        () =>
            getMapViewportInsets({
                isMobileViewport,
                toolbarBottom,
                activeSheetHeight,
                reservedBottomNavHeight,
            }),
        [activeSheetHeight, isMobileViewport, reservedBottomNavHeight, toolbarBottom],
    );
    const isFilterPanelCollapsed = normalizedSheetSnap === 'collapsed';
    const isFilterPanelExpanded = normalizedSheetSnap === 'expanded';
    const backButtonLabel = location.state?.backLabel || '타임라인';
    const updateSearchParams = useCallback(
        (mutator) => {
            const nextParams = new URLSearchParams(searchParams);
            mutator(nextParams);
            setSearchParams(nextParams, { replace: true });
        },
        [searchParams, setSearchParams],
    );

    useEffect(() => {
        if (!wasDateRangeAdjusted) {
            return;
        }

        updateSearchParams((nextParams) => {
            nextParams.set('startDate', startDate);
            nextParams.set('endDate', endDate);
        });
    }, [endDate, startDate, updateSearchParams, wasDateRangeAdjusted]);

    useEffect(() => {
        if (!isDateFilterOpen || typeof document === 'undefined') {
            return undefined;
        }

        const pointerEventName =
            typeof window !== 'undefined' && 'PointerEvent' in window
                ? 'pointerdown'
                : 'mousedown';

        const handleOutsidePointerDown = (event) => {
            const target = event.target;

            if (!(target instanceof Node)) {
                return;
            }

            if (dateFilterToggleButtonRef.current?.contains(target)) {
                return;
            }

            if (dateFilterPopoverRef.current?.contains(target)) {
                return;
            }

            setIsDateFilterOpen(false);
        };

        document.addEventListener(pointerEventName, handleOutsidePointerDown);

        return () => {
            document.removeEventListener(pointerEventName, handleOutsidePointerDown);
        };
    }, [isDateFilterOpen]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return undefined;
        }

        const handleResize = () => {
            const isMobile = window.innerWidth <= MOBILE_FILTER_BREAKPOINT;
            const hasBottomNav = window.innerWidth < BOTTOM_NAV_BREAKPOINT;
            setIsMobileViewport(isMobile);
            setIsBottomNavViewport(hasBottomNav);
            setViewportHeight(window.innerHeight);

            if (!isMobile) {
                setSheetSnap('default');
                setDragHeightPx(null);
                setIsFilterPanelDragging(false);
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    useEffect(() => {
        if (typeof document === 'undefined' || typeof window === 'undefined') {
            return undefined;
        }

        const updateBottomNavHeight = () => {
            const navElement = document.querySelector('.bottom-nav');

            if (!(navElement instanceof HTMLElement)) {
                setBottomNavHeight(0);
                return;
            }

            setBottomNavHeight(navElement.getBoundingClientRect().height);
        };

        updateBottomNavHeight();
        window.addEventListener('resize', updateBottomNavHeight);

        const navElement = document.querySelector('.bottom-nav');

        if (typeof ResizeObserver === 'undefined' || !(navElement instanceof HTMLElement)) {
            return () => {
                window.removeEventListener('resize', updateBottomNavHeight);
            };
        }

        const observer = new ResizeObserver(() => {
            updateBottomNavHeight();
        });

        observer.observe(navElement);

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', updateBottomNavHeight);
        };
    }, []);

    useEffect(() => {
        const updateToolbarBottom = () => {
            const topbarBottom = topbarRef.current?.getBoundingClientRect().bottom ?? 0;
            const toolbarBottomCandidate =
                toolbarStackRef.current?.getBoundingClientRect().bottom ?? 0;

            setToolbarBottom(Math.max(topbarBottom, toolbarBottomCandidate));
        };

        updateToolbarBottom();

        if (typeof window === 'undefined') {
            return undefined;
        }

        const observedElements = [topbarRef.current, toolbarStackRef.current].filter(Boolean);
        const handleWindowResize = () => {
            updateToolbarBottom();
        };

        window.addEventListener('resize', handleWindowResize);

        if (typeof ResizeObserver === 'undefined') {
            return () => {
                window.removeEventListener('resize', handleWindowResize);
            };
        }

        const observer = new ResizeObserver(() => {
            updateToolbarBottom();
        });

        observedElements.forEach((element) => observer.observe(element));

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', handleWindowResize);
        };
    }, []);

    const filteredTimelineEntries = useMemo(
        () =>
            sortTimelineEntriesChronologically(
                filterTimelineEntries(entries, {
                    selectedHashtags,
                    startDate,
                    endDate,
                }),
            ),
        [endDate, entries, selectedHashtags, startDate],
    );

    const visibleEntries = useMemo(
        () => filteredTimelineEntries.filter((entry) => hasValidLocation(entry)),
        [filteredTimelineEntries],
    );

    const getMarkerImageUrl = useCallback((imageUrl) => (
        getCachedTimelineMarkerImageUrl(markerImageCacheRef.current, imageUrl)
    ), []);

    useEffect(() => {
        let isMounted = true;
        const uniqueImageUrls = [...new Set(
            visibleEntries
                .map((entry) => entry.images?.[0] || '')
                .filter(Boolean),
        )];

        uniqueImageUrls.forEach((imageUrl) => {
            const cacheRecord = getTimelineImageCacheRecord(markerImageCacheRef.current, imageUrl);

            if (cacheRecord?.objectUrl || cacheRecord?.promise || cacheRecord?.hasFailed) {
                return;
            }

            cacheTimelineMarkerImage(markerImageCacheRef.current, imageUrl)
                .finally(() => {
                    if (isMounted) {
                        setMarkerImageCacheVersion((version) => version + 1);
                    }
                });
        });

        return () => {
            isMounted = false;
        };
    }, [visibleEntries]);

    useEffect(() => () => {
        clearTimelineMarkerImageCache(markerImageCacheRef.current);
    }, []);

    const hiddenLocationCount = filteredTimelineEntries.length - visibleEntries.length;

    const allHashtags = useMemo(() => getUniqueTimelineHashtags(entries), [entries]);
    const matchingHashtags = useMemo(() => {
        const query = hashtagQuery.trim().toLowerCase();

        if (!query) {
            return [];
        }

        return allHashtags
            .filter((tag) => !selectedHashtags.includes(tag))
            .filter((tag) => tag.toLowerCase().includes(query))
            .slice(0, 8);
    }, [allHashtags, hashtagQuery, selectedHashtags]);

    const hasActiveFilters = selectedHashtags.length > 0 || startDate || endDate;
    const hasActiveDateFilters = Boolean(startDate || endDate);
    const resultCountLabel = isEntriesLoading
        ? '타임라인 불러오는 중'
        : `${filteredTimelineEntries.length}개 타임라인`;
    const entryListStatusMessage = !selectedMeetingId
        ? '표시할 타임라인이 없습니다.'
        : '조건에 맞는 타임라인이 없습니다.';
    const floatingStateMessage = mapError
        ? mapError
        : entriesErrorMessage
            ? entriesErrorMessage
            : !isMapReady
                ? '지도를 불러오는 중입니다.'
                : isEntriesLoading
                    ? '타임라인을 불러오는 중입니다.'
                    : '';
    const shouldShowFloatingState = Boolean(floatingStateMessage);
    const shouldShowFloatingErrorState = Boolean(mapError || entriesErrorMessage);
    const shouldShowMapEmptyState =
        !shouldShowFloatingState && isMapReady && visibleEntries.length === 0;

    const handleEntryCardClick = useCallback((entry) => {
        if (!hasValidLocation(entry)) {
            return;
        }

        setSelectedEntryId(entry.id);
        setPendingClusterZoom({
            entryIds: [entry.id],
            targetLevel: ENTRY_FOCUS_LEVEL,
        });
    }, []);

    const renderedGroups = useMemo(() => {
        const viewportVersion = mapViewportVersion;
        void viewportVersion;

        if (!isMapReady || !mapInstance || !kakaoMapsApi) {
            return visibleEntries.map((entry) => ({
                type: 'single',
                entry,
                position: null,
                count: 1,
                key: `single-${entry.id}`,
            }));
        }

        return clusterTimelineEntries(visibleEntries, mapInstance, kakaoMapsApi);
    }, [isMapReady, kakaoMapsApi, mapInstance, mapViewportVersion, visibleEntries]);

    const activeSelectedEntryId = renderedGroups.some(
        (group) => group.type === 'single' && group.entry.id === selectedEntryId,
    )
        ? selectedEntryId
        : null;
    const routeSegments = useMemo(() => createRouteSegments(visibleEntries), [visibleEntries]);
    const shouldRenderRoute = showRoute && visibleEntries.length > 1;

    useEffect(() => {
        let isMounted = true;

        loadKakaoMapsSdk()
            .then((kakao) => {
                if (!isMounted || !mapContainerRef.current) {
                    return;
                }

                if (!mapRef.current) {
                    const map = new kakao.maps.Map(mapContainerRef.current, {
                        center: new kakao.maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng),
                        level: 8,
                    });

                    kakao.maps.event.addListener(map, 'click', () => {
                        setPendingClusterZoom(null);
                        setSelectedEntryId(null);
                    });

                    kakao.maps.event.addListener(map, 'idle', () => {
                        setMapViewportVersion((previous) => previous + 1);
                    });

                    mapRef.current = map;
                }

                setKakaoMapsApi(kakao.maps);
                setMapInstance(mapRef.current);
                setMapViewportVersion((previous) => previous + 1);
                setIsMapReady(true);
            })
            .catch((error) => {
                if (!isMounted) {
                    return;
                }

                setMapError(error.message);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        if (!pendingClusterZoom) {
            return;
        }

        const visibleEntryIds = new Set(visibleEntries.map((entry) => entry.id));
        const hasVisibleTarget = pendingClusterZoom.entryIds.some((entryId) => visibleEntryIds.has(entryId));

        if (!hasVisibleTarget) {
            const frameId = window.requestAnimationFrame(() => {
                setPendingClusterZoom(null);
            });

            return () => {
                window.cancelAnimationFrame(frameId);
            };
        }
        return undefined;
    }, [pendingClusterZoom, visibleEntries]);

    useEffect(() => {
        if (!pendingClusterZoom || !isMapReady || !mapInstance || !kakaoMapsApi) {
            return;
        }

        const targetEntries = visibleEntries.filter((entry) =>
            pendingClusterZoom.entryIds.includes(entry.id),
        );
        const targetCenter = getEntriesCenter(targetEntries);

        if (!targetCenter) {
            const frameId = window.requestAnimationFrame(() => {
                setPendingClusterZoom(null);
            });

            return () => {
                window.cancelAnimationFrame(frameId);
            };
        }

        const targetPosition = new kakaoMapsApi.LatLng(targetCenter.lat, targetCenter.lng);
        const allTargetSinglesVisible = pendingClusterZoom.entryIds.every((entryId) =>
            renderedGroups.some((group) => group.type === 'single' && group.entry.id === entryId),
        );
        const isOriginalClusterStillGrouped = renderedGroups.some(
            (group) =>
                group.type === 'cluster'
                && pendingClusterZoom.entryIds.every((entryId) =>
                    group.entries.some((entry) => entry.id === entryId),
                ),
        );
        const hasTargetLevel = Number.isInteger(pendingClusterZoom.targetLevel);
        const shouldStopAtFirstSplit = Boolean(pendingClusterZoom.stopAtFirstSplit);
        const hasReachedTargetLevel = hasTargetLevel
            ? mapInstance.getLevel() <= pendingClusterZoom.targetLevel
            : false;

        if (
            (allTargetSinglesVisible && hasReachedTargetLevel)
            || (shouldStopAtFirstSplit && !isOriginalClusterStillGrouped)
            || mapInstance.getLevel() <= 1
        ) {
            mapInstance.setCenter(
                getAdjustedMapCenterPosition({
                    map: mapInstance,
                    kakaoMaps: kakaoMapsApi,
                    position: targetPosition,
                    viewportInsets: mapViewportInsets,
                }),
            );

            const frameId = window.requestAnimationFrame(() => {
                setPendingClusterZoom(null);
            });

            return () => {
                window.cancelAnimationFrame(frameId);
            };
        }

        if (allTargetSinglesVisible && !hasTargetLevel) {
            mapInstance.setCenter(
                getAdjustedMapCenterPosition({
                    map: mapInstance,
                    kakaoMaps: kakaoMapsApi,
                    position: targetPosition,
                    viewportInsets: mapViewportInsets,
                }),
            );

            const frameId = window.requestAnimationFrame(() => {
                setPendingClusterZoom(null);
            });

            return () => {
                window.cancelAnimationFrame(frameId);
            };
        }

        const nextLevel = shouldStopAtFirstSplit
            ? Math.max(mapInstance.getLevel() - 1, 1)
            : allTargetSinglesVisible && hasTargetLevel
            ? Math.max(mapInstance.getLevel() - 1, pendingClusterZoom.targetLevel)
            : Math.max(mapInstance.getLevel() - 1, 1);

        mapInstance.setCenter(
            getAdjustedMapCenterPosition({
                map: mapInstance,
                kakaoMaps: kakaoMapsApi,
                position: targetPosition,
                viewportInsets: mapViewportInsets,
            }),
        );
        mapInstance.setLevel(nextLevel);
        return undefined;
    }, [isMapReady, kakaoMapsApi, mapInstance, mapViewportInsets, pendingClusterZoom, renderedGroups, visibleEntries]);

    useEffect(() => {
        if (!isMapReady || !mapInstance || !kakaoMapsApi) {
            return;
        }

        mapInstance.relayout();

        const signature = [
            visibleEntries
                .map((entry) => `${entry.id}:${entry.location.lat}:${entry.location.lng}`)
                .join('|'),
            mapViewportInsets.top,
            mapViewportInsets.right,
            mapViewportInsets.bottom,
            mapViewportInsets.left,
        ].join('::');

        if (signature === lastAutoFitSignatureRef.current) {
            return;
        }

        lastAutoFitSignatureRef.current = signature;

        // If coming from another page with a specific target, we've already handled it or will handle it separately
        if (location.state?.targetId && location.state?.location) {
            return;
        }

        if (activeSelectedEntryId || pendingClusterZoom) {
            return;
        }

        if (visibleEntries.length === 0) {
            mapInstance.setCenter(new kakaoMapsApi.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng));
            mapInstance.setLevel(8);
            return;
        }

        const bounds = new kakaoMapsApi.LatLngBounds();

        visibleEntries.forEach((entry) => {
            bounds.extend(new kakaoMapsApi.LatLng(entry.location.lat, entry.location.lng));
        });

        if (visibleEntries.length === 1) {
            mapInstance.setCenter(
                getAdjustedMapCenterPosition({
                    map: mapInstance,
                    kakaoMaps: kakaoMapsApi,
                    position: new kakaoMapsApi.LatLng(
                        visibleEntries[0].location.lat,
                        visibleEntries[0].location.lng,
                    ),
                    viewportInsets: mapViewportInsets,
                }),
            );
            mapInstance.setLevel(4);
        } else {
            const projection = mapInstance.getProjection?.();
            const pointFromCoords =
                projection?.containerPointFromCoords?.bind(projection)
                ?? projection?.pointFromCoords?.bind(projection);
            const mapViewportWidth =
                mapContainerRef.current?.clientWidth
                || (typeof window !== 'undefined' ? window.innerWidth : 0);
            const mapViewportHeight =
                mapContainerRef.current?.clientHeight
                || (typeof window !== 'undefined' ? window.innerHeight : 0);
            const projectedPoints = pointFromCoords
                ? visibleEntries.map((entry) =>
                    pointFromCoords(
                        new kakaoMapsApi.LatLng(entry.location.lat, entry.location.lng),
                    ),
                )
                : [];
            const shouldRelaxViewport =
                isMobileViewport
                && shouldZoomOutForCenteredMarkers({
                    points: projectedPoints,
                    viewportWidth: mapViewportWidth,
                    viewportHeight: mapViewportHeight,
                    viewportInsets: mapViewportInsets,
                });
            const boundsInsets = shouldRelaxViewport
                ? {
                    top: mapViewportInsets.top + MOBILE_MAP_VIEWPORT_RELAX_PADDING,
                    right: mapViewportInsets.right + MOBILE_MAP_VIEWPORT_RELAX_PADDING,
                    bottom: mapViewportInsets.bottom + MOBILE_MAP_VIEWPORT_RELAX_PADDING,
                    left: mapViewportInsets.left + MOBILE_MAP_VIEWPORT_RELAX_PADDING,
                }
                : mapViewportInsets;

            mapInstance.setBounds(
                bounds,
                boundsInsets.top,
                boundsInsets.right,
                boundsInsets.bottom,
                boundsInsets.left,
            );
        }
    }, [activeSelectedEntryId, isMapReady, isMobileViewport, kakaoMapsApi, mapInstance, mapViewportInsets, pendingClusterZoom, visibleEntries, location.state]);

    // Focus on target if provided via navigation state
    useEffect(() => {
        if (!isMapReady || !mapInstance || !kakaoMapsApi) {
            return;
        }

        const targetId = location.state?.targetId;
        const targetLocation = location.state?.location;

        if (targetId && targetLocation) {
            const moveLatLng = new kakaoMapsApi.LatLng(targetLocation.lat, targetLocation.lng);

            // Move to target
            mapInstance.setCenter(
                getAdjustedMapCenterPosition({
                    map: mapInstance,
                    kakaoMaps: kakaoMapsApi,
                    position: moveLatLng,
                    viewportInsets: mapViewportInsets,
                }),
            );
            mapInstance.setLevel(4);

            // Select the entry
            setSelectedEntryId(targetId);

            // Clear location state to prevent refocusing on re-render/interaction
            // window.history.replaceState({}, document.title); // Optional: if we want to clear the state
        }
    }, [isMapReady, kakaoMapsApi, mapInstance, location.state, mapViewportInsets]);

    useEffect(() => {
        if (
            !isMobileViewport
            || pendingClusterZoom
            || !activeSelectedEntryId
            || !isMapReady
            || !mapInstance
            || !kakaoMapsApi
        ) {
            return;
        }

        const activeEntry = visibleEntries.find((entry) => entry.id === activeSelectedEntryId);

        if (!activeEntry || !hasValidLocation(activeEntry)) {
            return;
        }

        mapInstance.setCenter(
            getAdjustedMapCenterPosition({
                map: mapInstance,
                kakaoMaps: kakaoMapsApi,
                position: new kakaoMapsApi.LatLng(activeEntry.location.lat, activeEntry.location.lng),
                viewportInsets: mapViewportInsets,
            }),
        );
    }, [
        activeSelectedEntryId,
        isMobileViewport,
        isMapReady,
        kakaoMapsApi,
        mapInstance,
        mapViewportInsets,
        pendingClusterZoom,
        visibleEntries,
    ]);

    useEffect(() => {
        if (!isMapReady || !mapInstance || !kakaoMapsApi) {
            return undefined;
        }

        const mapViewportWidth =
            mapContainerRef.current?.clientWidth
            || (typeof window !== 'undefined' ? window.innerWidth : 0);

        markerOverlaysRef.current.forEach((overlay) => overlay.setMap(null));
        markerOverlaysRef.current = [];

        polylineRefs.current.forEach((polyline) => polyline.setMap(null));
        polylineRefs.current = [];

        renderedGroups.forEach((group) => {
            const position =
                group.position ??
                new kakaoMapsApi.LatLng(group.entry.location.lat, group.entry.location.lng);
            const isSelectedSingle =
                group.type === 'single' && activeSelectedEntryId === group.entry.id;
            const markerImageUrl =
                group.type === 'cluster'
                    ? getMarkerImageUrl(group.representativeEntry.images?.[0] || '')
                    : getMarkerImageUrl(group.entry.images?.[0] || '');
            const detailsPlacement =
                group.type === 'single'
                    ? getMarkerDetailsPlacement({
                        isMobileViewport,
                        isSelected: isSelectedSingle,
                        map: mapInstance,
                        position,
                        viewportWidth: mapViewportWidth,
                    })
                    : 'right';

            const pinOverlay = new kakaoMapsApi.CustomOverlay({
                position,
                clickable: false,
                xAnchor: 0.5,
                yAnchor: 1,
                zIndex: getMarkerPinOverlayZIndex(position, isSelectedSingle),
                content: createMarkerPinContent({
                    isSelected: isSelectedSingle,
                    isCluster: group.type === 'cluster',
                }),
            });

            pinOverlay.setMap(mapInstance);
            markerOverlaysRef.current.push(pinOverlay);

            const overlay = new kakaoMapsApi.CustomOverlay({
                position,
                clickable: true,
                xAnchor: 0.5,
                yAnchor: 1,
                zIndex: getMarkerOverlayZIndex(position, isSelectedSingle),
                content:
                    group.type === 'cluster'
                        ? createClusterContent(group, {
                            onZoomIn: () => {
                                setPendingClusterZoom({
                                    entryIds: group.entries.map((entry) => entry.id),
                                    targetLevel: null,
                                    stopAtFirstSplit: true,
                                });
                                setSelectedEntryId(null);
                            },
                            markerImageUrl,
                        })
                        : createMarkerContent(group.entry, {
                            isSelected: isSelectedSingle,
                            onSelect: () => setSelectedEntryId(group.entry.id),
                            onClose: () => setSelectedEntryId(null),
                            detailsPlacement,
                            markerImageUrl,
                        }),
            });

            overlay.setMap(mapInstance);
            markerOverlaysRef.current.push(overlay);
        });

        if (shouldRenderRoute) {
            routeSegments.forEach((segment) => {
                if (segment.entries.length < 2) {
                    return;
                }

                const polyline = new kakaoMapsApi.Polyline({
                    path: segment.entries.map(
                        (entry) =>
                            new kakaoMapsApi.LatLng(entry.location.lat, entry.location.lng),
                    ),
                    strokeWeight: 4,
                    strokeColor: segment.color,
                    strokeOpacity: 0.9,
                    strokeStyle: 'solid',
                });

                polyline.setMap(mapInstance);
                polylineRefs.current.push(polyline);
            });
        }

        return () => {
            markerOverlaysRef.current.forEach((overlay) => overlay.setMap(null));
            markerOverlaysRef.current = [];

            polylineRefs.current.forEach((polyline) => polyline.setMap(null));
            polylineRefs.current = [];
        };
    }, [
        activeSelectedEntryId,
        isMobileViewport,
        isMapReady,
        kakaoMapsApi,
        mapInstance,
        markerImageCacheVersion,
        renderedGroups,
        routeSegments,
        shouldRenderRoute,
        getMarkerImageUrl,
    ]);

    const addTag = useCallback(
        (tag) => {
            updateSearchParams((nextParams) => {
                const nextTags = selectedHashtags.includes(tag)
                    ? selectedHashtags
                    : [...selectedHashtags, tag];

                if (nextTags.length > 0) {
                    nextParams.set('tags', nextTags.join(','));
                } else {
                    nextParams.delete('tags');
                }
            });

            setHashtagQuery('');
        },
        [selectedHashtags, updateSearchParams],
    );

    const removeTag = useCallback(
        (tag) => {
            updateSearchParams((nextParams) => {
                const nextTags = selectedHashtags.filter((item) => item !== tag);

                if (nextTags.length > 0) {
                    nextParams.set('tags', nextTags.join(','));
                } else {
                    nextParams.delete('tags');
                }
            });
        },
        [selectedHashtags, updateSearchParams],
    );

    const handleHashtagSearchKeyDown = useCallback(
        (event) => {
            if (event.key !== 'Enter') {
                return;
            }

            event.preventDefault();

            if (matchingHashtags[0]) {
                addTag(matchingHashtags[0]);
            }
        },
        [addTag, matchingHashtags],
    );

    const handleDateChange = useCallback(
        (key, value) => {
            const nextDateRange = getNextDateRange(key, value, startDate, endDate);

            updateSearchParams((nextParams) => {
                if (nextDateRange.startDate) {
                    nextParams.set('startDate', nextDateRange.startDate);
                } else {
                    nextParams.delete('startDate');
                }

                if (nextDateRange.endDate) {
                    nextParams.set('endDate', nextDateRange.endDate);
                } else {
                    nextParams.delete('endDate');
                }
            });
        },
        [endDate, startDate, updateSearchParams],
    );

    const handleRouteToggle = useCallback(() => {
        updateSearchParams((nextParams) => {
            if (showRoute) {
                nextParams.set('route', 'off');
            } else {
                nextParams.delete('route');
            }
        });
    }, [showRoute, updateSearchParams]);

    const resetFilters = useCallback(() => {
        updateSearchParams((nextParams) => {
            nextParams.delete('tags');
            nextParams.delete('startDate');
            nextParams.delete('endDate');
            nextParams.delete('route');
        });
        setHashtagQuery('');
    }, [updateSearchParams]);

    const finishFilterPanelDrag = useCallback(
        (nextHeight, shouldToggle) => {
            filterDragStateRef.current = {
                active: false,
                pointerId: null,
                moved: false,
                startY: 0,
                startHeight: 0,
            };
            setIsFilterPanelDragging(false);
            setDragHeightPx(null);

            if (!isMobileViewport) {
                return;
            }

            if (shouldToggle) {
                setSheetSnap((prev) => {
                    if (prev === 'expanded') {
                        return 'default';
                    }

                    return prev === 'collapsed' ? 'default' : 'collapsed';
                });
                return;
            }

            setSheetSnap(getSheetSnapForHeight(nextHeight, sheetHeights));
        },
        [isMobileViewport, sheetHeights],
    );

    const handleFilterPanelPointerDown = useCallback(
        (event) => {
            if (!isMobileViewport) {
                return;
            }

            if (event.pointerType === 'mouse' && event.button !== 0) {
                return;
            }

            filterDragStateRef.current = {
                active: true,
                pointerId: event.pointerId,
                moved: false,
                startY: event.clientY,
                startHeight: activeSheetHeight,
            };
            setIsFilterPanelDragging(true);
            setDragHeightPx(activeSheetHeight);
            event.currentTarget.setPointerCapture?.(event.pointerId);
        },
        [activeSheetHeight, isMobileViewport],
    );

    const handleFilterPanelPointerMove = useCallback(
        (event) => {
            const dragState = filterDragStateRef.current;

            if (!dragState.active || dragState.pointerId !== event.pointerId) {
                return;
            }

            const deltaY = event.clientY - dragState.startY;

            if (Math.abs(deltaY) > 6 && !dragState.moved) {
                dragState.moved = true;
            }

            const nextHeight = clampNumber(
                dragState.startHeight - deltaY,
                sheetHeights.collapsed,
                sheetHeights.expanded,
            );

            setDragHeightPx(nextHeight);
        },
        [sheetHeights],
    );

    const handleFilterPanelPointerEnd = useCallback(
        (event) => {
            const dragState = filterDragStateRef.current;

            if (!dragState.active || dragState.pointerId !== event.pointerId) {
                return;
            }

            event.currentTarget.releasePointerCapture?.(event.pointerId);

            const nextHeight = clampNumber(
                dragState.startHeight - (event.clientY - dragState.startY),
                sheetHeights.collapsed,
                sheetHeights.expanded,
            );

            if (!dragState.moved) {
                finishFilterPanelDrag(nextHeight, true);
                return;
            }

            suppressFilterHandleClickRef.current = true;
            finishFilterPanelDrag(nextHeight, false);
        },
        [finishFilterPanelDrag, sheetHeights],
    );

    const handleFilterPanelHandleClick = useCallback(() => {
        if (!isMobileViewport) {
            return;
        }

        if (suppressFilterHandleClickRef.current) {
            suppressFilterHandleClickRef.current = false;
            return;
        }

        setDragHeightPx(null);
        setIsFilterPanelDragging(false);
        setSheetSnap((prev) => {
            if (prev === 'expanded') {
                return 'default';
            }

            return prev === 'collapsed' ? 'default' : 'collapsed';
        });
    }, [isMobileViewport]);

    const timelineMapRootClassName = `timeline-map-root${isBottomNavViewport ? ' has-bottom-nav' : ''}`;
    const timelineMapRootStyle = isBottomNavViewport
        ? { '--timeline-map-bottom-nav-height': `${reservedBottomNavHeight}px` }
        : undefined;

    if (!selectedMeetingId && !isMeetingQueryLoading) {
        return (
            <>
                <div
                    className={timelineMapRootClassName}
                    style={{ ...timelineMapRootStyle, background: '#F8F9FA', minHeight: '100vh' }}
                >
                <header style={{ 
                    position: 'fixed', 
                    top: 0, 
                    left: 0, 
                    right: 0, 
                    height: '60px', 
                    backgroundColor: 'white', 
                    display: 'flex', 
                    alignItems: 'center', 
                    padding: '0 20px', 
                    zIndex: 100,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
                }}>
                    <button 
                        onClick={() => navigate('/groups')}
                        style={{ background: 'transparent', border: 'none', color: '#1A1A1A', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
                    >
                        <ArrowLeft size={20} />
                        <span style={{ fontWeight: 700, fontSize: '1.2rem' }}>홈</span>
                    </button>
                    <div style={{ flex: 1, textAlign: 'center', color: '#1A1A1A', fontWeight: 800, fontSize: '1.1rem', marginRight: '40px' }}>
                        지도
                    </div>
                </header>
                <div style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    padding: reservedBottomNavHeight
                        ? `40px 20px ${reservedBottomNavHeight + 24}px`
                        : '40px 20px',
                    textAlign: 'center',
                    marginTop: '80px',
                    height: reservedBottomNavHeight
                        ? `calc(100vh - 80px - ${reservedBottomNavHeight}px)`
                        : 'calc(100vh - 80px)',
                }}>
                    <div style={{ 
                        fontSize: '4rem', 
                        marginBottom: '24px',
                        filter: 'drop-shadow(0 10px 15px rgba(0,0,0,0.1))'
                    }}>🗺️</div>
                    <h3 style={{ 
                        fontSize: '1.5rem', 
                        fontWeight: '800', 
                        color: '#1A1A1A',
                        marginBottom: '16px',
                        lineHeight: '1.3'
                    }}>
                        참여 중인 모임이 없습니다.
                    </h3>
                    <p style={{ 
                        fontSize: '1.1rem', 
                        color: '#666', 
                        marginBottom: '40px',
                        lineHeight: '1.6',
                        maxWidth: '280px'
                    }}>
                        지도를 확인하려면 먼저<br/>모임에 가입하거나 새로 만들어보세요!
                    </p>
                    <button 
                        onClick={() => navigate('/create')}
                        className="btn btn-primary"
                        style={{ 
                            padding: '16px 48px', 
                            borderRadius: '16px', 
                            background: '#F28C4B', 
                            color: 'white', 
                            border: 'none', 
                            fontWeight: '800',
                            fontSize: '1.1rem',
                            boxShadow: '0 8px 24px rgba(242, 140, 75, 0.4)',
                            cursor: 'pointer'
                        }}
                    >
                        새 모임 만들기
                    </button>
                </div>
                </div>
                <BottomNav />
            </>
        );
    }

    return (
        <>
            <div className={timelineMapRootClassName} style={timelineMapRootStyle}>
            <div ref={mapContainerRef} className="timeline-map-canvas" />

            <div ref={topbarRef} className="timeline-map-topbar">
                <div className="timeline-map-topbar-main">
                    <button
                        type="button"
                        className="timeline-map-back-button"
                        onClick={() => {
                            if (location.state?.backPath) {
                                navigate(location.state.backPath);
                                return;
                            }
                            const gid = searchParams.get('groupId') || selectedMeetingId;
                            navigate(`/timeline${gid ? `?groupId=${gid}` : ''}`);
                        }}
                    >
                        <ArrowLeft size={18} />
                        <span>{backButtonLabel}</span>
                    </button>

                    <div
                        className={`timeline-map-top-search timeline-map-tag-search${hashtagQuery.trim() ? ' has-results' : ''
                            }`}
                    >
                        <div className="timeline-map-tag-search-field">
                            <div className="timeline-map-tag-search-input-wrap">
                                <Search size={16} />
                                <input
                                    type="search"
                                    value={hashtagQuery}
                                    placeholder="#해시태그 검색"
                                    onChange={(event) => setHashtagQuery(event.target.value)}
                                    onKeyDown={handleHashtagSearchKeyDown}
                                />
                            </div>
                        </div>

                        {hashtagQuery.trim() && (
                            <div className="timeline-map-tag-results">
                                {matchingHashtags.map((tag) => (
                                    <button
                                        key={tag}
                                        type="button"
                                        className="timeline-map-tag-result-item"
                                        onClick={() => addTag(tag)}
                                    >
                                        <span className="timeline-map-tag-result-leading">
                                            <Search size={15} />
                                            <span className="timeline-map-tag-result-copy">
                                                <strong className="timeline-map-tag-result-hash">{tag}</strong>
                                                <span className="timeline-map-tag-result-subcopy">
                                                    Hashtag filter suggestion
                                                </span>
                                            </span>
                                        </span>
                                        <span className="timeline-map-tag-result-action">Add</span>
                                    </button>
                                ))}

                                {matchingHashtags.length === 0 && (
                                    <p className="timeline-map-tag-empty">일치하는 해시태그가 없습니다.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div ref={toolbarStackRef} className="timeline-map-toolbar-stack">
                <div className="timeline-map-filter-toolbar">
                    <button
                        type="button"
                        className={`timeline-map-route-button${showRoute ? ' is-active' : ''}`}
                        onClick={handleRouteToggle}
                        disabled={visibleEntries.length <= 1}
                    >
                        경로 {showRoute ? 'ON' : 'OFF'}
                    </button>

                    <button
                        ref={dateFilterToggleButtonRef}
                        type="button"
                        className={`timeline-map-filter-toggle-button${isDateFilterOpen || hasActiveDateFilters ? ' is-active' : ''
                            }`}
                        onClick={() => setIsDateFilterOpen((prev) => !prev)}
                    >
                        <CalendarDays size={16} />
                        <span>날짜 필터</span>
                    </button>

                    {selectedHashtags.length > 0 && (
                        <div className="timeline-map-selected-tags is-toolbar">
                            {selectedHashtags.map((tag) => (
                                <button
                                    key={tag}
                                    type="button"
                                    className="timeline-map-tag-chip is-active"
                                    onClick={() => removeTag(tag)}
                                >
                                    {tag}
                                </button>
                            ))}
                        </div>
                    )}

                    {hasActiveFilters && (
                        <button type="button" className="timeline-map-reset-button" onClick={resetFilters}>
                            <RotateCcw size={16} />
                            <span>초기화</span>
                        </button>
                    )}
                </div>

                {isDateFilterOpen && (
                    <div ref={dateFilterPopoverRef} className="timeline-map-date-popover">
                        <div className="timeline-map-date-row">
                            <label className="timeline-map-date-field">
                                <span>시작 날짜</span>
                                <input
                                    type="date"
                                    value={startDate}
                                    max={endDate || undefined}
                                    onChange={(event) => handleDateChange('startDate', event.target.value)}
                                />
                            </label>
                            <label className="timeline-map-date-field">
                                <span>종료 날짜</span>
                                <input
                                    type="date"
                                    value={endDate}
                                    min={startDate || undefined}
                                    onChange={(event) => handleDateChange('endDate', event.target.value)}
                                />
                            </label>
                        </div>

                        {shouldRenderRoute && routeSegments.some((segment) => segment.entries.length > 1) && (
                            <div className="timeline-map-route-legend">
                                {routeSegments
                                    .filter((segment) => segment.entries.length > 1)
                                    .map((segment) => (
                                        <div key={segment.date} className="timeline-map-route-legend-item">
                                            <span
                                                className="timeline-map-route-legend-swatch"
                                                style={{ backgroundColor: segment.color }}
                                            />
                                            <span>{segment.date}</span>
                                        </div>
                                    ))}
                            </div>
                        )}

                        {hiddenLocationCount > 0 && (
                            <p className="timeline-map-filter-note">
                                좌표가 없는 타임라인 {hiddenLocationCount}개는 지도와 경로에서
                                제외됩니다.
                            </p>
                        )}
                    </div>
                )}
            </div>

            <section
                className={`timeline-map-filter-panel${isMobileViewport ? ' is-mobile-sheet' : ''}${isFilterPanelCollapsed ? ' is-collapsed' : ''
                    }${isFilterPanelExpanded ? ' is-expanded' : ''}${isFilterPanelDragging ? ' is-dragging' : ''
                    }`}
                style={isMobileViewport ? { height: `${Math.round(activeSheetHeight)}px` } : undefined}
            >
                {isMobileViewport && (
                    <button
                        type="button"
                        className="timeline-map-filter-handle"
                        aria-expanded={!isFilterPanelCollapsed}
                        onClick={handleFilterPanelHandleClick}
                        onPointerDown={handleFilterPanelPointerDown}
                        onPointerMove={handleFilterPanelPointerMove}
                        onPointerUp={handleFilterPanelPointerEnd}
                        onPointerCancel={handleFilterPanelPointerEnd}
                    >
                        <span className="timeline-map-filter-handle-bar" />
                    </button>
                )}

                <div className="timeline-map-filter-panel-body">
                    <button
                        type="button"
                        className="timeline-map-results-sheet-header"
                        onClick={handleFilterPanelHandleClick}
                        onPointerDown={handleFilterPanelPointerDown}
                        onPointerMove={handleFilterPanelPointerMove}
                        onPointerUp={handleFilterPanelPointerEnd}
                        onPointerCancel={handleFilterPanelPointerEnd}
                    >
                        <strong className="timeline-map-results-sheet-title">검색 결과</strong>
                        <span className="timeline-map-results-sheet-meta">{resultCountLabel}</span>
                    </button>

                    <div className="timeline-map-entry-list">
                        {isEntriesLoading ? (
                            <div className="timeline-map-entry-status" role="status">
                                타임라인을 불러오는 중입니다.
                            </div>
                        ) : entriesErrorMessage ? (
                            <div className="timeline-map-entry-status is-error" role="alert">
                                {entriesErrorMessage}
                            </div>
                        ) : filteredTimelineEntries.length === 0 ? (
                            <div className="timeline-map-entry-status">{entryListStatusMessage}</div>
                        ) : (
                            filteredTimelineEntries.map((entry) => {
                                const isMappable = hasValidLocation(entry);
                                const isActive = activeSelectedEntryId === entry.id;

                                return (
                                    <button
                                        key={entry.id}
                                        type="button"
                                        className={`timeline-map-entry-card${isActive ? ' is-active' : ''}${!isMappable ? ' is-unmapped' : ''
                                            }`}
                                        onClick={() => handleEntryCardClick(entry)}
                                    >
                                        <div className="timeline-map-entry-thumb">
                                            {entry.images?.[0] ? (
                                                <img src={entry.images[0]} alt={entry.title} />
                                            ) : (
                                                <span>{entry.title?.slice(0, 1) || 'T'}</span>
                                            )}
                                        </div>
                                        <div className="timeline-map-entry-body">
                                            <strong>{entry.title}</strong>
                                            <span>
                                                {entry.date} {entry.time}
                                            </span>
                                            <span>
                                                {getShortTimelineAddress(entry.displayAddress || entry.address) ||
                                                    '위치 정보 없음'}
                                            </span>
                                        </div>
                                        <span className="timeline-map-entry-state">
                                            {isMappable ? '지도 보기' : '위치 없음'}
                                        </span>
                                    </button>
                                );
                            })
                        )}
                    </div>

                    {hiddenLocationCount > 0 && !isEntriesLoading && (
                        <p className="timeline-map-filter-note">
                            좌표가 없는 게시글 {hiddenLocationCount}개는 지도와 경로에서 제외됩니다.
                        </p>
                    )}
                </div>
            </section>

            {shouldShowFloatingState && (
                <div
                    className={`timeline-map-floating-state${shouldShowFloatingErrorState ? ' is-error' : ''
                        }`}
                >
                    <p>{floatingStateMessage}</p>
                </div>
            )}

            {shouldShowMapEmptyState && (
                <div className="timeline-map-empty-state">
                    <div className="timeline-map-empty-icon">
                        <MapPin size={22} />
                    </div>
                    <strong>조건에 맞는 지도 마커가 없습니다.</strong>
                    <p>해시태그나 날짜 범위를 조정해서 <br />다시 확인해 보세요.</p>
                    <button type="button" onClick={resetFilters}>
                        필터 초기화
                    </button>
                </div>
            )}
            </div>
            <BottomNav />
        </>
    );
};

export default TimelineMapPage;

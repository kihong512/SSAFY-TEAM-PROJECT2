import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { loadKakaoMapsSdk } from '../../lib/kakaoMaps';
import './TimelineMapPreview.css';

const DEFAULT_CENTER = {
    lat: 35.166773,
    lng: 129.135401,
};
const PREVIEW_MARKER_Y_ANCHOR = 0.66;

function getClusterDistance(level) {
    if (level >= 8) {
        return 80;
    }

    if (level >= 6) {
        return 68;
    }

    if (level >= 4) {
        return 56;
    }

    return 44;
}

function hasValidLocation(entry) {
    return Number.isFinite(entry?.location?.lat) && Number.isFinite(entry?.location?.lng);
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
            };
        }

        return {
            type: 'cluster',
            representativeEntry: cluster.entries[0],
            position,
            count,
        };
    });
}

function appendMarkerVisual(container, entry) {
    if (entry.images?.[0]) {
        const image = document.createElement('img');
        image.className = 'dashboard-map-preview-marker-image';
        image.src = entry.images[0];
        image.alt = entry.title;
        container.appendChild(image);
        return;
    }

    const fallback = document.createElement('span');
    fallback.className = 'dashboard-map-preview-marker-fallback';
    fallback.textContent = entry.title?.slice(0, 1) || 'T';
    container.appendChild(fallback);
}

function createMarkerContent(entry, count) {
    const root = document.createElement('div');
    root.className = `dashboard-map-preview-marker${count > 1 ? ' is-cluster' : ''}`;

    const bubble = document.createElement('div');
    bubble.className = `dashboard-map-preview-marker-bubble${count > 1 ? ' is-cluster' : ''}`;

    const core = document.createElement('div');
    core.className = 'dashboard-map-preview-marker-core';
    appendMarkerVisual(core, entry);
    bubble.appendChild(core);

    if (count > 1) {
        const badge = document.createElement('span');
        badge.className = 'dashboard-map-preview-marker-badge';
        badge.textContent = count > 99 ? '99+' : String(count);
        bubble.appendChild(badge);
    }

    const pin = document.createElement('span');
    pin.className = 'dashboard-map-preview-marker-pin';

    root.appendChild(bubble);
    root.appendChild(pin);

    return root;
}

const TimelineMapPreview = ({ entries = [] }) => {
    const previewRootRef = useRef(null);
    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const overlayRefs = useRef([]);
    const [isMapReady, setIsMapReady] = useState(false);
    const [mapError, setMapError] = useState('');
    const [kakaoMapsApi, setKakaoMapsApi] = useState(null);
    const [mapViewportVersion, setMapViewportVersion] = useState(0);
    const [containerResizeVersion, setContainerResizeVersion] = useState(0);

    const previewEntries = useMemo(
        () => entries.filter(hasValidLocation),
        [entries],
    );

    useEffect(() => {
        let isMounted = true;
        let idleHandler = null;

        loadKakaoMapsSdk()
            .then((kakao) => {
                if (!isMounted || !mapContainerRef.current || !kakao?.maps) {
                    return;
                }

                if (!mapRef.current) {
                    const map = new kakao.maps.Map(mapContainerRef.current, {
                        center: new kakao.maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng),
                        level: 8,
                    });

                    map.setDraggable(false);
                    map.setZoomable(false);

                    if (typeof map.setKeyboardShortcuts === 'function') {
                        map.setKeyboardShortcuts(false);
                    }

                    if (kakao.maps.event?.addListener) {
                        idleHandler = () => {
                            setMapViewportVersion((previous) => previous + 1);
                        };
                        kakao.maps.event.addListener(map, 'idle', idleHandler);
                    }

                    mapRef.current = map;
                }

                setKakaoMapsApi(kakao.maps);
                setMapError('');
                setIsMapReady(true);
            })
            .catch(() => {
                if (isMounted) {
                    setMapError('지도 미리보기를 불러오지 못했습니다.');
                }
            });

        return () => {
            isMounted = false;

            if (
                idleHandler &&
                mapRef.current &&
                window.kakao?.maps?.event?.removeListener
            ) {
                window.kakao.maps.event.removeListener(mapRef.current, 'idle', idleHandler);
            }
        };
    }, []);

    useEffect(() => {
        return () => {
            overlayRefs.current.forEach((overlay) => overlay.setMap(null));
            overlayRefs.current = [];
        };
    }, []);

    useEffect(() => {
        if (!previewRootRef.current || typeof ResizeObserver === 'undefined') {
            return;
        }

        const resizeObserver = new ResizeObserver(() => {
            setContainerResizeVersion((previous) => previous + 1);
        });

        resizeObserver.observe(previewRootRef.current);

        return () => {
            resizeObserver.disconnect();
        };
    }, []);

    useEffect(() => {
        if (!isMapReady || !mapRef.current || !kakaoMapsApi) {
            return;
        }

        const map = mapRef.current;

        overlayRefs.current.forEach((overlay) => overlay.setMap(null));
        overlayRefs.current = [];

        if (typeof map.relayout === 'function') {
            map.relayout();
        }

        if (previewEntries.length === 0) {
            map.setCenter(new kakaoMapsApi.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng));
            map.setLevel(8);
            return;
        }

        const bounds = new kakaoMapsApi.LatLngBounds();

        previewEntries.forEach((entry, index) => {
            const position = new kakaoMapsApi.LatLng(entry.location.lat, entry.location.lng);
            bounds.extend(position);

            const overlay = new kakaoMapsApi.CustomOverlay({
                position,
                clickable: false,
                xAnchor: 0.5,
                yAnchor: 1,
                zIndex: 10 + index,
                content: createMarkerContent(entry, index),
            });

            overlay.setMap(map);
            overlayRefs.current.push(overlay);
        });

        if (previewEntries.length === 1) {
            const [entry] = previewEntries;
            map.setCenter(new kakaoMapsApi.LatLng(entry.location.lat, entry.location.lng));
            map.setLevel(5);
            return;
        }

        map.setBounds(bounds, 52, 28, 28, 28);

        const currentLevel = typeof map.getLevel === 'function' ? map.getLevel() : 6;
        if (currentLevel < 5) {
            map.setLevel(5);
        }
    }, [containerResizeVersion, isMapReady, kakaoMapsApi, previewEntries]);

    useEffect(() => {
        if (!isMapReady || !mapRef.current || !kakaoMapsApi) {
            return;
        }

        const map = mapRef.current;
        const groups = clusterTimelineEntries(previewEntries, map, kakaoMapsApi);

        overlayRefs.current.forEach((overlay) => overlay.setMap(null));
        overlayRefs.current = [];

        groups.forEach((group, index) => {
            const entry =
                group.type === 'cluster' ? group.representativeEntry : group.entry;

            const overlay = new kakaoMapsApi.CustomOverlay({
                position: group.position,
                clickable: false,
                xAnchor: 0.5,
                yAnchor: PREVIEW_MARKER_Y_ANCHOR,
                zIndex: 10 + index,
                content: createMarkerContent(entry, group.count),
            });

            overlay.setMap(map);
            overlayRefs.current.push(overlay);
        });
    }, [containerResizeVersion, isMapReady, kakaoMapsApi, mapViewportVersion, previewEntries]);

    return (
        <div ref={previewRootRef} className="dashboard-map-preview">
            <div
                ref={mapContainerRef}
                className="dashboard-map-preview-canvas"
                aria-hidden="true"
            />
            <div className="dashboard-map-preview-overlay" />

            {!isMapReady && !mapError && (
                <div className="dashboard-map-preview-state" role="status">
                    <MapPin size={18} />
                    <span>지도를 불러오는 중입니다.</span>
                </div>
            )}

            {mapError && (
                <div className="dashboard-map-preview-state is-error" role="alert">
                    <MapPin size={18} />
                    <span>{mapError}</span>
                </div>
            )}

            {isMapReady && !mapError && previewEntries.length === 0 && (
                <div className="dashboard-map-preview-state">
                    <MapPin size={18} />
                    <span>위치가 있는 타임라인이<br />아직 없습니다.</span>
                </div>
            )}
        </div>
    );
};

export default TimelineMapPreview;

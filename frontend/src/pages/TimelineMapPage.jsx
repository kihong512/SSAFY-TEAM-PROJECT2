import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MapPin, RotateCcw, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';
import { useTimelineData } from '../timeline/TimelineDataContext';
import {
    filterTimelineEntries,
    getShortTimelineAddress,
    getUniqueTimelineHashtags,
    sortTimelineEntriesChronologically,
} from '../timeline/timelineUtils';
import './TimelineMapPage.css';

const DEFAULT_CENTER = {
    lat: 35.166773,
    lng: 129.135401,
};

const ROUTE_COLORS = ['#f47f52', '#2f7cf6', '#14b8a6', '#8b5cf6', '#f59e0b', '#ef4444'];

function hasValidLocation(entry) {
    return Number.isFinite(entry.location?.lat) && Number.isFinite(entry.location?.lng);
}

function appendMarkerVisual(container, entry, imageClass, fallbackClass) {
    if (entry.images?.[0]) {
        const image = document.createElement('img');
        image.className = imageClass;
        image.src = entry.images[0];
        image.alt = entry.title;
        container.appendChild(image);
        return;
    }

    const fallback = document.createElement('span');
    fallback.className = fallbackClass;
    fallback.textContent = entry.title?.slice(0, 1) || 'T';
    container.appendChild(fallback);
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

function createMarkerContent(entry, { isSelected, onSelect, onClose }) {
    const root = document.createElement('div');
    root.className = `timeline-map-marker${isSelected ? ' is-selected' : ''}`;

    const pin = document.createElement('span');
    pin.className = 'timeline-map-marker-pin';
    root.appendChild(pin);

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

    bubble.addEventListener('click', openDetails);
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
        closeButton.addEventListener('click', (event) => {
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

function createClusterContent(cluster, { onZoomIn }) {
    const root = document.createElement('div');
    root.className = 'timeline-map-marker is-cluster';

    const pin = document.createElement('span');
    pin.className = 'timeline-map-marker-pin';
    root.appendChild(pin);

    const bubble = document.createElement('div');
    bubble.className = 'timeline-map-marker-bubble is-cluster';
    bubble.setAttribute('role', 'button');
    bubble.tabIndex = 0;

    const zoomIn = (event) => {
        event.preventDefault();
        event.stopPropagation();
        onZoomIn();
    };

    bubble.addEventListener('click', zoomIn);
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
        entries: dateEntries,
    }));
}

const TimelineMapPage = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { timelineData } = useTimelineData();

    const entries = Array.isArray(timelineData) ? timelineData : [];

    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const markerOverlaysRef = useRef([]);
    const polylineRefs = useRef([]);
    const lastAutoFitSignatureRef = useRef('');

    const [isMapReady, setIsMapReady] = useState(false);
    const [mapError, setMapError] = useState('');
    const [mapViewportVersion, setMapViewportVersion] = useState(0);
    const [pendingClusterZoom, setPendingClusterZoom] = useState(null);
    const [hashtagQuery, setHashtagQuery] = useState('');
    const [selectedEntryId, setSelectedEntryId] = useState(null);

    const selectedHashtags = useMemo(() => {
        const rawTags = searchParams.get('tags');
        return rawTags ? rawTags.split(',').filter(Boolean) : [];
    }, [searchParams]);

    const startDate = searchParams.get('startDate') ?? '';
    const endDate = searchParams.get('endDate') ?? '';
    const showRoute = searchParams.get('route') !== 'off';

    const updateSearchParams = useCallback(
        (mutator) => {
            const nextParams = new URLSearchParams(searchParams);
            mutator(nextParams);
            setSearchParams(nextParams, { replace: true });
        },
        [searchParams, setSearchParams],
    );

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

    const renderedGroups = useMemo(() => {
        const map = mapRef.current;
        const kakaoMaps = window.kakao?.maps;

        if (!isMapReady || !map || !kakaoMaps) {
            return visibleEntries.map((entry) => ({
                type: 'single',
                entry,
                position: null,
                count: 1,
                key: `single-${entry.id}`,
            }));
        }

        return clusterTimelineEntries(visibleEntries, map, kakaoMaps);
    }, [isMapReady, mapViewportVersion, visibleEntries]);

    const activeSelectedEntryId = renderedGroups.some(
        (group) => group.type === 'single' && group.entry.id === selectedEntryId,
    )
        ? selectedEntryId
        : null;
    const routeSegments = useMemo(() => createRouteSegments(visibleEntries), [visibleEntries]);
    const hasClusterGroups = renderedGroups.some((group) => group.type === 'cluster');
    const shouldRenderRoute = showRoute && visibleEntries.length > 1 && !hasClusterGroups;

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
        if (selectedEntryId && !activeSelectedEntryId) {
            setSelectedEntryId(null);
        }
    }, [activeSelectedEntryId, selectedEntryId]);

    useEffect(() => {
        if (!pendingClusterZoom) {
            return;
        }

        const visibleEntryIds = new Set(visibleEntries.map((entry) => entry.id));
        const hasVisibleTarget = pendingClusterZoom.entryIds.some((entryId) => visibleEntryIds.has(entryId));

        if (!hasVisibleTarget) {
            setPendingClusterZoom(null);
        }
    }, [pendingClusterZoom, visibleEntries]);

    useEffect(() => {
        const map = mapRef.current;
        const kakaoMaps = window.kakao?.maps;

        if (!pendingClusterZoom || !isMapReady || !map || !kakaoMaps) {
            return;
        }

        const allTargetSinglesVisible = pendingClusterZoom.entryIds.every((entryId) =>
            renderedGroups.some((group) => group.type === 'single' && group.entry.id === entryId),
        );

        if (allTargetSinglesVisible || map.getLevel() <= 1) {
            setPendingClusterZoom(null);
            return;
        }

        map.setLevel(Math.max(map.getLevel() - 1, 1), {
            anchor: new kakaoMaps.LatLng(
                pendingClusterZoom.anchor.lat,
                pendingClusterZoom.anchor.lng,
            ),
        });
    }, [isMapReady, pendingClusterZoom, renderedGroups]);

    useEffect(() => {
        const map = mapRef.current;
        const kakaoMaps = window.kakao?.maps;

        if (!isMapReady || !map || !kakaoMaps) {
            return;
        }

        map.relayout();

        const signature = visibleEntries
            .map((entry) => `${entry.id}:${entry.location.lat}:${entry.location.lng}`)
            .join('|');

        if (signature === lastAutoFitSignatureRef.current) {
            return;
        }

        lastAutoFitSignatureRef.current = signature;

        if (visibleEntries.length === 0) {
            map.setCenter(new kakaoMaps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng));
            map.setLevel(8);
            return;
        }

        const bounds = new kakaoMaps.LatLngBounds();

        visibleEntries.forEach((entry) => {
            bounds.extend(new kakaoMaps.LatLng(entry.location.lat, entry.location.lng));
        });

        if (visibleEntries.length === 1) {
            map.setCenter(
                new kakaoMaps.LatLng(visibleEntries[0].location.lat, visibleEntries[0].location.lng),
            );
            map.setLevel(4);
        } else {
            map.setBounds(bounds, 140, 72, 72, 72);
        }
    }, [isMapReady, visibleEntries]);

    useEffect(() => {
        const map = mapRef.current;
        const kakaoMaps = window.kakao?.maps;

        if (!isMapReady || !map || !kakaoMaps) {
            return undefined;
        }

        markerOverlaysRef.current.forEach((overlay) => overlay.setMap(null));
        markerOverlaysRef.current = [];

        polylineRefs.current.forEach((polyline) => polyline.setMap(null));
        polylineRefs.current = [];

        renderedGroups.forEach((group) => {
            const position =
                group.position ??
                new kakaoMaps.LatLng(group.entry.location.lat, group.entry.location.lng);

            const overlay = new kakaoMaps.CustomOverlay({
                position,
                clickable: true,
                xAnchor: 0.5,
                yAnchor: 1,
                zIndex:
                    group.type === 'single' && activeSelectedEntryId === group.entry.id ? 30 : 12,
                content:
                    group.type === 'cluster'
                        ? createClusterContent(group, {
                              onZoomIn: () => {
                                  setPendingClusterZoom({
                                      entryIds: group.entries.map((entry) => entry.id),
                                      anchor: {
                                          lat: group.position.getLat(),
                                          lng: group.position.getLng(),
                                      },
                                  });
                                  setSelectedEntryId(null);
                              },
                          })
                        : createMarkerContent(group.entry, {
                              isSelected: activeSelectedEntryId === group.entry.id,
                              onSelect: () => setSelectedEntryId(group.entry.id),
                              onClose: () => setSelectedEntryId(null),
                          }),
            });

            overlay.setMap(map);
            markerOverlaysRef.current.push(overlay);
        });

        if (shouldRenderRoute) {
            routeSegments.forEach((segment) => {
                if (segment.entries.length < 2) {
                    return;
                }

                const polyline = new kakaoMaps.Polyline({
                    path: segment.entries.map(
                        (entry) => new kakaoMaps.LatLng(entry.location.lat, entry.location.lng),
                    ),
                    strokeWeight: 4,
                    strokeColor: segment.color,
                    strokeOpacity: 0.9,
                    strokeStyle: 'solid',
                });

                polyline.setMap(map);
                polylineRefs.current.push(polyline);
            });
        }

        return () => {
            markerOverlaysRef.current.forEach((overlay) => overlay.setMap(null));
            markerOverlaysRef.current = [];

            polylineRefs.current.forEach((polyline) => polyline.setMap(null));
            polylineRefs.current = [];
        };
    }, [activeSelectedEntryId, isMapReady, renderedGroups, routeSegments, shouldRenderRoute]);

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
            updateSearchParams((nextParams) => {
                if (value) {
                    nextParams.set(key, value);
                } else {
                    nextParams.delete(key);
                }
            });
        },
        [updateSearchParams],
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

    return (
        <div className="timeline-map-page">
            <div ref={mapContainerRef} className="timeline-map-canvas" />

            <div className="timeline-map-topbar">
                <button
                    type="button"
                    className="timeline-map-back-button"
                    onClick={() => navigate('/timeline')}
                >
                    <ArrowLeft size={18} />
                    <span>타임라인</span>
                </button>

                <div className="timeline-map-status-card">
                    <span className="timeline-map-status-label">전체 타임라인</span>
                    <strong className="timeline-map-status-count">
                        {filteredTimelineEntries.length} timelines
                    </strong>
                </div>

                <button
                    type="button"
                    className={`timeline-map-route-button${showRoute ? ' is-active' : ''}`}
                    onClick={handleRouteToggle}
                    disabled={visibleEntries.length <= 1}
                >
                    경로 {showRoute ? 'ON' : 'OFF'}
                </button>
            </div>

            <section className="timeline-map-filter-panel">
                <div className="timeline-map-filter-header">
                    <div>
                        <p className="timeline-map-filter-eyebrow">FILTER</p>
                        <h1 className="timeline-map-filter-title">타임라인 이동 경로</h1>
                    </div>
                    {hasActiveFilters && (
                        <button type="button" className="timeline-map-reset-button" onClick={resetFilters}>
                            <RotateCcw size={16} />
                            <span>필터 초기화</span>
                        </button>
                    )}
                </div>

                <div className="timeline-map-date-row">
                    <label className="timeline-map-date-field">
                        <span>시작 날짜</span>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(event) => handleDateChange('startDate', event.target.value)}
                        />
                    </label>
                    <label className="timeline-map-date-field">
                        <span>종료 날짜</span>
                        <input
                            type="date"
                            value={endDate}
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

                <div
                    className={`timeline-map-tag-search${
                        hashtagQuery.trim() ? ' has-results' : ''
                    }`}
                >
                    <label className="timeline-map-tag-search-field">
                        <span>해시태그 검색</span>
                        <div className="timeline-map-tag-search-input-wrap">
                            <Search size={16} />
                            <input
                                type="search"
                            value={hashtagQuery}
                            placeholder="#해운대, #카페"
                            onChange={(event) => setHashtagQuery(event.target.value)}
                            onKeyDown={handleHashtagSearchKeyDown}
                            />
                        </div>
                    </label>

                    {selectedHashtags.length > 0 && (
                        <div className="timeline-map-selected-tags">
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

                <div className="timeline-map-entry-list">
                    {filteredTimelineEntries.map((entry) => {
                        const isMappable = hasValidLocation(entry);
                        const isActive = activeSelectedEntryId === entry.id;

                        return (
                            <button
                                key={entry.id}
                                type="button"
                                className={`timeline-map-entry-card${isActive ? ' is-active' : ''}${
                                    !isMappable ? ' is-unmapped' : ''
                                }`}
                                onClick={() => {
                                    if (isMappable) {
                                        setSelectedEntryId(entry.id);
                                    }
                                }}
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
                    })}
                </div>

                {hiddenLocationCount > 0 && (
                    <p className="timeline-map-filter-note">
                        좌표가 없는 게시글 {hiddenLocationCount}개는 지도와 경로에서 제외됩니다.
                    </p>
                )}
            </section>

            {!isMapReady && !mapError && (
                <div className="timeline-map-floating-state">
                    <p>지도를 불러오는 중입니다.</p>
                </div>
            )}

            {mapError && (
                <div className="timeline-map-floating-state is-error">
                    <p>{mapError}</p>
                </div>
            )}

            {isMapReady && visibleEntries.length === 0 && !mapError && (
                <div className="timeline-map-empty-state">
                    <div className="timeline-map-empty-icon">
                        <MapPin size={22} />
                    </div>
                    <strong>조건에 맞는 지도 마커가 없습니다.</strong>
                    <p>해시태그나 날짜 범위를 조정해서 다시 확인해 보세요.</p>
                    <button type="button" onClick={resetFilters}>
                        필터 초기화
                    </button>
                </div>
            )}
        </div>
    );
};

export default TimelineMapPage;

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MapPin, RefreshCw, RouteIcon, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import { getTimelinePosts } from '../api/timeline';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';
import {
    createTimelineFilterState,
    normalizeTimelinePosts,
    parseHashtagInput,
} from '../lib/timelineEntries';
import './TimelineMapPage.css';

const DEFAULT_CENTER = { lat: 37.5665, lng: 126.978 };

function sortPosts(posts) {
    return [...posts].sort((left, right) => {
        const leftTime = new Date(left.postDate || left.createdAt || 0).getTime();
        const rightTime = new Date(right.postDate || right.createdAt || 0).getTime();
        return leftTime - rightTime;
    });
}

function buildNextParams(searchParams, filters, groupId) {
    const nextParams = new URLSearchParams(searchParams);

    if (groupId) {
        nextParams.set('groupId', String(groupId));
    }

    ['startDate', 'endDate', 'hashtags', 'route'].forEach((key) => nextParams.delete(key));

    if (filters.startDate) {
        nextParams.set('startDate', filters.startDate);
    }

    if (filters.endDate) {
        nextParams.set('endDate', filters.endDate);
    }

    if (filters.hashtagsText.trim()) {
        nextParams.set('hashtags', filters.hashtagsText.trim());
    }

    if (!filters.showRoute) {
        nextParams.set('route', 'off');
    }

    return nextParams;
}

const TimelineMapPage = () => {
    const navigate = useNavigate();
    const {
        meetings,
        isLoading: isMeetingLoading,
        errorMessage: meetingErrorMessage,
        searchParams,
        selectedMeeting,
        selectedMeetingId,
        setSearchParams,
        setSelectedMeetingId,
    } = useMeetingQueryParam('groupId');
    const [filters, setFilters] = useState(() => ({
        ...createTimelineFilterState(new URLSearchParams()),
        showRoute: true,
    }));
    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [isMapReady, setIsMapReady] = useState(false);
    const [selectedPostId, setSelectedPostId] = useState(null);
    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const kakaoRef = useRef(null);
    const markerRefs = useRef([]);
    const polylineRef = useRef(null);

    useEffect(() => {
        setFilters({
            ...createTimelineFilterState(searchParams),
            showRoute: searchParams.get('route') !== 'off',
        });
    }, [searchParams]);

    const activeHashtags = useMemo(
        () => parseHashtagInput(searchParams.get('hashtags') || ''),
        [searchParams],
    );

    const mappablePosts = useMemo(
        () => posts.filter((post) => post.location),
        [posts],
    );

    const hiddenLocationCount = posts.length - mappablePosts.length;

    const loadPosts = async () => {
        if (!selectedMeetingId) {
            setPosts([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        try {
            const response = await getTimelinePosts(selectedMeetingId, {
                startDate: searchParams.get('startDate') || undefined,
                endDate: searchParams.get('endDate') || undefined,
                hashtag: activeHashtags,
            });
            setPosts(sortPosts(normalizeTimelinePosts(response)));
        } catch (error) {
            setErrorMessage(error.message || '지도용 타임라인을 불러오지 못했습니다.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadPosts();
    }, [selectedMeetingId, searchParams.toString()]);

    useEffect(() => {
        let isMounted = true;

        loadKakaoMapsSdk()
            .then((kakao) => {
                if (!isMounted || !mapContainerRef.current) {
                    return;
                }

                kakaoRef.current = kakao;

                if (!mapRef.current) {
                    mapRef.current = new kakao.maps.Map(mapContainerRef.current, {
                        center: new kakao.maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng),
                        level: 8,
                    });
                }

                setIsMapReady(true);
            })
            .catch((error) => {
                if (isMounted) {
                    setErrorMessage(error.message || '지도를 불러오지 못했습니다.');
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        if (!isMapReady || !mapRef.current || !kakaoRef.current) {
            return;
        }

        markerRefs.current.forEach(({ marker, infoWindow }) => {
            marker.setMap(null);
            infoWindow.close();
        });
        markerRefs.current = [];

        if (polylineRef.current) {
            polylineRef.current.setMap(null);
            polylineRef.current = null;
        }

        const kakao = kakaoRef.current;
        const map = mapRef.current;

        if (mappablePosts.length === 0) {
            map.setCenter(new kakao.maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng));
            map.setLevel(8);
            return;
        }

        const bounds = new kakao.maps.LatLngBounds();
        const routePath = [];

        mappablePosts.forEach((post) => {
            const position = new kakao.maps.LatLng(post.location.lat, post.location.lng);
            bounds.extend(position);
            routePath.push(position);

            const marker = new kakao.maps.Marker({
                position,
                map,
                title: post.title,
            });

            const infoContent = document.createElement('div');
            infoContent.className = 'timeline-map-simple__info';

            const title = document.createElement('strong');
            title.textContent = post.title;
            infoContent.appendChild(title);

            const dateText = document.createElement('span');
            dateText.textContent = `${post.date} ${post.time}`;
            infoContent.appendChild(dateText);

            const addressText = document.createElement('span');
            addressText.textContent = post.displayAddress || '주소 정보 없음';
            infoContent.appendChild(addressText);

            const infoWindow = new kakao.maps.InfoWindow({
                content: infoContent,
            });

            kakao.maps.event.addListener(marker, 'click', () => {
                setSelectedPostId(post.postId);
            });

            markerRefs.current.push({ marker, infoWindow, postId: post.postId, position });
        });

        if (filters.showRoute && routePath.length > 1) {
            polylineRef.current = new kakao.maps.Polyline({
                path: routePath,
                strokeWeight: 4,
                strokeColor: '#f28c4b',
                strokeOpacity: 0.8,
                strokeStyle: 'solid',
            });
            polylineRef.current.setMap(map);
        }

        map.setBounds(bounds);
    }, [filters.showRoute, isMapReady, mappablePosts]);

    useEffect(() => {
        if (!selectedPostId || !mapRef.current || !kakaoRef.current) {
            return;
        }

        markerRefs.current.forEach(({ infoWindow }) => infoWindow.close());
        const currentMarker = markerRefs.current.find((item) => item.postId === selectedPostId);

        if (!currentMarker) {
            return;
        }

        currentMarker.infoWindow.open(mapRef.current, currentMarker.marker);
        mapRef.current.panTo(currentMarker.position);
    }, [selectedPostId, isMapReady]);

    const handleApplyFilters = () => {
        setSearchParams(buildNextParams(searchParams, filters, selectedMeetingId), { replace: true });
    };

    const handleResetFilters = () => {
        const nextFilters = {
            ...createTimelineFilterState(new URLSearchParams()),
            showRoute: true,
        };
        setFilters(nextFilters);
        setSearchParams(buildNextParams(searchParams, nextFilters, selectedMeetingId), { replace: true });
    };

    return (
        <div className="timeline-map-simple">
            <aside className="timeline-map-simple__sidebar">
                <div className="timeline-map-simple__header">
                    <button
                        type="button"
                        className="timeline-map-simple__back"
                        onClick={() =>
                            navigate(`/timeline?${buildNextParams(searchParams, filters, selectedMeetingId).toString()}`)
                        }
                    >
                        <ArrowLeft size={18} />
                        <span>타임라인</span>
                    </button>
                    <span className="timeline-map-simple__badge">{selectedMeeting?.title || '모임 선택'}</span>
                </div>

                {meetingErrorMessage && <div className="integration-error">{meetingErrorMessage}</div>}
                {errorMessage && !isLoading && <div className="integration-error">{errorMessage}</div>}

                <div className="timeline-map-simple__panel">
                    <label className="integration-field">
                        <span>모임 선택</span>
                        <select
                            value={selectedMeetingId || ''}
                            onChange={(event) => setSelectedMeetingId(event.target.value)}
                            disabled={isMeetingLoading}
                        >
                            <option value="">모임을 선택해 주세요</option>
                            {meetings.map((meeting) => (
                                <option key={meeting.meetingId} value={meeting.meetingId}>
                                    {meeting.title}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="integration-field">
                        <span>시작 날짜</span>
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={(event) =>
                                setFilters((prev) => ({ ...prev, startDate: event.currentTarget.value }))
                            }
                        />
                    </label>

                    <label className="integration-field">
                        <span>종료 날짜</span>
                        <input
                            type="date"
                            value={filters.endDate}
                            onChange={(event) =>
                                setFilters((prev) => ({ ...prev, endDate: event.currentTarget.value }))
                            }
                        />
                    </label>

                    <label className="integration-field">
                        <span>해시태그</span>
                        <input
                            type="text"
                            placeholder="#여행 #카페"
                            value={filters.hashtagsText}
                            onChange={(event) =>
                                setFilters((prev) => ({ ...prev, hashtagsText: event.currentTarget.value }))
                            }
                        />
                    </label>

                    <label className="timeline-map-simple__route-toggle">
                        <input
                            type="checkbox"
                            checked={filters.showRoute}
                            onChange={(event) =>
                                setFilters((prev) => ({ ...prev, showRoute: event.currentTarget.checked }))
                            }
                        />
                        <span>
                            <RouteIcon size={16} />
                            이동 경로 표시
                        </span>
                    </label>

                    <div className="integration-actions">
                        <Button type="button" onClick={handleApplyFilters}>
                            <Search size={16} />
                            조회
                        </Button>
                        <Button type="button" variant="outline" onClick={handleResetFilters}>
                            <RefreshCw size={16} />
                            초기화
                        </Button>
                    </div>
                </div>

                <div className="timeline-map-simple__panel">
                    <div className="timeline-map-simple__summary">
                        <strong>{mappablePosts.length}개 마커</strong>
                        <span>좌표 없는 게시글 {hiddenLocationCount}개</span>
                    </div>

                    {isLoading && <div className="integration-note">게시글을 불러오는 중입니다.</div>}

                    {!isLoading && posts.length === 0 && (
                        <div className="integration-empty">지도에 표시할 게시글이 없습니다.</div>
                    )}

                    {!isLoading && posts.length > 0 && (
                        <div className="timeline-map-simple__result-list">
                            {posts.map((post) => {
                                const isSelected = selectedPostId === post.postId;

                                return (
                                    <button
                                        key={post.postId}
                                        type="button"
                                        className={`timeline-map-simple__result-item${isSelected ? ' is-active' : ''}`}
                                        onClick={() => post.location && setSelectedPostId(post.postId)}
                                        disabled={!post.location}
                                    >
                                        <div className="timeline-map-simple__result-thumb">
                                            {post.images[0] ? (
                                                <img src={post.images[0]} alt={post.title} />
                                            ) : (
                                                <MapPin size={18} />
                                            )}
                                        </div>
                                        <div className="integration-list-item__content">
                                            <strong className="integration-list-item__title">{post.title}</strong>
                                            <span className="integration-list-item__meta">
                                                {`${post.date} ${post.time}`}
                                            </span>
                                            <span className="integration-list-item__meta">
                                                {post.displayAddress || '주소 정보 없음'}
                                            </span>
                                        </div>
                                        <span className="timeline-map-simple__result-state">
                                            {post.location ? '지도 이동' : '위치 없음'}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </aside>

            <section className="timeline-map-simple__content">
                <div ref={mapContainerRef} className="timeline-map-simple__map" />
                {!isMapReady && (
                    <div className="timeline-map-simple__floating">지도를 불러오는 중입니다.</div>
                )}
                {isMapReady && !isLoading && mappablePosts.length === 0 && (
                    <div className="timeline-map-simple__floating">
                        좌표가 있는 게시글이 없어 지도를 표시하지 못했습니다.
                    </div>
                )}
            </section>
        </div>
    );
};

export default TimelineMapPage;

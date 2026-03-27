import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TimelineMapPage from './TimelineMapPage';
import { getTimelinePosts } from '../api/timeline';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';
import { determineMobileMarkerDetailsPlacement } from '../lib/timelineMapPlacement';
import { shouldZoomOutForCenteredMarkers } from '../lib/timelineMapViewport';

vi.mock('../api/timeline', () => ({
    getTimelinePosts: vi.fn(),
}));

vi.mock('../hooks/useMeetingQueryParam', () => ({
    useMeetingQueryParam: vi.fn(),
}));

vi.mock('../lib/kakaoMaps', () => ({
    loadKakaoMapsSdk: vi.fn().mockRejectedValue(new Error('지도를 불러오지 못했습니다.')),
}));

function createDeferred() {
    let resolve;
    let reject;

    const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
    });

    return { promise, resolve, reject };
}

function createMockKakao({ mountOverlays = false } = {}) {
    const state = {
        mapInstances: [],
        overlays: [],
        polylines: [],
    };

    class LatLng {
        constructor(lat, lng) {
            this.lat = lat;
            this.lng = lng;
        }

        getLat() {
            return this.lat;
        }

        getLng() {
            return this.lng;
        }
    }

    class LatLngBounds {
        constructor() {
            this.points = [];
        }

        extend(point) {
            this.points.push(point);
        }
    }

    class Map {
        constructor(container, options) {
            this.container = container;
            this.center = options.center;
            this.level = options.level;
            this.listeners = {
                click: [],
                idle: [],
            };
            this.setLevel = vi.fn((level) => {
                this.level = level;
                this.listeners.idle.forEach((listener) => listener());
            });
            this.setCenter = vi.fn((center) => {
                this.center = center;
            });
            this.setBounds = vi.fn((bounds) => {
                this.bounds = bounds;
                this.listeners.idle.forEach((listener) => listener());
            });
            state.mapInstances.push(this);
        }

        getLevel() {
            return this.level;
        }

        relayout() {}

        getProjection() {
            const scale = Math.max(1, 9 - this.level) * 100;
            return {
                containerPointFromCoords: (latLng) => ({
                    x: latLng.getLat() * scale,
                    y: latLng.getLng() * scale,
                }),
            };
        }
    }

    class CustomOverlay {
        constructor(options) {
            this.content = options.content;
            this.map = null;
            this.position = options.position;
            this.zIndex = options.zIndex;
            state.overlays.push(this);
        }

        setMap(map) {
            if (
                this.map?.container &&
                this.content instanceof HTMLElement &&
                this.content.parentNode === this.map.container
            ) {
                this.content.remove();
            }

            this.map = map;

            if (mountOverlays && map?.container && this.content instanceof HTMLElement) {
                map.container.appendChild(this.content);
            }
        }
    }

    class Polyline {
        constructor(options) {
            this.options = options;
            this.map = null;
            state.polylines.push(this);
        }

        setMap(map) {
            this.map = map;
        }
    }

    return {
        __state: state,
        maps: {
            Map,
            LatLng,
            LatLngBounds,
            CustomOverlay,
            Polyline,
            event: {
                addListener: vi.fn((target, eventName, listener) => {
                    if (!target?.listeners?.[eventName]) {
                        return;
                    }

                    target.listeners[eventName].push(listener);
                }),
            },
        },
    };
}

describe('determineMobileMarkerDetailsPlacement', () => {
    it('uses centered placement when the marker is around the middle of the viewport', () => {
        expect(
            determineMobileMarkerDetailsPlacement({
                pointX: 180,
                viewportWidth: 360,
                bubbleWidth: 264,
            }),
        ).toBe('center');
    });

    it('switches to the left when the centered card would overflow on the right edge', () => {
        expect(
            determineMobileMarkerDetailsPlacement({
                pointX: 300,
                viewportWidth: 360,
                bubbleWidth: 264,
            }),
        ).toBe('left');
    });

    it('keeps the card opening to the right when the marker is near the left edge', () => {
        expect(
            determineMobileMarkerDetailsPlacement({
                pointX: 60,
                viewportWidth: 360,
                bubbleWidth: 264,
            }),
        ).toBe('right');
    });
});

describe('shouldZoomOutForCenteredMarkers', () => {
    it('returns true when centered markers would be too close to the viewport edge', () => {
        expect(
            shouldZoomOutForCenteredMarkers({
                points: [
                    { x: 40, y: 60 },
                    { x: 300, y: 620 },
                ],
                viewportWidth: 390,
                viewportHeight: 844,
                viewportInsets: {
                    top: 140,
                    right: 24,
                    bottom: 320,
                    left: 24,
                },
            }),
        ).toBe(true);
    });

    it('returns false when centered markers have enough breathing room', () => {
        expect(
            shouldZoomOutForCenteredMarkers({
                points: [
                    { x: 120, y: 180 },
                    { x: 220, y: 320 },
                ],
                viewportWidth: 390,
                viewportHeight: 844,
                viewportInsets: {
                    top: 140,
                    right: 24,
                    bottom: 320,
                    left: 24,
                },
            }),
        ).toBe(false);
    });
});

describe('TimelineMapPage', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('renders the bottom navigation on the timeline map page', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: 'test meeting' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: 'test meeting' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([]);
        loadKakaoMapsSdk.mockRejectedValueOnce(new Error('failed to load map'));

        const { container } = render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(container.querySelector('.bottom-nav')).not.toBeNull();
        });
    });

    it('uses larger bottom padding for map bounds on mobile when the results sheet is visible', async () => {
        const originalInnerWidth = window.innerWidth;
        const originalInnerHeight = window.innerHeight;

        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            writable: true,
            value: 390,
        });
        Object.defineProperty(window, 'innerHeight', {
            configurable: true,
            writable: true,
            value: 844,
        });

        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: 'mobile meeting' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: 'mobile meeting' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: 'tester',
                title: 'alpha',
                postDate: '2026-03-18T13:20:00',
                roadAddress: 'busan a',
                address: 'busan a',
                content: 'a',
                spentAmount: 15000,
                latitude: 35.1,
                longitude: 129.1,
                images: [],
                hashtags: ['#a'],
                comments: [],
            },
            {
                postId: 11,
                authorId: 2,
                authorName: 'tester2',
                title: 'beta',
                postDate: '2026-03-18T15:00:00',
                roadAddress: 'busan b',
                address: 'busan b',
                content: 'b',
                spentAmount: 22000,
                latitude: 35.12,
                longitude: 129.12,
                images: [],
                hashtags: ['#b'],
                comments: [],
            },
        ]);

        const kakao = createMockKakao();
        loadKakaoMapsSdk.mockResolvedValueOnce(kakao);

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(kakao.__state.mapInstances).toHaveLength(1);
            expect(kakao.__state.mapInstances[0].setBounds).toHaveBeenCalled();
        });

        const lastSetBoundsCall =
            kakao.__state.mapInstances[0].setBounds.mock.calls[
                kakao.__state.mapInstances[0].setBounds.mock.calls.length - 1
            ];

        expect(lastSetBoundsCall[1]).toBeGreaterThanOrEqual(72);
        expect(lastSetBoundsCall[3]).toBeGreaterThan(lastSetBoundsCall[1]);
        expect(lastSetBoundsCall[3]).toBeGreaterThan(300);

        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            writable: true,
            value: originalInnerWidth,
        });
        Object.defineProperty(window, 'innerHeight', {
            configurable: true,
            writable: true,
            value: originalInnerHeight,
        });
    });

    it('groupId 기준 타임라인 결과를 기존 지도 패널 UI에 렌더링한다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: '김싸피',
                title: '광안리 산책',
                postDate: '2026-03-18T13:20:00',
                roadAddress: '부산 수영구 광안해변로 219',
                address: '부산 수영구 광안해변로 219',
                content: '바다 보면서 산책했어요.',
                spentAmount: 15000,
                latitude: 35.153,
                longitude: 129.118,
                images: [],
                hashtags: ['#봄'],
                comments: [],
            },
            {
                postId: 11,
                authorId: 2,
                authorName: '이싸피',
                title: '카페 수다',
                postDate: '2026-03-18T15:00:00',
                roadAddress: '부산 해운대구 달맞이길 12',
                address: '부산 해운대구 달맞이길 12',
                content: '디저트가 맛있었어요.',
                spentAmount: 22000,
                latitude: null,
                longitude: null,
                images: [],
                hashtags: ['#카페'],
                comments: [],
            },
        ]);

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('광안리 산책')).toBeInTheDocument();
            expect(screen.getByText('카페 수다')).toBeInTheDocument();
        });

        expect(screen.getByText('검색 결과')).toBeInTheDocument();
        expect(screen.getByText('지도를 불러오지 못했습니다.')).toBeInTheDocument();
        expect(screen.getAllByText('타임라인').length).toBeGreaterThan(0);
    });

    it('대시보드에서 진입하면 좌측 상단 버튼을 대시보드로 보여준다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([]);
        loadKakaoMapsSdk.mockRejectedValueOnce(new Error('지도를 불러오지 못했습니다.'));

        render(
            <MemoryRouter
                initialEntries={[
                    {
                        pathname: '/timeline/map',
                        search: '?groupId=1',
                        state: {
                            backLabel: '대시보드',
                            backPath: '/groups/1',
                        },
                    },
                ]}
            >
                <Routes>
                    <Route path="/timeline/map" element={<TimelineMapPage />} />
                    <Route path="/groups/:id" element={<div>대시보드 도착</div>} />
                </Routes>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('대시보드')).toBeInTheDocument();
        });
    });

    it('초기 로딩 중에는 빈 상태 대신 로딩 상태를 보여준다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        const deferred = createDeferred();
        getTimelinePosts.mockReturnValueOnce(deferred.promise);
        loadKakaoMapsSdk.mockResolvedValueOnce(createMockKakao());

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getAllByText('타임라인을 불러오는 중입니다.').length).toBeGreaterThan(0);
        });

        expect(screen.queryByText('조건에 맞는 지도 마커가 없습니다.')).not.toBeInTheDocument();

        deferred.resolve([]);
    });

    it('모임 선택값을 계산하는 동안에는 빈 상태를 먼저 보여주지 않는다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [],
            isLoading: true,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: null,
            selectedMeetingId: null,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        loadKakaoMapsSdk.mockResolvedValueOnce(createMockKakao());

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getAllByText('타임라인을 불러오는 중입니다.').length).toBeGreaterThan(0);
        });

        expect(screen.queryByText('표시할 타임라인이 없습니다.')).not.toBeInTheDocument();
        expect(getTimelinePosts).not.toHaveBeenCalled();
    });

    it('클러스터 핀을 누르면 군집이 처음 풀릴 때까지 확대한다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: '김싸피',
                title: '광안리 산책',
                postDate: '2026-03-18T13:20:00',
                roadAddress: '부산 수영구 광안해변로 219',
                address: '부산 수영구 광안해변로 219',
                content: '바다 보면서 산책했어요.',
                spentAmount: 15000,
                latitude: 35.1,
                longitude: 129.1,
                images: [],
                hashtags: ['#봄'],
                comments: [],
            },
            {
                postId: 11,
                authorId: 2,
                authorName: '이싸피',
                title: '카페 수다',
                postDate: '2026-03-18T15:00:00',
                roadAddress: '부산 해운대구 달맞이길 12',
                address: '부산 해운대구 달맞이길 12',
                content: '디저트가 맛있었어요.',
                spentAmount: 22000,
                latitude: 35.3,
                longitude: 129.3,
                images: [],
                hashtags: ['#카페'],
                comments: [],
            },
        ]);

        const kakao = createMockKakao({ mountOverlays: true });
        loadKakaoMapsSdk.mockResolvedValueOnce(kakao);

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(kakao.__state.mapInstances).toHaveLength(1);
        });

        const clusterBubble = await waitFor(() => {
            const element = document.querySelector('.timeline-map-marker-bubble.is-cluster');
            expect(element).not.toBeNull();
            return element;
        });

        fireEvent.pointerUp(clusterBubble, {
            button: 0,
            pointerType: 'mouse',
        });

        await waitFor(() => {
            expect(kakao.__state.mapInstances[0].setCenter).toHaveBeenCalled();
            expect(kakao.__state.mapInstances[0].setLevel).toHaveBeenCalled();
        });

        const lastCenterCall =
            kakao.__state.mapInstances[0].setCenter.mock.calls[
                kakao.__state.mapInstances[0].setCenter.mock.calls.length - 1
            ][0];
        const lastLevelCall =
            kakao.__state.mapInstances[0].setLevel.mock.calls[
                kakao.__state.mapInstances[0].setLevel.mock.calls.length - 1
            ][0];

        expect(lastCenterCall.getLat()).toBeCloseTo(35.2);
        expect(lastCenterCall.getLng()).toBeCloseTo(129.2);
        expect(kakao.__state.mapInstances[0].setLevel).toHaveBeenCalledTimes(2);
        expect(lastLevelCall).toBe(6);
    });

    it('일부만 남는 작은 군집으로 한번 분리되면 거기서 확대를 멈춘다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '부분 분리 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '부분 분리 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 30,
                authorId: 1,
                authorName: '김싸피',
                title: '같은 장소 1',
                postDate: '2026-03-18T13:20:00',
                roadAddress: '부산 해운대구 우동 1',
                address: '부산 해운대구 우동 1',
                content: '첫 번째 글',
                spentAmount: 15000,
                latitude: 35.1,
                longitude: 129.1,
                images: [],
                hashtags: ['#같은곳'],
                comments: [],
            },
            {
                postId: 31,
                authorId: 2,
                authorName: '이싸피',
                title: '같은 장소 2',
                postDate: '2026-03-18T15:00:00',
                roadAddress: '부산 해운대구 우동 1',
                address: '부산 해운대구 우동 1',
                content: '두 번째 글',
                spentAmount: 22000,
                latitude: 35.1,
                longitude: 129.1,
                images: [],
                hashtags: ['#같은곳'],
                comments: [],
            },
            {
                postId: 32,
                authorId: 3,
                authorName: '박싸피',
                title: '조금 떨어진 장소',
                postDate: '2026-03-18T16:00:00',
                roadAddress: '부산 해운대구 우동 2',
                address: '부산 해운대구 우동 2',
                content: '세 번째 글',
                spentAmount: 18000,
                latitude: 35.3,
                longitude: 129.3,
                images: [],
                hashtags: ['#같은곳'],
                comments: [],
            },
        ]);

        const kakao = createMockKakao({ mountOverlays: true });
        loadKakaoMapsSdk.mockResolvedValueOnce(kakao);

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        const clusterBubble = await waitFor(() => {
            const element = document.querySelector('.timeline-map-marker-bubble.is-cluster');
            expect(element).not.toBeNull();
            return element;
        });

        fireEvent.pointerUp(clusterBubble, {
            button: 0,
            pointerType: 'mouse',
        });

        await waitFor(() => {
            expect(kakao.__state.mapInstances[0].setLevel).toHaveBeenCalledTimes(2);
        });

        const lastLevelCall =
            kakao.__state.mapInstances[0].setLevel.mock.calls[
                kakao.__state.mapInstances[0].setLevel.mock.calls.length - 1
            ][0];

        expect(lastLevelCall).toBe(6);
        expect(document.querySelector('.timeline-map-marker-bubble.is-cluster')).not.toBeNull();
    });

    it('동일 날짜 클러스터가 있어도 시간순 경로를 그린다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: 'cluster route meeting' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: 'cluster route meeting' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: 'tester',
                title: 'late',
                postDate: '2026-03-20T12:00:00',
                roadAddress: 'busan c',
                address: 'busan c',
                content: 'late',
                spentAmount: 5000,
                latitude: 35.1004,
                longitude: 129.1004,
                images: [],
                hashtags: ['#cluster'],
                comments: [],
            },
            {
                postId: 11,
                authorId: 2,
                authorName: 'tester',
                title: 'early',
                postDate: '2026-03-20T09:00:00',
                roadAddress: 'busan c',
                address: 'busan c',
                content: 'early',
                spentAmount: 7000,
                latitude: 35.1001,
                longitude: 129.1001,
                images: [],
                hashtags: ['#cluster'],
                comments: [],
            },
        ]);

        const kakao = createMockKakao({ mountOverlays: true });
        loadKakaoMapsSdk.mockResolvedValueOnce(kakao);

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        const clusterBubble = await waitFor(() => {
            const element = document.querySelector('.timeline-map-marker-bubble.is-cluster');
            expect(element).not.toBeNull();
            return element;
        });

        expect(clusterBubble).not.toBeNull();
        expect(kakao.__state.polylines.length).toBeGreaterThan(0);

        const drawnPolyline = kakao.__state.polylines[0];
        const path = drawnPolyline.options.path;
        expect(path).toHaveLength(2);
        expect(path[0].getLat()).toBeCloseTo(35.1001);
        expect(path[1].getLat()).toBeCloseTo(35.1004);
        expect(path[0].getLng()).toBeCloseTo(129.1001);
        expect(path[1].getLng()).toBeCloseTo(129.1004);
    });

    it('마커 이미지를 캐시해 오버레이 재렌더링 때 다시 요청하지 않는다', async () => {
        const originalFetch = globalThis.fetch;
        const originalCreateObjectURL = URL.createObjectURL;
        const originalRevokeObjectURL = URL.revokeObjectURL;
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            blob: vi.fn().mockResolvedValue(new Blob(['marker-image'], { type: 'image/png' })),
        });
        const createObjectURLMock = vi.fn().mockReturnValue('blob:marker-cache');
        const revokeObjectURLMock = vi.fn();

        Object.defineProperty(globalThis, 'fetch', {
            configurable: true,
            writable: true,
            value: fetchMock,
        });
        Object.defineProperty(URL, 'createObjectURL', {
            configurable: true,
            writable: true,
            value: createObjectURLMock,
        });
        Object.defineProperty(URL, 'revokeObjectURL', {
            configurable: true,
            writable: true,
            value: revokeObjectURLMock,
        });

        try {
            useMeetingQueryParam.mockReturnValue({
                meetings: [{ meetingId: 1, title: 'cache meeting' }],
                isLoading: false,
                errorMessage: '',
                searchParams: new URLSearchParams('groupId=1'),
                selectedMeeting: { meetingId: 1, title: 'cache meeting' },
                selectedMeetingId: 1,
                setSearchParams: vi.fn(),
                setSelectedMeetingId: vi.fn(),
            });

            getTimelinePosts.mockResolvedValueOnce([
                {
                    postId: 21,
                    authorId: 1,
                    authorName: 'tester',
                    title: '캐시 테스트',
                    postDate: '2026-03-21T10:00:00',
                    roadAddress: 'busan image',
                    address: 'busan image',
                    content: 'marker cache',
                    spentAmount: 5000,
                    latitude: 35.101,
                    longitude: 129.101,
                    images: ['/uploads/cache-marker.png'],
                    hashtags: ['#cache'],
                    comments: [],
                },
            ]);

            const kakao = createMockKakao({ mountOverlays: true });
            loadKakaoMapsSdk.mockResolvedValueOnce(kakao);

            render(
                <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                    <TimelineMapPage />
                </MemoryRouter>,
            );

            await waitFor(() => {
                expect(fetchMock).toHaveBeenCalledTimes(1);
                const markerImage = document.querySelector('.timeline-map-marker-image');
                expect(markerImage).not.toBeNull();
                expect(markerImage.getAttribute('src')).toBe('blob:marker-cache');
            });

            const entryTitle = await screen.findByText('캐시 테스트');
            const entryButton = entryTitle.closest('button');
            expect(entryButton).not.toBeNull();
            fireEvent.click(entryButton);

            await waitFor(() => {
                expect(document.querySelector('.timeline-map-marker-details')).not.toBeNull();
            });

            expect(fetchMock).toHaveBeenCalledTimes(1);
        } finally {
            Object.defineProperty(globalThis, 'fetch', {
                configurable: true,
                writable: true,
                value: originalFetch,
            });
            Object.defineProperty(URL, 'createObjectURL', {
                configurable: true,
                writable: true,
                value: originalCreateObjectURL,
            });
            Object.defineProperty(URL, 'revokeObjectURL', {
                configurable: true,
                writable: true,
                value: originalRevokeObjectURL,
            });
        }
    });

    it('검색 결과 항목을 누르면 해당 위치로 확대되고 상세 정보가 열린다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: '김싸피',
                title: '광안리 산책',
                postDate: '2026-03-18T13:20:00',
                roadAddress: '부산 수영구 광안해변로 219',
                address: '부산 수영구 광안해변로 219',
                content: '바다 보면서 산책했어요.',
                spentAmount: 15000,
                latitude: 35.1,
                longitude: 129.1,
                images: [],
                hashtags: ['#봄'],
                comments: [],
            },
            {
                postId: 11,
                authorId: 2,
                authorName: '이싸피',
                title: '카페 수다',
                postDate: '2026-03-18T15:00:00',
                roadAddress: '부산 해운대구 달맞이길 12',
                address: '부산 해운대구 달맞이길 12',
                content: '디저트가 맛있었어요.',
                spentAmount: 22000,
                latitude: 35.3,
                longitude: 129.3,
                images: [],
                hashtags: ['#카페'],
                comments: [],
            },
        ]);

        const kakao = createMockKakao({ mountOverlays: true });
        loadKakaoMapsSdk.mockResolvedValueOnce(kakao);

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        const targetEntryButton = await waitFor(() => screen.getByRole('button', { name: /광안리 산책/ }));

        fireEvent.click(targetEntryButton);

        await waitFor(() => {
            expect(kakao.__state.mapInstances[0].setLevel).toHaveBeenCalled();
            expect(document.querySelector('.timeline-map-marker-details')).not.toBeNull();
        });

        const lastCenterCall =
            kakao.__state.mapInstances[0].setCenter.mock.calls[
                kakao.__state.mapInstances[0].setCenter.mock.calls.length - 1
            ][0];
        const lastLevelCall =
            kakao.__state.mapInstances[0].setLevel.mock.calls[
                kakao.__state.mapInstances[0].setLevel.mock.calls.length - 1
            ][0];

        expect(lastCenterCall.getLat()).toBeCloseTo(35.1);
        expect(lastCenterCall.getLng()).toBeCloseTo(129.1);
        expect(lastLevelCall).toBe(4);
    });

    it('검색 결과 항목이 4레벨에서도 군집이면 군집이 풀릴 때까지 더 확대한다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: '김싸피',
                title: '광안리 산책',
                postDate: '2026-03-18T13:20:00',
                roadAddress: '부산 수영구 광안해변로 219',
                address: '부산 수영구 광안해변로 219',
                content: '바다 보면서 산책했어요.',
                spentAmount: 15000,
                latitude: 35.1,
                longitude: 129.1,
                images: [],
                hashtags: ['#봄'],
                comments: [],
            },
            {
                postId: 11,
                authorId: 2,
                authorName: '이싸피',
                title: '카페 수다',
                postDate: '2026-03-18T15:00:00',
                roadAddress: '부산 해운대구 달맞이길 12',
                address: '부산 해운대구 달맞이길 12',
                content: '디저트가 맛있었어요.',
                spentAmount: 22000,
                latitude: 35.16,
                longitude: 129.16,
                images: [],
                hashtags: ['#카페'],
                comments: [],
            },
        ]);

        const kakao = createMockKakao({ mountOverlays: true });
        loadKakaoMapsSdk.mockResolvedValueOnce(kakao);

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        const targetEntryButton = await waitFor(() => screen.getByRole('button', { name: /광안리 산책/ }));

        fireEvent.click(targetEntryButton);

        await waitFor(() => {
            expect(document.querySelector('.timeline-map-marker-details')).not.toBeNull();
        });

        const lastLevelCall =
            kakao.__state.mapInstances[0].setLevel.mock.calls[
                kakao.__state.mapInstances[0].setLevel.mock.calls.length - 1
            ][0];

        expect(lastLevelCall).toBe(3);
    });

    it('아래쪽에 있는 핀이 더 높은 레이어를 가져 겹침이 덜 어색하다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([
            {
                postId: 10,
                authorId: 1,
                authorName: '김싸피',
                title: '위쪽 핀',
                postDate: '2026-03-18T13:20:00',
                roadAddress: '부산 수영구 광안해변로 219',
                address: '부산 수영구 광안해변로 219',
                content: '위쪽 위치',
                spentAmount: 15000,
                latitude: 35.8,
                longitude: 129.1,
                images: [],
                hashtags: ['#위'],
                comments: [],
            },
            {
                postId: 11,
                authorId: 2,
                authorName: '이싸피',
                title: '아래쪽 핀',
                postDate: '2026-03-18T15:00:00',
                roadAddress: '부산 해운대구 달맞이길 12',
                address: '부산 해운대구 달맞이길 12',
                content: '아래쪽 위치',
                spentAmount: 22000,
                latitude: 35.1,
                longitude: 129.3,
                images: [],
                hashtags: ['#아래'],
                comments: [],
            },
        ]);

        const kakao = createMockKakao({ mountOverlays: true });
        loadKakaoMapsSdk.mockResolvedValueOnce(kakao);

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(kakao.__state.overlays.length).toBeGreaterThanOrEqual(4);
        });

        const upperOverlay = kakao.__state.overlays.find(
            (overlay) =>
                overlay.position?.getLat?.() === 35.8
                && overlay.content?.querySelector?.('.timeline-map-marker-bubble'),
        );
        const lowerOverlay = kakao.__state.overlays.find(
            (overlay) =>
                overlay.position?.getLat?.() === 35.1
                && overlay.content?.querySelector?.('.timeline-map-marker-bubble'),
        );

        expect(upperOverlay).toBeDefined();
        expect(lowerOverlay).toBeDefined();
        expect(lowerOverlay.zIndex).toBeGreaterThan(upperOverlay.zIndex);
    });

    it('날짜 필터 입력에 유효한 범위 제한을 건다', async () => {
        const setSearchParams = vi.fn();

        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams(
                'groupId=1&startDate=2026-03-10&endDate=2026-03-20',
            ),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams,
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([]);
        loadKakaoMapsSdk.mockResolvedValueOnce(createMockKakao());

        const { container } = render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1&startDate=2026-03-10&endDate=2026-03-20']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        const filterToggleButton = await waitFor(() =>
            container.querySelector('.timeline-map-filter-toggle-button'),
        );

        fireEvent.click(filterToggleButton);

        await waitFor(() => {
            expect(container.querySelectorAll('input[type="date"]')).toHaveLength(2);
        });

        const [startInput, endInput] = container.querySelectorAll('input[type="date"]');

        expect(startInput).toHaveAttribute('max', '2026-03-20');
        expect(endInput).toHaveAttribute('min', '2026-03-10');
    });

    it('날짜 필터가 열린 상태에서 바깥을 누르면 팝오버가 닫힌다', async () => {
        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams('groupId=1'),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams: vi.fn(),
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([]);
        loadKakaoMapsSdk.mockResolvedValueOnce(createMockKakao());

        const { container } = render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        const filterToggleButton = await waitFor(() =>
            container.querySelector('.timeline-map-filter-toggle-button'),
        );

        fireEvent.click(filterToggleButton);

        await waitFor(() => {
            expect(container.querySelector('.timeline-map-date-popover')).not.toBeNull();
        });

        if (typeof window !== 'undefined' && 'PointerEvent' in window) {
            fireEvent.pointerDown(document.body);
        } else {
            fireEvent.mouseDown(document.body);
        }

        await waitFor(() => {
            expect(container.querySelector('.timeline-map-date-popover')).toBeNull();
        });
    });

    it('시작 날짜가 종료 날짜보다 늦어지면 종료 날짜를 같은 날로 맞춘다', async () => {
        const setSearchParams = vi.fn();

        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams(
                'groupId=1&startDate=2026-03-10&endDate=2026-03-20',
            ),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams,
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([]);
        loadKakaoMapsSdk.mockResolvedValueOnce(createMockKakao());

        const { container } = render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1&startDate=2026-03-10&endDate=2026-03-20']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        const filterToggleButton = await waitFor(() =>
            container.querySelector('.timeline-map-filter-toggle-button'),
        );

        fireEvent.click(filterToggleButton);

        await waitFor(() => {
            expect(container.querySelectorAll('input[type="date"]')).toHaveLength(2);
        });

        const [startInput] = container.querySelectorAll('input[type="date"]');

        fireEvent.change(startInput, {
            target: { value: '2026-03-25' },
        });

        expect(setSearchParams).toHaveBeenCalledTimes(1);
        expect(setSearchParams.mock.calls[0][0].get('startDate')).toBe('2026-03-25');
        expect(setSearchParams.mock.calls[0][0].get('endDate')).toBe('2026-03-25');
        expect(setSearchParams.mock.calls[0][1]).toEqual({ replace: true });
    });

    it('잘못된 날짜 범위 쿼리가 들어오면 자동으로 정렬한다', async () => {
        const setSearchParams = vi.fn();

        useMeetingQueryParam.mockReturnValue({
            meetings: [{ meetingId: 1, title: '또모다치 여름 모임' }],
            isLoading: false,
            errorMessage: '',
            searchParams: new URLSearchParams(
                'groupId=1&startDate=2026-03-25&endDate=2026-03-20',
            ),
            selectedMeeting: { meetingId: 1, title: '또모다치 여름 모임' },
            selectedMeetingId: 1,
            setSearchParams,
            setSelectedMeetingId: vi.fn(),
        });

        getTimelinePosts.mockResolvedValueOnce([]);
        loadKakaoMapsSdk.mockResolvedValueOnce(createMockKakao());

        render(
            <MemoryRouter initialEntries={['/timeline/map?groupId=1&startDate=2026-03-25&endDate=2026-03-20']}>
                <TimelineMapPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(setSearchParams).toHaveBeenCalledTimes(1);
        });

        expect(setSearchParams.mock.calls[0][0].get('startDate')).toBe('2026-03-20');
        expect(setSearchParams.mock.calls[0][0].get('endDate')).toBe('2026-03-25');
        expect(setSearchParams.mock.calls[0][1]).toEqual({ replace: true });
    });
});

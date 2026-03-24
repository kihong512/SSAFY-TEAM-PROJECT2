import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TimelineMapPage from './TimelineMapPage';
import { getTimelinePosts } from '../api/timeline';
import { useMeetingQueryParam } from '../hooks/useMeetingQueryParam';
import { loadKakaoMapsSdk } from '../lib/kakaoMaps';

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

function createMockKakao() {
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
        constructor(_, options) {
            this.center = options.center;
            this.level = options.level;
        }

        getLevel() {
            return this.level;
        }

        setLevel(level) {
            this.level = level;
        }

        setCenter(center) {
            this.center = center;
        }

        setBounds(bounds) {
            this.bounds = bounds;
        }

        relayout() {}

        getProjection() {
            return {
                containerPointFromCoords: () => ({ x: 0, y: 0 }),
            };
        }
    }

    class CustomOverlay {
        setMap() {}
    }

    class Polyline {
        setMap() {}
    }

    return {
        maps: {
            Map,
            LatLng,
            LatLngBounds,
            CustomOverlay,
            Polyline,
            event: {
                addListener: vi.fn(),
            },
        },
    };
}

describe('TimelineMapPage', () => {
    afterEach(() => {
        vi.clearAllMocks();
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
});

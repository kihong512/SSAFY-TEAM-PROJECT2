import { describe, expect, it } from 'vitest';
import {
    buildMeetingQueryPath,
    getStoredMeetingId,
    resolveCurrentMeetingId,
    resolveMeetingIdFromQuery,
} from './meetingSelection';

describe('meetingSelection', () => {
    it('쿼리가 없으면 마지막으로 보던 모임을 우선 선택한다', () => {
        const meetings = [
            { meetingId: 2, title: '두 번째 모임' },
            { meetingId: 1, title: '첫 번째 모임' },
        ];

        expect(resolveMeetingIdFromQuery(null, meetings, 1)).toBe(1);
    });

    it('저장된 모임이 목록에 없으면 첫 번째 모임으로 돌아간다', () => {
        const meetings = [
            { meetingId: 2, title: '두 번째 모임' },
            { meetingId: 1, title: '첫 번째 모임' },
        ];

        expect(resolveMeetingIdFromQuery(null, meetings, 9)).toBe(2);
    });

    it('현재 경로에서 쿼리, 경로 파라미터, 저장값 순서로 모임을 찾는다', () => {
        expect(resolveCurrentMeetingId('/billing', '?groupId=7', 3)).toBe(7);
        expect(resolveCurrentMeetingId('/groups/5/expenses', '', 3)).toBe(5);
        expect(resolveCurrentMeetingId('/timeline', '', 3)).toBe(3);
    });

    it('삭제된 모임은 저장된 기본 모임 후보에서 제외한다', () => {
        const storage = {
            getItem(key) {
                const values = {
                    deletedGroupIds: JSON.stringify([4]),
                    lastVisitedGroupId: '4',
                    lastViewedGroupId: '2',
                };

                return values[key] ?? null;
            },
        };

        expect(getStoredMeetingId(storage)).toBe(2);
    });

    it('모임 쿼리 경로를 만들 때 기존 쿼리를 유지한다', () => {
        expect(buildMeetingQueryPath('/billing', 3)).toBe('/billing?groupId=3');
        expect(buildMeetingQueryPath('/timeline?tab=all', 3)).toBe('/timeline?tab=all&groupId=3');
        expect(buildMeetingQueryPath('/timeline/map#top', 3)).toBe('/timeline/map?groupId=3#top');
    });
});

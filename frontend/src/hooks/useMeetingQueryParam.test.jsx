import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMeetings } from '../api/meetings';
import { useMeetingQueryParam } from './useMeetingQueryParam';

vi.mock('../api/meetings', () => ({
    getMeetings: vi.fn(),
}));

function HookProbe() {
    const location = useLocation();
    const { selectedMeetingId, isLoading } = useMeetingQueryParam();

    return (
        <div data-testid="probe">
            {isLoading ? 'loading' : `${selectedMeetingId}|${location.search}`}
        </div>
    );
}

describe('useMeetingQueryParam', () => {
    afterEach(() => {
        vi.clearAllMocks();
        window.localStorage.clear();
    });

    it('쿼리가 없어도 마지막으로 보던 모임을 유지한다', async () => {
        window.localStorage.setItem('lastVisitedGroupId', '1');
        getMeetings.mockResolvedValueOnce([
            { meetingId: 2, title: '두 번째 모임' },
            { meetingId: 1, title: '첫 번째 모임' },
        ]);

        render(
            <MemoryRouter initialEntries={['/billing']}>
                <Routes>
                    <Route path="/billing" element={<HookProbe />} />
                </Routes>
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByTestId('probe')).toHaveTextContent('1|?groupId=1');
        });
    });
});

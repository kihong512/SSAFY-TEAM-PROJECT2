import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getMeetings } from '../api/meetings';
import { findMeetingById, getStoredMeetingId, resolveMeetingIdFromQuery } from '../lib/meetingSelection';

export function useMeetingQueryParam(parameterName = 'groupId') {
    const [searchParams, setSearchParams] = useSearchParams();
    const [meetings, setMeetings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const rawMeetingId = searchParams.get(parameterName);
    const preferredMeetingId = getStoredMeetingId();

    useEffect(() => {
        let isMounted = true;

        async function loadMeetings() {
            setIsLoading(true);
            setErrorMessage('');

            try {
                const response = await getMeetings();
                if (isMounted) {
                    setMeetings(Array.isArray(response) ? response : []);
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error.message || '모임 목록을 불러오지 못했습니다.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadMeetings();

        return () => {
            isMounted = false;
        };
    }, []);

    const selectedMeetingId = useMemo(
        () => resolveMeetingIdFromQuery(rawMeetingId, meetings, preferredMeetingId),
        [meetings, preferredMeetingId, rawMeetingId],
    );

    const selectedMeeting = useMemo(
        () => findMeetingById(meetings, selectedMeetingId),
        [meetings, selectedMeetingId],
    );

    useEffect(() => {
        // 모임 목록이 아직 로드되지 않았거나 선택된 ID가 없으면 동기화 건너뜀
        if (isLoading || !selectedMeetingId) {
            return;
        }

        localStorage.setItem('lastVisitedGroupId', String(selectedMeetingId));

        // URL에 groupId가 없거나 현재 선택된 ID와 다를 때만 업데이트
        if (rawMeetingId !== String(selectedMeetingId)) {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set(parameterName, String(selectedMeetingId));
            setSearchParams(nextParams, { replace: true });
        }
    }, [isLoading, parameterName, rawMeetingId, searchParams, selectedMeetingId, setSearchParams]);

    const setSelectedMeetingId = (meetingId) => {
        if (!meetingId) {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete(parameterName);
            setSearchParams(nextParams, { replace: true });
        } else {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set(parameterName, String(meetingId));
            setSearchParams(nextParams, { replace: true });
        }
    };

    return {
        meetings,
        isLoading,
        errorMessage,
        rawMeetingId,
        searchParams,
        selectedMeeting,
        selectedMeetingId,
        setSearchParams,
        setSelectedMeetingId,
    };
}

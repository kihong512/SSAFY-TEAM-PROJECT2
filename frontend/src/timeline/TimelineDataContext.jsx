/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useMemo, useState } from 'react';
import { initialTimelineData } from './mockTimelineData';

const TimelineDataContext = createContext(null);

export function TimelineDataProvider({ children }) {
    const [timelineData, setTimelineData] = useState(initialTimelineData);

    const value = useMemo(
        () => ({
            timelineData,
            setTimelineData,
        }),
        [timelineData],
    );

    return <TimelineDataContext.Provider value={value}>{children}</TimelineDataContext.Provider>;
}

export function useTimelineData() {
    const context = useContext(TimelineDataContext);

    if (!context) {
        throw new Error('useTimelineData must be used within a TimelineDataProvider.');
    }

    return context;
}

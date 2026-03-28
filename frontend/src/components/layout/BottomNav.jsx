import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AlignLeft, Home, LayoutDashboard, MapPin, User, Wallet } from 'lucide-react';
import { buildMeetingQueryPath, getStoredMeetingId, resolveCurrentMeetingId } from '../../lib/meetingSelection';

const BottomNav = () => {
    const location = useLocation();
    const currentMeetingId = resolveCurrentMeetingId(
        location.pathname,
        location.search,
        getStoredMeetingId(),
    );

    if (currentMeetingId) {
        localStorage.setItem('lastVisitedGroupId', String(currentMeetingId));
    }

    let groupId = currentMeetingId;

    const deletedIds = JSON.parse(localStorage.getItem('deletedGroupIds') || '[]').map(String);
    if (groupId && deletedIds.includes(String(groupId))) {
        groupId = null;
    }

    const hasGroup = Boolean(groupId);

    const navItems = [
        { id: 'home', name: '홈', path: '/groups', icon: <Home size={24} /> },
        {
            id: 'dashboard',
            name: '대시보드',
            path: hasGroup ? `/groups/${groupId}` : '/groups/none',
            icon: <LayoutDashboard size={24} />,
        },
        {
            id: 'billing',
            name: '납부 현황',
            path: buildMeetingQueryPath('/billing', groupId),
            icon: <Wallet size={24} />,
        },
        {
            id: 'map',
            name: '지도',
            path: buildMeetingQueryPath('/timeline/map', groupId),
            icon: <MapPin size={24} />,
        },
        {
            id: 'timeline',
            name: '타임라인',
            path: buildMeetingQueryPath('/timeline', groupId),
            icon: <AlignLeft size={24} />,
        },
        { id: 'profile', name: '프로필', path: '/profile', icon: <User size={24} /> },
    ];

    function getNavItemClassName(isActive, item) {
        const path = location.pathname;

        if (item.id === 'home') {
            return isActive && path === '/groups' ? 'nav-item active' : 'nav-item';
        }

        if (item.id === 'dashboard') {
            return path === item.path ? 'nav-item active' : 'nav-item';
        }

        return isActive ? 'nav-item active' : 'nav-item';
    }

    return (
        <nav className="bottom-nav">
            {navItems.map((item, idx) =>
                item.isCenterAction ? (
                    <NavLink
                        key={idx}
                        to={item.path}
                        className="nav-item center-action"
                        style={{ textDecoration: 'none' }}
                    >
                        {item.icon}
                    </NavLink>
                ) : (
                    <NavLink
                        key={idx}
                        to={item.path}
                        end={item.id === 'home'}
                        className={({ isActive }) => getNavItemClassName(isActive, item)}
                    >
                        {item.icon}
                        <span>{item.name}</span>
                    </NavLink>
                ),
            )}
        </nav>
    );
};

export default BottomNav;

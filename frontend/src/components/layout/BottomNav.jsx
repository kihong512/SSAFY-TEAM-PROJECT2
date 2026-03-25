import React from 'react';
import { NavLink, useLocation, useParams } from 'react-router-dom';
import { AlignLeft, Home, User, Wallet, LayoutDashboard, MapPin } from 'lucide-react';

const BottomNav = () => {
    const location = useLocation();
    const { id } = useParams();
    // Robust parameter extraction for group IDs
    const queryParams = new URL(document.location).searchParams;
    let pathGroupId = id;

    if (!pathGroupId) {
        const pathParts = location.pathname.split('/');
        if (pathParts[1] === 'groups' && pathParts[2] && !isNaN(Number(pathParts[2]))) {
            pathGroupId = pathParts[2];
        } else if (queryParams.has('groupId') && !isNaN(Number(queryParams.get('groupId')))) {
            pathGroupId = queryParams.get('groupId');
        }
    }

    if (pathGroupId && !isNaN(Number(pathGroupId))) {
        localStorage.setItem('lastVisitedGroupId', pathGroupId);
    }

    let groupId = pathGroupId || localStorage.getItem('lastVisitedGroupId');

    // Safety check for deleted groups
    const deletedIds = JSON.parse(localStorage.getItem('deletedGroupIds') || '[]').map(String);
    if (groupId && deletedIds.includes(String(groupId))) {
        groupId = null;
    }

    const hasGroup = Boolean(groupId);

    const navItems = [
        { id: 'home', name: '홈', path: '/groups', icon: <Home size={24} /> },
        { id: 'dashboard', name: '대쉬보드', path: hasGroup ? `/groups/${groupId}` : '/groups/none', icon: <LayoutDashboard size={24} /> },
        { id: 'billing', name: '납부 현황', path: '/billing', icon: <Wallet size={24} /> },
        { id: 'map', name: '지도', path: hasGroup ? `/timeline/map?groupId=${groupId}` : '/timeline/map', icon: <MapPin size={24} /> },
        { id: 'timeline', name: '타임라인', path: '/timeline', icon: <AlignLeft size={24} /> },
        { id: 'profile', name: '프로필', path: '/profile', icon: <User size={24} /> },
    ];

    function getNavItemClassName(isActive, item) {
        const path = location.pathname;

        if (item.id === 'home') {
            return (isActive && path === '/groups') ? 'nav-item active' : 'nav-item';
        }

        if (item.id === 'dashboard') {
            return path === `/groups/${groupId}` ? 'nav-item active' : 'nav-item';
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

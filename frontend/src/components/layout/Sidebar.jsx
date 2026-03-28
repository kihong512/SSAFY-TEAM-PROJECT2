import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AlignLeft, Home, LayoutDashboard, PieChart, Receipt, Send, User, Wallet } from 'lucide-react';
import { buildMeetingQueryPath, getStoredMeetingId, resolveCurrentMeetingId } from '../../lib/meetingSelection';

const Sidebar = () => {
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
        { id: 'home', name: '홈', path: '/groups', icon: <Home size={20} /> },
        {
            id: 'dashboard',
            name: '대시보드',
            path: hasGroup ? `/groups/${groupId}` : '/groups/none',
            icon: <LayoutDashboard size={20} />,
        },
        {
            id: 'expenses',
            name: '소비내역',
            path: hasGroup ? `/groups/${groupId}/expenses` : '/groups/none/expenses',
            icon: <Receipt size={20} />,
        },
        {
            id: 'billing',
            name: '납부 현황',
            path: buildMeetingQueryPath('/billing', groupId),
            icon: <Wallet size={20} />,
        },
        {
            id: 'timeline',
            name: '타임라인',
            path: buildMeetingQueryPath('/timeline', groupId),
            icon: <AlignLeft size={20} />,
        },
        {
            id: 'split',
            name: '정산하기',
            path: hasGroup ? `/groups/${groupId}/split` : '/groups/none/split',
            icon: <PieChart size={20} />,
        },
        { id: 'transfer', name: '이체하기', path: '/profile/transfer', icon: <Send size={20} /> },
        { id: 'profile', name: '프로필', path: '/profile', icon: <User size={20} /> },
    ];

    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                <div
                    style={{
                        backgroundColor: '#F28C4B',
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontSize: '1.2rem',
                        fontWeight: 900,
                    }}
                >
                    tt
                </div>
                <div>
                    <div style={{ fontSize: '1rem', color: '#1A1A1A' }}>또모다치</div>
                    <div style={{ fontSize: '0.75rem', color: '#999999', fontWeight: 500 }}>Ttomodachi</div>
                </div>
            </div>

            <nav className="sidebar-nav">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={['home', 'dashboard', 'profile', 'timeline'].includes(item.id)}
                        className={({ isActive }) => (isActive ? 'sidebar-item active' : 'sidebar-item')}
                    >
                        {item.icon}
                        <span>{item.name}</span>
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
};

export default Sidebar;

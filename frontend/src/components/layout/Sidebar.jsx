import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, MapPin, AlignLeft, PieChart, Settings, User } from 'lucide-react';

const Sidebar = () => {
    const navItems = [
        { name: 'Dashboard', path: '/groups', icon: <Home size={20} /> },
        { name: '모임 관리', path: '/groups/manage', icon: <Users size={20} /> },
        { name: '지도 보기', path: '/map', icon: <MapPin size={20} /> },
        { name: '타임라인', path: '/timeline', icon: <AlignLeft size={20} /> },
        { name: 'N빵하기', path: '/split', icon: <PieChart size={20} /> },
        { name: '내 정보', path: '/profile', icon: <User size={20} /> },
        { name: '설정', path: '/settings', icon: <Settings size={20} /> },
    ];

    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                <div style={{ backgroundColor: '#F28C4B', width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1.2rem', fontWeight: 900 }}>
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
                        className={({ isActive }) => isActive ? "sidebar-item active" : "sidebar-item"}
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

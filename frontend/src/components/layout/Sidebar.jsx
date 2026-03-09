import React from 'react';
import { AlignLeft, Home, PlusSquare, Shield, User, Wallet } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const Sidebar = () => {
    const navItems = [
        { name: '홈', path: '/groups', icon: <Home size={20} /> },
        { name: '그룹 생성', path: '/create', icon: <PlusSquare size={20} /> },
        { name: '납부 현황', path: '/billing', icon: <Wallet size={20} /> },
        { name: '타임라인', path: '/timeline', icon: <AlignLeft size={20} /> },
        { name: '프로필', path: '/profile', icon: <User size={20} /> },
        { name: '보안 설정', path: '/profile/security', icon: <Shield size={20} /> },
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
                    <div style={{ fontSize: '1rem', color: '#1A1A1A' }}>떼모다치</div>
                    <div style={{ fontSize: '0.75rem', color: '#999999', fontWeight: 500 }}>Ttomodachi</div>
                </div>
            </div>

            <nav className="sidebar-nav">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === '/groups'}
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

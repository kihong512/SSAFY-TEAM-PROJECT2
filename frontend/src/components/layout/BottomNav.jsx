import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, PlusCircle, AlignLeft, User } from 'lucide-react';

const BottomNav = () => {
    const navItems = [
        { name: '홈', path: '/', icon: <Home size={24} /> },
        { name: '모임', path: '/groups', icon: <Users size={24} /> },
        {
            name: '추가',
            path: '/create',
            icon: <div style={{
                background: 'var(--color-secondary)',
                color: 'white',
                borderRadius: '50%',
                padding: '8px',
                marginTop: '-24px',
                boxShadow: 'var(--shadow-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}>
                <PlusCircle size={28} />
            </div>,
            isCenterAction: true
        },
        { name: '타임라인', path: '/timeline', icon: <AlignLeft size={24} /> },
        { name: '마이페이지', path: '/profile', icon: <User size={24} /> },
    ];

    return (
        <nav className="bottom-nav">
            {navItems.map((item, idx) => (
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
                        className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}
                    >
                        {item.icon}
                        <span>{item.name}</span>
                    </NavLink>
                )
            ))}
        </nav>
    );
};

export default BottomNav;

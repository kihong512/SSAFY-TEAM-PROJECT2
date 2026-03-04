import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import './Layout.css';

const Layout = () => {
    return (
        <div className="app-container">
            {/* PC: Sidebar (hidden on mobile) */}
            <Sidebar />

            {/* Main content area where nested routes render */}
            <main className="main-content">
                <Outlet />
            </main>

            {/* Mobile: Bottom Navigation (hidden on PC) */}
            <BottomNav />
        </div>
    );
};

export default Layout;

import React from 'react';
import './auth-ui.css';

const AuthLoadingScreen = ({
    title = '로그인 상태를 확인하고 있어요',
    description = '잠시만 기다려 주세요.',
}) => {
    return (
        <div className="auth-shell">
            <div className="auth-panel auth-panel-compact auth-panel-center">
                <div className="auth-logo">tt</div>
                <div className="auth-spinner" aria-hidden="true"></div>
                <h1 className="auth-title">{title}</h1>
                <p className="auth-description">{description}</p>
            </div>
        </div>
    );
};

export default AuthLoadingScreen;

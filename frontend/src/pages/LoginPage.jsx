import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import './LoginPage.css';

const LoginPage = () => {
    const navigate = useNavigate();

    const handleLogin = (provider) => {
        // 임시 로그인 처리 로직
        console.log(`Login with ${provider}`);
        navigate('/');
    };

    return (
        <div className="login-container">
            <div className="login-header">
                <div className="login-logo-mock">tt</div>
                <h1 className="login-title">또모다치</h1>
                <p className="login-subtitle">우리들의 똑똑한 모임 관리</p>
            </div>

            <div className="login-actions">
                {/* Placeholder buttons for social login */}
                <button
                    className="social-btn kakao-btn"
                    onClick={() => handleLogin('kakao')}
                >
                    카카오로 시작하기
                </button>

                <button
                    className="social-btn naver-btn"
                    onClick={() => handleLogin('naver')}
                >
                    네이버로 시작하기
                </button>

                <div className="login-divider">
                    <span>또는</span>
                </div>

                <Button
                    variant="outline"
                    fullWidth
                    size="lg"
                    onClick={() => handleLogin('phone')}
                    style={{ marginBottom: '12px' }}
                >
                    휴대폰 번호로 로그인
                </Button>
                <Button
                    variant="ghost"
                    fullWidth
                    size="md"
                    onClick={() => handleLogin('email')}
                >
                    이메일로 로그인
                </Button>
            </div>
        </div>
    );
};

export default LoginPage;

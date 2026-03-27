import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import '../auth/auth-ui.css';
import { useAuth } from '../auth/useAuth';
import './LoginPage.css';

const errorMessages = {
    social_auth: '소셜 로그인 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.',
    ssafy_member_lookup_failed: 'SSAFY 회원 정보를 확인하지 못했습니다. 같은 이메일이 다른 SSAFY 환경에 등록된 경우 관리자 확인이 필요합니다.',
    ssafy_timeout: 'SSAFY 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.',
};

const GoogleIcon = () => (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
);

const KakaoIcon = () => (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path fill="#111111" d="M12 3c5.799 0 10.5 3.664 10.5 8.185 0 4.52-4.701 8.184-10.5 8.184a13.5 13.5 0 0 1-1.727-.11l-4.408 2.883c-.501.265-.678.236-.472-.413l.892-3.678c-2.88-1.46-4.785-3.99-4.785-6.866C1.5 6.665 6.201 3 12 3z" />
    </svg>
);

const providers = [
    {
        id: 'google',
        label: 'Google로 계속하기',
        icon: <GoogleIcon />,
    },
    {
        id: 'kakao',
        label: '카카오로 계속하기',
        icon: <KakaoIcon />,
    },
];

const LoginPage = () => {
    const [searchParams] = useSearchParams();
    const { devBypassEnabled, startSocialLogin } = useAuth();
    const [activeProvider, setActiveProvider] = useState('');
    const [loginError, setLoginError] = useState('');

    const routeError = errorMessages[searchParams.get('error')] ?? '';

    function handleLogin(provider) {
        try {
            setActiveProvider(provider);
            setLoginError('');
            startSocialLogin(provider);
        } catch (error) {
            setActiveProvider('');
            setLoginError(error.message || '로그인을 시작하지 못했습니다.');
        }
    }

    return (
        <div className="auth-shell login-shell">
            <div className="auth-panel login-panel">
                <div className="login-heading">
                    <p className="login-heading-sub">함께 쓰는 모임정산</p>
                    <h1 className="login-heading-main">또모다치</h1>
                    <p className="login-heading-greeting">반가워요 👏👏</p>
                </div>

                {(routeError || loginError) && (
                    <div className="auth-error-banner login-message-banner">{routeError || loginError}</div>
                )}

                {devBypassEnabled && (
                    <div className="auth-dev-banner login-message-banner">
                        개발 모드에서는 <strong>Google</strong> 로그인 시 바로 대시보드로,
                        <strong> Kakao</strong> 로그인 시 OTP 확인 화면으로 이동합니다.
                    </div>
                )}

                <div className="login-provider-list">
                    {providers.map(({ id, label, icon }) => (
                        <button
                            key={id}
                            type="button"
                            className={`login-provider-button ${id}`}
                            onClick={() => handleLogin(id)}
                            disabled={Boolean(activeProvider)}
                        >
                            <span className="login-provider-icon">{icon}</span>
                            <span className="login-provider-label">
                                {activeProvider === id ? '연결 중...' : label}
                            </span>
                        </button>
                    ))}
                </div>

                <p className="login-terms">
                    로그인 시 <span>이용약관</span> 및 <span>개인정보처리방침</span>에 동의합니다.
                </p>
            </div>
        </div>
    );
};

export default LoginPage;

import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLoadingScreen from '../auth/AuthLoadingScreen';
import { AUTH_STATUS } from '../auth/authStatus';
import { useAuth } from '../auth/useAuth';

const CALLBACK_RETRY_DELAYS_MS = [150, 300, 500];

const AuthCallbackPage = () => {
    const navigate = useNavigate();
    const { refreshAuthState } = useAuth();

    useEffect(() => {
        let isMounted = true;
        let retryTimeoutId = null;

        function delay(ms) {
            return new Promise((resolve) => {
                retryTimeoutId = window.setTimeout(resolve, ms);
            });
        }

        async function resolveCallback() {
            try {
                for (let attempt = 0; attempt <= CALLBACK_RETRY_DELAYS_MS.length; attempt += 1) {
                    const nextStatus = await refreshAuthState({
                        showLoading: false,
                        allowRefresh: false,
                    });

                    if (!isMounted) {
                        return;
                    }

                    if (nextStatus === AUTH_STATUS.AUTHENTICATED) {
                        navigate('/groups', { replace: true });
                        return;
                    }

                    if (nextStatus === AUTH_STATUS.MFA_PENDING) {
                        navigate('/mfa/verify', { replace: true });
                        return;
                    }

                    if (nextStatus === AUTH_STATUS.MFA_ENROLL_REQUIRED) {
                        navigate('/mfa/intro', { replace: true });
                        return;
                    }

                    if (attempt < CALLBACK_RETRY_DELAYS_MS.length) {
                        await delay(CALLBACK_RETRY_DELAYS_MS[attempt]);
                    }
                }
            } catch {
                if (isMounted) {
                    navigate('/login?error=social_auth', { replace: true });
                }
                return;
            }

            if (isMounted) {
                navigate('/login?error=social_auth', { replace: true });
            }
        }

        resolveCallback();

        return () => {
            isMounted = false;
            if (retryTimeoutId !== null) {
                window.clearTimeout(retryTimeoutId);
            }
        };
    }, [navigate, refreshAuthState]);

    return (
        <AuthLoadingScreen
            title="로그인 결과를 확인하고 있어요"
            description="소셜 로그인 결과를 확인한 뒤 다음 화면으로 이동할게요."
        />
    );
};

export default AuthCallbackPage;

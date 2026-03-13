import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLoadingScreen from '../auth/AuthLoadingScreen';
import { AUTH_STATUS } from '../auth/authStatus';
import { useAuth } from '../auth/useAuth';

const AuthCallbackPage = () => {
    const navigate = useNavigate();
    const { refreshAuthState } = useAuth();

    useEffect(() => {
        let isMounted = true;

        async function resolveCallback() {
            let nextStatus;

            try {
                nextStatus = await refreshAuthState({ showLoading: false });
            } catch {
                if (isMounted) {
                    navigate('/login?error=social_auth', { replace: true });
                }
                return;
            }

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

            navigate('/login?error=social_auth', { replace: true });
        }

        resolveCallback();

        return () => {
            isMounted = false;
        };
    }, [navigate, refreshAuthState]);

    return (
        <AuthLoadingScreen
            title="로그인 결과를 확인하고 있어요"
            description="소셜 로그인 결과를 확인한 뒤 다음 단계로 이동합니다."
        />
    );
};

export default AuthCallbackPage;

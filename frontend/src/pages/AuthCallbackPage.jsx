import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AUTH_STATUS } from '../auth/authStatus';
import AuthLoadingScreen from '../auth/AuthLoadingScreen';
import { useAuth } from '../auth/useAuth';

const AuthCallbackPage = () => {
    const navigate = useNavigate();
    const { refreshAuthState } = useAuth();
    const hasStartedRef = useRef(false);

    useEffect(() => {
        if (hasStartedRef.current) {
            return;
        }

        hasStartedRef.current = true;
        let isMounted = true;

        async function resolveCallback() {
            const nextStatus = await refreshAuthState();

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
            description="소셜 로그인 정보를 확인한 뒤 안전하게 이동합니다."
        />
    );
};

export default AuthCallbackPage;

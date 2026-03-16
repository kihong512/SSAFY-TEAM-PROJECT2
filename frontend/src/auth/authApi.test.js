import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function clearCookie(name) {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

describe('authApi.startMfaSetup', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.stubEnv('VITE_ENABLE_AUTH_DEV_BYPASS', 'false');
        clearCookie('XSRF-TOKEN');
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
        clearCookie('XSRF-TOKEN');
    });

    it('surfaces CSRF bootstrap failures when the token cookie is not issued', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            text: async () => JSON.stringify({ success: true, data: null }),
        });
        vi.stubGlobal('fetch', fetchMock);

        const { authApi } = await import('./authApi');

        await expect(authApi.startMfaSetup()).rejects.toMatchObject({
            name: 'AuthApiError',
            message: '보안 토큰을 준비하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.',
        });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringContaining('/api/v1/auth/csrf'),
            expect.objectContaining({
                credentials: 'include',
                method: 'GET',
            }),
        );
    });
});

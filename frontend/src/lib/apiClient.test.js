import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function clearCookie(name) {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

describe('apiClient', () => {
    beforeEach(() => {
        vi.resetModules();
        clearCookie('XSRF-TOKEN');
    });

    afterEach(() => {
        vi.restoreAllMocks();
        clearCookie('XSRF-TOKEN');
    });

    it('401 응답 뒤에 세션 갱신 후 요청을 다시 시도한다', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce({
                ok: false,
                status: 401,
                text: async () => JSON.stringify({ message: '만료됨' }),
            })
            .mockResolvedValueOnce({
                ok: true,
                status: 200,
                text: async () => JSON.stringify({ success: true, data: [{ meetingId: 1 }] }),
            });

        vi.stubGlobal('fetch', fetchMock);

        const { apiRequestWithRefresh } = await import('./apiClient');
        const refreshFn = vi.fn().mockResolvedValue(null);

        const response = await apiRequestWithRefresh('/api/v1/meetings', {}, refreshFn);

        expect(refreshFn).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(response).toEqual([{ meetingId: 1 }]);
    });

    it('POST 요청에 CSRF 헤더를 포함하고 응답 래퍼를 언랩한다', async () => {
        document.cookie = 'XSRF-TOKEN=test-token; path=/';

        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ success: true, data: { ok: true } }),
        });

        vi.stubGlobal('fetch', fetchMock);

        const { apiRequest } = await import('./apiClient');
        const response = await apiRequest('/api/v1/example', {
            method: 'POST',
            body: { title: '테스트' },
        });

        expect(response).toEqual({ ok: true });
        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringContaining('/api/v1/example'),
            expect.objectContaining({
                method: 'POST',
                headers: expect.objectContaining({
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': 'test-token',
                }),
            }),
        );
    });
});

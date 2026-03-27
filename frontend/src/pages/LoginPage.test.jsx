import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LoginPage from './LoginPage';

vi.mock('../auth/useAuth', () => ({
    useAuth: () => ({
        devBypassEnabled: false,
        startSocialLogin: vi.fn(),
    }),
}));

describe('LoginPage', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('SSAFY 회원 조회 실패 메시지를 배너로 보여준다', () => {
        render(
            <MemoryRouter initialEntries={['/login?error=ssafy_member_lookup_failed']}>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />
                </Routes>
            </MemoryRouter>,
        );

        expect(screen.getByText('SSAFY 회원 정보를 확인하지 못했습니다. 같은 이메일이 다른 SSAFY 환경에 등록된 경우 관리자 확인이 필요합니다.')).toBeInTheDocument();
    });
});

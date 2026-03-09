const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const TRUSTED_DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MOCK_OTP_CODE = '123456';
const MOCK_RECOVERY_CODE_COUNT = 10;
const AUTH_REQUEST_TIMEOUT_MS = Number(import.meta.env.VITE_AUTH_REQUEST_TIMEOUT_MS ?? 4000);

const defaultApiBaseUrl =
    typeof window !== 'undefined' && window.location.hostname === 'localhost'
        ? 'http://localhost:8080'
        : '';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? defaultApiBaseUrl).replace(/\/$/, '');
const authDevBypassEnv = import.meta.env.VITE_ENABLE_AUTH_DEV_BYPASS;
export const isAuthDevBypassEnabled =
    authDevBypassEnv === 'true' || (import.meta.env.DEV && authDevBypassEnv !== 'false');

export class AuthApiError extends Error {
    constructor(message, { status = 500, data = null } = {}) {
        super(message);
        this.name = 'AuthApiError';
        this.status = status;
        this.data = data;
    }
}

function buildUrl(path) {
    if (/^https?:\/\//.test(path)) {
        return path;
    }

    return `${API_BASE_URL}${path}`;
}

async function requestJson(path, { method = 'GET', body, headers = {} } = {}) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
    let response;

    try {
        response = await fetch(buildUrl(path), {
            method,
            credentials: 'include',
            headers: {
                ...(body ? { 'Content-Type': 'application/json' } : {}),
                ...headers,
            },
            body: body ? JSON.stringify(body) : undefined,
            signal: controller.signal,
        });
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new AuthApiError('인증 서버 응답이 지연되고 있습니다. 개발 중이면 mock 모드를 사용하세요.', {
                status: 408,
            });
        }

        throw new AuthApiError('인증 서버에 연결하지 못했습니다.', {
            status: 503,
        });
    } finally {
        window.clearTimeout(timeoutId);
    }

    const rawText = await response.text();
    let data = null;

    if (rawText) {
        try {
            data = JSON.parse(rawText);
        } catch {
            data = rawText;
        }
    }

    if (!response.ok) {
        const message =
            (typeof data === 'object' && data?.message) ||
            (typeof data === 'string' && data) ||
            '요청 처리에 실패했습니다.';

        throw new AuthApiError(message, { status: response.status, data });
    }

    return data;
}

function normalizeUserPayload(payload) {
    return payload?.user ?? payload;
}

function normalizeChallengePayload(payload) {
    return payload?.challenge ?? payload;
}

const mockStorageKeys = {
    account: 'tt-dev-auth-account',
    session: 'tt-dev-auth-session',
    mfaChallenge: 'tt-dev-auth-mfa-challenge',
    mfaSetup: 'tt-dev-auth-mfa-setup',
    recoveryCodes: 'tt-dev-auth-recovery-codes',
    trustedDeviceUntil: 'tt-dev-auth-trusted-device-until',
};

const defaultMockAccount = {
    id: 'dev-user-01',
    name: '테스트 사용자',
    email: 'demo@ttomodachi.app',
    provider: 'google',
    profileImageUrl: '',
    mfaEnabled: false,
};

function readStorage(key, fallbackValue) {
    try {
        const rawValue = window.localStorage.getItem(key);
        return rawValue ? JSON.parse(rawValue) : fallbackValue;
    } catch {
        return fallbackValue;
    }
}

function writeStorage(key, value) {
    if (value === null || value === undefined) {
        window.localStorage.removeItem(key);
        return;
    }

    window.localStorage.setItem(key, JSON.stringify(value));
}

function getMockAccount() {
    const storedAccount = readStorage(mockStorageKeys.account, null);

    if (storedAccount) {
        return storedAccount;
    }

    writeStorage(mockStorageKeys.account, defaultMockAccount);
    return defaultMockAccount;
}

function updateMockAccount(nextAccount) {
    writeStorage(mockStorageKeys.account, nextAccount);
    return nextAccount;
}

function getMockSession() {
    return readStorage(mockStorageKeys.session, null);
}

function setMockSession(user) {
    writeStorage(mockStorageKeys.session, user);
}

function getMockChallenge() {
    const challenge = readStorage(mockStorageKeys.mfaChallenge, null);

    if (!challenge) {
        return null;
    }

    if (new Date(challenge.expiresAt).getTime() <= Date.now()) {
        writeStorage(mockStorageKeys.mfaChallenge, null);
        return null;
    }

    return challenge;
}

function setMockChallenge(challenge) {
    writeStorage(mockStorageKeys.mfaChallenge, challenge);
}

function clearTrustedDevice() {
    window.localStorage.removeItem(mockStorageKeys.trustedDeviceUntil);
}

function isTrustedDeviceValid() {
    const storedUntil = window.localStorage.getItem(mockStorageKeys.trustedDeviceUntil);

    if (!storedUntil) {
        return false;
    }

    const expiresAt = Number(storedUntil);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        clearTrustedDevice();
        return false;
    }

    return true;
}

function setTrustedDevice() {
    window.localStorage.setItem(
        mockStorageKeys.trustedDeviceUntil,
        String(Date.now() + TRUSTED_DEVICE_TTL_MS),
    );
}

function randomInt(max) {
    return Math.floor(Math.random() * max);
}

function buildGroupedKey(length = 16) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let key = '';

    for (let index = 0; index < length; index += 1) {
        key += alphabet[randomInt(alphabet.length)];
    }

    return key.match(/.{1,4}/g).join('-');
}

function generateRecoveryCodes() {
    return Array.from({ length: MOCK_RECOVERY_CODE_COUNT }, () => {
        const left = buildGroupedKey(4).replace('-', '');
        const right = buildGroupedKey(4).replace('-', '');
        return `TTMO-${left}-${right}`;
    });
}

function buildMockUser(provider) {
    const account = getMockAccount();

    return {
        ...account,
        provider,
    };
}

function getMockSetup() {
    return readStorage(mockStorageKeys.mfaSetup, null);
}

function normalizeBackupCode(code) {
    return code.trim().toUpperCase();
}

const realAuthApi = {
    async getCurrentUser() {
        const payload = await requestJson('/api/auth/me');
        return normalizeUserPayload(payload);
    },

    startSocialLogin(provider) {
        window.location.assign(buildUrl(`/oauth2/authorization/${provider}`));
    },

    async getMfaChallenge() {
        const payload = await requestJson('/api/auth/mfa/challenge');
        return normalizeChallengePayload(payload);
    },

    async verifyMfa(input) {
        await requestJson('/api/auth/mfa/verify', {
            method: 'POST',
            body: input,
        });
    },

    async getMfaStatus() {
        return requestJson('/api/auth/mfa/status');
    },

    async startMfaSetup() {
        return requestJson('/api/auth/mfa/setup', {
            method: 'POST',
        });
    },

    async enableMfa(input) {
        return requestJson('/api/auth/mfa/enable', {
            method: 'POST',
            body: input,
        });
    },

    async regenerateBackupCodes(input) {
        return requestJson('/api/auth/mfa/backup-codes/regenerate', {
            method: 'POST',
            body: input,
        });
    },

    async disableMfa(input) {
        await requestJson('/api/auth/mfa/disable', {
            method: 'POST',
            body: input,
        });
    },

    async logout() {
        try {
            await requestJson('/api/auth/logout', {
                method: 'POST',
            });
        } catch (error) {
            if (error instanceof AuthApiError && error.status === 401) {
                return;
            }

            throw error;
        }
    },
};

const mockAuthApi = {
    async getCurrentUser() {
        const sessionUser = getMockSession();

        if (!sessionUser) {
            throw new AuthApiError('인증된 사용자가 없습니다.', { status: 401 });
        }

        return sessionUser;
    },

    startSocialLogin(provider) {
        const account = getMockAccount();
        const shouldRequireMfa = account.mfaEnabled ? !isTrustedDeviceValid() : provider === 'kakao';

        if (shouldRequireMfa) {
            setMockSession(null);
            setMockChallenge({
                challengeActive: true,
                provider,
                expiresAt: new Date(Date.now() + MFA_CHALLENGE_TTL_MS).toISOString(),
            });
        } else {
            setMockSession(buildMockUser(provider));
            setMockChallenge(null);
        }

        window.location.assign('/auth/callback');
    },

    async getMfaChallenge() {
        const challenge = getMockChallenge();

        return challenge ?? { challengeActive: false };
    },

    async verifyMfa({ code, rememberDevice, method }) {
        const challenge = getMockChallenge();

        if (!challenge?.challengeActive) {
            throw new AuthApiError('인증 대기 상태가 아닙니다.', { status: 400 });
        }

        if (method === 'otp') {
            if (code !== MOCK_OTP_CODE) {
                throw new AuthApiError('인증번호가 올바르지 않습니다.', { status: 400 });
            }
        } else {
            const recoveryCodes = readStorage(mockStorageKeys.recoveryCodes, []);
            const normalizedCode = normalizeBackupCode(code);
            const matchingIndex = recoveryCodes.findIndex(
                (recoveryCode) => normalizeBackupCode(recoveryCode) === normalizedCode,
            );

            if (matchingIndex === -1) {
                throw new AuthApiError('백업코드가 올바르지 않습니다.', { status: 400 });
            }

            recoveryCodes.splice(matchingIndex, 1);
            writeStorage(mockStorageKeys.recoveryCodes, recoveryCodes);
        }

        if (rememberDevice) {
            setTrustedDevice();
        } else {
            clearTrustedDevice();
        }

        setMockSession(buildMockUser(challenge.provider));
        setMockChallenge(null);
    },

    async getMfaStatus() {
        const account = getMockAccount();
        const recoveryCodes = readStorage(mockStorageKeys.recoveryCodes, []);

        return {
            enabled: account.mfaEnabled,
            backupCodesRemaining: recoveryCodes.length,
            trustedDeviceSupported: true,
        };
    },

    async startMfaSetup() {
        const existingSetup = getMockSetup();

        if (existingSetup) {
            return existingSetup;
        }

        const account = getMockAccount();
        const manualKey = buildGroupedKey(16);
        const label = encodeURIComponent(account.email);
        const issuer = encodeURIComponent('Ttomodachi');
        const otpauthUrl = `otpauth://totp/${issuer}:${label}?secret=${manualKey.replace(/-/g, '')}&issuer=${issuer}`;
        const nextSetup = { otpauthUrl, manualKey };

        writeStorage(mockStorageKeys.mfaSetup, nextSetup);
        return nextSetup;
    },

    async enableMfa({ code }) {
        if (code !== MOCK_OTP_CODE) {
            throw new AuthApiError('OTP 인증번호가 올바르지 않습니다.', { status: 400 });
        }

        const nextAccount = {
            ...getMockAccount(),
            mfaEnabled: true,
        };
        const recoveryCodes = generateRecoveryCodes();

        updateMockAccount(nextAccount);
        writeStorage(mockStorageKeys.recoveryCodes, recoveryCodes);
        writeStorage(mockStorageKeys.mfaSetup, null);

        const sessionUser = getMockSession();
        if (sessionUser) {
            setMockSession({
                ...sessionUser,
                mfaEnabled: true,
            });
        }

        return { recoveryCodes };
    },

    async regenerateBackupCodes({ code }) {
        if (code !== MOCK_OTP_CODE) {
            throw new AuthApiError('OTP 인증번호가 올바르지 않습니다.', { status: 400 });
        }

        const recoveryCodes = generateRecoveryCodes();
        writeStorage(mockStorageKeys.recoveryCodes, recoveryCodes);
        return { recoveryCodes };
    },

    async disableMfa({ code }) {
        if (code !== MOCK_OTP_CODE) {
            throw new AuthApiError('OTP 인증번호가 올바르지 않습니다.', { status: 400 });
        }

        const nextAccount = {
            ...getMockAccount(),
            mfaEnabled: false,
        };

        updateMockAccount(nextAccount);
        writeStorage(mockStorageKeys.mfaSetup, null);
        writeStorage(mockStorageKeys.recoveryCodes, []);
        setMockChallenge(null);
        clearTrustedDevice();

        const sessionUser = getMockSession();
        if (sessionUser) {
            setMockSession({
                ...sessionUser,
                mfaEnabled: false,
            });
        }
    },

    async logout() {
        setMockSession(null);
        setMockChallenge(null);
    },
};

export const authApi = isAuthDevBypassEnabled ? mockAuthApi : realAuthApi;
export const mockAuthFixtures = {
    otpCode: MOCK_OTP_CODE,
};

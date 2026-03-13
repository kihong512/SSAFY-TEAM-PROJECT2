const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const TRUSTED_DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MOCK_OTP_CODE = '123456';
const MOCK_RECOVERY_CODE_COUNT = 10;
const AUTH_REQUEST_TIMEOUT_MS = Number(import.meta.env.VITE_AUTH_REQUEST_TIMEOUT_MS ?? 4000);
const CSRF_BOOTSTRAP_TIMEOUT_MS = AUTH_REQUEST_TIMEOUT_MS;
const CSRF_BOOTSTRAP_ERROR_MESSAGE =
    '보안 토큰을 준비하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.';
const CSRF_BOOTSTRAP_TIMEOUT_MESSAGE =
    '보안 토큰을 준비하는 데 시간이 너무 오래 걸리고 있습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.';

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

function getCookieValue(name) {
    if (typeof document === 'undefined') {
        return '';
    }

    const cookie = document.cookie
        .split('; ')
        .find((entry) => entry.startsWith(`${name}=`));

    return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : '';
}

function isMutatingMethod(method) {
    return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
}

function unwrapApiResponse(payload) {
    if (payload && typeof payload === 'object' && Object.prototype.hasOwnProperty.call(payload, 'success')) {
        if (!payload.success) {
            throw new AuthApiError(
                payload.error?.message || payload.error?.details || 'The request failed.',
                {
                    status: 400,
                    data: payload,
                },
            );
        }

        return payload.data;
    }

    return payload;
}

function extractErrorMessage(data) {
    if (typeof data === 'string' && data.trim()) {
        return data;
    }

    if (data && typeof data === 'object') {
        if (data.error?.message) {
            return data.error.message;
        }

        if (data.message) {
            return data.message;
        }
    }

    return 'The request failed.';
}

let csrfTokenPromise = null;

async function ensureCsrfToken({ forceRefresh = false } = {}) {
    if (!forceRefresh && getCookieValue('XSRF-TOKEN')) {
        return;
    }

    if (csrfTokenPromise) {
        return csrfTokenPromise;
    }

    csrfTokenPromise = (async () => {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), CSRF_BOOTSTRAP_TIMEOUT_MS);
        let response;

        try {
            response = await fetch(buildUrl('/api/v1/auth/csrf'), {
                method: 'GET',
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                },
                signal: controller.signal,
            });
        } catch (error) {
            if (error.name === 'AbortError') {
                throw new AuthApiError(CSRF_BOOTSTRAP_TIMEOUT_MESSAGE, { status: 408 });
            }

            throw new AuthApiError(CSRF_BOOTSTRAP_ERROR_MESSAGE, { status: 503 });
        } finally {
            window.clearTimeout(timeoutId);
        }

        if (!response.ok) {
            const rawText = await response.text();
            let parsed = null;

            if (rawText) {
                try {
                    parsed = JSON.parse(rawText);
                } catch {
                    parsed = rawText;
                }
            }

            throw new AuthApiError(extractErrorMessage(parsed) || CSRF_BOOTSTRAP_ERROR_MESSAGE, {
                status: response.status,
                data: parsed,
            });
        }

        if (!getCookieValue('XSRF-TOKEN')) {
            throw new AuthApiError(CSRF_BOOTSTRAP_ERROR_MESSAGE, { status: 403 });
        }
    })();

    try {
        await csrfTokenPromise;
    } finally {
        csrfTokenPromise = null;
    }
}

async function requestJson(path, { method = 'GET', body, headers = {}, retryOnCsrf = true } = {}) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
    let response;

    try {
        const nextHeaders = {
            Accept: 'application/json',
            ...(body ? { 'Content-Type': 'application/json' } : {}),
            ...headers,
        };

        if (isMutatingMethod(method)) {
            await ensureCsrfToken();
            const csrfToken = getCookieValue('XSRF-TOKEN');
            if (csrfToken) {
                nextHeaders['X-CSRF-TOKEN'] = csrfToken;
            }
        }

        response = await fetch(buildUrl(path), {
            method,
            credentials: 'include',
            headers: nextHeaders,
            body: body ? JSON.stringify(body) : undefined,
            signal: controller.signal,
        });
    } catch (error) {
        if (error instanceof AuthApiError) {
            throw error;
        }

        if (error.name === 'AbortError') {
            throw new AuthApiError('The auth server took too long to respond.', { status: 408 });
        }

        throw new AuthApiError('The auth server is unavailable.', { status: 503 });
    } finally {
        window.clearTimeout(timeoutId);
    }

    const rawText = await response.text();
    let parsed = null;

    if (rawText) {
        try {
            parsed = JSON.parse(rawText);
        } catch {
            parsed = rawText;
        }
    }

    if (!response.ok) {
        if (retryOnCsrf && response.status === 403 && isMutatingMethod(method)) {
            await ensureCsrfToken({ forceRefresh: true });
            return requestJson(path, { method, body, headers, retryOnCsrf: false });
        }

        throw new AuthApiError(extractErrorMessage(parsed), {
            status: response.status,
            data: parsed,
        });
    }

    return unwrapApiResponse(parsed);
}

async function refreshSession() {
    return requestJson('/api/v1/auth/refresh', {
        method: 'POST',
    });
}

async function requestJsonWithRefresh(path, options) {
    try {
        return await requestJson(path, options);
    } catch (error) {
        if (!(error instanceof AuthApiError) || error.status !== 401) {
            throw error;
        }

        await refreshSession();
        return requestJson(path, options);
    }
}

function normalizeChallengePayload(payload) {
    return payload?.challenge ?? payload ?? { challengeActive: false };
}

function normalizeStatusPayload(payload) {
    return {
        enabled: Boolean(payload?.enabled),
        enrollmentStatus: payload?.enrollmentStatus ?? 'PENDING',
        backupCodesRemaining: Number(payload?.backupCodesRemaining ?? 0),
        trustedDeviceSupported: payload?.trustedDeviceSupported !== false,
    };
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
    userId: 'dev-user-01',
    name: 'Demo User',
    email: 'demo@ttomodachi.app',
    provider: 'google',
    profileImg: '',
    mfaEnabled: false,
    mfaEnrollmentStatus: 'PENDING',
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

function normalizeBackupCode(code) {
    return code.trim().toUpperCase();
}

function buildMockUser(provider = getMockAccount().provider) {
    const account = getMockAccount();

    return {
        userId: account.userId,
        name: account.name,
        email: account.email,
        provider,
        profileImg: account.profileImg,
        mfaEnabled: account.mfaEnabled,
        mfaEnrollmentRequired: account.mfaEnrollmentStatus === 'PENDING',
    };
}

function getMockSetup() {
    return readStorage(mockStorageKeys.mfaSetup, null);
}

function createMockSetup() {
    const account = getMockAccount();
    const manualKey = buildGroupedKey(16);
    const label = encodeURIComponent(account.email);
    const issuer = encodeURIComponent('Ttomodachi');
    return {
        manualKey,
        expiresAt: new Date(Date.now() + MFA_CHALLENGE_TTL_MS).toISOString(),
        otpauthUrl: `otpauth://totp/${issuer}:${label}?secret=${manualKey.replace(/-/g, '')}&issuer=${issuer}`,
    };
}

const realAuthApi = {
    async getCurrentUser() {
        try {
            return await requestJson('/api/v1/auth/me');
        } catch (error) {
            if (!(error instanceof AuthApiError) || error.status !== 401) {
                throw error;
            }

            await refreshSession();
            return requestJson('/api/v1/auth/me');
        }
    },

    startSocialLogin(provider) {
        window.location.assign(buildUrl(`/oauth2/authorization/${provider}`));
    },

    async getMfaChallenge() {
        const payload = await requestJson('/api/v1/auth/mfa/challenge');
        return normalizeChallengePayload(payload);
    },

    async verifyMfa(input) {
        await requestJson('/api/v1/auth/mfa/verify', {
            method: 'POST',
            body: input,
        });
    },

    async getMfaStatus() {
        const payload = await requestJsonWithRefresh('/api/v1/auth/mfa/status');
        return normalizeStatusPayload(payload);
    },

    async startMfaSetup() {
        return requestJsonWithRefresh('/api/v1/auth/mfa/setup', {
            method: 'POST',
        });
    },

    async enableMfa(input) {
        return requestJsonWithRefresh('/api/v1/auth/mfa/enable', {
            method: 'POST',
            body: input,
        });
    },

    async deferMfaEnrollment() {
        await requestJsonWithRefresh('/api/v1/auth/mfa/decision', {
            method: 'POST',
            body: { decision: 'DEFER' },
        });
    },

    async regenerateBackupCodes(input) {
        return requestJsonWithRefresh('/api/v1/auth/mfa/backup-codes/regenerate', {
            method: 'POST',
            body: input,
        });
    },

    async disableMfa(input) {
        await requestJsonWithRefresh('/api/v1/auth/mfa/disable', {
            method: 'POST',
            body: input,
        });
    },

    async logout() {
        try {
            await requestJson('/api/v1/auth/logout', {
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
            throw new AuthApiError('No authenticated user exists.', { status: 401 });
        }

        return sessionUser;
    },

    async refreshSession() {
        const sessionUser = getMockSession();

        if (!sessionUser) {
            throw new AuthApiError('No refresh session is available.', { status: 401 });
        }
    },

    startSocialLogin(provider) {
        const account = getMockAccount();
        const shouldRequireMfa = account.mfaEnabled ? !isTrustedDeviceValid() : false;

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
            throw new AuthApiError('There is no active MFA challenge.', { status: 400 });
        }

        if (method === 'otp') {
            if (code !== MOCK_OTP_CODE) {
                throw new AuthApiError('The OTP code is invalid.', { status: 400 });
            }
        } else {
            const recoveryCodes = readStorage(mockStorageKeys.recoveryCodes, []);
            const normalizedCode = normalizeBackupCode(code);
            const matchingIndex = recoveryCodes.findIndex(
                (recoveryCode) => normalizeBackupCode(recoveryCode) === normalizedCode,
            );

            if (matchingIndex === -1) {
                throw new AuthApiError('The backup code is invalid.', { status: 400 });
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
            enrollmentStatus: account.mfaEnrollmentStatus,
            backupCodesRemaining: recoveryCodes.length,
            trustedDeviceSupported: true,
        };
    },

    async startMfaSetup() {
        const existingSetup = getMockSetup();

        if (existingSetup) {
            return existingSetup;
        }

        const nextSetup = createMockSetup();
        writeStorage(mockStorageKeys.mfaSetup, nextSetup);
        return nextSetup;
    },

    async enableMfa({ code }) {
        if (code !== MOCK_OTP_CODE) {
            throw new AuthApiError('The OTP code is invalid.', { status: 400 });
        }

        const nextAccount = {
            ...getMockAccount(),
            mfaEnabled: true,
            mfaEnrollmentStatus: 'ENABLED',
        };
        const recoveryCodes = generateRecoveryCodes();

        updateMockAccount(nextAccount);
        writeStorage(mockStorageKeys.recoveryCodes, recoveryCodes);
        writeStorage(mockStorageKeys.mfaSetup, null);

        const sessionUser = getMockSession();
        if (sessionUser) {
            setMockSession(buildMockUser(sessionUser.provider));
        }

        return { recoveryCodes };
    },

    async deferMfaEnrollment() {
        const nextAccount = {
            ...getMockAccount(),
            mfaEnrollmentStatus: 'DEFERRED',
        };

        updateMockAccount(nextAccount);

        const sessionUser = getMockSession();
        if (sessionUser) {
            setMockSession(buildMockUser(sessionUser.provider));
        }
    },

    async regenerateBackupCodes({ code }) {
        if (code !== MOCK_OTP_CODE) {
            throw new AuthApiError('The OTP code is invalid.', { status: 400 });
        }

        const recoveryCodes = generateRecoveryCodes();
        writeStorage(mockStorageKeys.recoveryCodes, recoveryCodes);
        return { recoveryCodes };
    },

    async disableMfa({ code }) {
        if (code !== MOCK_OTP_CODE) {
            throw new AuthApiError('The OTP code is invalid.', { status: 400 });
        }

        const nextAccount = {
            ...getMockAccount(),
            mfaEnabled: false,
            mfaEnrollmentStatus: 'DEFERRED',
        };

        updateMockAccount(nextAccount);
        writeStorage(mockStorageKeys.mfaSetup, null);
        writeStorage(mockStorageKeys.recoveryCodes, []);
        setMockChallenge(null);
        clearTrustedDevice();

        const sessionUser = getMockSession();
        if (sessionUser) {
            setMockSession(buildMockUser(sessionUser.provider));
        }
    },

    async logout() {
        setMockSession(null);
        setMockChallenge(null);
    },
};

export const authApi = isAuthDevBypassEnabled
    ? {
          ...mockAuthApi,
          refreshSession: mockAuthApi.refreshSession,
      }
    : {
          ...realAuthApi,
          refreshSession,
      };

export const mockAuthFixtures = {
    otpCode: MOCK_OTP_CODE,
};

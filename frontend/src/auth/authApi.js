import {
    ApiClientError,
    apiRequest,
    apiRequestWithRefresh,
    buildApiUrl,
    refreshSessionRequest,
} from '../lib/apiClient';

const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const TRUSTED_DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MOCK_OTP_CODE = '123456';
const MOCK_RECOVERY_CODE_COUNT = 10;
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

function toAuthError(error) {
    if (error instanceof AuthApiError) {
        return error;
    }

    if (error instanceof ApiClientError) {
        return new AuthApiError(error.message, {
            status: error.status,
            data: error.data,
        });
    }

    return error;
}

async function requestJson(path, options) {
    try {
        return await apiRequest(path, options);
    } catch (error) {
        throw toAuthError(error);
    }
}

async function refreshSession() {
    try {
        return await refreshSessionRequest();
    } catch (error) {
        throw toAuthError(error);
    }
}

async function requestJsonWithRefresh(path, options) {
    try {
        return await apiRequestWithRefresh(path, options, refreshSession);
    } catch (error) {
        throw toAuthError(error);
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
        window.location.assign(buildApiUrl(`/oauth2/authorization/${provider}`));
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

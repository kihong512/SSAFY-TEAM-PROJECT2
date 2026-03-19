const DEFAULT_REQUEST_TIMEOUT_MS = Number(import.meta.env.VITE_AUTH_REQUEST_TIMEOUT_MS ?? 4000);
const CSRF_BOOTSTRAP_ERROR_MESSAGE =
    '보안 토큰을 준비하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.';
const CSRF_BOOTSTRAP_TIMEOUT_MESSAGE =
    '보안 토큰을 준비하는 데 시간이 오래 걸리고 있습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.';

const defaultApiBaseUrl =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', '[::1]', '::1'].includes(window.location.hostname)
        ? 'http://localhost:8080'
        : '';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? defaultApiBaseUrl).replace(/\/$/, '');

export class ApiClientError extends Error {
    constructor(message, { status = 500, data = null } = {}) {
        super(message);
        this.name = 'ApiClientError';
        this.status = status;
        this.data = data;
    }
}

export function buildApiUrl(path) {
    if (/^https?:\/\//.test(path)) {
        return path;
    }

    return `${API_BASE_URL}${path}`;
}

export function getCookieValue(name) {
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
            throw new ApiClientError(
                payload.error?.message || payload.error?.details || '요청에 실패했습니다.',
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

    return '요청에 실패했습니다.';
}

function parseResponseBody(rawText) {
    if (!rawText) {
        return null;
    }

    try {
        return JSON.parse(rawText);
    } catch {
        return rawText;
    }
}

let csrfTokenPromise = null;

export async function ensureCsrfToken({ forceRefresh = false } = {}) {
    if (!forceRefresh && getCookieValue('XSRF-TOKEN')) {
        return;
    }

    if (csrfTokenPromise) {
        return csrfTokenPromise;
    }

    csrfTokenPromise = (async () => {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), DEFAULT_REQUEST_TIMEOUT_MS);
        let response;

        try {
            response = await fetch(buildApiUrl('/api/v1/auth/csrf'), {
                method: 'GET',
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                },
                signal: controller.signal,
            });
        } catch (error) {
            if (error.name === 'AbortError') {
                throw new ApiClientError(CSRF_BOOTSTRAP_TIMEOUT_MESSAGE, { status: 408 });
            }

            throw new ApiClientError(CSRF_BOOTSTRAP_ERROR_MESSAGE, { status: 503 });
        } finally {
            window.clearTimeout(timeoutId);
        }

        if (!response.ok) {
            const parsed = parseResponseBody(await response.text());
            throw new ApiClientError(extractErrorMessage(parsed) || CSRF_BOOTSTRAP_ERROR_MESSAGE, {
                status: response.status,
                data: parsed,
            });
        }

        if (!getCookieValue('XSRF-TOKEN')) {
            throw new ApiClientError(CSRF_BOOTSTRAP_ERROR_MESSAGE, { status: 403 });
        }
    })();

    try {
        await csrfTokenPromise;
    } finally {
        csrfTokenPromise = null;
    }
}

function buildRequestHeaders(body, headers) {
    const nextHeaders = {
        Accept: 'application/json',
        ...headers,
    };

    if (body && !(body instanceof FormData) && !nextHeaders['Content-Type']) {
        nextHeaders['Content-Type'] = 'application/json';
    }

    return nextHeaders;
}

function serializeBody(body) {
    if (body == null) {
        return undefined;
    }

    if (body instanceof FormData) {
        return body;
    }

    return JSON.stringify(body);
}

export async function apiRequest(
    path,
    {
        method = 'GET',
        body,
        headers = {},
        retryOnCsrf = true,
        timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    } = {},
) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
    let response;

    try {
        const nextHeaders = buildRequestHeaders(body, headers);

        if (isMutatingMethod(method)) {
            await ensureCsrfToken();
            const csrfToken = getCookieValue('XSRF-TOKEN');
            if (csrfToken) {
                nextHeaders['X-CSRF-TOKEN'] = csrfToken;
            }
        }

        response = await fetch(buildApiUrl(path), {
            method,
            credentials: 'include',
            headers: nextHeaders,
            body: serializeBody(body),
            signal: controller.signal,
        });
    } catch (error) {
        if (error instanceof ApiClientError) {
            throw error;
        }

        if (error.name === 'AbortError') {
            throw new ApiClientError('서버 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.', {
                status: 408,
            });
        }

        throw new ApiClientError('서버에 연결하지 못했습니다.', { status: 503 });
    } finally {
        window.clearTimeout(timeoutId);
    }

    const parsed = parseResponseBody(await response.text());

    if (!response.ok) {
        if (retryOnCsrf && response.status === 403 && isMutatingMethod(method)) {
            await ensureCsrfToken({ forceRefresh: true });
            return apiRequest(path, { method, body, headers, retryOnCsrf: false, timeoutMs });
        }

        throw new ApiClientError(extractErrorMessage(parsed), {
            status: response.status,
            data: parsed,
        });
    }

    return unwrapApiResponse(parsed);
}

export async function refreshSessionRequest() {
    return apiRequest('/api/v1/auth/refresh', {
        method: 'POST',
    });
}

export async function apiRequestWithRefresh(path, options = {}, refreshFn = refreshSessionRequest) {
    try {
        return await apiRequest(path, options);
    } catch (error) {
        if (!(error instanceof ApiClientError) || error.status !== 401) {
            throw error;
        }

        await refreshFn();
        return apiRequest(path, options);
    }
}

export function appendFormDataValue(formData, key, value) {
    if (value === undefined || value === null || value === '') {
        return;
    }

    if (Array.isArray(value)) {
        value.forEach((item) => appendFormDataValue(formData, key, item));
        return;
    }

    formData.append(key, value);
}

export function createFormData(entries) {
    const formData = new FormData();

    Object.entries(entries).forEach(([key, value]) => {
        appendFormDataValue(formData, key, value);
    });

    return formData;
}

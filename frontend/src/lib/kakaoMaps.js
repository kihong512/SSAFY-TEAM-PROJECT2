const KAKAO_MAP_APP_KEY =
    import.meta.env.VITE_KAKAO_MAP_APP_KEY ?? '50017facbaa0933eceb640f0a8eed0ff';

const DEFAULT_LIBRARIES = ['services'];
const SCRIPT_ID = 'kakao-maps-sdk';

let kakaoMapsPromise = null;

function buildScriptSource(libraries = DEFAULT_LIBRARIES) {
    const resolvedLibraries = Array.from(new Set([...DEFAULT_LIBRARIES, ...libraries])).join(',');

    return `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_MAP_APP_KEY}&libraries=${resolvedLibraries}&autoload=false`;
}

export function loadKakaoMapsSdk({ libraries = DEFAULT_LIBRARIES } = {}) {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Kakao Maps SDK can only load in the browser.'));
    }

    if (window.kakao?.maps) {
        return new Promise((resolve) => {
            window.kakao.maps.load(() => resolve(window.kakao));
        });
    }

    if (kakaoMapsPromise) {
        return kakaoMapsPromise;
    }

    kakaoMapsPromise = new Promise((resolve, reject) => {
        let script = document.getElementById(SCRIPT_ID);

        const handleLoad = () => {
            if (!window.kakao?.maps) {
                reject(new Error('Kakao Maps SDK loaded without a maps namespace.'));
                return;
            }

            window.kakao.maps.load(() => resolve(window.kakao));
        };

        const handleError = () => {
            reject(new Error('Failed to load Kakao Maps SDK.'));
        };

        if (!script) {
            script = document.createElement('script');
            script.id = SCRIPT_ID;
            script.type = 'text/javascript';
            script.src = buildScriptSource(libraries);
            script.async = true;
            script.defer = true;
            document.head.appendChild(script);
        }

        script.addEventListener('load', handleLoad, { once: true });
        script.addEventListener('error', handleError, { once: true });
    }).catch((error) => {
        kakaoMapsPromise = null;
        throw error;
    });

    return kakaoMapsPromise;
}

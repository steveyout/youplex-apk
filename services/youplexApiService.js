/**
 * Youplex Cloud Scraper API Client Service
 * Powered by https://api.youplex.site (movies-scrapper backend).
 * Implements pure-JS HMAC-SHA256 request signing and stream/subtitle normalization.
 */

const YOUPLEX_API_BASE = 'https://api.youplex.site';
const SCRAPER_SECRET = 'yp_sw_v6_9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c';
const USER_AGENT =
    'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Mobile Safari/537.36';

const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const SHA256_INIT = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

function rotr(value, bits) {
    return (value >>> bits) | (value << (32 - bits));
}

/**
 * Encodes a JavaScript string into UTF-8 bytes without Node Buffer dependency.
 */
export function utf8ToBytes(str) {
    const input = String(str ?? '');
    const bytes = [];
    for (let i = 0; i < input.length; i += 1) {
        let code = input.charCodeAt(i);
        if (code < 0x80) {
            bytes.push(code);
        } else if (code < 0x800) {
            bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
        } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
            const next = input.charCodeAt(i + 1);
            if (next >= 0xdc00 && next <= 0xdfff) {
                code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
                i += 1;
                bytes.push(
                    0xf0 | (code >> 18),
                    0x80 | ((code >> 12) & 0x3f),
                    0x80 | ((code >> 6) & 0x3f),
                    0x80 | (code & 0x3f)
                );
                continue;
            }
            bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
        } else {
            bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
        }
    }
    return new Uint8Array(bytes);
}

/**
 * Pure-JS FIPS 180-4 SHA-256 digest returning a 32-byte Uint8Array.
 */
export function sha256Bytes(bytes) {
    const msgLen = bytes.length;
    const bitLenHi = Math.floor((msgLen * 8) / 0x100000000);
    const bitLenLo = (msgLen * 8) >>> 0;

    // Message + 0x80 + zero padding + 8-byte big-endian length, multiple of 64 bytes
    const totalLen = Math.ceil((msgLen + 9) / 64) * 64;
    const padded = new Uint8Array(totalLen);
    padded.set(bytes, 0);
    padded[msgLen] = 0x80;

    const view = new DataView(padded.buffer);
    view.setUint32(totalLen - 8, bitLenHi, false);
    view.setUint32(totalLen - 4, bitLenLo, false);

    const H = SHA256_INIT.slice();
    const W = new Uint32Array(64);

    for (let offset = 0; offset < totalLen; offset += 64) {
        for (let t = 0; t < 16; t += 1) {
            W[t] = view.getUint32(offset + t * 4, false);
        }
        for (let t = 16; t < 64; t += 1) {
            const s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
            const s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
            W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
        }

        let a = H[0];
        let b = H[1];
        let c = H[2];
        let d = H[3];
        let e = H[4];
        let f = H[5];
        let g = H[6];
        let h = H[7];

        for (let t = 0; t < 64; t += 1) {
            const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + SHA256_K[t] + W[t]) >>> 0;
            const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;

            h = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;
        }

        H[0] = (H[0] + a) >>> 0;
        H[1] = (H[1] + b) >>> 0;
        H[2] = (H[2] + c) >>> 0;
        H[3] = (H[3] + d) >>> 0;
        H[4] = (H[4] + e) >>> 0;
        H[5] = (H[5] + f) >>> 0;
        H[6] = (H[6] + g) >>> 0;
        H[7] = (H[7] + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    for (let i = 0; i < 8; i += 1) {
        outView.setUint32(i * 4, H[i], false);
    }
    return out;
}

/**
 * Pure-JS RFC 2104 HMAC-SHA256 returning lowercase hex string.
 */
export function hmacSha256Hex(keyStr, msgStr) {
    const blockSize = 64;
    let keyBytes = utf8ToBytes(keyStr);
    if (keyBytes.length > blockSize) {
        keyBytes = sha256Bytes(keyBytes);
    }

    const paddedKey = new Uint8Array(blockSize);
    paddedKey.set(keyBytes, 0);

    const oKeyPad = new Uint8Array(blockSize);
    const iKeyPad = new Uint8Array(blockSize);
    for (let i = 0; i < blockSize; i += 1) {
        oKeyPad[i] = paddedKey[i] ^ 0x5c;
        iKeyPad[i] = paddedKey[i] ^ 0x36;
    }

    const msgBytes = utf8ToBytes(msgStr);
    const innerInput = new Uint8Array(blockSize + msgBytes.length);
    innerInput.set(iKeyPad, 0);
    innerInput.set(msgBytes, blockSize);
    const innerHash = sha256Bytes(innerInput);

    const outerInput = new Uint8Array(blockSize + innerHash.length);
    outerInput.set(oKeyPad, 0);
    outerInput.set(innerHash, blockSize);
    const digest = sha256Bytes(outerInput);

    let hex = '';
    for (let i = 0; i < digest.length; i += 1) {
        hex += digest[i].toString(16).padStart(2, '0');
    }
    return hex;
}

/**
 * Computes signed token parameters expected by securityGuard.verifyScrapeRequest / verifyProvidersRequest.
 */
export function createScrapeSignature(type, id) {
    const ts = Math.floor(Date.now() / 1000).toString();
    const sig = hmacSha256Hex(SCRAPER_SECRET, `${type}:${id}:${ts}`).slice(0, 32);
    return { ts, sig, token: `${ts}.${sig}` };
}

// Active production providers matching movies-scrapper/routes/scraper.js
export const YOUPLEX_API_PROVIDERS = [
    { id: 'auto', name: 'Auto (Fastest)', label: '⚡ Auto (Fastest Server)', key: null, isAuto: true },
    { id: 'movi47', name: 'Pulse', label: '🎬 Pulse', key: 'movi47' },
    { id: 'netmirror', name: 'Echo', label: '🪞 Echo', key: 'netmirror' },
    { id: 'vidbox', name: 'Cobalt', label: '🔷 Cobalt', key: 'vidbox' },
    { id: 'hydrahd', name: 'Trident', label: '🔱 Trident', key: 'hydrahd' },
    { id: 'moviepal', name: 'Orion', label: '🪐 Orion', key: 'moviepal' },
    { id: 'zxcstream', name: 'Volt', label: '⚡ Volt', key: 'zxcstream' },
    { id: 'cinehd', name: 'Sapphire', label: '💠 Sapphire', key: 'cinehd' },
    { id: 'oneshows', name: 'Nova', label: '💫 Nova', key: 'oneshows' },
    { id: 'arrowtv', name: 'Apex', label: '🏹 Apex', key: 'arrowtv' },
    { id: 'solarmovie', name: 'Helios', label: '☀️ Helios', key: 'solarmovie' },
    { id: 'yesmovies', name: 'Comet', label: '☄️ Comet', key: 'yesmovies' },
    { id: 'twoflix', name: 'Zenith', label: '🌌 Zenith', key: 'twoflix' },
    { id: 'zoechip', name: 'Prism', label: '💎 Prism', key: 'zoechip', mediaTypes: ['movie'] },
    { id: 'rivestream', name: 'Nebula', label: '🌊 Nebula', key: 'rivestream' },
    { id: 'vidcore', name: 'Quasar', label: '🔋 Quasar', key: 'vidcore' },
    { id: 'aether', name: 'Aether', label: '⚡ Aether', key: 'aether' },
    { id: 'vidlink', name: 'Nexus', label: '🔗 Nexus', key: 'vidlink' },
    { id: 'taroflix', name: 'Starkio', label: '⭐ Starkio', key: 'taroflix' },
    { id: 'cinemaos', name: 'Screenscape', label: '📽️ Screenscape', key: 'cinemaos' },
    { id: 'cinejoy', name: 'Aurora', label: '🎆 Aurora', key: 'cinejoy' },
    { id: 'zetmoon', name: 'Eclipse', label: '🌙 Eclipse', key: 'zetmoon', mediaTypes: ['movie'] },
    { id: 'pressplayz', name: 'Midnight', label: '▶️ Midnight', key: 'pressplayz', mediaTypes: ['movie'] },
];

async function fetchWithTimeout(url, options = {}, timeoutMs = 25000) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, {
            ...options,
            signal: controller.signal,
        });
    } finally {
        clearTimeout(timeoutId);
    }
}

/**
 * Fetches live active provider list from https://api.youplex.site/providers.
 * Falls back to YOUPLEX_API_PROVIDERS if network/API fails.
 */
export async function fetchYouplexProviders(timeoutMs = 10000) {
    try {
        const { ts, sig, token } = createScrapeSignature('providers', 'list');
        const url = `${YOUPLEX_API_BASE}/providers?_ts=${encodeURIComponent(ts)}&_sig=${encodeURIComponent(sig)}`;
        const res = await fetchWithTimeout(
            url,
            {
                headers: {
                    Accept: 'application/json',
                    'User-Agent': USER_AGENT,
                    Origin: 'https://youplex.site',
                    Referer: 'https://youplex.site/',
                    'X-Scraper-Token': token,
                },
            },
            timeoutMs
        );

        if (!res.ok) return YOUPLEX_API_PROVIDERS;
        const data = await res.json();
        const remoteList = Array.isArray(data?.providers) ? data.providers : [];
        if (remoteList.length === 0) return YOUPLEX_API_PROVIDERS;

        const mapped = remoteList
            .filter((p) => p && p.id && !p.disabled)
            .map((p) => ({
                id: p.id,
                name: p.displayName || p.providerName || p.name || p.id,
                label: p.label || p.name || p.displayName || p.id,
                key: p.id,
                mediaTypes: p.mediaTypes || ['movie', 'show'],
            }));

        return [YOUPLEX_API_PROVIDERS[0], ...mapped];
    } catch {
        return YOUPLEX_API_PROVIDERS;
    }
}

/**
 * Ensures playback headers satisfy api.youplex.site/proxy verification
 * while preserving upstream headers for direct client-playable CDN URLs.
 */
export function buildPlaybackHeaders(url, rawHeaders = {}) {
    if (!url || typeof url !== 'string') {
        return {
            'User-Agent': USER_AGENT,
            Origin: 'https://youplex.site',
            Referer: 'https://youplex.site/',
        };
    }

    const isYouplexProxy = url.includes('youplex.site') || url.includes('/proxy?');
    if (isYouplexProxy) {
        return {
            'User-Agent': USER_AGENT,
            Origin: 'https://youplex.site',
            Referer: 'https://youplex.site/',
        };
    }

    const headers = {};
    let hasUserAgent = false;
    if (rawHeaders && typeof rawHeaders === 'object') {
        Object.entries(rawHeaders).forEach(([k, v]) => {
            if (v === undefined || v === null || v === '') return;
            if (k.toLowerCase() === 'user-agent') {
                hasUserAgent = true;
            }
            headers[k] = String(v);
        });
    }
    if (!hasUserAgent) {
        headers['User-Agent'] = USER_AGENT;
    }
    return headers;
}

function normalizeSubtitleItems(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const out = [];
    rawList.forEach((item, idx) => {
        const subUrl = item?.url || item?.file;
        if (!subUrl || seen.has(subUrl)) return;
        seen.add(subUrl);
        const lang = String(item.language || item.lang || 'en').toLowerCase();
        const label = item.label || item.display || item.name || item.lang || `Subtitle ${idx + 1}`;
        const type = item.type || (subUrl.toLowerCase().includes('.srt') ? 'srt' : 'vtt');
        out.push({
            id: item.id || subUrl || `yp-sub-${idx}`,
            url: subUrl,
            language: lang,
            label,
            type,
        });
    });
    return out;
}

/**
 * Calls https://api.youplex.site/scrape with signed HMAC parameters.
 */
export async function scrapeYouplexApi({
    id,
    type = 'movie',
    title = '',
    releaseYear = null,
    season = 1,
    episode = 1,
    providerId = null,
    excludeProviders = [],
    timeoutMs = 25000,
}) {
    if (!id) return null;

    const apiType = type === 'tv' || type === 'series' || type === 'show' ? 'tv' : 'movie';
    const { ts, sig, token } = createScrapeSignature(apiType, String(id));

    const params = new URLSearchParams({
        id: String(id),
        type: apiType,
        _ts: ts,
        _sig: sig,
    });

    if (apiType === 'tv') {
        const sStr = String(season || 1);
        const eStr = String(episode || 1);
        params.set('s', sStr);
        params.set('e', eStr);
        params.set('season', sStr);
        params.set('episode', eStr);
    }

    if (title) {
        params.set('title', String(title));
    }
    if (releaseYear) {
        params.set('year', String(releaseYear));
    }

    const isSpecificProvider = Boolean(providerId && providerId !== 'auto');
    if (isSpecificProvider) {
        params.set('provider', String(providerId));
    } else if (Array.isArray(excludeProviders) && excludeProviders.length > 0) {
        params.set('exclude', excludeProviders.join(','));
    }

    try {
        const url = `${YOUPLEX_API_BASE}/scrape?${params.toString()}`;
        const res = await fetchWithTimeout(
            url,
            {
                headers: {
                    Accept: 'application/json',
                    'User-Agent': USER_AGENT,
                    Origin: 'https://youplex.site',
                    Referer: 'https://youplex.site/',
                    'X-Scraper-Token': token,
                },
            },
            timeoutMs
        );

        if (!res.ok) return null;
        const data = await res.json();
        if (!data || data.success === false) return null;

        const rawSources =
            Array.isArray(data.sources) && data.sources.length > 0
                ? data.sources
                : data.url || data.stream
                  ? [{ url: data.url || data.stream, quality: data.quality || 'auto' }]
                  : [];

        const sources = rawSources
            .filter((src) => Boolean(src?.url))
            .map((src) => {
                const isM3U8 =
                    src.isM3U8 !== undefined
                        ? Boolean(src.isM3U8)
                        : src.type === 'hls' || String(src.url).includes('.m3u8');
                const resolvedType = isM3U8 ? 'hls' : src.type || 'mp4';
                return {
                    url: src.url,
                    rawUrl: src.rawUrl || src.url,
                    proxyUrl: src.proxyUrl || null,
                    type: resolvedType,
                    isM3U8,
                    quality: src.quality || 'auto',
                    title: src.optionLabel || src.name || data.providerLabel || data.provider || 'Youplex',
                    headers: buildPlaybackHeaders(src.url, src.headers || {}),
                };
            });

        if (sources.length === 0) return null;

        const subtitles = normalizeSubtitleItems(data.subtitles || data.captions || []);
        const resolvedProvider = data.provider || providerId || 'auto';
        const resolvedLabel =
            data.providerLabel || data.label || data.providerName || 'Auto Server';

        return {
            success: true,
            isPrimary: true,
            isFallback: false,
            provider: resolvedProvider,
            providerLabel: resolvedLabel,
            sources,
            subtitles,
        };
    } catch {
        return null;
    }
}

/**
 * Primary resolver entry point powered by https://api.youplex.site.
 * Attempts the requested provider first (if specified & untried), then falls back
 * to api.youplex.site auto-failover excluding already-tried servers.
 */
export async function resolveYouplexPrimary({
    id,
    type = 'movie',
    title = '',
    releaseYear = null,
    season = 1,
    episode = 1,
    preferredProvider = 'auto',
    triedProviders = [],
    onProgress = null,
}) {
    const triedApiIds = Array.isArray(triedProviders)
        ? triedProviders.filter((p) => p && p !== 'auto' && !p.startsWith('yp-'))
        : [];

    const excludeList = [...triedApiIds];
    const shouldTrySpecific =
        Boolean(preferredProvider) &&
        preferredProvider !== 'auto' &&
        !preferredProvider.startsWith('yp-') &&
        !triedApiIds.includes(preferredProvider);

    if (shouldTrySpecific) {
        const provMeta = YOUPLEX_API_PROVIDERS.find((p) => p.id === preferredProvider);
        const label = provMeta?.label || preferredProvider;
        onProgress?.({
            type: 'api_attempt',
            provider: preferredProvider,
            label,
            message: `Connecting to ${label}...`,
        });

        const specificResult = await scrapeYouplexApi({
            id,
            type,
            title,
            releaseYear,
            season,
            episode,
            providerId: preferredProvider,
        });

        if (specificResult && specificResult.success && specificResult.sources?.length > 0) {
            return specificResult;
        }

        if (!excludeList.includes(preferredProvider)) {
            excludeList.push(preferredProvider);
        }
    }

    onProgress?.({
        type: 'api_auto',
        message: 'Resolving sources...',
    });

    const autoResult = await scrapeYouplexApi({
        id,
        type,
        title,
        releaseYear,
        season,
        episode,
        providerId: null,
        excludeProviders: excludeList,
    });

    if (autoResult && autoResult.success && autoResult.sources?.length > 0) {
        return autoResult;
    }

    return null;
}

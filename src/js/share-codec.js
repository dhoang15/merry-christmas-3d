// ==========================================
// URL HASH SHARE CODEC (Zero-Backend Personalization)
// Compresses custom messages, passcode, music & photos into #d=...
// Uses CompressionStream('deflate-raw') with automatic UTF-8 base64url fallback.
// ==========================================

function bytesToBase64Url(bytes) {
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(str) {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

async function compressRaw(bytes) {
    if (typeof CompressionStream === "undefined") return null;
    try {
        const cs = new CompressionStream("deflate-raw");
        const writer = cs.writable.getWriter();
        writer.write(bytes);
        writer.close();
        const reader = cs.readable.getReader();
        const chunks = [];
        let total = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            total += value.length;
        }
        const out = new Uint8Array(total);
        let offset = 0;
        for (const chunk of chunks) {
            out.set(chunk, offset);
            offset += chunk.length;
        }
        return out;
    } catch {
        return null;
    }
}

async function decompressRaw(bytes) {
    if (typeof DecompressionStream === "undefined") return null;
    try {
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        writer.write(bytes);
        writer.close();
        const reader = ds.readable.getReader();
        const chunks = [];
        let total = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            total += value.length;
        }
        const out = new Uint8Array(total);
        let offset = 0;
        for (const chunk of chunks) {
            out.set(chunk, offset);
            offset += chunk.length;
        }
        return out;
    } catch {
        return null;
    }
}

export async function encodeSharePayload(payload) {
    const json = JSON.stringify(payload);
    const rawBytes = new TextEncoder().encode(json);
    const compressed = await compressRaw(rawBytes);
    if (compressed && compressed.length < rawBytes.length) {
        return "z_" + bytesToBase64Url(compressed);
    }
    return "r_" + bytesToBase64Url(rawBytes);
}

export async function decodeSharePayload(encoded) {
    if (!encoded || typeof encoded !== "string") return null;
    try {
        let rawBytes;
        if (encoded.startsWith("z_")) {
            const comp = base64UrlToBytes(encoded.slice(2));
            rawBytes = await decompressRaw(comp);
            if (!rawBytes) return null;
        } else if (encoded.startsWith("r_")) {
            rawBytes = base64UrlToBytes(encoded.slice(2));
        } else {
            rawBytes = base64UrlToBytes(encoded);
        }
        const json = new TextDecoder().decode(rawBytes);
        const parsed = JSON.parse(json);
        return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
        return null;
    }
}

export async function readSharePayloadFromUrl() {
    let encoded = "";
    const hash = window.location.hash || "";
    const hashMatch = hash.match(/(?:^#|&)d=([^&]+)/);
    if (hashMatch) {
        encoded = decodeURIComponent(hashMatch[1]);
    } else {
        const params = new URLSearchParams(window.location.search);
        encoded = params.get("d") || "";
    }
    if (!encoded) return null;
    return decodeSharePayload(encoded);
}

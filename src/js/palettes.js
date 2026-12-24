// ==========================================
// 3 CONTINUOUSLY CYCLING COLOR PALETTES
// Emerald Royal → Silver Rose → Aurora Gold
// ==========================================

export const PALETTE_ORDER = ["royal", "rose", "aurora"];

export const PALETTES = {
    royal: {
        accentHex: "#ffd86b",
        foliageInner: [0x065f46, 0x047857, 0x0d5c3e],
        foliageTip: [0x22c55e, 0x4ade80, 0x86efac],
        trunk: [0x78350f, 0x92400e, 0x5c2d16],
        snowCore: 0xf8fafc,
        snowEdge: 0x7dd3fc,
        star: [0xfde047, 0xfbbf24, 0xfffbeb],
        ribbon: [0xef4444, 0xdc2626, 0xfca5a5],
        gifts: [
            { box: 0x9333ea, bow: 0xfde047 },
            { box: 0x2563eb, bow: 0xf8fafc },
            { box: 0x16a34a, bow: 0xef4444 },
            { box: 0xdc2626, bow: 0xfbbf24 },
            { box: 0xea580c, bow: 0xfef08a },
            { box: 0x0d9488, bow: 0xfda4af }
        ],
        baubles: [0xf43f5e, 0xfbbf24, 0x38bdf8, 0xa855f7, 0xfb923c, 0xfef08a],
        burstColors: [0xffffff, 0xfde047, 0x4ade80, 0x7dd3fc, 0xfca5a5],
        heartCore: 0xf43f5e,
        heartEdge: 0xfde68a,
        haloA: 0xfde047,
        haloB: 0x86efac,
        textPrimary: 0xfef9c3,
        textAccent: 0x4ade80,
        fwColors: [0xfde68a, 0xffffff, 0x86efac]
    },
    rose: {
        accentHex: "#ff8ec7",
        foliageInner: [0xd4d4d8, 0xe4e4e7, 0xf4f4f5],
        foliageTip: [0xffffff, 0xfce7f3, 0xfbcfe8],
        trunk: [0x9ca3af, 0xd6d3d1, 0xa8a29e],
        snowCore: 0xffffff,
        snowEdge: 0xfbcfe8,
        star: [0xff8ec7, 0xffffff, 0xfbcfe8],
        ribbon: [0xff8ec7, 0xf472b6, 0xffffff],
        gifts: [
            { box: 0xf472b6, bow: 0xffffff },
            { box: 0xe2e8f0, bow: 0xff8ec7 },
            { box: 0xc084fc, bow: 0xfdf2f8 },
            { box: 0xfb7185, bow: 0xfef9c3 },
            { box: 0xf9a8d4, bow: 0xffffff },
            { box: 0xf1f5f9, bow: 0xf43f5e }
        ],
        baubles: [0xff8ec7, 0xffffff, 0xf472b6, 0xe9d5ff, 0xfda4af, 0xfde68a],
        burstColors: [0xffffff, 0xff8ec7, 0xfbcfe8, 0xe9d5ff, 0xfde68a],
        heartCore: 0xff6fb5,
        heartEdge: 0xffffff,
        haloA: 0xffffff,
        haloB: 0xff8ec7,
        textPrimary: 0xffffff,
        textAccent: 0xff8ec7,
        fwColors: [0xffffff, 0xffc6e3, 0xfce7f3]
    },
    aurora: {
        accentHex: "#67e8f9",
        foliageInner: [0x0f766e, 0x115e59, 0x1e3a8a],
        foliageTip: [0x2dd4bf, 0x67e8f9, 0xc4b5fd],
        trunk: [0x7c5338, 0x6b4226, 0x92623a],
        snowCore: 0xf0f9ff,
        snowEdge: 0x67e8f9,
        star: [0xfde68a, 0xfbbf24, 0xffffff],
        ribbon: [0x67e8f9, 0xc084fc, 0xfde68a],
        gifts: [
            { box: 0x0284c7, bow: 0xfde68a },
            { box: 0x7c3aed, bow: 0x67e8f9 },
            { box: 0x0d9488, bow: 0xfef08a },
            { box: 0x312e81, bow: 0xfbbf24 },
            { box: 0xa21caf, bow: 0xe0f2fe },
            { box: 0x155e75, bow: 0xf9a8d4 }
        ],
        baubles: [0xfde68a, 0x67e8f9, 0xc084fc, 0x5eead4, 0xf9a8d4, 0xffffff],
        burstColors: [0xffffff, 0x67e8f9, 0xfde68a, 0xc084fc, 0x5eead4],
        heartCore: 0x67e8f9,
        heartEdge: 0xfde68a,
        haloA: 0xfde68a,
        haloB: 0xc084fc,
        textPrimary: 0xe0f2fe,
        textAccent: 0xfde68a,
        fwColors: [0x67e8f9, 0xfde68a, 0xc084fc]
    }
};

export function hexToRGB(hex) {
    const num = typeof hex === "string" ? parseInt(hex.replace("#", ""), 16) : hex;
    return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export function lerpRGB(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
}

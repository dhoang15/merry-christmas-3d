import { PALETTE_ORDER, PALETTES, hexToRGB, lerpRGB } from "./palettes.js";

// ==========================================
// 18,000-PARTICLE 3D SHAPE BUILDERS
// Tree (6-wave) · Starburst · Vietnamese 3D Text · Halo Heart
// ==========================================

export const MAIN_COUNT = 18000;

const ROLE_FOLIAGE = 0;
const ROLE_TRUNK = 1;
const ROLE_SNOW_BASE = 2;
const ROLE_STAR = 3;
const ROLE_RIBBON = 4;
const ROLE_GIFT_BOX = 5;
const ROLE_GIFT_RIBBON = 6;
const ROLE_BAUBLE = 7;

const R_FOLIAGE_END = 7600;
const R_TRUNK_END = 8200;
const R_SNOW_START = 8200;
const R_SNOW_END = 11300;
const R_STAR_END = 12200;
const R_RIBBON_END = 13800;
const R_GIFT_END = 16500;
const R_BAUBLE_END = 18000;

function setVec3(arr, i3, x, y, z) {
    arr[i3] = x; arr[i3 + 1] = y; arr[i3 + 2] = z;
}

function setNorm3(arr, i3, x, y, z) {
    const len = Math.hypot(x, y, z) || 1;
    arr[i3] = x / len; arr[i3 + 1] = y / len; arr[i3 + 2] = z / len;
}

function wrapTextLines(ctx, rawText, maxWidth) {
    const manualLines = String(rawText || "Merry Christmas").split("\n");
    const wrapped = [];
    manualLines.forEach((raw) => {
        const words = raw.trim().split(/\s+/).filter(Boolean);
        if (!words.length) return;
        let line = words[0];
        for (let i = 1; i < words.length; i++) {
            const candidate = `${line} ${words[i]}`;
            if (ctx.measureText(candidate).width <= maxWidth) line = candidate;
            else { wrapped.push(line); line = words[i]; }
        }
        wrapped.push(line);
    });
    return wrapped.length ? wrapped : ["Merry Christmas"];
}

export function createAllShapes() {
    const mainDelay = new Float32Array(MAIN_COUNT);
    const mainPhase = new Float32Array(MAIN_COUNT);

    const particleRoles = new Uint8Array(MAIN_COUNT);
    const particleMeta = new Uint8Array(MAIN_COUNT);
    const particleFrac = new Float32Array(MAIN_COUNT);
    const burstMeta = new Uint8Array(MAIN_COUNT);
    const heartRole = new Uint8Array(MAIN_COUNT);
    const heartFrac = new Float32Array(MAIN_COUNT);

    const shapes = {
        tree: { pos: new Float32Array(MAIN_COUNT * 3), norm: new Float32Array(MAIN_COUNT * 3), size: new Float32Array(MAIN_COUNT), spec: new Float32Array(MAIN_COUNT), colors: {} },
        starburst: { pos: new Float32Array(MAIN_COUNT * 3), norm: new Float32Array(MAIN_COUNT * 3), size: new Float32Array(MAIN_COUNT), spec: new Float32Array(MAIN_COUNT), colors: {} },
        text: { pos: new Float32Array(MAIN_COUNT * 3), norm: new Float32Array(MAIN_COUNT * 3), size: new Float32Array(MAIN_COUNT), spec: new Float32Array(MAIN_COUNT), colors: {} },
        heart: { pos: new Float32Array(MAIN_COUNT * 3), norm: new Float32Array(MAIN_COUNT * 3), size: new Float32Array(MAIN_COUNT), spec: new Float32Array(MAIN_COUNT), colors: {} }
    };

    // 1. 3D Pine Tree Diorama (6-wave staggered assembly)
    {
        const S = shapes.tree;
        let idx = 0;
        const tiers = 8;

        for (let i = 0; i < R_FOLIAGE_END; i++, idx++) {
            const i3 = idx * 3;
            const h = Math.pow(Math.random(), 0.78);
            const tierPos = (h * tiers) % 1;
            const baseConeR = (1 - h) * 4.55 + 0.14;
            const tierFlare = 0.74 + 0.28 * Math.pow(1 - tierPos, 0.85);
            const angle = Math.random() * Math.PI * 2;
            const boughWave = 1.0 + 0.08 * Math.sin(angle * 7 + h * 18);
            const radialFill = 0.28 + Math.pow(Math.random(), 0.45) * 0.72;
            const r = baseConeR * tierFlare * boughWave * radialFill;
            const droop = Math.pow(radialFill, 1.8) * (1 - h) * 0.34;
            const y = -3.85 + h * 8.95 - droop + (Math.random() - 0.5) * 0.1;
            setVec3(S.pos, i3, Math.cos(angle) * r, y, Math.sin(angle) * r);
            setNorm3(S.norm, i3, Math.cos(angle) * 0.86, 0.45, Math.sin(angle) * 0.86);
            S.size[idx] = radialFill > 0.78 ? 0.16 + Math.random() * 0.05 : 0.13 + Math.random() * 0.05;
            S.spec[idx] = radialFill > 0.82 ? 0.48 : 0.2;
            mainDelay[idx] = 0.15 + (1 - h) * 1.9 + Math.random() * 0.18;
            mainPhase[idx] = Math.random() * Math.PI * 2;
            particleRoles[idx] = ROLE_FOLIAGE;
            particleFrac[idx] = radialFill;
            particleMeta[idx] = Math.floor(Math.random() * 3);
        }

        for (let i = R_FOLIAGE_END; i < R_TRUNK_END; i++, idx++) {
            const i3 = idx * 3;
            const a = Math.random() * Math.PI * 2;
            const y = -5.05 + Math.random() * 1.35;
            const r = 0.44 + Math.random() * 0.18;
            setVec3(S.pos, i3, Math.cos(a) * r, y, Math.sin(a) * r);
            setNorm3(S.norm, i3, Math.cos(a), 0.1, Math.sin(a));
            S.size[idx] = 0.15; S.spec[idx] = 0.1;
            mainDelay[idx] = 1.95 + Math.random() * 0.42;
            mainPhase[idx] = Math.random() * Math.PI * 2;
            particleRoles[idx] = ROLE_TRUNK;
            particleFrac[idx] = Math.random();
            particleMeta[idx] = i % 3;
        }

        for (let i = R_SNOW_START; i < R_SNOW_END; i++, idx++) {
            const i3 = idx * 3;
            const normR = Math.random() < 0.25 ? 0.84 + Math.random() * 0.16 : Math.pow(Math.random(), 0.56);
            const r = 0.45 + normR * 7.05;
            const a = Math.random() * Math.PI * 2;
            const x = Math.cos(a) * r * 1.05, z = Math.sin(a) * r * 0.96;
            const y = -5.08 + Math.cos(normR * Math.PI * 0.5) * 0.28 + (Math.random() - 0.5) * 0.05;
            setVec3(S.pos, i3, x, y, z);
            setNorm3(S.norm, i3, x * 0.04, 1.0, z * 0.04);
            S.size[idx] = normR > 0.88 ? 0.14 + Math.random() * 0.04 : 0.12 + Math.random() * 0.04;
            S.spec[idx] = normR > 0.72 ? 0.55 : 0.32;
            mainDelay[idx] = 2.1 + normR * 0.85;
            mainPhase[idx] = Math.random() * Math.PI * 2;
            particleRoles[idx] = ROLE_SNOW_BASE;
            particleFrac[idx] = normR;
            particleMeta[idx] = 0;
        }

        const starOuter = 0.92, starInner = 0.4, starY = 5.65;
        for (let i = R_SNOW_END; i < R_STAR_END; i++, idx++) {
            const i3 = idx * 3;
            const edge = i % 10;
            const a0 = -Math.PI / 2 + (edge * Math.PI) / 5;
            const a1 = -Math.PI / 2 + ((edge + 1) * Math.PI) / 5;
            const r0 = edge % 2 === 0 ? starOuter : starInner;
            const r1 = edge % 2 === 0 ? starInner : starOuter;
            const t = Math.random(), fill = Math.pow(Math.random(), 0.42);
            const px = (Math.cos(a0) * r0 * (1 - t) + Math.cos(a1) * r1 * t) * fill;
            const py = -(Math.sin(a0) * r0 * (1 - t) + Math.sin(a1) * r1 * t) * fill;
            const pz = (Math.random() < 0.5 ? 1 : -1) * (1 - fill) * 0.32 + (Math.random() - 0.5) * 0.08;
            setVec3(S.pos, i3, px, starY + py, pz);
            setNorm3(S.norm, i3, px * 0.45, py * 0.45, pz >= 0 ? 0.85 : -0.85);
            S.size[idx] = 0.17 + Math.random() * 0.06; S.spec[idx] = 0.98;
            mainDelay[idx] = 2.4 + Math.random() * 0.42;
            mainPhase[idx] = Math.random() * Math.PI * 2;
            particleRoles[idx] = ROLE_STAR;
            particleFrac[idx] = fill;
            particleMeta[idx] = i % 3;
        }

        for (let i = R_STAR_END; i < R_RIBBON_END; i++, idx++) {
            const i3 = idx * 3;
            const u = (i - R_STAR_END) / (R_RIBBON_END - R_STAR_END);
            const h = u * 0.95 + 0.02;
            const angle = h * Math.PI * 2 * 5.5;
            const baseR = (1 - h) * 4.55 + 0.28;
            setVec3(S.pos, i3, Math.cos(angle) * (baseR + 0.08), -3.85 + h * 8.85 + (Math.random() - 0.5) * 0.32, Math.sin(angle) * (baseR + 0.08));
            setNorm3(S.norm, i3, Math.cos(angle), 0.32, Math.sin(angle));
            S.size[idx] = 0.2 + Math.random() * 0.05; S.spec[idx] = 0.92;
            mainDelay[idx] = 2.9 + h * 1.0;
            mainPhase[idx] = Math.random() * Math.PI * 2;
            particleRoles[idx] = ROLE_RIBBON;
            particleFrac[idx] = h;
            particleMeta[idx] = i % 3;
        }

        const giftSpecs = [
            { x: -2.45, z: 2.25, w: 1.48, h: 1.25, d: 1.38, rot: 0.32 },
            { x: 2.25, z: 2.15, w: 1.28, h: 1.52, d: 1.28, rot: -0.42 },
            { x: 1.12, z: 3.35, w: 1.28, h: 0.98, d: 1.12, rot: 0.18 },
            { x: -3.25, z: -0.55, w: 1.42, h: 1.22, d: 1.42, rot: 0.65 },
            { x: 2.95, z: -1.15, w: 1.52, h: 1.18, d: 1.28, rot: -0.25 },
            { x: -0.65, z: -2.85, w: 1.35, h: 1.42, d: 1.35, rot: 0.48 }
        ];
        const totalGiftPts = R_GIFT_END - R_RIBBON_END;
        const ptsPerGift = Math.floor(totalGiftPts / giftSpecs.length);

        for (let i = 0; i < totalGiftPts; i++, idx++) {
            const i3 = idx * 3;
            const boxIdx = Math.min(giftSpecs.length - 1, Math.floor(i / ptsPerGift));
            const localIdx = i - boxIdx * ptsPerGift;
            const g = giftSpecs[boxIdx];
            const hw = g.w / 2, hh = g.h / 2, hd = g.d / 2;
            const cosR = Math.cos(g.rot), sinR = Math.sin(g.rot);
            let lx = 0, ly = 0, lz = 0, nx = 0, ny = 1, nz = 0, isRibbon = false;

            if (localIdx > ptsPerGift * 0.84) {
                const bt = Math.random() * Math.PI * 2;
                const loopAng = (localIdx % 4) * (Math.PI / 2) + 0.3;
                const rad = 0.24 + Math.abs(Math.sin(bt)) * 0.22;
                const bx = Math.cos(bt) * 0.18;
                lx = Math.cos(loopAng) * rad + bx * Math.sin(loopAng);
                lz = Math.sin(loopAng) * rad - bx * Math.cos(loopAng);
                ly = hh + 0.06 + Math.abs(Math.sin(bt)) * 0.36;
                nx = lx; ny = 0.7; nz = lz; isRibbon = true;
            } else {
                const face = localIdx % 6;
                const u = (Math.random() - 0.5) * 2, v = (Math.random() - 0.5) * 2;
                if (face === 0) { lx = u * hw; ly = v * hh; lz = hd; nx = 0; ny = 0; nz = 1; }
                else if (face === 1) { lx = u * hw; ly = v * hh; lz = -hd; nx = 0; ny = 0; nz = -1; }
                else if (face === 2) { lx = hw; ly = v * hh; lz = u * hd; nx = 1; ny = 0; nz = 0; }
                else if (face === 3) { lx = -hw; ly = v * hh; lz = u * hd; nx = -1; ny = 0; nz = 0; }
                else if (face === 4) { lx = u * hw; ly = hh; lz = v * hd; nx = 0; ny = 1; nz = 0; }
                else { lx = u * hw; ly = -hh; lz = v * hd; nx = 0; ny = -1; nz = 0; }
                const sw = 0.14;
                if ((face < 2 && Math.abs(lx) < sw) || ((face === 2 || face === 3) && Math.abs(lz) < sw) || (face === 4 && (Math.abs(lx) < sw || Math.abs(lz) < sw))) {
                    isRibbon = true; lx += nx * 0.025; ly += ny * 0.025; lz += nz * 0.025;
                }
            }
            setVec3(S.pos, i3, g.x + lx * cosR - lz * sinR, -4.92 + hh + ly, g.z + lx * sinR + lz * cosR);
            setNorm3(S.norm, i3, nx * cosR - nz * sinR, ny, nx * sinR + nz * cosR);
            S.size[idx] = isRibbon ? 0.19 : 0.17; S.spec[idx] = isRibbon ? 0.94 : 0.52;
            mainDelay[idx] = 3.45 + boxIdx * 0.24 + Math.random() * 0.12;
            mainPhase[idx] = Math.random() * Math.PI * 2;
            particleRoles[idx] = isRibbon ? ROLE_GIFT_RIBBON : ROLE_GIFT_BOX;
            particleMeta[idx] = boxIdx;
            particleFrac[idx] = Math.random();
        }

        const baubleCount = 32;
        const totalBaublePts = R_BAUBLE_END - R_GIFT_END;
        const ptsPerBauble = Math.floor(totalBaublePts / baubleCount);
        const baubles = [];
        for (let b = 0; b < baubleCount; b++) {
            const h = 0.09 + (b / baubleCount) * 0.78;
            const r = (1 - h) * 4.55 + 0.16;
            const a = b * 2.3999632;
            baubles.push({ cx: Math.cos(a) * r, cy: -3.8 + h * 8.65, cz: Math.sin(a) * r, rad: 0.26 + (b % 3) * 0.05 });
        }
        for (let i = 0; i < totalBaublePts; i++, idx++) {
            const i3 = idx * 3;
            const bIdx = Math.min(baubleCount - 1, Math.floor(i / ptsPerBauble));
            const b = baubles[bIdx];
            const theta = Math.random() * Math.PI * 2, phi = Math.acos(2 * Math.random() - 1);
            const sx = Math.sin(phi) * Math.cos(theta), sy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(theta);
            setVec3(S.pos, i3, b.cx + sx * b.rad, b.cy + sy * b.rad, b.cz + sz * b.rad);
            setNorm3(S.norm, i3, sx, sy, sz);
            S.size[idx] = 0.18 + Math.random() * 0.04; S.spec[idx] = 0.96;
            mainDelay[idx] = 4.15 + (bIdx / baubleCount) * 1.3 + Math.random() * 0.08;
            mainPhase[idx] = Math.random() * Math.PI * 2;
            particleRoles[idx] = ROLE_BAUBLE;
            particleMeta[idx] = bIdx;
            particleFrac[idx] = Math.random();
        }
    }

    // 2. Countless Sparkling Stars Universe
    {
        const S = shapes.starburst;
        for (let i = 0; i < MAIN_COUNT; i++) {
            const i3 = i * 3;
            if (Math.random() < 0.34) {
                const r = 1.6 + Math.pow(Math.random(), 0.62) * 17.5;
                const a = (i % 5) * ((Math.PI * 2) / 5) + r * 0.28 + (Math.random() - 0.5) * 0.95;
                setVec3(S.pos, i3, Math.cos(a) * r, (Math.random() - 0.5) * (5.8 + r * 0.22), Math.sin(a) * r);
            } else {
                const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
                const r = 3.2 + Math.pow(Math.random(), 0.48) * 18.5;
                setVec3(S.pos, i3, r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.72 + 0.4, r * Math.sin(ph) * Math.sin(th));
            }
            setNorm3(S.norm, i3, 0, 0.2, 1);
            const brightStar = Math.random() < 0.09;
            S.size[i] = brightStar ? 0.24 + Math.random() * 0.12 : 0.11 + Math.random() * 0.08;
            S.spec[i] = brightStar ? 1.0 : 0.78;
            burstMeta[i] = Math.floor(Math.random() * 5);
        }
    }

    // 3. Intact 3D Heart + Tilted Saturn Halo Ring + Snow Base
    {
        const S = shapes.heart;
        const tilt = 0.42, cosT = Math.cos(tilt), sinT = Math.sin(tilt);
        for (let i = 0; i < MAIN_COUNT; i++) {
            const i3 = i * 3;
            if (i < 11200) {
                const t = Math.random() * Math.PI * 2, shell = Math.pow(Math.random(), 0.3);
                const hx = 16 * Math.pow(Math.sin(t), 3);
                const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
                const depth = (Math.random() - 0.5) * 2 * (1 - shell * 0.4) * 3.9;
                const hs = 0.265 * shell;
                const wx = hx * hs, wy = 0.85 + hy * hs, wz = depth * (0.45 + 0.55 * Math.abs(Math.sin(t)));
                setVec3(S.pos, i3, wx, wy, wz);
                setNorm3(S.norm, i3, wx, wy - 0.85, wz * 1.4);
                S.size[i] = shell > 0.86 ? 0.17 : 0.14; S.spec[i] = shell > 0.82 ? 0.95 : 0.55;
                heartRole[i] = 0; heartFrac[i] = shell;
            } else if (i < 15300) {
                const a = Math.random() * Math.PI * 2, r = 5.45 + Math.pow(Math.random(), 0.8) * 2.15;
                const rx = Math.cos(a) * r, rz = Math.sin(a) * r, ry = (Math.random() - 0.5) * 0.26;
                setVec3(S.pos, i3, rx, 0.65 + ry * cosT - rz * sinT, ry * sinT + rz * cosT);
                setNorm3(S.norm, i3, rx * 0.12, 0.9, rz * 0.12);
                S.size[i] = 0.13 + Math.random() * 0.06; S.spec[i] = 0.96;
                heartRole[i] = 1; heartFrac[i] = (r - 5.45) / 2.15;
            } else {
                const normR = Math.pow(Math.random(), 0.58), r = 0.4 + normR * 6.8, a = Math.random() * Math.PI * 2;
                setVec3(S.pos, i3, Math.cos(a) * r, -4.9 + Math.cos(normR * Math.PI * 0.5) * 0.22, Math.sin(a) * r * 0.94);
                setNorm3(S.norm, i3, 0, 1, 0);
                S.size[i] = 0.13; S.spec[i] = 0.42;
                heartRole[i] = 2; heartFrac[i] = normR;
            }
        }
    }

    // Precompute colors for all 3 palettes
    PALETTE_ORDER.forEach((key) => {
        const pal = PALETTES[key];
        const snowCore = hexToRGB(pal.snowCore), snowEdge = hexToRGB(pal.snowEdge);
        const hCore = hexToRGB(pal.heartCore), hEdge = hexToRGB(pal.heartEdge);
        const haloA = hexToRGB(pal.haloA), haloB = hexToRGB(pal.haloB);
        const burstArr = pal.burstColors.map(hexToRGB);

        const tC = new Float32Array(MAIN_COUNT * 3);
        const bC = new Float32Array(MAIN_COUNT * 3);
        const hC = new Float32Array(MAIN_COUNT * 3);

        for (let i = 0; i < MAIN_COUNT; i++) {
            const i3 = i * 3;
            const role = particleRoles[i], meta = particleMeta[i], frac = particleFrac[i];
            let rgb;
            if (role === ROLE_FOLIAGE) rgb = lerpRGB(hexToRGB(pal.foliageInner[meta % pal.foliageInner.length]), hexToRGB(pal.foliageTip[meta % pal.foliageTip.length]), Math.max(0, Math.min(1, (frac - 0.25) / 0.72)));
            else if (role === ROLE_TRUNK) rgb = hexToRGB(pal.trunk[meta % pal.trunk.length]);
            else if (role === ROLE_SNOW_BASE) rgb = lerpRGB(snowCore, snowEdge, Math.pow(frac, 1.35));
            else if (role === ROLE_STAR) rgb = hexToRGB(pal.star[meta % pal.star.length]);
            else if (role === ROLE_RIBBON) rgb = hexToRGB(pal.ribbon[meta % pal.ribbon.length]);
            else if (role === ROLE_GIFT_BOX) rgb = hexToRGB(pal.gifts[meta % pal.gifts.length].box);
            else if (role === ROLE_GIFT_RIBBON) rgb = hexToRGB(pal.gifts[meta % pal.gifts.length].bow);
            else rgb = hexToRGB(pal.baubles[meta % pal.baubles.length]);
            setVec3(tC, i3, rgb[0], rgb[1], rgb[2]);

            const br = burstArr[burstMeta[i] % burstArr.length];
            setVec3(bC, i3, br[0], br[1], br[2]);

            const hr = heartRole[i], hf = heartFrac[i];
            const hc = hr === 0
                ? lerpRGB(hCore, hEdge, hf > 0.78 ? 0.85 : hf * 0.35)
                : hr === 1
                    ? lerpRGB(haloA, haloB, Math.abs(Math.sin(i * 0.05 + hf * 3)))
                    : lerpRGB(snowCore, snowEdge, Math.pow(hf, 1.35));
            setVec3(hC, i3, hc[0], hc[1], hc[2]);
        }

        shapes.tree.colors[key] = tC;
        shapes.starburst.colors[key] = bC;
        shapes.heart.colors[key] = hC;
    });

    return { shapes, mainDelay, mainPhase };
}

export function rebuildTextShape(shapes, textStr) {
    const isPortrait = window.innerWidth < window.innerHeight;
    const c = document.createElement("canvas");
    c.width = isPortrait ? 760 : 1120;
    c.height = isPortrait ? 480 : 400;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let fontSize = isPortrait ? 66 : 86;
    ctx.font = `700 ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    const maxLineW = c.width - 68;
    let lines = isPortrait ? wrapTextLines(ctx, textStr, maxLineW) : String(textStr || "Merry Christmas").split("\n");
    if (isPortrait && lines.length > 4) {
        fontSize = 54;
        ctx.font = `700 ${fontSize}px 'Segoe UI', Arial, sans-serif`;
        lines = wrapTextLines(ctx, textStr, maxLineW);
    }

    const lineHeight = fontSize * 1.28;
    const startY = c.height / 2 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => ctx.fillText(line.trim(), c.width / 2, startY + idx * lineHeight, maxLineW));

    const imgData = ctx.getImageData(0, 0, c.width, c.height).data;
    const pts = [];
    const step = 3;
    const worldScale = isPortrait ? 0.0138 : 0.022;
    for (let y = 0; y < c.height; y += step) {
        for (let x = 0; x < c.width; x += step) {
            if (imgData[(y * c.width + x) * 4 + 3] > 125) {
                pts.push({ x: (x - c.width / 2) * worldScale, y: (c.height / 2 - y) * worldScale + 0.5 });
            }
        }
    }

    const S = shapes.text;
    const textCount = Math.floor(MAIN_COUNT * 0.88);
    const flags = new Uint8Array(MAIN_COUNT);

    for (let i = 0; i < MAIN_COUNT; i++) {
        const i3 = i * 3;
        if (i < textCount && pts.length > 0) {
            const p = pts[i % pts.length];
            setVec3(S.pos, i3, p.x + (Math.random() - 0.5) * 0.04, p.y + (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.3);
            setNorm3(S.norm, i3, 0, 0.25, 1);
            S.size[i] = 0.145; S.spec[i] = 0.48;
            flags[i] = Math.random() < 0.24 ? 1 : 0;
        } else {
            setVec3(S.pos, i3, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14 - 3);
            setNorm3(S.norm, i3, 0, 0, 1);
            S.size[i] = 0.125; S.spec[i] = 0.82;
            flags[i] = 1;
        }
    }

    PALETTE_ORDER.forEach((key) => {
        const pal = PALETTES[key];
        const cPri = hexToRGB(pal.textPrimary), cAcc = hexToRGB(pal.textAccent);
        const buf = new Float32Array(MAIN_COUNT * 3);
        for (let i = 0; i < MAIN_COUNT; i++) {
            const rgb = flags[i] ? cAcc : cPri;
            setVec3(buf, i * 3, rgb[0], rgb[1], rgb[2]);
        }
        S.colors[key] = buf;
    });
}

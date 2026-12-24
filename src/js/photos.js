import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { smoothstep } from "./palettes.js";

// ==========================================
// NATURAL MATTE POLAROID GALLERY
// - Soft warm-ivory paper frame (NO neon borders!)
// - Subtle film vignette & diagonal paper sheen
// - Strictly constrained to left/right wing corridors so photos
//   NEVER block or collide with the Tree or Heart.
// - Visible ONLY in Tree & Heart scenes, drifting gently like snow.
// ==========================================

function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function createPolaroidTexture(img, captionText) {
    const W = 260;
    const H = 316;
    const padSide = 14;
    const padTop = 14;
    const padBot = 46;
    const imgW = W - padSide * 2;
    const imgH = H - padTop - padBot;

    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    ctx.clearRect(0, 0, W, H);

    // Soft natural drop shadow (matte card floating in night air)
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.52)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    const paperGrad = ctx.createLinearGradient(0, 0, W, H);
    paperGrad.addColorStop(0, "#faf7f0");
    paperGrad.addColorStop(0.55, "#f3eee3");
    paperGrad.addColorStop(1, "#e7dfd0");
    roundedRect(ctx, 4, 4, W - 8, H - 8, 8);
    ctx.fillStyle = paperGrad;
    ctx.fill();
    ctx.restore();

    // Very fine crisp paper edge
    ctx.save();
    roundedRect(ctx, 4.5, 4.5, W - 9, H - 9, 8);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.stroke();
    ctx.restore();

    // Clipped photo area (cover-fit + warm subtle film tone + soft corner vignette)
    ctx.save();
    roundedRect(ctx, padSide, padTop, imgW, imgH, 3);
    ctx.clip();

    if (img && img.width > 0 && img.height > 0) {
        const ratio = Math.max(imgW / img.width, imgH / img.height);
        const dw = img.width * ratio;
        const dh = img.height * ratio;
        ctx.drawImage(img, padSide + (imgW - dw) / 2, padTop + (imgH - dh) / 2, dw, dh);
    } else {
        const fallback = ctx.createLinearGradient(0, padTop, imgW, padTop + imgH);
        fallback.addColorStop(0, "#2f333a");
        fallback.addColorStop(1, "#1e2026");
        ctx.fillStyle = fallback;
        ctx.fillRect(padSide, padTop, imgW, imgH);
    }

    // Subtle matte warm film veil so photos harmonize with the dark night sky
    ctx.fillStyle = "rgba(24, 18, 14, 0.08)";
    ctx.fillRect(padSide, padTop, imgW, imgH);

    // Gentle diagonal sheen
    const sheen = ctx.createLinearGradient(padSide, padTop, padSide + imgW, padTop + imgH);
    sheen.addColorStop(0, "rgba(255, 250, 240, 0.11)");
    sheen.addColorStop(0.45, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(1, "rgba(0, 0, 0, 0.12)");
    ctx.fillStyle = sheen;
    ctx.fillRect(padSide, padTop, imgW, imgH);

    // Soft vignette corners
    const vig = ctx.createRadialGradient(
        padSide + imgW / 2, padTop + imgH / 2, imgW * 0.34,
        padSide + imgW / 2, padTop + imgH / 2, imgW * 0.72
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(18, 12, 8, 0.24)");
    ctx.fillStyle = vig;
    ctx.fillRect(padSide, padTop, imgW, imgH);
    ctx.restore();

    // Inner recessed print hairline
    ctx.save();
    roundedRect(ctx, padSide, padTop, imgW, imgH, 3);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(60, 48, 36, 0.18)";
    ctx.stroke();
    ctx.restore();

    // Handwritten-feel bottom margin caption
    const label = String(captionText || "Noel Memory").slice(0, 22);
    ctx.save();
    ctx.fillStyle = "#5c5043";
    ctx.font = "italic 500 15px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, W / 2, H - padBot / 2 - 1);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

const HANG_STRING = 0.42; // độ dài dây treo ảnh trên cây thông

function loadImage(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

export class PhotoSnowGallery {
    constructor(parentGroup) {
        this.group = new THREE.Group();
        parentGroup.add(this.group);
        this.entries = [];
        this.raycaster = new THREE.Raycaster();
        this.pointerNDC = new THREE.Vector2();
    }

    get count() {
        return this.entries.length;
    }

    computeLaneSlot(side, isPortrait) {
        if (isPortrait) {
            // Portrait phone: softly behind the outer edges so tree & heart stay 100% clear
            return {
                baseX: side * (4.3 + Math.random() * 1.9),
                baseZ: -6.8 + Math.random() * 3.0,
                scaleBase: 0.72 + Math.random() * 0.14,
                maxOpacity: 0.68
            };
        }
        // Desktop/landscape: wide left & right wing corridors completely clear of Tree & Heart
        return {
            baseX: side * (7.6 + Math.random() * 4.4),
            baseZ: -4.2 + Math.random() * 3.8,
            scaleBase: 0.92 + Math.random() * 0.2,
            maxOpacity: 0.9
        };
    }

    async addPhotoSources(items) {
        const list = Array.from(items || []).filter(Boolean);
        if (!list.length) return 0;

        const isPortrait = window.innerWidth < window.innerHeight;
        const startIdx = this.entries.length;
        const totalAfter = startIdx + list.length;
        // Origin = móc treo trên cành cây; dây treo chạy xuống rồi tới tấm ảnh
        const cardGeo = new THREE.PlaneGeometry(1.32, 1.62);
        cardGeo.translate(0, -(0.81 + HANG_STRING), 0);
        const stringGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, -HANG_STRING - 0.04, 0)
        ]);

        for (let i = 0; i < list.length; i++) {
            const raw = list[i];
            const idx = startIdx + i;
            const src = typeof raw === "string" ? raw : raw.src;
            if (!src) continue;
            const name = (typeof raw === "object" && raw.name) ? raw.name : `Noel #${idx + 1}`;
            const isObjectUrl = Boolean(typeof raw === "object" && raw.isObjectUrl);

            const img = await loadImage(src);
            const tex = createPolaroidTexture(img, name);
            const mat = new THREE.MeshBasicMaterial({
                map: tex,
                transparent: true,
                opacity: 0,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            const mesh = new THREE.Mesh(cardGeo.clone(), mat);
            mesh.userData = { photoIndex: idx };
            const stringMat = new THREE.LineBasicMaterial({ color: 0xf3d27a, transparent: true, opacity: 0, depthWrite: false });
            const string = new THREE.Line(stringGeo, stringMat);
            mesh.add(string);
            this.group.add(mesh);

            const side = idx % 2 === 0 ? -1 : 1;
            const slot = this.computeLaneSlot(side, isPortrait);
            const spreadFrac = (idx % Math.max(1, totalAfter)) / Math.max(1, totalAfter);

            this.entries.push({
                src,
                name,
                isObjectUrl,
                mesh,
                mat,
                string,
                stringMat,
                snap: true,
                side,
                baseX: slot.baseX,
                baseZ: slot.baseZ,
                scaleBase: slot.scaleBase,
                maxOpacity: slot.maxOpacity,
                y: -4.5 + spreadFrac * 14.0 + (Math.random() - 0.5) * 1.2,
                fallSpeed: 0.42 + Math.random() * 0.28,
                swayAmp: 0.34 + Math.random() * 0.28,
                swayFreq: 0.48 + Math.random() * 0.32,
                swayPhase: Math.random() * Math.PI * 2,
                tiltBase: (Math.random() - 0.5) * 0.14
            });
        }
        cardGeo.dispose();
        return list.length;
    }

    async addFiles(fileList) {
        const files = Array.from(fileList || []);
        if (!files.length) return 0;
        const mapped = files.map((file, idx) => ({
            src: URL.createObjectURL(file),
            name: file.name.replace(/\.[^.]+$/, "") || `Noel #${this.entries.length + idx + 1}`,
            isObjectUrl: true
        }));
        return this.addPhotoSources(mapped);
    }

    recomputeLanes() {
        const isPortrait = window.innerWidth < window.innerHeight;
        for (const entry of this.entries) {
            const slot = this.computeLaneSlot(entry.side, isPortrait);
            entry.baseX = slot.baseX;
            entry.baseZ = slot.baseZ;
            entry.scaleBase = slot.scaleBase;
            entry.maxOpacity = slot.maxOpacity;
        }
    }

    clear() {
        for (const entry of this.entries) {
            this.group.remove(entry.mesh);
            if (entry.mesh.geometry) entry.mesh.geometry.dispose();
            if (entry.mat.map) entry.mat.map.dispose();
            entry.mat.dispose();
            if (entry.isObjectUrl && entry.src) URL.revokeObjectURL(entry.src);
        }
        this.entries = [];
    }

    pickAt(clientX, clientY, camera) {
        if (!this.entries.length) return -1;
        this.pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
        this.pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
        this.raycaster.setFromCamera(this.pointerNDC, camera);
        const meshes = this.entries.map((e) => e.mesh).filter((m) => m.visible && m.material.opacity > 0.18);
        const hits = this.raycaster.intersectObjects(meshes, false);
        return hits.length > 0 ? hits[0].object.userData.photoIndex : -1;
    }

    getEntry(index) {
        if (!this.entries.length) return null;
        const safeIdx = ((index % this.entries.length) + this.entries.length) % this.entries.length;
        return { index: safeIdx, entry: this.entries[safeIdx] };
    }

    update(dt, elapsed, mode, camera, treeGroup) {
        const isPortrait = window.innerWidth < window.innerHeight;
        const fadeInRate = 1 - Math.exp(-4.5 * dt);
        const fadeOutMul = Math.exp(-9.0 * dt);
        const moveRate = 1 - Math.exp(-5.0 * dt);
        const n = this.entries.length;
        if (treeGroup) treeGroup.updateMatrixWorld();
        const groupPos = treeGroup ? treeGroup.getWorldPosition(this._tmpG || (this._tmpG = new THREE.Vector3())) : null;
        const v = this._tmpV || (this._tmpV = new THREE.Vector3());

        this.entries.forEach((entry, i) => {
            const m = entry.mesh;
            if (mode === "none") {
                entry.mat.opacity *= fadeOutMul;
                entry.stringMat.opacity = entry.mat.opacity;
                if (entry.mat.opacity < 0.015) {
                    entry.mat.opacity = 0;
                    m.visible = false;
                    entry.snap = true;
                }
                return;
            }
            m.visible = true;
            let targetOp, scale;

            if (mode === "tree" && treeGroup) {
                // 🎄 Treo từng tấm ảnh lên cành thông như quả châu, xoay theo cây
                const h = 0.16 + 0.6 * (1 - (i + 0.5) / Math.max(1, n));
                const a = i * 2.39996 + 0.6;
                const r = ((1 - h) * 4.55 + 0.14) * 0.97;
                v.set(Math.cos(a) * r, -3.85 + h * 8.95, Math.sin(a) * r);
                treeGroup.localToWorld(v);
                const zn = (v.z - groupPos.z) / Math.max(0.5, r);
                const facing = smoothstep(-0.55, 0.45, zn);
                scale = (isPortrait ? 0.5 : 0.58) * (0.82 + 0.18 * facing);
                targetOp = 0.95 * (0.12 + 0.88 * facing);
                m.renderOrder = facing > 0.5 ? 3 : 0;
                entry.string.visible = true;
                if (entry.snap) { m.position.copy(v); entry.snap = false; }
                else m.position.lerp(v, moveRate);
                m.scale.setScalar(m.scale.x + (scale - m.scale.x) * moveRate);
                m.lookAt(camera.position);
                // Đung đưa nhẹ quanh móc treo
                m.rotateZ(Math.sin(elapsed * 1.5 + entry.swayPhase) * 0.1);
            } else {
                // ❤️ Trái tim: giữ nguyên kiểu ảnh trôi như tuyết ở 2 bên cánh
                entry.y -= entry.fallSpeed * dt;
                if (entry.y < -6.8) {
                    entry.y = 10.2 + Math.random() * 1.8;
                    const slot = this.computeLaneSlot(entry.side, isPortrait);
                    entry.baseX = slot.baseX;
                    entry.baseZ = slot.baseZ;
                    entry.scaleBase = slot.scaleBase;
                    entry.maxOpacity = slot.maxOpacity;
                    entry.snap = true;
                }
                const swayX = Math.sin(elapsed * entry.swayFreq + entry.swayPhase) * entry.swayAmp;
                const swayZ = Math.cos(elapsed * entry.swayFreq * 0.7 + entry.swayPhase) * 0.35;
                scale = entry.scaleBase;
                // Bù lại độ lệch móc treo để tâm ảnh nằm đúng làn trôi
                v.set(entry.baseX + swayX, entry.y + (0.81 + HANG_STRING) * scale, entry.baseZ + swayZ);
                const topFade = smoothstep(10.6, 7.6, entry.y);
                const botFade = smoothstep(-6.8, -4.6, entry.y);
                targetOp = entry.maxOpacity * topFade * botFade;
                m.renderOrder = 0;
                entry.string.visible = false;
                if (entry.snap) { m.position.copy(v); entry.snap = false; }
                else m.position.lerp(v, moveRate);
                m.scale.setScalar(m.scale.x + (scale - m.scale.x) * moveRate);
                m.lookAt(camera.position);
                m.rotateZ(entry.tiltBase + Math.sin(elapsed * entry.swayFreq + entry.swayPhase) * 0.09);
                m.rotateY(Math.sin(elapsed * 0.65 + entry.swayPhase) * 0.14);
            }

            entry.mat.opacity += (targetOp - entry.mat.opacity) * fadeInRate;
            entry.stringMat.opacity = entry.mat.opacity * 0.9;
        });
    }
}

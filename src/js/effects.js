import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { hexToRGB } from "./palettes.js";

// ==========================================
// ATMOSPHERIC EFFECTS CONTROLLER
// Starfield, 6-pointed Snow, Shooting Stars, Fireworks,
// Hero Meteor & Gravity-Arcing Impact Sparks
// ==========================================

export function createGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0.0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.28, "rgba(255, 255, 255, 0.85)");
    g.addColorStop(0.58, "rgba(255, 240, 225, 0.22)");
    g.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}

export function createSnowflakeTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    ctx.translate(32, 32);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.shadowColor = "rgba(255, 255, 255, 0.9)";
    ctx.shadowBlur = 4;
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -24);
        ctx.stroke();
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(-5.5, -16);
        ctx.moveTo(0, -11);
        ctx.lineTo(5.5, -16);
        ctx.moveTo(0, -18);
        ctx.lineTo(-4, -22);
        ctx.moveTo(0, -18);
        ctx.lineTo(4, -22);
        ctx.stroke();
        ctx.restore();
    }
    return new THREE.CanvasTexture(c);
}

export class EffectsController {
    constructor(scene) {
        this.scene = scene;
        this.glowTex = createGlowTexture();
        this.snowTex = createSnowflakeTexture();

        this.shootingStars = [];
        this.fireworks = [];
        this.impactSparks = [];

        this._initStarfield();
        this._initSnowfall();
        this._initHeroMeteor();
    }

    _initStarfield() {
        const count = 460;
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            const r = 28 + Math.random() * 52;
            const th = Math.random() * Math.PI * 2;
            const ph = Math.acos(2 * Math.random() - 1);
            pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
            pos[i * 3 + 1] = r * Math.cos(ph) * 0.75 + 2;
            pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) - 8;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        this.scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
            size: 0.2,
            map: this.glowTex,
            color: 0xe2e8f0,
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })));
    }

    _initSnowfall() {
        this.snowCount = 320;
        const pos = new Float32Array(this.snowCount * 3);
        this.snowVel = new Float32Array(this.snowCount);
        this.snowPhase = new Float32Array(this.snowCount);
        for (let i = 0; i < this.snowCount; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 40;
            pos[i * 3 + 1] = Math.random() * 28 - 9;
            pos[i * 3 + 2] = (Math.random() - 0.5) * 32;
            this.snowVel[i] = 0.018 + Math.random() * 0.036;
            this.snowPhase[i] = Math.random() * Math.PI * 2;
        }
        this.snowGeo = new THREE.BufferGeometry();
        this.snowGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        this.scene.add(new THREE.Points(this.snowGeo, new THREE.PointsMaterial({
            size: 0.36,
            map: this.snowTex,
            color: 0xffffff,
            transparent: true,
            opacity: 0.74,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })));
    }

    _initHeroMeteor() {
        this.heroMeteorGroup = new THREE.Group();
        this.heroMeteorGroup.visible = false;
        this.scene.add(this.heroMeteorGroup);

        this.heroCore = new THREE.Sprite(new THREE.SpriteMaterial({
            map: this.glowTex,
            color: 0xfffbeb,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }));
        this.heroCore.scale.set(1.45, 1.45, 1);
        this.heroMeteorGroup.add(this.heroCore);

        this.tailCount = 220;
        this.meteorTailGeo = new THREE.BufferGeometry();
        this.meteorTailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.tailCount * 3), 3));
        this.meteorTailGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(this.tailCount * 3), 3));
        this.heroMeteorGroup.add(new THREE.Points(this.meteorTailGeo, new THREE.PointsMaterial({
            size: 0.22,
            map: this.glowTex,
            vertexColors: true,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })));
    }

    setHeroMeteorVisible(visible) {
        this.heroMeteorGroup.visible = visible;
    }

    updateHeroMeteor(progress, accentHex) {
        const eased = Math.pow(progress, 2.2);
        const startX = 14.5, startY = 10.6, startZ = -3.0;
        const endX = 0.0, endY = 0.65, endZ = 0.0;
        const mx = startX + (endX - startX) * eased;
        const my = startY + (endY - startY) * eased;
        const mz = startZ + (endZ - startZ) * eased;

        this.heroCore.position.set(mx, my, mz);
        const coreSize = 1.2 + progress * 0.9;
        this.heroCore.scale.set(coreSize, coreSize, 1);

        const dirX = startX - endX, dirY = startY - endY, dirZ = startZ - endZ;
        const tailArr = this.meteorTailGeo.getAttribute("position").array;
        const colArr = this.meteorTailGeo.getAttribute("color").array;
        const accRGB = hexToRGB(accentHex);

        for (let j = 0; j < this.tailCount; j++) {
            const tf = j / this.tailCount;
            const spread = tf * 0.42 + 0.03;
            tailArr[j * 3] = mx + dirX * tf * 0.56 + (Math.random() - 0.5) * spread;
            tailArr[j * 3 + 1] = my + dirY * tf * 0.56 + (Math.random() - 0.5) * spread;
            tailArr[j * 3 + 2] = mz + dirZ * tf * 0.56 + (Math.random() - 0.5) * spread;

            const fade = 1 - tf;
            colArr[j * 3] = 1.0 * (0.4 + 0.6 * fade);
            colArr[j * 3 + 1] = (0.94 * fade + accRGB[1] * tf * 0.5) * (1 - tf * 0.45);
            colArr[j * 3 + 2] = (0.82 * fade + accRGB[2] * tf * 0.4) * (1 - tf * 0.55);
        }
        this.meteorTailGeo.getAttribute("position").needsUpdate = true;
        this.meteorTailGeo.getAttribute("color").needsUpdate = true;
    }

    spawnShootingStar(accentHex, isHeavy = false) {
        const startX = (Math.random() - 0.1) * 28 + 6;
        const startY = 7 + Math.random() * 10;
        const startZ = -8 - Math.random() * 14;
        const dir = new THREE.Vector3(-0.78 - Math.random() * 0.28, -0.38 - Math.random() * 0.22, 0.12).normalize();
        const len = isHeavy ? 6.2 + Math.random() * 3.0 : 3.6 + Math.random() * 2.5;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
            startX, startY, startZ,
            startX - dir.x * len, startY - dir.y * len, startZ - dir.z * len
        ]), 3));
        const mat = new THREE.LineBasicMaterial({
            color: Math.random() < 0.45 ? 0xffffff : accentHex,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending
        });
        const line = new THREE.Line(geo, mat);
        this.scene.add(line);
        this.shootingStars.push({
            line, geo, mat, dir, len,
            x: startX, y: startY, z: startZ,
            speed: isHeavy ? 0.68 : 0.48 + Math.random() * 0.26,
            life: 1.0
        });
    }

    spawnFirework(ox, oy, oz, paletteColors) {
        const colorHex = paletteColors[Math.floor(Math.random() * paletteColors.length)];
        const count = 88;
        const pos = new Float32Array(count * 3);
        const vel = [];
        for (let i = 0; i < count; i++) {
            pos[i * 3] = ox; pos[i * 3 + 1] = oy; pos[i * 3 + 2] = oz;
            const th = Math.random() * Math.PI * 2;
            const ph = Math.acos(2 * Math.random() - 1);
            const spd = 0.06 + Math.random() * 0.16;
            vel.push({
                x: Math.sin(ph) * Math.cos(th) * spd,
                y: Math.sin(ph) * Math.sin(th) * spd,
                z: Math.cos(ph) * spd
            });
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
            size: 0.2,
            map: this.glowTex,
            color: colorHex,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const pts = new THREE.Points(geo, mat);
        this.scene.add(pts);
        this.fireworks.push({ pts, geo, mat, vel, life: 1, decay: 0.012 + Math.random() * 0.008 });
    }

    spawnImpactSparks(ox, oy, oz) {
        const count = 220;
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const vel = [];
        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            pos[i3] = ox + (Math.random() - 0.5) * 0.4;
            pos[i3 + 1] = oy + (Math.random() - 0.5) * 0.4;
            pos[i3 + 2] = oz + (Math.random() - 0.5) * 0.4;
            const th = Math.random() * Math.PI * 2;
            const ph = Math.acos(2 * Math.random() - 1);
            const spd = 0.08 + Math.pow(Math.random(), 0.7) * 0.34;
            vel.push({
                x: Math.sin(ph) * Math.cos(th) * spd,
                y: Math.sin(ph) * Math.sin(th) * spd + 0.06,
                z: Math.cos(ph) * spd
            });
            const tone = Math.random();
            if (tone < 0.3) { col[i3] = 1.0; col[i3 + 1] = 0.98; col[i3 + 2] = 0.92; }
            else if (tone < 0.7) { col[i3] = 1.0; col[i3 + 1] = 0.78; col[i3 + 2] = 0.32; }
            else { col[i3] = 1.0; col[i3 + 1] = 0.45; col[i3 + 2] = 0.16; }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
        const mat = new THREE.PointsMaterial({
            size: 0.2,
            map: this.glowTex,
            vertexColors: true,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const pts = new THREE.Points(geo, mat);
        this.scene.add(pts);
        this.impactSparks.push({ pts, geo, mat, vel, life: 1.0 });
    }

    update(dt, elapsed) {
        // Snowfall
        const sArr = this.snowGeo.getAttribute("position").array;
        for (let i = 0; i < this.snowCount; i++) {
            const i3 = i * 3;
            sArr[i3 + 1] -= this.snowVel[i];
            sArr[i3] += Math.sin(elapsed * 0.9 + this.snowPhase[i]) * 0.008;
            if (sArr[i3 + 1] < -10) {
                sArr[i3 + 1] = 19;
                sArr[i3] = (Math.random() - 0.5) * 40;
            }
        }
        this.snowGeo.getAttribute("position").needsUpdate = true;

        // Shooting stars
        for (let i = this.shootingStars.length - 1; i >= 0; i--) {
            const s = this.shootingStars[i];
            s.x += s.dir.x * s.speed;
            s.y += s.dir.y * s.speed;
            s.z += s.dir.z * s.speed;
            s.life -= 0.021;
            if (s.life <= 0) {
                this.scene.remove(s.line); s.geo.dispose(); s.mat.dispose();
                this.shootingStars.splice(i, 1);
                continue;
            }
            const arr = s.geo.getAttribute("position").array;
            arr[0] = s.x; arr[1] = s.y; arr[2] = s.z;
            arr[3] = s.x - s.dir.x * s.len; arr[4] = s.y - s.dir.y * s.len; arr[5] = s.z - s.dir.z * s.len;
            s.geo.getAttribute("position").needsUpdate = true;
            s.mat.opacity = s.life;
        }

        // Fireworks
        for (let i = this.fireworks.length - 1; i >= 0; i--) {
            const fw = this.fireworks[i];
            fw.life -= fw.decay;
            if (fw.life <= 0) {
                this.scene.remove(fw.pts); fw.geo.dispose(); fw.mat.dispose();
                this.fireworks.splice(i, 1);
                continue;
            }
            const attr = fw.geo.getAttribute("position");
            for (let j = 0; j < fw.vel.length; j++) {
                const v = fw.vel[j];
                v.x *= 0.965; v.y = v.y * 0.965 - 0.0018; v.z *= 0.965;
                attr.array[j * 3] += v.x; attr.array[j * 3 + 1] += v.y; attr.array[j * 3 + 2] += v.z;
            }
            attr.needsUpdate = true;
            fw.mat.opacity = fw.life;
        }

        // Impact sparks (gravity-arcing embers)
        const drag = Math.pow(0.955, dt * 60);
        for (let i = this.impactSparks.length - 1; i >= 0; i--) {
            const sp = this.impactSparks[i];
            sp.life -= dt * 0.82;
            if (sp.life <= 0) {
                this.scene.remove(sp.pts); sp.geo.dispose(); sp.mat.dispose();
                this.impactSparks.splice(i, 1);
                continue;
            }
            const arr = sp.geo.getAttribute("position").array;
            for (let j = 0; j < sp.vel.length; j++) {
                const v = sp.vel[j];
                v.x *= drag;
                v.y = v.y * drag - 0.0042 * (dt * 60);
                v.z *= drag;
                arr[j * 3] += v.x * (dt * 60);
                arr[j * 3 + 1] += v.y * (dt * 60);
                arr[j * 3 + 2] += v.z * (dt * 60);
            }
            sp.geo.getAttribute("position").needsUpdate = true;
            sp.mat.opacity = Math.max(0, sp.life * sp.life);
        }
    }
}

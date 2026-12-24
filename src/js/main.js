import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { PALETTE_ORDER, PALETTES, smoothstep } from "./palettes.js";
import { createMicroPixelMaterial } from "./shaders.js";
import { MAIN_COUNT, createAllShapes, rebuildTextShape } from "./shapes.js";
import { EffectsController } from "./effects.js";
import { PhotoSnowGallery } from "./photos.js";
import { HandTracker, GESTURE_LABELS } from "./hand-tracker.js";
import { readSharePayloadFromUrl } from "./share-codec.js";
import { getYouTubeVideoId, RANDOM_MUSIC, resolveMusicSrc } from "./playlist.js";

const DEFAULT_CONFIG = window.CHRISTMAS_CONFIG || {
    recipientName: "Bạn",
    defaultPalette: "royal",
    paletteCycleSeconds: 10,
    musicSrc: "assets/audio/last-christmas.mp3",
    introHeading: "Merry Christmas",
    introSubtitles: ["Giáng Sinh an lành nhé!"],
    letterTitle: "MERRY CHRISTMAS",
    letterMessage: "Chúc bạn một mùa Giáng Sinh thật ấm áp và hạnh phúc!",
    morphTexts: ["Giáng Sinh an lành\nvà thật ấm áp ✨", "Mọi điều ước đều\ntrở thành hiện thực"],
    autoDurations: { tree: 9000, meteor: 2400, letter: 9500, starburst: 3000, textEach: 3200, heart: 9000 }
};

let ACTIVE_CONFIG = { ...DEFAULT_CONFIG };

// ==========================================
// DOM REFERENCES
// ==========================================
const container = document.getElementById("scene-container");
const impactFlash = document.getElementById("impact-flash");
const introOverlay = document.getElementById("intro-overlay");
const introHeading = document.getElementById("intro-heading");
const introSubtitle = document.getElementById("intro-subtitle");
const letterBackdrop = document.getElementById("letter-backdrop");
const letterModal = document.getElementById("letter-modal");
const letterTitle = document.getElementById("letter-title");
const letterBody = document.getElementById("letter-body");
const btnCloseLetter = document.getElementById("btn-close-letter");
const btnAuto = document.getElementById("btn-auto");
const btnHand = document.getElementById("btn-hand");
const btnMusic = document.getElementById("btn-music");
const youtubeLink = document.getElementById("youtube-link");
const bgMusic = document.getElementById("bg-music");
const handHud = document.getElementById("hand-hud");
const handVideo = document.getElementById("hand-video");
const handCanvas = document.getElementById("hand-canvas");
const gestureStatus = document.getElementById("gesture-status");
const gestureGuideItems = Array.from(document.querySelectorAll(".gesture-guide li"));
const photoZoomOverlay = document.getElementById("photo-zoom-overlay");
const photoZoomImg = document.getElementById("photo-zoom-img");
const photoZoomCaption = document.getElementById("photo-zoom-caption");
const btnCloseZoom = document.getElementById("btn-close-zoom");
const passcodeGate = document.getElementById("passcode-gate");
const passcodeCard = passcodeGate.querySelector(".passcode-card");
const passcodeHint = document.getElementById("passcode-hint");
const passcodeDots = Array.from(document.querySelectorAll("#passcode-dots span"));
const passcodeError = document.getElementById("passcode-error");
const passcodeKeys = Array.from(document.querySelectorAll(".passcode-keypad button"));
const toastEl = document.getElementById("toast");

let startPalIdx = Math.max(0, PALETTE_ORDER.indexOf(ACTIVE_CONFIG.defaultPalette));
let dominantPalette = PALETTE_ORDER[startPalIdx];
document.documentElement.dataset.theme = dominantPalette;

let toastTimer = 0;
function showToast(msg, duration = 2200) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), duration);
}

function triggerFlash() {
    impactFlash.classList.remove("flash");
    void impactFlash.offsetWidth;
    impactFlash.classList.add("flash");
}

function applyConfigToDOM() {
    introHeading.textContent = ACTIVE_CONFIG.introHeading || "Merry Christmas";
    letterTitle.textContent = ACTIVE_CONFIG.letterTitle || "MERRY CHRISTMAS";
    const mode = ACTIVE_CONFIG.musicSrc || "last-christmas";
    const isRandom = mode === RANDOM_MUSIC;
    bgMusic.loop = !isRandom;
    bgMusic.src = resolveMusicSrc(mode);
    bgMusic.onended = isRandom ? () => {
        // Chế độ ngẫu nhiên: hết bài thì chuyển sang bài Giáng Sinh khác
        bgMusic.src = resolveMusicSrc(RANDOM_MUSIC, bgMusic.getAttribute("src"));
        bgMusic.play().catch(() => {});
    } : null;
    document.title = `${ACTIVE_CONFIG.introHeading || "Merry Christmas"} 🎄`;
}
applyConfigToDOM();

// ==========================================
// THREE.JS SETUP
// ==========================================
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 1);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.FogExp2(0x000000, 0.0085);

const BASE_CAM_Y = 0.85;
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(0, BASE_CAM_Y, 25.0);

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const { shapes, mainDelay, mainPhase } = createAllShapes();
rebuildTextShape(shapes, (ACTIVE_CONFIG.morphTexts && ACTIVE_CONFIG.morphTexts[0]) || "Giáng Sinh an lành ✨");

const effects = new EffectsController(scene);
const photoGallery = new PhotoSnowGallery(scene);

const mainPos = new Float32Array(shapes.tree.pos);
const mainCol = new Float32Array(shapes.tree.colors[dominantPalette]);
const mainNorm = new Float32Array(shapes.tree.norm);
const mainSize = new Float32Array(shapes.tree.size);
const mainSpec = new Float32Array(shapes.tree.spec);
const blastVel = new Float32Array(MAIN_COUNT * 3);

const targetPos = new Float32Array(shapes.tree.pos);
const targetNorm = new Float32Array(shapes.tree.norm);
const targetSize = new Float32Array(shapes.tree.size);
const targetSpec = new Float32Array(shapes.tree.spec);

const mainGeo = new THREE.BufferGeometry();
mainGeo.setAttribute("position", new THREE.BufferAttribute(mainPos, 3));
mainGeo.setAttribute("aColor", new THREE.BufferAttribute(mainCol, 3));
mainGeo.setAttribute("aNormal", new THREE.BufferAttribute(mainNorm, 3));
mainGeo.setAttribute("aSize", new THREE.BufferAttribute(mainSize, 1));
mainGeo.setAttribute("aDelay", new THREE.BufferAttribute(mainDelay, 1));
mainGeo.setAttribute("aSpec", new THREE.BufferAttribute(mainSpec, 1));
mainGeo.setAttribute("aPhase", new THREE.BufferAttribute(mainPhase, 1));

const mainUniforms = {
    uTime: { value: 0 },
    uBuildTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uUseLighting: { value: 1.0 }
};

const mainPoints = new THREE.Points(mainGeo, createMicroPixelMaterial(mainUniforms));
worldGroup.add(mainPoints);

// ==========================================
// SCENE STATE (Default: Manual "⏸ Tự chọn")
// ==========================================
let currentScene = "tree";
let isUnlocked = true;
let autoMode = false;
let autoTimer = 0;
let meteorElapsed = 0;
let meteorImpacted = false;
let meteorShowerTick = 0;
let cardTransitioning = false;
let cameraShake = 0;
let textIndex = 0;
let introSubIndex = 0;
let introSubTimer = 0;
let typewriterTimer = 0;
let lastFireworkTime = 0;
let lastStarTime = 0;
let buildTime = 0;
let buildActive = true;
let targetLighting = 1.0;
let worldRotY = 0;
let userRotX = 0.06;
let userRotY = 0;
let targetCamZ = 25.0;
let sceneOffsetY = -0.45;
let activeZoomIndex = -1;
let colorFrameTick = 0;

function updateAutoButtonUI() {
    btnAuto.classList.toggle("active", autoMode);
    btnAuto.textContent = autoMode ? "▶ Auto" : "⏸ Tự chọn";
}

function getResponsiveCamZ(sceneKey) {
    const aspect = Math.max(0.35, window.innerWidth / Math.max(1, window.innerHeight));
    let baseZ = 25.0, reqHalfW = 6.6;
    if (sceneKey === "tree" || sceneKey === "meteor") { baseZ = 25.0; reqHalfW = 6.6; }
    else if (sceneKey === "letter") { baseZ = 23.0; reqHalfW = 6.6; }
    else if (sceneKey === "starburst") { baseZ = 23.2; reqHalfW = 7.2; }
    else if (sceneKey === "text") { baseZ = 22.8; reqHalfW = 5.6; }
    else if (sceneKey === "heart") { baseZ = 22.8; reqHalfW = 6.6; }
    if (aspect >= 0.9) return baseZ;
    const halfTanY = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    return Math.min(52, Math.max(baseZ, reqHalfW / (halfTanY * Math.max(0.38, aspect) * 0.92)));
}

function setShapeTargets(shapeObj) {
    targetPos.set(shapeObj.pos);
    targetNorm.set(shapeObj.norm);
    targetSize.set(shapeObj.size);
    targetSpec.set(shapeObj.spec);
}

function applyRadialBlast(cx = 0, cy = 0.65, cz = 0, power = 14.0) {
    for (let i = 0; i < MAIN_COUNT; i++) {
        const i3 = i * 3;
        const dx = mainPos[i3] - cx + (Math.random() - 0.5) * 0.6;
        const dy = mainPos[i3 + 1] - cy + (Math.random() - 0.5) * 0.6;
        const dz = mainPos[i3 + 2] - cz + (Math.random() - 0.5) * 0.6;
        const dist = Math.hypot(dx, dy, dz) || 0.5;
        const falloff = 0.55 + 1.2 / (0.6 + dist * 0.25);
        const speed = (power * 0.45 + Math.random() * power * 0.85) * falloff;
        blastVel[i3] = (dx / dist) * speed;
        blastVel[i3 + 1] = (dy / dist) * speed;
        blastVel[i3 + 2] = (dz / dist) * speed;
    }
}

function implodeParticlesToCenter(cx = 0, cy = 0.4, cz = 0) {
    for (let i = 0; i < MAIN_COUNT; i++) {
        const i3 = i * 3;
        const jitter = 0.35 + Math.random() * 0.85;
        const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        mainPos[i3] = cx + Math.sin(ph) * Math.cos(th) * jitter;
        mainPos[i3 + 1] = cy + Math.cos(ph) * jitter;
        mainPos[i3 + 2] = cz + Math.sin(ph) * Math.sin(th) * jitter;
    }
    mainGeo.getAttribute("position").needsUpdate = true;
}

function startTypewriter(fullText) {
    clearInterval(typewriterTimer);
    letterBody.textContent = "";
    letterBody.classList.add("typing");
    let i = 0;
    typewriterTimer = setInterval(() => {
        i++;
        letterBody.textContent = fullText.slice(0, i);
        if (i >= fullText.length) {
            clearInterval(typewriterTimer);
            letterBody.classList.remove("typing");
        }
    }, 28);
}

function stopTypewriter() {
    clearInterval(typewriterTimer);
    letterBody.classList.remove("typing");
}

function openPhotoZoom(index) {
    const picked = photoGallery.getEntry(index);
    if (!picked) return;
    activeZoomIndex = picked.index;
    photoZoomImg.src = picked.entry.src;
    photoZoomCaption.textContent = picked.entry.name;
    photoZoomOverlay.classList.remove("hidden");
}

function closePhotoZoom() {
    activeZoomIndex = -1;
    photoZoomOverlay.classList.add("hidden");
}

function startIntroSubtitles() {
    clearInterval(introSubTimer);
    const list = ACTIVE_CONFIG.introSubtitles && ACTIVE_CONFIG.introSubtitles.length ? ACTIVE_CONFIG.introSubtitles : ["Giáng Sinh an lành nhé!"];
    introSubIndex = 0;
    introSubtitle.textContent = list[0];
    introSubtitle.classList.remove("fading");

    introSubTimer = setInterval(() => {
        if (currentScene !== "tree") return;
        introSubtitle.classList.add("fading");
        setTimeout(() => {
            introSubIndex = (introSubIndex + 1) % list.length;
            introSubtitle.textContent = list[introSubIndex];
            introSubtitle.classList.remove("fading");
        }, 420);
    }, 3000);
}

function triggerCardToStarburst({ fromAuto = true } = {}) {
    if (cardTransitioning) return;
    cardTransitioning = true;
    clearTimeout(autoTimer);
    stopTypewriter();
    letterModal.classList.add("bursting-out");

    setTimeout(() => {
        letterBackdrop.classList.add("hidden");
        letterModal.classList.remove("bursting-out");
        cardTransitioning = false;

        implodeParticlesToCenter(0, 0.4, 0);
        applyRadialBlast(0, 0.4, 0, 12.0);
        effects.spawnImpactSparks(0, 0.4, 0);
        triggerFlash();
        cameraShake = 0.28;
        const fwCols = PALETTES[dominantPalette].fwColors;
        const accHex = PALETTES[dominantPalette].accentHex;
        effects.spawnFirework(-4.5, 3.8, -5, fwCols);
        effects.spawnFirework(4.5, 3.8, -5, fwCols);
        for (let k = 0; k < 5; k++) effects.spawnShootingStar(accHex, true);

        enterScene("starburst", { fromAuto });
    }, 360);
}

function advanceManualStep() {
    if (!isUnlocked) return;
    if (currentScene === "tree") enterScene("meteor", { fromAuto: false });
    else if (currentScene === "meteor") return;
    else if (currentScene === "letter") triggerCardToStarburst({ fromAuto: false });
    else if (currentScene === "starburst") { textIndex = 0; enterScene("text", { fromAuto: false }); }
    else if (currentScene === "text") {
        const texts = ACTIVE_CONFIG.morphTexts || ["Giáng Sinh an lành ✨"];
        if (textIndex < texts.length - 1) enterScene("text", { fromAuto: false, advanceText: true });
        else enterScene("heart", { fromAuto: false });
    } else if (currentScene === "heart") enterScene("tree", { fromAuto: false, replayBuild: true });
}

function enterScene(nextScene, { fromAuto = false, advanceText = false, replayBuild = false } = {}) {
    if (!fromAuto) clearTimeout(autoTimer);
    currentScene = nextScene;

    introOverlay.classList.toggle("visible", nextScene === "tree" && isUnlocked);
    if (nextScene !== "letter") {
        letterBackdrop.classList.add("hidden");
        letterModal.classList.remove("bursting-out");
        stopTypewriter();
    }
    if (nextScene !== "meteor") effects.setHeroMeteorVisible(false);
    if (nextScene !== "tree" && nextScene !== "heart") closePhotoZoom();

    const fwCols = PALETTES[dominantPalette].fwColors;
    const accHex = PALETTES[dominantPalette].accentHex;

    if (nextScene === "tree") {
        blastVel.fill(0);
        setShapeTargets(shapes.tree);
        targetLighting = 1.0;
        targetCamZ = getResponsiveCamZ("tree");
        if (replayBuild || fromAuto) {
            buildTime = 0; buildActive = true;
            mainPos.set(shapes.tree.pos);
            mainNorm.set(shapes.tree.norm);
            mainSize.set(shapes.tree.size);
            mainSpec.set(shapes.tree.spec);
            mainGeo.getAttribute("position").needsUpdate = true;
            mainGeo.getAttribute("aNormal").needsUpdate = true;
            mainGeo.getAttribute("aSize").needsUpdate = true;
            mainGeo.getAttribute("aSpec").needsUpdate = true;
        } else {
            buildTime = 10.0; buildActive = false;
        }
        startIntroSubtitles();
        effects.spawnFirework(-4.5, 6.8, -7, fwCols);
    } else if (nextScene === "meteor") {
        buildTime = 10.0; buildActive = false;
        blastVel.fill(0);
        meteorElapsed = 0; meteorImpacted = false; meteorShowerTick = 0;
        setShapeTargets(shapes.tree);
        targetLighting = 1.0;
        targetCamZ = getResponsiveCamZ("meteor");
        effects.setHeroMeteorVisible(true);
        for (let k = 0; k < 4; k++) effects.spawnShootingStar(accHex, true);
    } else if (nextScene === "letter") {
        buildTime = 10.0; buildActive = false;
        targetLighting = 0.55;
        setShapeTargets(shapes.starburst);
        targetCamZ = getResponsiveCamZ("letter");
        letterBackdrop.classList.remove("hidden");
        startTypewriter(ACTIVE_CONFIG.letterMessage || "");
    } else if (nextScene === "starburst") {
        buildTime = 10.0; buildActive = false;
        targetLighting = 0.35;
        setShapeTargets(shapes.starburst);
        targetCamZ = getResponsiveCamZ("starburst");
    } else if (nextScene === "text") {
        blastVel.fill(0);
        buildTime = 10.0; buildActive = false;
        targetLighting = 0.24;
        const texts = ACTIVE_CONFIG.morphTexts && ACTIVE_CONFIG.morphTexts.length ? ACTIVE_CONFIG.morphTexts : ["Giáng Sinh an lành ✨"];
        if (advanceText) textIndex = (textIndex + 1) % texts.length;
        rebuildTextShape(shapes, texts[textIndex]);
        setShapeTargets(shapes.text);
        targetCamZ = getResponsiveCamZ("text");
        effects.spawnFirework(-5.0, 6.4, -8, fwCols);
        effects.spawnFirework(5.0, 6.2, -8, fwCols);
    } else if (nextScene === "heart") {
        blastVel.fill(0);
        buildTime = 10.0; buildActive = false;
        targetLighting = 0.9;
        setShapeTargets(shapes.heart);
        targetCamZ = getResponsiveCamZ("heart");
        effects.spawnFirework(0, 7.2, -6, fwCols);
    }

    if (autoMode && nextScene !== "meteor" && isUnlocked) scheduleNextAuto();
}

function scheduleNextAuto() {
    clearTimeout(autoTimer);
    const dur = ACTIVE_CONFIG.autoDurations || { tree: 9000, meteor: 2400, letter: 9500, starburst: 3000, textEach: 3200, heart: 9000 };
    if (currentScene === "tree") autoTimer = setTimeout(() => enterScene("meteor", { fromAuto: true }), dur.tree);
    else if (currentScene === "letter") autoTimer = setTimeout(() => triggerCardToStarburst({ fromAuto: true }), dur.letter);
    else if (currentScene === "starburst") { textIndex = 0; autoTimer = setTimeout(() => enterScene("text", { fromAuto: true }), dur.starburst); }
    else if (currentScene === "text") {
        const texts = ACTIVE_CONFIG.morphTexts || ["Giáng Sinh an lành ✨"];
        if (textIndex < texts.length - 1) autoTimer = setTimeout(() => enterScene("text", { fromAuto: true, advanceText: true }), dur.textEach);
        else autoTimer = setTimeout(() => enterScene("heart", { fromAuto: true }), dur.textEach);
    } else if (currentScene === "heart") autoTimer = setTimeout(() => enterScene("tree", { fromAuto: true, replayBuild: true }), dur.heart);
}

// ==========================================
// MUSIC NOTE BUTTON (SVG icon with animated state)
// ==========================================
let musicPlaying = false;
function setMusicUI(playing) {
    musicPlaying = playing;
    btnMusic.classList.toggle("playing", playing);
    btnMusic.setAttribute("aria-pressed", playing ? "true" : "false");
}

async function tryPlayMusic(silent = false) {
    if (!ACTIVE_CONFIG.musicSrc) return;
    try {
        await bgMusic.play();
        setMusicUI(true);
    } catch {
        setMusicUI(false);
        if (!silent) showToast("Chạm biểu tượng nốt nhạc ♪ để bật nhạc.");
    }
}

// Nhạc LUÔN BẬT: tự phát ngay khi mở trang; nếu trình duyệt chặn autoplay thì phát
// ngay ở lần chạm/bấm/gõ phím đầu tiên. Chỉ tắt khi người dùng bấm nút nốt nhạc.
let userMuted = false;

btnMusic.addEventListener("click", (e) => {
    e.stopPropagation();
    if (musicPlaying) {
        userMuted = true;
        bgMusic.pause();
        setMusicUI(false);
    } else {
        userMuted = false;
        tryPlayMusic(false, true);
    }
});

let firstTouch = false;
const kickMusic = (e) => {
    if (userMuted || musicPlaying) return;
    if (e && e.target && e.target.closest && e.target.closest("#btn-music")) return;
    tryPlayMusic(true);
};
["pointerdown", "touchstart", "click", "keydown"].forEach((ev) =>
    window.addEventListener(ev, kickMusic, { passive: true, capture: true })
);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !userMuted && !musicPlaying) {
        tryPlayMusic(true);
    }
});
bgMusic.addEventListener("pause", () => { if (!bgMusic.ended) setMusicUI(false); });
bgMusic.addEventListener("playing", () => setMusicUI(true));


btnAuto.addEventListener("click", (e) => {
    e.stopPropagation();
    autoMode = !autoMode;
    updateAutoButtonUI();
    if (autoMode) {
        if (currentScene !== "meteor" && isUnlocked) scheduleNextAuto();
        showToast("Đã bật Auto tự chạy", 1800);
    } else {
        clearTimeout(autoTimer);
        showToast("Tự chọn · Chạm màn hình để qua cảnh", 2200);
    }
});

btnCloseLetter.addEventListener("click", () => triggerCardToStarburst({ fromAuto: autoMode }));
btnCloseZoom.addEventListener("click", closePhotoZoom);
photoZoomOverlay.addEventListener("click", (e) => { if (e.target === photoZoomOverlay) closePhotoZoom(); });

// ==========================================
// MULTI-TOUCH PINCH-TO-ZOOM (Mobile) + ORBIT DRAG (Mouse/Touch)
// ==========================================
const activePointers = new Map();
let isDragging = false;
let dragMoved = false;
let wasMultiTouch = false;
let prevPinchDist = 0;

function getPinchDistance() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}

container.addEventListener("pointerdown", (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (container.setPointerCapture) {
        try { container.setPointerCapture(e.pointerId); } catch {}
    }

    if (activePointers.size === 1) {
        isDragging = true;
        dragMoved = false;
        wasMultiTouch = false;
    } else if (activePointers.size >= 2) {
        isDragging = false;
        wasMultiTouch = true;
        dragMoved = true;
        prevPinchDist = getPinchDistance();
    }
});

container.addEventListener("pointermove", (e) => {
    const prev = activePointers.get(e.pointerId);
    if (!prev) return;

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (activePointers.size >= 2) {
        const dist = getPinchDistance();
        if (prevPinchDist > 0 && dist > 0) {
            const deltaDist = dist - prevPinchDist;
            targetCamZ = THREE.MathUtils.clamp(targetCamZ - deltaDist * 0.055, 9, 52);
        }
        prevPinchDist = dist;
        return;
    }

    if (isDragging) {
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
        userRotY += dx * 0.0065;
        userRotX = THREE.MathUtils.clamp(userRotX + dy * 0.0045, -0.45, 0.55);
    }
});

function handlePointerFinish(e) {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);

    if (activePointers.size < 2) {
        prevPinchDist = 0;
    }
    if (activePointers.size > 0) return;

    const shouldTap = isDragging && !dragMoved && !wasMultiTouch;
    isDragging = false;
    wasMultiTouch = false;
    if (!shouldTap || !isUnlocked) return;

    if (photoGallery.count > 0 && (currentScene === "tree" || currentScene === "heart")) {
        const hitIdx = photoGallery.pickAt(e.clientX, e.clientY, camera);
        if (hitIdx >= 0) {
            openPhotoZoom(hitIdx);
            return;
        }
    }
    if (!autoMode) advanceManualStep();
}

container.addEventListener("pointerup", handlePointerFinish);
container.addEventListener("pointercancel", handlePointerFinish);

container.addEventListener("wheel", (e) => {
    targetCamZ = THREE.MathUtils.clamp(targetCamZ + e.deltaY * 0.012, 9, 52);
}, { passive: true });

// ==========================================
// HAND GESTURE AI (High Accuracy 3D Landmarks)
// ==========================================
let handEnabled = false, handLoading = false;

function highlightGestureGuide(gesture) {
    gestureGuideItems.forEach((li) => li.classList.toggle("active-gesture", li.dataset.gesture === gesture));
}

const handTracker = new HandTracker({
    videoEl: handVideo,
    canvasEl: handCanvas,
    onStatus: (msg) => { gestureStatus.textContent = msg; },
    onError: (errMsg) => {
        showToast(errMsg, 4200);
        handEnabled = false; handLoading = false;
        btnHand.classList.remove("active", "loading");
        handHud.classList.add("hidden");
        if (autoMode && isUnlocked) scheduleNextAuto();
    },
    onUpdate: ({ gesture, triggered }) => {
        highlightGestureGuide(gesture);
        if (!isUnlocked) return;
        if (!triggered) return;

        autoMode = false;
        updateAutoButtonUI();
        clearTimeout(autoTimer);

        if (gesture === "FIST") {
            closePhotoZoom();
            enterScene("tree", { replayBuild: currentScene !== "tree" });
            showToast("✊ Cây thông 3D", 1600);
        } else if (gesture === "THUMBS_UP") {
            closePhotoZoom();
            enterScene("meteor", { fromAuto: false });
            showToast("👍 Sao băng", 1600);
        } else if (gesture === "OPEN_PALM") {
            closePhotoZoom();
            enterScene("starburst", { fromAuto: false });
            showToast("🖐️ Bung sao", 1600);
        } else if (gesture === "PEACE") {
            closePhotoZoom();
            enterScene("text", { advanceText: currentScene === "text" });
            showToast("✌️ Chữ 3D", 1600);
        } else if (gesture === "PINCH") {
            closePhotoZoom();
            enterScene("heart", { fromAuto: false });
            showToast("👌 Trái tim Halo 3D", 1600);
        }
    }
});

btnHand.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (handLoading) return;
    if (handEnabled) {
        handTracker.stop();
        handEnabled = false;
        highlightGestureGuide("NONE");
        btnHand.classList.remove("active");
        handHud.classList.add("hidden");
        if (autoMode && isUnlocked) scheduleNextAuto();
        showToast(autoMode ? "Đã tắt camera tay · Tự động tiếp tục" : "Đã tắt camera tay", 2000);
        return;
    }
    handLoading = true;
    btnHand.classList.add("loading");
    handHud.classList.remove("hidden");
    const ok = await handTracker.start();
    handLoading = false;
    btnHand.classList.remove("loading");
    if (ok) {
        handEnabled = true;
        btnHand.classList.add("active");
        gestureStatus.textContent = GESTURE_LABELS.NONE;
        showToast("Đã bật điều khiển tay AI ✨", 2200);
    }
});

// ==========================================
// 4-DIGIT PASSCODE GATE (Only for locked shared links)
// ==========================================
function setupPasscodeGate(expectedPin, hintText) {
    isUnlocked = false;
    introOverlay.classList.remove("visible");
    passcodeGate.classList.remove("hidden");
    if (hintText) {
        passcodeHint.textContent = `Gợi ý: ${hintText}`;
        passcodeHint.classList.remove("hidden");
    }

    let entered = "";
    const refreshDots = () => {
        passcodeDots.forEach((dot, idx) => dot.classList.toggle("filled", idx < entered.length));
    };

    const submitPin = () => {
        if (entered === expectedPin) {
            passcodeError.textContent = "";
            passcodeGate.classList.add("hidden");
            isUnlocked = true;
            firstTouch = true;
            if (!userMuted) tryPlayMusic(true);
            enterScene("tree", { fromAuto: false, replayBuild: true });
            return;
        }
        passcodeError.textContent = "Mật mã chưa đúng, thử lại nhé ✨";
        passcodeCard.classList.remove("shake");
        void passcodeCard.offsetWidth;
        passcodeCard.classList.add("shake");
        setTimeout(() => {
            entered = "";
            refreshDots();
        }, 320);
    };

    const pressKey = (k) => {
        if (isUnlocked) return;
        passcodeError.textContent = "";
        if (k === "clear") entered = "";
        else if (k === "back") entered = entered.slice(0, -1);
        else if (/^\d$/.test(k) && entered.length < 4) entered += k;
        refreshDots();
        if (entered.length === 4) setTimeout(submitPin, 120);
    };

    passcodeKeys.forEach((btn) => btn.addEventListener("click", () => pressKey(btn.dataset.key)));
    window.addEventListener("keydown", (e) => {
        if (isUnlocked) return;
        if (/^\d$/.test(e.key)) pressKey(e.key);
        else if (e.key === "Backspace") pressKey("back");
        else if (e.key === "Escape") pressKey("clear");
    });
}

// ==========================================
// RENDER LOOP
// ==========================================
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    mainUniforms.uTime.value = elapsed;
    if (buildActive && isUnlocked) {
        buildTime += dt * 1.15;
        if (buildTime >= 8.0) { buildTime = 8.0; buildActive = false; }
    }
    mainUniforms.uBuildTime.value = buildTime;
    mainUniforms.uUseLighting.value += (targetLighting - mainUniforms.uUseLighting.value) * (1 - Math.exp(-3.6 * dt));

    const desiredOffsetY = currentScene === "tree" ? -0.45 : 0;
    sceneOffsetY += (desiredOffsetY - sceneOffsetY) * (1 - Math.exp(-4.0 * dt));
    worldGroup.position.set(0, sceneOffsetY, 0);
    camera.position.z += (targetCamZ - camera.position.z) * (1 - Math.exp(-3.6 * dt));

    if (cameraShake > 0.002) {
        camera.position.x = (Math.random() - 0.5) * cameraShake * 1.4;
        camera.position.y = BASE_CAM_Y + (Math.random() - 0.5) * cameraShake * 1.4;
        cameraShake *= Math.pow(0.84, dt * 60);
    } else {
        cameraShake = 0;
        camera.position.x *= 0.85;
        camera.position.y += (BASE_CAM_Y - camera.position.y) * 0.1;
    }

    if (currentScene === "meteor") {
        meteorElapsed += dt;
        meteorShowerTick += dt;
        if (!meteorImpacted && meteorShowerTick > 0.18) {
            meteorShowerTick = 0;
            effects.spawnShootingStar(PALETTES[dominantPalette].accentHex, Math.random() < 0.45);
        }
        const impactT = 1.42;
        if (!meteorImpacted) {
            const p = Math.min(1, meteorElapsed / impactT);
            effects.updateHeroMeteor(p, PALETTES[dominantPalette].accentHex);
            if (p >= 1) {
                meteorImpacted = true;
                effects.setHeroMeteorVisible(false);
                triggerFlash();
                cameraShake = 0.52;
                applyRadialBlast(0, 0.65, 0, 15.5);
                effects.spawnImpactSparks(0, 0.65, 0);
                const fwCols = PALETTES[dominantPalette].fwColors;
                effects.spawnFirework(0, 0.8, 0, fwCols);
                effects.spawnFirework(-3.2, 2.2, -1.5, fwCols);
                effects.spawnFirework(3.2, 2.2, -1.5, fwCols);
                setShapeTargets(shapes.starburst);
                targetLighting = 0.4;
                setTimeout(() => {
                    if (currentScene === "meteor") enterScene("letter", { fromAuto: autoMode });
                }, 520);
            }
        }
    }

    if (currentScene === "text") {
        const wrapped = ((worldRotY + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        worldRotY = wrapped * 0.88;
        userRotY *= 0.92; userRotX *= 0.92;
        worldGroup.rotation.set(Math.sin(elapsed * 0.45) * 0.03 + userRotX, Math.sin(elapsed * 0.65) * 0.09 + userRotY, 0);
    } else if (currentScene === "starburst" || currentScene === "letter") {
        worldRotY += dt * 0.12;
        worldGroup.rotation.set(userRotX, worldRotY + userRotY, 0);
    } else {
        worldRotY += dt * (currentScene === "heart" ? 0.26 : 0.28);
        worldGroup.rotation.set(userRotX, worldRotY + userRotY, 0);
    }

    if (currentScene === "heart") {
        mainPoints.scale.setScalar(1 + Math.pow(Math.max(0, Math.sin(elapsed * 3.1)), 6) * 0.055);
    } else {
        mainPoints.scale.lerp(new THREE.Vector3(1, 1, 1), 0.08);
    }

    const cycleSec = Math.max(4, Number(ACTIVE_CONFIG.paletteCycleSeconds) || 10);
    const palPos = (startPalIdx + elapsed / cycleSec) % PALETTE_ORDER.length;
    const idxA = Math.floor(palPos), idxB = (idxA + 1) % PALETTE_ORDER.length;
    const blend = smoothstep(0.62, 1.0, palPos - idxA);
    const keyA = PALETTE_ORDER[idxA], keyB = PALETTE_ORDER[idxB];
    const activeDomKey = blend >= 0.5 ? keyB : keyA;

    if (activeDomKey !== dominantPalette) {
        dominantPalette = activeDomKey;
        document.documentElement.dataset.theme = dominantPalette;
    }

    const colorSceneKey = (currentScene === "meteor" && !meteorImpacted)
        ? "tree"
        : (currentScene === "letter" || currentScene === "meteor") ? "starburst" : currentScene;
    const bufA = shapes[colorSceneKey].colors[keyA] || shapes[colorSceneKey].colors.royal;
    const bufB = shapes[colorSceneKey].colors[keyB] || bufA;

    const posAttr = mainGeo.getAttribute("position");
    const colAttr = mainGeo.getAttribute("aColor");
    const normAttr = mainGeo.getAttribute("aNormal");
    const sizeAttr = mainGeo.getAttribute("aSize");
    const specAttr = mainGeo.getAttribute("aSpec");

    const pArr = posAttr.array, cArr = colAttr.array, nArr = normAttr.array, szArr = sizeAttr.array, spArr = specAttr.array;
    const morphRate = currentScene === "text" ? 5.6
        : currentScene === "starburst" ? 2.8
            : currentScene === "heart" ? 4.4
                : (currentScene === "meteor" && meteorImpacted) ? 1.65 : 3.9;
    const morphAlpha = 1 - Math.exp(-morphRate * dt);
    const attrAlpha = 1 - Math.exp(-5.0 * dt);
    const colAlpha = 1 - Math.exp(-7.5 * dt);
    const blastDrag = Math.exp(-2.8 * dt);
    const updateColorsNow = (++colorFrameTick % 2 === 0);

    for (let i = 0; i < MAIN_COUNT; i++) {
        const i3 = i * 3;
        const bx = blastVel[i3], by = blastVel[i3 + 1], bz = blastVel[i3 + 2];
        if (bx !== 0 || by !== 0 || bz !== 0) {
            pArr[i3] += bx * dt; pArr[i3 + 1] += by * dt; pArr[i3 + 2] += bz * dt;
            blastVel[i3] = bx * blastDrag; blastVel[i3 + 1] = by * blastDrag; blastVel[i3 + 2] = bz * blastDrag;
            if (Math.abs(blastVel[i3]) + Math.abs(blastVel[i3 + 1]) + Math.abs(blastVel[i3 + 2]) < 0.02) {
                blastVel[i3] = blastVel[i3 + 1] = blastVel[i3 + 2] = 0;
            }
        }
        pArr[i3] += (targetPos[i3] - pArr[i3]) * morphAlpha;
        pArr[i3 + 1] += (targetPos[i3 + 1] - pArr[i3 + 1]) * morphAlpha;
        pArr[i3 + 2] += (targetPos[i3 + 2] - pArr[i3 + 2]) * morphAlpha;

        nArr[i3] += (targetNorm[i3] - nArr[i3]) * attrAlpha;
        nArr[i3 + 1] += (targetNorm[i3 + 1] - nArr[i3 + 1]) * attrAlpha;
        nArr[i3 + 2] += (targetNorm[i3 + 2] - nArr[i3 + 2]) * attrAlpha;

        szArr[i] += (targetSize[i] - szArr[i]) * attrAlpha;
        spArr[i] += (targetSpec[i] - spArr[i]) * attrAlpha;

        if (updateColorsNow) {
            const tr = bufA[i3] + (bufB[i3] - bufA[i3]) * blend;
            const tg = bufA[i3 + 1] + (bufB[i3 + 1] - bufA[i3 + 1]) * blend;
            const tb = bufA[i3 + 2] + (bufB[i3 + 2] - bufA[i3 + 2]) * blend;
            cArr[i3] += (tr - cArr[i3]) * colAlpha;
            cArr[i3 + 1] += (tg - cArr[i3 + 1]) * colAlpha;
            cArr[i3 + 2] += (tb - cArr[i3 + 2]) * colAlpha;
        }
    }
    posAttr.needsUpdate = true; normAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true; specAttr.needsUpdate = true;
    if (updateColorsNow) colAttr.needsUpdate = true;

    photoGallery.update(dt, elapsed, (isUnlocked && photoGallery.count > 0 && (currentScene === "tree" || currentScene === "heart")) ? currentScene : "none", camera, worldGroup);

    if (isUnlocked && elapsed - lastFireworkTime > (currentScene === "starburst" ? 1.8 : 4.2)) {
        lastFireworkTime = elapsed;
        effects.spawnFirework((Math.random() - 0.5) * 20, 4.8 + Math.random() * 5.2, -7 - Math.random() * 8, PALETTES[dominantPalette].fwColors);
    }
    if (isUnlocked && currentScene !== "meteor" && elapsed - lastStarTime > (currentScene === "starburst" ? 1.2 : 4.5)) {
        lastStarTime = elapsed;
        effects.spawnShootingStar(PALETTES[dominantPalette].accentHex, false);
    }
    effects.update(dt, elapsed);

    renderer.render(scene, camera);
}

let resizeTextTimer = 0;
window.addEventListener("resize", () => {
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    mainUniforms.uPixelRatio.value = pr;
    targetCamZ = getResponsiveCamZ(currentScene);
    photoGallery.recomputeLanes();
    if (currentScene === "text") {
        clearTimeout(resizeTextTimer);
        resizeTextTimer = setTimeout(() => {
            if (currentScene !== "text") return;
            rebuildTextShape(shapes, (ACTIVE_CONFIG.morphTexts && ACTIVE_CONFIG.morphTexts[textIndex]) || "Giáng Sinh an lành ✨");
            setShapeTargets(shapes.text);
        }, 120);
    }
});

// ==========================================
// BOOTSTRAP (Check shared #d=... link; default stays owner's config with NO lock)
// ==========================================
async function init() {
    updateAutoButtonUI();
    const shared = await readSharePayloadFromUrl();
    if (!shared) tryPlayMusic(true);

    if (shared) {
        const legacyYouTubeId = getYouTubeVideoId(shared.m);
        const externalYouTubeId = getYouTubeVideoId(shared.yt)
            || getYouTubeVideoId(`youtube:${String(shared.yt || "")}`)
            || legacyYouTubeId;
        if (legacyYouTubeId) shared.m = "last-christmas";
        if (externalYouTubeId) {
            youtubeLink.href = `https://www.youtube.com/watch?v=${externalYouTubeId}`;
            youtubeLink.classList.remove("hidden");
        }
        if (shared.t) ACTIVE_CONFIG.introHeading = String(shared.t);
        if (Array.isArray(shared.s) && shared.s.length) ACTIVE_CONFIG.introSubtitles = shared.s.map(String);
        if (shared.lt) ACTIVE_CONFIG.letterTitle = String(shared.lt);
        if (shared.l) ACTIVE_CONFIG.letterMessage = String(shared.l);
        if (Array.isArray(shared.w) && shared.w.length) ACTIVE_CONFIG.morphTexts = shared.w.map(String);
        if (shared.m) ACTIVE_CONFIG.musicSrc = String(shared.m);
        if (shared.pl && PALETTES[shared.pl]) {
            ACTIVE_CONFIG.defaultPalette = shared.pl;
            startPalIdx = PALETTE_ORDER.indexOf(shared.pl);
            dominantPalette = shared.pl;
            document.documentElement.dataset.theme = dominantPalette;
        }
        applyConfigToDOM();
        rebuildTextShape(shapes, (ACTIVE_CONFIG.morphTexts && ACTIVE_CONFIG.morphTexts[0]) || "Giáng Sinh an lành ✨");
        tryPlayMusic(true);

        if (Array.isArray(shared.ph) && shared.ph.length) {
            await photoGallery.addPhotoSources(shared.ph);
        }

        if (shared.p && /^\d{4}$/.test(String(shared.p))) {
            setupPasscodeGate(String(shared.p), shared.h ? String(shared.h) : "");
            animate();
            return;
        }
    }

    enterScene("tree", { fromAuto: false, replayBuild: true });
    animate();
}

init();

// ==========================================
// HAND TRACKER (MediaPipe Tasks Vision - High Accuracy 3D Landmark Engine)
// - Uses worldLandmarks (3D real-world coordinates) for joint angle precision
// - Majority vote smoothing over last 6 frames + debounce to eliminate jitter
// - Anti-confusion rules separating FIST (✊) vs PINCH (👌) vs THUMBS_UP (👍)
// ==========================================

const VISION_BUNDLE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
const WASM_BASE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
    [0, 5], [5, 6], [6, 7], [7, 8],       // Index
    [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
    [9, 13], [13, 14], [14, 15], [15, 16],// Ring
    [13, 17], [17, 18], [18, 19], [19, 20],// Pinky
    [0, 17]                                // Palm base
];

export const GESTURE_LABELS = {
    NONE: "Chờ tay...",
    FIST: "✊ Cây thông 3D",
    THUMBS_UP: "👍 Sao băng & Thiệp",
    OPEN_PALM: "🖐️ Vô số sao & xoay",
    PEACE: "✌️ Chữ chúc mừng 3D",
    PINCH: "👌 Trái tim & ảnh"
};

function dist3D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
}

function jointAngleDeg(a, b, c) {
    const abx = a.x - b.x, aby = a.y - b.y, abz = (a.z || 0) - (b.z || 0);
    const cbx = c.x - b.x, cby = c.y - b.y, cbz = (c.z || 0) - (b.z || 0);
    const magAB = Math.hypot(abx, aby, abz);
    const magCB = Math.hypot(cbx, cby, cbz);
    if (magAB < 1e-6 || magCB < 1e-6) return 0;
    const cos = Math.max(-1, Math.min(1, (abx * cbx + aby * cby + abz * cbz) / (magAB * magCB)));
    return (Math.acos(cos) * 180) / Math.PI;
}

export class HandTracker {
    constructor({ videoEl, canvasEl, onUpdate, onStatus, onError }) {
        this.videoEl = videoEl;
        this.canvasEl = canvasEl;
        this.ctx = canvasEl.getContext("2d");
        this.onUpdate = onUpdate;
        this.onStatus = onStatus;
        this.onError = onError;

        this.handLandmarker = null;
        this.stream = null;
        this.running = false;
        this.rafId = 0;
        this.lastVideoTime = -1;

        this.smoothX = 0.5;
        this.smoothY = 0.5;

        // Temporal smoothing: majority vote over last 6 frames + 280ms stability
        this.history = [];
        this.historySize = 6;
        this.candidateGesture = "NONE";
        this.candidateSince = 0;
        this.activeGesture = "NONE";
        this.debounceMs = 280;
    }

    async loadModel() {
        if (this.handLandmarker) return;
        this.onStatus("Đang tải AI...");

        const vision = await import(VISION_BUNDLE_URL);
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_BASE_URL);

        const baseOptions = { modelAssetPath: MODEL_URL };
        const opts = {
            runningMode: "VIDEO",
            numHands: 1,
            minHandDetectionConfidence: 0.6,
            minHandPresenceConfidence: 0.6,
            minTrackingConfidence: 0.6
        };
        try {
            this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
                baseOptions: { ...baseOptions, delegate: "GPU" },
                ...opts
            });
        } catch {
            this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
                baseOptions: { ...baseOptions, delegate: "CPU" },
                ...opts
            });
        }
    }

    async start() {
        if (this.running) return true;

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.onError("Trình duyệt không hỗ trợ webcam. Hãy mở bằng HTTPS hoặc localhost.");
            return false;
        }

        try {
            this.onStatus("Xin quyền camera...");
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: "user"
                },
                audio: false
            });
            this.videoEl.srcObject = this.stream;
            await this.videoEl.play();

            await this.loadModel();

            this.running = true;
            this.activeGesture = "NONE";
            this.candidateGesture = "NONE";
            this.history = [];
            this.lastVideoTime = -1;
            this.onStatus(GESTURE_LABELS.NONE);
            this.loop();
            return true;
        } catch (err) {
            this.stop();
            const name = err && err.name;
            if (name === "NotAllowedError" || name === "PermissionDeniedError") {
                this.onError("Bạn đã từ chối quyền Camera. Hãy cho phép truy cập Camera để điều khiển bằng tay.");
            } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
                this.onError("Không tìm thấy webcam trên thiết bị này.");
            } else {
                this.onError("Không thể khởi tạo AI nhận diện tay. Kiểm tra kết nối mạng và thử lại.");
            }
            return false;
        }
    }

    stop() {
        this.running = false;
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = 0;
        }
        if (this.stream) {
            this.stream.getTracks().forEach((track) => track.stop());
            this.stream = null;
        }
        if (this.videoEl) this.videoEl.srcObject = null;
        if (this.ctx) this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
        this.activeGesture = "NONE";
        this.candidateGesture = "NONE";
        this.history = [];
    }

    /**
     * Uses 3D worldLandmarks (metric scale) when available for angle-invariant classification.
     * Falls back seamlessly to normalized 2D landmarks.
     */
    classifyGesture(lm3d, lm2d) {
        const lm = lm3d || lm2d;
        const wrist = lm[0];
        const palmScale = Math.max(0.04, dist3D(wrist, lm[9]));

        const fingerState = (mcpIdx, pipIdx, dipIdx, tipIdx) => {
            const pipAngle = jointAngleDeg(lm[mcpIdx], lm[pipIdx], lm[tipIdx]);
            const dipAngle = jointAngleDeg(lm[pipIdx], lm[dipIdx], lm[tipIdx]);
            const dTip = dist3D(wrist, lm[tipIdx]);
            const dPip = dist3D(wrist, lm[pipIdx]);
            const dMcp = dist3D(wrist, lm[mcpIdx]);

            const extended = pipAngle > 148 && dipAngle > 142 && dTip > dPip * 1.06;
            const folded = pipAngle < 126 || dTip < dMcp * 1.28;
            return { extended, folded, pipAngle };
        };

        const index = fingerState(5, 6, 7, 8);
        const middle = fingerState(9, 10, 11, 12);
        const ring = fingerState(13, 14, 15, 16);
        const pinky = fingerState(17, 18, 19, 20);

        const thumbAngle = jointAngleDeg(lm[1], lm[2], lm[4]);
        const thumbSpread = dist3D(lm[4], lm[17]) / palmScale;
        const thumbExtended = thumbAngle > 138 && thumbSpread > 0.88;

        // 1. THUMBS_UP (👍): thumb straight & clearly above index MCP in screen Y, 4 fingers curled
        const thumbTip2d = lm2d[4];
        const indexMcp2d = lm2d[5];
        const wrist2d = lm2d[0];
        const palm2d = Math.max(0.05, Math.hypot(wrist2d.x - lm2d[9].x, wrist2d.y - lm2d[9].y));
        const thumbPointingUp = thumbTip2d.y < indexMcp2d.y - palm2d * 0.16 && thumbTip2d.y < wrist2d.y - palm2d * 0.42;
        if (thumbAngle > 135 && thumbPointingUp && index.folded && middle.folded && ring.folded && pinky.folded) {
            return "THUMBS_UP";
        }

        // 2. PINCH (👌): thumb tip & index tip close together AND at least one other finger is NOT tightly folded
        // (prevents confusing a closed FIST with PINCH!)
        const pinchRatio = dist3D(lm[4], lm[8]) / palmScale;
        const otherFingersOpen = !middle.folded || !ring.folded || !pinky.folded;
        if (pinchRatio < 0.34 && otherFingersOpen) {
            return "PINCH";
        }

        // 3. PEACE (✌️): index + middle straight & clearly spread apart, ring + pinky folded
        const vSpread = dist3D(lm[8], lm[12]) / palmScale;
        if (index.extended && middle.extended && vSpread > 0.22 && ring.folded && pinky.folded) {
            return "PEACE";
        }

        // 4. OPEN_PALM (🖐️): 4 fingers straight (or 3 straight + wide thumb)
        const extCount = (index.extended ? 1 : 0) + (middle.extended ? 1 : 0) + (ring.extended ? 1 : 0) + (pinky.extended ? 1 : 0);
        if (extCount >= 4 || (extCount >= 3 && thumbExtended)) {
            return "OPEN_PALM";
        }

        // 5. FIST (✊): all 4 fingers folded
        if (index.folded && middle.folded && ring.folded && pinky.folded) {
            return "FIST";
        }

        return "NONE";
    }

    pushVote(rawGesture) {
        this.history.push(rawGesture);
        if (this.history.length > this.historySize) this.history.shift();
        const counts = new Map();
        for (const g of this.history) {
            counts.set(g, (counts.get(g) || 0) + 1);
        }
        let best = "NONE";
        let bestCount = 0;
        for (const [g, c] of counts.entries()) {
            if (c > bestCount) { best = g; bestCount = c; }
        }
        return bestCount >= 4 ? best : "NONE";
    }

    drawLandmarks(lm) {
        const w = this.canvasEl.width;
        const h = this.canvasEl.height;
        const ctx = this.ctx;
        ctx.clearRect(0, 0, w, h);
        if (!lm) return;

        ctx.lineWidth = 2.2;
        ctx.strokeStyle = "rgba(255, 224, 240, 0.9)";
        ctx.shadowBlur = 7;
        ctx.shadowColor = "rgba(255, 160, 210, 0.75)";
        ctx.beginPath();
        for (const [a, b] of HAND_CONNECTIONS) {
            ctx.moveTo((1 - lm[a].x) * w, lm[a].y * h);
            ctx.lineTo((1 - lm[b].x) * w, lm[b].y * h);
        }
        ctx.stroke();

        ctx.shadowBlur = 5;
        for (let i = 0; i < lm.length; i++) {
            const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
            ctx.fillStyle = isTip ? "#ffffff" : "#ffd86b";
            ctx.beginPath();
            ctx.arc((1 - lm[i].x) * w, lm[i].y * h, isTip ? 3.8 : 2.4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.shadowBlur = 0;
    }

    loop = () => {
        if (!this.running) return;
        this.rafId = requestAnimationFrame(this.loop);

        const video = this.videoEl;
        if (!this.handLandmarker || video.readyState < 2) return;

        const now = performance.now();
        if (video.currentTime === this.lastVideoTime) return;
        this.lastVideoTime = video.currentTime;

        let result;
        try {
            result = this.handLandmarker.detectForVideo(video, now);
        } catch {
            return;
        }

        const lm2d = result && result.landmarks && result.landmarks[0];
        const lm3d = result && result.worldLandmarks && result.worldLandmarks[0];
        this.drawLandmarks(lm2d);

        let rawGesture = "NONE";
        if (lm2d) {
            const rawX = 1 - lm2d[9].x;
            const rawY = lm2d[9].y;
            this.smoothX += (rawX - this.smoothX) * 0.28;
            this.smoothY += (rawY - this.smoothY) * 0.28;
            rawGesture = this.classifyGesture(lm3d, lm2d);
        }

        const voted = this.pushVote(rawGesture);

        if (voted !== this.candidateGesture) {
            this.candidateGesture = voted;
            this.candidateSince = now;
        }

        let triggered = false;
        if (now - this.candidateSince >= this.debounceMs && voted !== this.activeGesture) {
            this.activeGesture = voted;
            triggered = voted !== "NONE";
            this.onStatus(GESTURE_LABELS[voted] || GESTURE_LABELS.NONE);
        }

        this.onUpdate({
            gesture: this.activeGesture,
            triggered,
            handX: this.smoothX,
            handY: this.smoothY
        });
    };
}

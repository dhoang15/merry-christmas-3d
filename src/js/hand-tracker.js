// ==========================================
// HAND TRACKER (MediaPipe Tasks Vision - Webcam AI)
// Lazy-loaded when the user enables "🖐️ Tương tác tay"
// ==========================================

const VISION_BUNDLE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
const WASM_BASE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

// MediaPipe 21-point hand skeleton connections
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

function dist2D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

export class HandTracker {
    /**
     * @param {object} options
     * @param {HTMLVideoElement} options.videoEl
     * @param {HTMLCanvasElement} options.canvasEl
     * @param {(payload: { gesture: string, triggered: boolean, handX: number, handY: number }) => void} options.onUpdate
     * @param {(msg: string) => void} options.onStatus
     * @param {(errMsg: string) => void} options.onError
     */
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

        // Smoothed hand position (0..1, mirrored X so moving right rotates right)
        this.smoothX = 0.5;
        this.smoothY = 0.5;

        // Gesture debounce (~350ms)
        this.candidateGesture = "NONE";
        this.candidateSince = 0;
        this.activeGesture = "NONE";
        this.debounceMs = 350;
    }

    async loadModel() {
        if (this.handLandmarker) return;
        this.onStatus("Đang tải AI...");

        const vision = await import(VISION_BUNDLE_URL);
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_BASE_URL);

        const baseOptions = { modelAssetPath: MODEL_URL };
        try {
            this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
                baseOptions: { ...baseOptions, delegate: "GPU" },
                runningMode: "VIDEO",
                numHands: 1,
                minHandDetectionConfidence: 0.55,
                minHandPresenceConfidence: 0.55,
                minTrackingConfidence: 0.5
            });
        } catch {
            // Fallback to CPU delegate when GPU WebGL delegate is unavailable
            this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
                baseOptions: { ...baseOptions, delegate: "CPU" },
                runningMode: "VIDEO",
                numHands: 1,
                minHandDetectionConfidence: 0.55,
                minHandPresenceConfidence: 0.55,
                minTrackingConfidence: 0.5
            });
        }
    }

    async start() {
        if (this.running) return true;

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.onError("Trình duyệt không hỗ trợ webcam. Hãy mở bằng localhost hoặc HTTPS.");
            return false;
        }

        try {
            this.onStatus("Xin quyền camera...");
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 320, height: 240, facingMode: "user" },
                audio: false
            });
            this.videoEl.srcObject = this.stream;
            await this.videoEl.play();

            await this.loadModel();

            this.running = true;
            this.activeGesture = "NONE";
            this.candidateGesture = "NONE";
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
        if (this.videoEl) {
            this.videoEl.srcObject = null;
        }
        if (this.ctx) {
            this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
        }
        this.activeGesture = "NONE";
        this.candidateGesture = "NONE";
    }

    classifyGesture(lm) {
        const wrist = lm[0];
        const thumbTip = lm[4];
        const thumbIp = lm[3];
        const thumbMcp = lm[2];

        const indexTip = lm[8], indexPip = lm[6];
        const middleTip = lm[12], middlePip = lm[10];
        const ringTip = lm[16], ringPip = lm[14];
        const pinkyTip = lm[20], pinkyPip = lm[18];

        // Scale-invariant extension checks using distance from wrist
        const palmScale = Math.max(0.08, dist2D(wrist, lm[9]));
        const isExtended = (tip, pip) => dist2D(wrist, tip) > dist2D(wrist, pip) + palmScale * 0.14;
        const isFolded = (tip, pip) => dist2D(wrist, tip) < dist2D(wrist, pip) + palmScale * 0.08;

        const indexExt = isExtended(indexTip, indexPip);
        const middleExt = isExtended(middleTip, middlePip);
        const ringExt = isExtended(ringTip, ringPip);
        const pinkyExt = isExtended(pinkyTip, pinkyPip);

        const indexFold = isFolded(indexTip, indexPip);
        const middleFold = isFolded(middleTip, middlePip);
        const ringFold = isFolded(ringTip, ringPip);
        const pinkyFold = isFolded(pinkyTip, pinkyPip);

        const pinchDist = dist2D(thumbTip, indexTip);

        // 1. PINCH (👌): thumb tip & index tip close together
        if (pinchDist < 0.055) {
            return "PINCH";
        }

        // 2. THUMBS_UP (👍): thumb pointing upward above wrist & MCP, 4 fingers curled
        const thumbUp = thumbTip.y < thumbIp.y - 0.025 &&
            thumbTip.y < thumbMcp.y - 0.045 &&
            thumbTip.y < wrist.y - 0.09;
        if (thumbUp && indexFold && middleFold && ringFold && pinkyFold) {
            return "THUMBS_UP";
        }

        // 3. PEACE (✌️): index + middle extended, ring + pinky folded
        if (indexExt && middleExt && ringFold && pinkyFold) {
            return "PEACE";
        }

        // 4. OPEN_PALM (🖐️): 4 fingers (or >=3 fingers + wide thumb) extended
        const extCount = (indexExt ? 1 : 0) + (middleExt ? 1 : 0) + (ringExt ? 1 : 0) + (pinkyExt ? 1 : 0);
        const thumbWide = dist2D(thumbTip, lm[17]) > palmScale * 0.85;
        if (extCount >= 4 || (extCount >= 3 && thumbWide)) {
            return "OPEN_PALM";
        }

        // 5. FIST (✊): all 4 fingers folded
        if (indexFold && middleFold && ringFold && pinkyFold) {
            return "FIST";
        }

        return "NONE";
    }

    drawLandmarks(lm) {
        const w = this.canvasEl.width;
        const h = this.canvasEl.height;
        const ctx = this.ctx;
        ctx.clearRect(0, 0, w, h);

        if (!lm) return;

        // Draw bones (mirrored X to match flipped video preview)
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = "rgba(255, 198, 227, 0.88)";
        ctx.shadowBlur = 8;
        ctx.shadowColor = "rgba(255, 126, 179, 0.8)";
        ctx.beginPath();
        for (const [a, b] of HAND_CONNECTIONS) {
            const p1 = lm[a];
            const p2 = lm[b];
            ctx.moveTo((1 - p1.x) * w, p1.y * h);
            ctx.lineTo((1 - p2.x) * w, p2.y * h);
        }
        ctx.stroke();

        // Draw 21 landmark dots
        ctx.shadowBlur = 6;
        for (let i = 0; i < lm.length; i++) {
            const p = lm[i];
            const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
            ctx.fillStyle = isTip ? "#ffffff" : "#ff8ec7";
            ctx.beginPath();
            ctx.arc((1 - p.x) * w, p.y * h, isTip ? 3.8 : 2.5, 0, Math.PI * 2);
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

        const landmarks = result && result.landmarks && result.landmarks[0];
        this.drawLandmarks(landmarks);

        let rawGesture = "NONE";
        if (landmarks) {
            // Track mirrored palm center (landmark 9) with EMA smoothing
            const rawX = 1 - landmarks[9].x;
            const rawY = landmarks[9].y;
            this.smoothX += (rawX - this.smoothX) * 0.25;
            this.smoothY += (rawY - this.smoothY) * 0.25;
            rawGesture = this.classifyGesture(landmarks);
        }

        // Debounce transitions to prevent flicker
        if (rawGesture !== this.candidateGesture) {
            this.candidateGesture = rawGesture;
            this.candidateSince = now;
        }

        let triggered = false;
        if (now - this.candidateSince >= this.debounceMs && rawGesture !== this.activeGesture) {
            this.activeGesture = rawGesture;
            triggered = rawGesture !== "NONE";
            this.onStatus(GESTURE_LABELS[rawGesture] || GESTURE_LABELS.NONE);
        }

        this.onUpdate({
            gesture: this.activeGesture,
            triggered,
            handX: this.smoothX,
            handY: this.smoothY
        });
    };
}

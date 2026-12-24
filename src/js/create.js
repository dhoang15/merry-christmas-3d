import { encodeSharePayload } from "./share-codec.js";
import { PLAYLIST, RANDOM_MUSIC, resolveMusicSrc } from "./playlist.js";
import { drawQrBouquetCard as paintBouquet } from "./qr-bouquet.js";

function drawQrBouquetCard(url, title, locked) {
    const ok = paintBouquet(qrCanvas, url, title, locked);
    if (!ok) showToast("Chưa tải được thư viện QR. Vui lòng thử lại.");
    return ok;
}

// ==========================================
// CREATOR PAGE LOGIC (/create.html)
// Generates private shareable links & Romantic Envelope QR Cards
// ==========================================

const form = document.getElementById("creator-form");
const inputTitle = document.getElementById("input-title");
const inputSubtitles = document.getElementById("input-subtitles");
const togglePasscode = document.getElementById("toggle-passcode");
const passcodeFields = document.getElementById("passcode-fields");
const inputPasscode = document.getElementById("input-passcode");
const inputHint = document.getElementById("input-hint");
const inputLetterTitle = document.getElementById("input-letter-title");
const inputLetter = document.getElementById("input-letter");
const letterCount = document.getElementById("letter-count");
const inputWishes = document.getElementById("input-wishes");
const inputPhotos = document.getElementById("input-photos");
const btnPickPhotos = document.getElementById("btn-pick-photos");
const photoPreviewList = document.getElementById("photo-preview-list");
const inputPhotoUrls = document.getElementById("input-photo-urls");
const selectMusic = document.getElementById("select-music");
const inputCustomMusic = document.getElementById("input-custom-music");
const resultPanel = document.getElementById("result-panel");
const outputLink = document.getElementById("output-link");
const linkSizeWarn = document.getElementById("link-size-warn");
const btnCopyLink = document.getElementById("btn-copy-link");
const btnPreviewLink = document.getElementById("btn-preview-link");
const btnOpenQr = document.getElementById("btn-open-qr");
const qrModal = document.getElementById("qr-modal");
const btnCloseQr = document.getElementById("btn-close-qr");
const qrCanvas = document.getElementById("qr-card-canvas");
const qrNote = document.getElementById("qr-note");
const btnDownloadQr = document.getElementById("btn-download-qr");
const toastEl = document.getElementById("creator-toast");

let uploadedPhotos = []; // { dataUrl, name }
let generatedFullUrl = "";
let generatedQrUrl = "";
let lastPayloadMeta = { title: "Merry Christmas", locked: false };

let toastTimer = 0;
function showToast(msg, duration = 2400) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), duration);
}

// Live character count
function updateCounter() {
    letterCount.textContent = String(inputLetter.value.length);
}
inputLetter.addEventListener("input", updateCounter);
updateCounter();

// Passcode toggle
togglePasscode.addEventListener("change", () => {
    passcodeFields.classList.toggle("hidden", !togglePasscode.checked);
    if (togglePasscode.checked) inputPasscode.focus();
});

inputPasscode.addEventListener("input", () => {
    inputPasscode.value = inputPasscode.value.replace(/\D/g, "").slice(0, 4);
});

// Music selector (playlist + random + custom URL)
const musicPreview = document.getElementById("music-preview");
const customOpt = selectMusic.querySelector('option[value="custom"]');
PLAYLIST.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = `♪ ${t.title}`;
    selectMusic.insertBefore(opt, customOpt);
});
selectMusic.value = RANDOM_MUSIC;
selectMusic.addEventListener("change", () => {
    inputCustomMusic.classList.toggle("hidden", selectMusic.value !== "custom");
    if (selectMusic.value !== "custom") {
        musicPreview.src = resolveMusicSrc(selectMusic.value);
    }
});
musicPreview.src = resolveMusicSrc(RANDOM_MUSIC);

// Compress local image to lightweight WebP/JPEG dataURL so it fits inside share links
function compressImage(file, maxEdge = 240, quality = 0.62) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height));
                const w = Math.max(1, Math.round(img.width * ratio));
                const h = Math.max(1, Math.round(img.height * ratio));
                const c = document.createElement("canvas");
                c.width = w;
                c.height = h;
                const ctx = c.getContext("2d");
                ctx.drawImage(img, 0, 0, w, h);
                let url = c.toDataURL("image/webp", quality);
                if (!url.startsWith("data:image/webp")) {
                    url = c.toDataURL("image/jpeg", quality);
                }
                resolve({ dataUrl: url, name: file.name.replace(/\.[^.]+$/, "") || "Noel" });
            };
            img.onerror = () => resolve(null);
            img.src = reader.result;
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
    });
}

function renderThumbnails() {
    photoPreviewList.innerHTML = "";
    uploadedPhotos.forEach((item, idx) => {
        const wrap = document.createElement("div");
        wrap.className = "photo-thumb";
        const img = document.createElement("img");
        img.src = item.dataUrl;
        img.alt = item.name;
        const del = document.createElement("button");
        del.type = "button";
        del.textContent = "×";
        del.setAttribute("aria-label", "Xóa ảnh");
        del.addEventListener("click", () => {
            uploadedPhotos.splice(idx, 1);
            renderThumbnails();
        });
        wrap.append(img, del);
        photoPreviewList.appendChild(wrap);
    });
}

btnPickPhotos.addEventListener("click", () => inputPhotos.click());
inputPhotos.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (!files.length) return;
    showToast("Đang nén ảnh...", 1600);
    for (const f of files) {
        if (uploadedPhotos.length >= 6) break;
        const res = await compressImage(f, 240, 0.62);
        if (res) uploadedPhotos.push(res);
    }
    renderThumbnails();
    inputPhotos.value = "";
    showToast(`Đã thêm ${uploadedPhotos.length} ảnh Polaroid ✨`);
});

function buildBaseUrl() {
    const url = new URL(window.location.href);
    const dir = url.pathname.replace(/[^/]*$/, "");
    return `${url.origin}${dir}`;
}

function buildPayload(includeLocalDataPhotos = true) {
    const title = inputTitle.value.trim() || "Merry Christmas";
    const subtitles = inputSubtitles.value.split("\n").map((s) => s.trim()).filter(Boolean);
    const letterTitle = inputLetterTitle.value.trim() || "MERRY CHRISTMAS";
    const letter = inputLetter.value.trim();
    const wishes = inputWishes.value.split("\n").map((s) => s.trim()).filter(Boolean);
    const music = selectMusic.value === "custom" ? inputCustomMusic.value.trim() : selectMusic.value;

    const payload = { t: title };
    if (subtitles.length) payload.s = subtitles;
    if (letterTitle) payload.lt = letterTitle;
    if (letter) payload.l = letter;
    if (wishes.length) payload.w = wishes;
    if (music) payload.m = music;

    if (togglePasscode.checked) {
        const pin = inputPasscode.value.trim();
        if (!/^\d{4}$/.test(pin)) return { error: "Vui lòng nhập đủ 4 chữ số cho mật mã!" };
        payload.p = pin;
        const hint = inputHint.value.trim();
        if (hint) payload.h = hint;
    }

    const urlPhotos = inputPhotoUrls.value.split("\n").map((s) => s.trim()).filter((s) => /^https?:\/\//i.test(s));
    const photos = [];
    if (includeLocalDataPhotos) {
        uploadedPhotos.forEach((p) => photos.push({ src: p.dataUrl, name: p.name }));
    }
    urlPhotos.forEach((u, i) => photos.push({ src: u, name: `Memory #${i + 1}` }));
    if (photos.length) payload.ph = photos;

    return { payload, title, locked: Boolean(payload.p) };
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const full = buildPayload(true);
    if (full.error) {
        showToast(full.error, 2800);
        inputPasscode.focus();
        return;
    }

    const base = buildBaseUrl();
    const fullCode = await encodeSharePayload(full.payload);
    generatedFullUrl = `${base}#d=${fullCode}`;
    lastPayloadMeta = { title: full.title, locked: full.locked };

    // Build QR-friendly URL (omit heavy inline base64 photos only if link exceeds QR scan limit)
    if (generatedFullUrl.length > 1500 && uploadedPhotos.length > 0) {
        const light = buildPayload(false);
        const lightCode = await encodeSharePayload(light.payload);
        generatedQrUrl = `${base}#d=${lightCode}`;
        linkSizeWarn.textContent = `Link kèm ảnh máy dài ${generatedFullUrl.length} ký tự (gửi tốt qua Messenger/Zalo). Khi tạo QR, hệ thống tự dùng bản gọn để điện thoại quét cực nhạy.`;
        linkSizeWarn.classList.remove("hidden");
    } else {
        generatedQrUrl = generatedFullUrl;
        linkSizeWarn.classList.add("hidden");
    }

    outputLink.value = generatedFullUrl;
    resultPanel.classList.remove("hidden");
    resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    showToast("Đã tạo link chia sẻ thành công! ✨");
});

btnCopyLink.addEventListener("click", async () => {
    if (!generatedFullUrl) return;
    try {
        await navigator.clipboard.writeText(generatedFullUrl);
        showToast("Đã copy link! Gửi ngay cho người thương 💌");
    } catch {
        outputLink.select();
        document.execCommand("copy");
        showToast("Đã copy link!");
    }
});

btnPreviewLink.addEventListener("click", () => {
    if (!generatedFullUrl) return;
    window.open(generatedFullUrl, "_blank", "noopener");
});

// ==========================================
// ROMANTIC ENVELOPE QR CARD GENERATOR (900×1180 PNG)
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

function drawSparkle(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.34;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawHollyCluster(ctx, x, y, scale, flip = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * flip, scale);
    // Leaves
    ctx.fillStyle = "#2d5a43";
    [-0.55, 0.55].forEach((rot) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(26, 0, 28, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
    // Berries
    ctx.fillStyle = "#c0394b";
    [[0, 0], [10, 8], [-8, 10]].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.beginPath();
        ctx.arc(bx - 2.2, by - 2.2, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c0394b";
    });
    ctx.restore();
}

function drawQrLetterCard(url, title, locked) {
    if (typeof window.qrcode !== "function") {
        showToast("Chưa tải được thư viện QR. Vui lòng thử lại.");
        return false;
    }
    qrCanvas.width = 900;
    qrCanvas.height = 1180;

    const W = qrCanvas.width;
    const H = qrCanvas.height;
    const ctx = qrCanvas.getContext("2d");

    // 1. Warm romantic winter backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#3b1525");
    bg.addColorStop(0.45, "#6a2239");
    bg.addColorStop(1, "#2a0e1b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Ambient warm golden glow behind envelope
    const aura = ctx.createRadialGradient(W / 2, H * 0.44, 40, W / 2, H * 0.44, 480);
    aura.addColorStop(0, "rgba(255, 224, 178, 0.34)");
    aura.addColorStop(0.55, "rgba(255, 160, 190, 0.12)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // Soft falling snow & golden sparkles
    for (let i = 0; i < 62; i++) {
        const sx = (i * 157 + 43) % W;
        const sy = (i * 223 + 29) % H;
        const sr = 1.8 + (i % 4) * 1.1;
        ctx.fillStyle = `rgba(255, 248, 240, ${(0.25 + (i % 5) * 0.12).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
    }
    [[118, 128, 14], [782, 148, 16], [96, 510, 11], [804, 470, 12], [150, 1085, 12], [760, 1068, 14]].forEach(([x, y, r]) => {
        drawSparkle(ctx, x, y, r, "rgba(253, 230, 138, 0.82)");
    });

    // 2. Envelope back body
    const envX = 95, envY = 602, envW = W - 190, envH = 420;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.48)";
    ctx.shadowBlur = 38;
    ctx.shadowOffsetY = 20;
    roundedRect(ctx, envX, envY, envW, envH, 24);
    ctx.fillStyle = "#5b172a";
    ctx.fill();
    ctx.restore();

    // Open top flap behind letter
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(envX + 12, envY + 6);
    ctx.lineTo(W / 2, envY - 190);
    ctx.lineTo(envX + envW - 12, envY + 6);
    ctx.closePath();
    ctx.fillStyle = "#7a2139";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(253, 224, 138, 0.45)";
    ctx.stroke();
    ctx.restore();

    // 3. Cream stationery letter emerging from envelope
    const letX = 148, letY = 112, letW = W - 296, letH = 740;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    const paper = ctx.createLinearGradient(0, letY, 0, letY + letH);
    paper.addColorStop(0, "#fffdf8");
    paper.addColorStop(1, "#f7efe0");
    roundedRect(ctx, letX, letY, letW, letH, 18);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.restore();

    // Dashed golden inner border
    ctx.save();
    roundedRect(ctx, letX + 20, letY + 20, letW - 40, letH - 40, 12);
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "rgba(184, 134, 58, 0.58)";
    ctx.stroke();
    ctx.restore();

    // Top holly corner accents
    drawHollyCluster(ctx, letX + 44, letY + 46, 0.72, 1);
    drawHollyCluster(ctx, letX + letW - 44, letY + 46, 0.72, -1);

    // Letter Heading
    ctx.save();
    ctx.fillStyle = "#b48236";
    ctx.font = "600 20px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✦  SPECIAL CHRISTMAS GIFT  ✦", W / 2, letY + 78);

    ctx.fillStyle = "#7f1d36";
    ctx.font = "italic 700 44px Georgia, 'Times New Roman', serif";
    const safeTitle = String(title || "Merry Christmas").slice(0, 26);
    ctx.fillText(safeTitle, W / 2, letY + 138, letW - 96);

    ctx.strokeStyle = "rgba(180, 130, 54, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, letY + 166);
    ctx.lineTo(W / 2 + 120, letY + 166);
    ctx.stroke();
    ctx.restore();

    // 4. Generate crisp high-contrast QR code
    const qr = window.qrcode(0, "M");
    qr.addData(url);
    qr.make();
    const modules = qr.getModuleCount();
    const qrSize = 360;
    const cell = qrSize / modules;
    const qrX = (W - qrSize) / 2;
    const qrY = letY + 182;

    // White quiet zone frame behind QR
    ctx.save();
    roundedRect(ctx, qrX - 22, qrY - 22, qrSize + 44, qrSize + 44, 16);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(180, 130, 54, 0.36)";
    ctx.stroke();

    ctx.fillStyle = "#2b0f1b";
    for (let r = 0; r < modules; r++) {
        for (let c = 0; c < modules; c++) {
            if (qr.isDark(r, c)) {
                ctx.fillRect(
                    qrX + c * cell,
                    qrY + r * cell,
                    Math.ceil(cell),
                    Math.ceil(cell)
                );
            }
        }
    }
    ctx.restore();

    // Passcode badge (if locked)
    ctx.save();
    ctx.textAlign = "center";
    if (locked) {
        roundedRect(ctx, W / 2 - 140, qrY + qrSize + 24, 280, 38, 19);
        ctx.fillStyle = "#fdf0f3";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#e08ba3";
        ctx.stroke();
        ctx.fillStyle = "#8a2440";
        ctx.font = "600 18px 'Segoe UI', sans-serif";
        ctx.fillText("🔒 Kèm mật mã bí mật 4 số", W / 2, qrY + qrSize + 49);
    } else {
        ctx.fillStyle = "#8a5a44";
        ctx.font = "italic 500 20px Georgia, 'Times New Roman', serif";
        ctx.fillText("Mở camera quét để xem điều bất ngờ", W / 2, qrY + qrSize + 50);
    }
    ctx.restore();

    // 5. Envelope front pocket folds
    ctx.save();
    roundedRect(ctx, envX, envY, envW, envH, 24);
    ctx.clip();

    // Left fold
    ctx.fillStyle = "#8b2440";
    ctx.beginPath();
    ctx.moveTo(envX, envY);
    ctx.lineTo(W / 2, envY + 235);
    ctx.lineTo(envX, envY + envH);
    ctx.closePath();
    ctx.fill();

    // Right fold
    ctx.fillStyle = "#7d1f39";
    ctx.beginPath();
    ctx.moveTo(envX + envW, envY);
    ctx.lineTo(W / 2, envY + 235);
    ctx.lineTo(envX + envW, envY + envH);
    ctx.closePath();
    ctx.fill();

    // Bottom fold
    const foldGrad = ctx.createLinearGradient(0, envY + 180, 0, envY + envH);
    foldGrad.addColorStop(0, "#a82d4d");
    foldGrad.addColorStop(1, "#7b1d37");
    ctx.fillStyle = foldGrad;
    ctx.beginPath();
    ctx.moveTo(envX, envY + envH);
    ctx.lineTo(W / 2, envY + 200);
    ctx.lineTo(envX + envW, envY + envH);
    ctx.closePath();
    ctx.fill();

    // Gold envelope seam lines
    ctx.strokeStyle = "rgba(253, 224, 138, 0.58)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(envX, envY + envH);
    ctx.lineTo(W / 2, envY + 200);
    ctx.lineTo(envX + envW, envY + envH);
    ctx.stroke();
    ctx.restore();

    // Wax seal at center of envelope fold
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    const sealGrad = ctx.createRadialGradient(W / 2 - 14, envY + 190, 6, W / 2, envY + 205, 48);
    sealGrad.addColorStop(0, "#fde68a");
    sealGrad.addColorStop(0.65, "#d49b35");
    sealGrad.addColorStop(1, "#8c5c12");
    ctx.fillStyle = sealGrad;
    ctx.beginPath();
    ctx.arc(W / 2, envY + 205, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = "rgba(255, 248, 220, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, envY + 205, 37, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#5c3406";
    ctx.font = "36px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♥", W / 2, envY + 207);
    ctx.restore();

    // Romantic footer message
    ctx.save();
    ctx.fillStyle = "#fde6c8";
    ctx.font = "italic 500 24px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    ctx.fillText("“Quét mã để mở món quà Giáng Sinh", W / 2, 1082);
    ctx.fillText("dành riêng cho bạn ✨”", W / 2, 1118);
    ctx.restore();

    return true;
}

let qrStyle = "bouquet";
const styleBtns = document.querySelectorAll(".qr-style-btn");

function renderQrCard() {
    const fn = qrStyle === "letter" ? drawQrLetterCard : drawQrBouquetCard;
    return fn(generatedQrUrl, lastPayloadMeta.title, lastPayloadMeta.locked);
}

styleBtns.forEach((b) => b.addEventListener("click", () => {
    qrStyle = b.dataset.style;
    styleBtns.forEach((x) => x.classList.toggle("active", x === b));
    renderQrCard();
}));

btnOpenQr.addEventListener("click", () => {
    if (!generatedQrUrl) return;
    const ok = renderQrCard();
    if (!ok) return;

    if (generatedQrUrl !== generatedFullUrl) {
        qrNote.textContent = "Lưu ý: Ảnh tải từ máy khá nặng nên mã QR dùng bản gọn (đầy đủ lời chúc + mật mã + nhạc). Muốn gửi kèm ảnh máy, hãy dùng nút Copy Link hoặc dán link ảnh HTTPS.";
        qrNote.classList.remove("hidden");
    } else {
        qrNote.classList.add("hidden");
    }
    qrModal.classList.remove("hidden");
});

btnCloseQr.addEventListener("click", () => qrModal.classList.add("hidden"));
qrModal.addEventListener("click", (e) => { if (e.target === qrModal) qrModal.classList.add("hidden"); });

btnDownloadQr.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `thiep-qr-giang-sinh-${qrStyle}.png`;
    link.href = qrCanvas.toDataURL("image/png");
    link.click();
    showToast("Đã tải ảnh thiệp QR lãng mạn! 💌");
});

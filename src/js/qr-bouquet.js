// ==========================================
// THIỆP QR "BÓ HOA GIÁNG SINH" (900×1060 PNG)
// Mã QR xoay hình thoi nằm giữa bó hồng + trạng nguyên + cành thông, nơ hồng phía dưới
// ==========================================

function rand(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function poly(ctx, pts, fill, stroke) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

function drawPineBranch(ctx, x, y, angle, len) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = "#5b3a24";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
    for (let i = 10; i < len; i += 7) {
        const nl = 26 * (1 - i / len) + 10;
        ctx.strokeStyle = i % 14 ? "#2f7a4f" : "#1f5e3b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + nl * 0.55, -nl);
        ctx.moveTo(i, 0);
        ctx.lineTo(i + nl * 0.55, nl);
        ctx.stroke();
    }
    ctx.restore();
}

function drawLeaf(ctx, x, y, angle, size, color = "#c2344f") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.5, -size * 0.32, size, 0);
    ctx.quadraticCurveTo(size * 0.5, size * 0.32, 0, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(size * 0.86, 0);
    ctx.stroke();
    ctx.restore();
}

function drawRose(ctx, x, y, r, tone = 0) {
    const base = ["#f27a98", "#e85a7d", "#f59ab0"][tone % 3];
    const dark = ["#c23b5c", "#a8284c", "#d66a88"][tone % 3];
    // Outer petals
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.fillStyle = base;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.62, r * 0.48, a, 0, Math.PI * 2);
        ctx.fill();
    }
    const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r);
    g.addColorStop(0, "#ffd3de");
    g.addColorStop(0.6, base);
    g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    // Spiral petals
    ctx.strokeStyle = dark;
    ctx.lineCap = "round";
    for (let k = 0; k < 4; k++) {
        const rr = r * (0.66 - k * 0.15);
        ctx.lineWidth = Math.max(1.6, r * 0.07);
        ctx.beginPath();
        ctx.arc(x + k * 1.5, y + k, rr, Math.PI * (0.15 + k * 0.5), Math.PI * (1.25 + k * 0.5));
        ctx.stroke();
    }
}

function drawPoinsettia(ctx, x, y, r) {
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        drawLeaf(ctx, x, y, a, r, i % 2 ? "#d7263d" : "#b81d33");
    }
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        drawLeaf(ctx, x, y, a, r * 0.6, "#ef4157");
    }
    ctx.fillStyle = "#f6c945";
    for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r * 0.12, y + Math.sin(a) * r * 0.12, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawBauble(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, "#fffbe6");
    g.addColorStop(0.35, color);
    g.addColorStop(1, "rgba(60,20,10,0.9)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9a45a";
    ctx.fillRect(x - r * 0.25, y - r - 5, r * 0.5, 7);
}

function drawBerries(ctx, x, y, color = "#ffffff") {
    [[0, 0], [9, 6], [-8, 7], [2, -9]].forEach(([dx, dy]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.beginPath();
        ctx.arc(x + dx - 2, y + dy - 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawSnowflake(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = `rgba(236, 140, 165, ${alpha})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.moveTo(0, -r * 0.6);
        ctx.lineTo(r * 0.22, -r * 0.8);
        ctx.moveTo(0, -r * 0.6);
        ctx.lineTo(-r * 0.22, -r * 0.8);
        ctx.stroke();
    }
    ctx.restore();
}

export function drawQrBouquetCard(canvas, url, title, locked) {
    if (typeof window.qrcode !== "function") return false;
    canvas.width = 900;
    canvas.height = 1060;
    const W = canvas.width, H = canvas.height;
    const ctx = canvas.getContext("2d");
    const R = rand(1225);
    const cx = W / 2, cy = 430;

    // 1. Background: soft cream-pink card
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#fff7f9");
    bg.addColorStop(1, "#ffe6ec");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    roundRect(ctx, 22, 22, W - 44, H - 44, 26);
    ctx.strokeStyle = "rgba(226, 120, 150, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 16; i++) {
        drawSnowflake(ctx, 50 + R() * (W - 100), 50 + R() * (H - 100), 8 + R() * 10, 0.18 + R() * 0.2);
    }

    // 2. Back wrapping paper (fan of pink sheets)
    poly(ctx, [[cx, 900], [95, 360], [250, 150]], "#f6a9bb", "rgba(255,255,255,0.5)");
    poly(ctx, [[cx, 900], [805, 360], [650, 150]], "#f39ab0", "rgba(255,255,255,0.5)");
    poly(ctx, [[cx, 900], [180, 230], [cx, 70], [720, 230]], "#f8bccb");

    // 3. Pine branches radiating behind flowers
    for (let i = 0; i < 13; i++) {
        const a = -Math.PI + 0.1 + (i / 12) * (Math.PI - 0.2);
        drawPineBranch(ctx, cx + Math.cos(a) * 120, cy + Math.sin(a) * 120, a, 210 + R() * 40);
    }
    // Small leaves
    for (let i = 0; i < 22; i++) {
        const a = -Math.PI - 0.15 + (i / 21) * (Math.PI + 0.3);
        const d = 255 + R() * 50;
        drawLeaf(ctx, cx + Math.cos(a) * d * 0.8, cy + Math.sin(a) * d * 0.8, a + (R() - 0.5), 46 + R() * 16, i % 2 ? "#d24766" : "#e0607e");
    }

    // 4. Flowers & ornaments around the diamond (drawn behind QR)
    [[188, 395, 42], [712, 395, 42], [372, 150, 46], [528, 150, 46]].forEach(([x, y, r]) => drawPoinsettia(ctx, x, y, r));
    [[cx, 120, 64, 0], [292, 202, 60, 1], [608, 202, 60, 2], [205, 300, 54, 2], [695, 300, 54, 1], [222, 500, 48, 0], [678, 500, 48, 0]]
        .forEach(([x, y, r, t]) => drawRose(ctx, x, y, r, t));
    [[262, 128], [640, 128], [150, 470], [750, 470], [400, 92], [500, 92]].forEach(([x, y]) => drawBerries(ctx, x, y));
    drawBauble(ctx, 140, 300, 20, "#e2b04a");
    drawBauble(ctx, 760, 300, 20, "#e2b04a");
    drawBauble(ctx, 300, 90, 16, "#d7263d");
    drawBauble(ctx, 600, 90, 16, "#d7263d");

    // 5. Diamond QR in the center
    const qr = window.qrcode(0, "M");
    qr.addData(url);
    qr.make();
    const n = qr.getModuleCount();
    const qs = 300, pad = 26;
    const cell = qs / n;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "rgba(160, 40, 80, 0.3)";
    ctx.shadowBlur = 24;
    roundRect(ctx, -qs / 2 - pad, -qs / 2 - pad, qs + pad * 2, qs + pad * 2, 18);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#b3264a";
    for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
            if (qr.isDark(r, c)) {
                ctx.fillRect(-qs / 2 + c * cell, -qs / 2 + r * cell, Math.ceil(cell), Math.ceil(cell));
            }
        }
    }
    ctx.restore();

    // 6. Front wrapping (folded panels under the diamond)
    poly(ctx, [[170, 560], [cx, 712], [cx, 935]], "#e8557a", "rgba(255,255,255,0.45)");
    poly(ctx, [[730, 560], [cx, 712], [cx, 935]], "#d9416a", "rgba(255,255,255,0.45)");
    poly(ctx, [[250, 640], [cx, 760], [650, 640], [cx, 935]], "#ee6d8f");

    // 7. Bow + ribbon tails
    const by = 770;
    poly(ctx, [[cx - 8, by], [cx - 70, 930], [cx - 40, 912], [cx - 24, 945]], "#a8284c");
    poly(ctx, [[cx + 8, by], [cx + 70, 930], [cx + 40, 912], [cx + 24, 945]], "#a8284c");
    [[-1], [1]].forEach(([s]) => {
        ctx.save();
        ctx.translate(cx + s * 52, by - 6);
        ctx.rotate(s * -0.32);
        ctx.fillStyle = "#c23b5c";
        ctx.beginPath();
        ctx.ellipse(0, 0, 58, 32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#8f1d38";
        ctx.beginPath();
        ctx.ellipse(-s * 8, 0, 26, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
    ctx.fillStyle = "#a8284c";
    ctx.beginPath();
    ctx.ellipse(cx, by - 4, 22, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // 8. Texts
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "#b3264a";
    ctx.font = "italic 700 46px Georgia, 'Times New Roman', serif";
    ctx.fillText(String(title || "Merry Christmas").slice(0, 26), cx, 990, W - 120);
    ctx.fillStyle = "#9a5a6c";
    ctx.font = "500 21px 'Segoe UI', sans-serif";
    ctx.fillText(locked ? "🔒 Quét mã · nhập mật mã 4 số để mở quà 🎁" : "Quét mã để mở món quà Giáng Sinh dành cho bạn 🎁", cx, 1026);
    ctx.restore();
    return true;
}

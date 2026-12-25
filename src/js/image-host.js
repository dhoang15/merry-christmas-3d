// ImgBB upload is disabled by default. Never put a private API key in this
// browser-delivered file: visitors can inspect it. Use a server-side proxy
// with a server-only secret if hosted uploads are needed.

export const IMGBB_API_KEY = "";

export const hasImageHost = () => Boolean(IMGBB_API_KEY);

// Resize ảnh về cạnh dài tối đa maxEdge, trả về dataURL (WebP, fallback JPEG)
export function resizeImageFile(file, maxEdge, quality) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onerror = () => resolve(null);
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => resolve(null);
            img.onload = () => {
                try {
                    if (!img.width || !img.height) {
                        resolve(null);
                        return;
                    }
                    const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height));
                    const w = Math.max(1, Math.round(img.width * ratio));
                    const h = Math.max(1, Math.round(img.height * ratio));
                    const c = document.createElement("canvas");
                    c.width = w;
                    c.height = h;
                    const context = c.getContext("2d");
                    if (!context) {
                        resolve(null);
                        return;
                    }
                    context.drawImage(img, 0, 0, w, h);
                    let url = c.toDataURL("image/webp", quality);
                    if (!url.startsWith("data:image/webp")) url = c.toDataURL("image/jpeg", quality);
                    resolve(url);
                } catch {
                    resolve(null);
                }
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

// Upload 1 ảnh (dataURL) lên ImgBB → trả về link ảnh trực tiếp https://i.ibb.co/...
export async function uploadToImageHost(dataUrl, name = "noel") {
    if (!IMGBB_API_KEY) throw new Error("NO_KEY");
    const body = new FormData();
    body.append("image", dataUrl.split(",")[1]);
    body.append("name", String(name).slice(0, 40));
    const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`, {
        method: "POST",
        body
    });
    const json = await res.json();
    if (!res.ok || !json || !json.success) throw new Error("UPLOAD_FAILED");
    return json.data.url;
}

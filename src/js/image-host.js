const IMAGE_UPLOAD_ENDPOINT = String(window.CHRISTMAS_CONFIG?.imageUploadEndpoint || "").trim();

export const hasImageHost = () => Boolean(IMAGE_UPLOAD_ENDPOINT);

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

// Gửi ảnh tới backend; API key ImgBB chỉ tồn tại trong biến môi trường Worker.
export async function uploadToImageHost(dataUrl, name = "noel") {
    if (!IMAGE_UPLOAD_ENDPOINT) throw new Error("NO_UPLOAD_ENDPOINT");
    const image = String(dataUrl).match(/^data:image\/(?:webp|jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!image) throw new Error("INVALID_IMAGE_DATA");

    const body = new FormData();
    body.append("image", image[1]);
    body.append("name", String(name).slice(0, 40));
    const res = await fetch(IMAGE_UPLOAD_ENDPOINT, {
        method: "POST",
        body
    });
    const json = await res.json();
    if (!res.ok || !json || typeof json.url !== "string") throw new Error("UPLOAD_FAILED");
    const uploadedUrl = new URL(json.url);
    if (uploadedUrl.protocol !== "https:") throw new Error("INVALID_UPLOAD_URL");
    return uploadedUrl.toString();
}

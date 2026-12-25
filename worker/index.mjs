const MAX_REQUEST_BYTES = 6 * 1024 * 1024;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;

function response(body, status, corsHeaders = {}) {
    return new Response(body === null ? null : JSON.stringify(body), {
        status,
        headers: {
            ...corsHeaders,
            "Cache-Control": "no-store",
            ...(body === null ? {} : { "Content-Type": "application/json; charset=utf-8" })
        }
    });
}

function errorResponse(code, status, corsHeaders) {
    return response({ error: code }, status, corsHeaders);
}

function corsHeaders(origin) {
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"
    };
}

export default {
    async fetch(request, env) {
        const requestUrl = new URL(request.url);
        if (requestUrl.pathname !== "/upload") {
            return errorResponse("not_found", 404);
        }

        const origin = request.headers.get("Origin");
        if (!env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) {
            return errorResponse("origin_not_allowed", 403);
        }
        const cors = corsHeaders(origin);

        if (request.method === "OPTIONS") return response(null, 204, cors);
        if (request.method !== "POST") {
            return errorResponse("method_not_allowed", 405, cors);
        }

        const contentLength = Number(request.headers.get("Content-Length"));
        if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
            return errorResponse("image_too_large", 413, cors);
        }

        if (!env.UPLOAD_LIMITER || typeof env.UPLOAD_LIMITER.limit !== "function") {
            return errorResponse("upload_service_unavailable", 503, cors);
        }
        const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
        const { success } = await env.UPLOAD_LIMITER.limit({ key: clientIp });
        if (!success) return errorResponse("rate_limited", 429, cors);

        if (!env.IMGBB_API_KEY) return errorResponse("upload_service_unavailable", 503, cors);

        let form;
        try {
            form = await request.formData();
        } catch {
            return errorResponse("invalid_form_data", 400, cors);
        }

        const image = form.get("image");
        if (typeof image !== "string" || !image || image.length > MAX_BASE64_LENGTH || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) {
            return errorResponse("invalid_image", 400, cors);
        }

        const rawName = form.get("name");
        const name = (typeof rawName === "string" ? rawName : "")
            .replace(/[^A-Za-z0-9._-]/g, "_")
            .slice(0, 40) || "noel";
        const upstreamForm = new FormData();
        upstreamForm.append("image", image);
        upstreamForm.append("name", name);

        const upstreamUrl = new URL("https://api.imgbb.com/1/upload");
        upstreamUrl.searchParams.set("key", env.IMGBB_API_KEY);

        let upstream;
        try {
            upstream = await fetch(upstreamUrl, { method: "POST", body: upstreamForm });
        } catch {
            return errorResponse("image_host_unavailable", 502, cors);
        }

        let result;
        try {
            result = await upstream.json();
        } catch {
            return errorResponse("image_host_unavailable", 502, cors);
        }

        const imageUrl = result?.data?.url;
        if (!upstream.ok || !result?.success || typeof imageUrl !== "string") {
            return errorResponse("image_upload_failed", 502, cors);
        }

        let parsedImageUrl;
        try {
            parsedImageUrl = new URL(imageUrl);
        } catch {
            return errorResponse("invalid_image_host_response", 502, cors);
        }
        if (parsedImageUrl.protocol !== "https:" ||
            !(parsedImageUrl.hostname === "ibb.co" || parsedImageUrl.hostname.endsWith(".ibb.co"))) {
            return errorResponse("invalid_image_host_response", 502, cors);
        }

        return response({ url: parsedImageUrl.toString() }, 201, cors);
    }
};

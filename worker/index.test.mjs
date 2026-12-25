import assert from "node:assert/strict";
import test from "node:test";
import uploadWorker from "./index.mjs";

const origin = "https://dhoang15.github.io";

function makeEnv(overrides = {}) {
    return {
        ALLOWED_ORIGIN: origin,
        IMGBB_API_KEY: "test-secret",
        UPLOAD_LIMITER: { limit: async () => ({ success: true }) },
        ...overrides
    };
}

function makeRequest({ method = "POST", path = "/upload", requestOrigin = origin, form } = {}) {
    const headers = new Headers();
    if (requestOrigin) headers.set("Origin", requestOrigin);
    headers.set("CF-Connecting-IP", "203.0.113.10");
    return new Request(`https://upload.example${path}`, {
        method,
        headers,
        ...(form ? { body: form } : {})
    });
}

function makeForm(image = "SGVsbG8=", name = "holiday photo") {
    const form = new FormData();
    form.set("image", image);
    form.set("name", name);
    return form;
}

test("answers CORS preflight without contacting the image host", async () => {
    const result = await uploadWorker.fetch(
        makeRequest({ method: "OPTIONS", form: undefined }),
        makeEnv()
    );

    assert.equal(result.status, 204);
    assert.equal(result.headers.get("Access-Control-Allow-Origin"), origin);
    assert.equal(result.headers.get("Access-Control-Allow-Methods"), "POST, OPTIONS");
});

test("rejects requests from other origins", async () => {
    const result = await uploadWorker.fetch(
        makeRequest({ requestOrigin: "https://attacker.example", form: makeForm() }),
        makeEnv()
    );

    assert.equal(result.status, 403);
    assert.deepEqual(await result.json(), { error: "origin_not_allowed" });
});

test("uploads to ImgBB with the server secret and returns only its HTTPS URL", async () => {
    const originalFetch = globalThis.fetch;
    let upstreamUrl;
    let upstreamImage;
    let upstreamName;
    globalThis.fetch = async (url, options) => {
        upstreamUrl = new URL(url);
        const form = options.body;
        upstreamImage = form.get("image");
        upstreamName = form.get("name");
        return Response.json({
            success: true,
            data: { url: "https://i.ibb.co/abc/christmas.webp" }
        });
    };

    try {
        const result = await uploadWorker.fetch(
            makeRequest({ form: makeForm() }),
            makeEnv()
        );
        assert.equal(result.status, 201);
        assert.deepEqual(await result.json(), { url: "https://i.ibb.co/abc/christmas.webp" });
        assert.equal(upstreamUrl.searchParams.get("key"), "test-secret");
        assert.equal(upstreamUrl.hostname, "api.imgbb.com");
        assert.equal(upstreamImage, "SGVsbG8=");
        assert.equal(upstreamName, "holiday_photo");
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("rejects invalid image data before contacting ImgBB", async () => {
    const result = await uploadWorker.fetch(
        makeRequest({ form: makeForm("not base64") }),
        makeEnv()
    );

    assert.equal(result.status, 400);
    assert.deepEqual(await result.json(), { error: "invalid_image" });
});

test("returns 429 when the per-IP upload limit is reached", async () => {
    let rateLimitKey;
    const env = makeEnv({
        UPLOAD_LIMITER: {
            limit: async ({ key }) => {
                rateLimitKey = key;
                return { success: false };
            }
        }
    });

    const result = await uploadWorker.fetch(makeRequest({ form: makeForm() }), env);

    assert.equal(rateLimitKey, "203.0.113.10");
    assert.equal(result.status, 429);
    assert.deepEqual(await result.json(), { error: "rate_limited" });
});

test("reports a missing rate limiter without attempting the upload", async () => {
    const result = await uploadWorker.fetch(
        makeRequest({ form: makeForm() }),
        makeEnv({ UPLOAD_LIMITER: undefined })
    );

    assert.equal(result.status, 503);
    assert.deepEqual(await result.json(), { error: "rate_limiter_unavailable" });
});

test("reports a missing image-host secret without exposing its value", async () => {
    const result = await uploadWorker.fetch(
        makeRequest({ form: makeForm() }),
        makeEnv({ IMGBB_API_KEY: undefined })
    );

    assert.equal(result.status, 503);
    assert.deepEqual(await result.json(), { error: "image_host_not_configured" });
});

test("does not return upstream error details or secrets", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => Response.json({ success: false, error: { message: "private detail" } }, { status: 400 });

    try {
        const result = await uploadWorker.fetch(
            makeRequest({ form: makeForm() }),
            makeEnv()
        );
        assert.equal(result.status, 502);
        assert.deepEqual(await result.json(), { error: "image_upload_failed" });
    } finally {
        globalThis.fetch = originalFetch;
    }
});

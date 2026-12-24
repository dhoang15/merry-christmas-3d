// ==========================================
// PLAYLIST NHẠC GIÁNG SINH (dùng chung cho index.html & create.html)
// Kevin MacLeod (incompetech.com) — CC BY 4.0
// ==========================================

export const RANDOM_MUSIC = "random";

export const PLAYLIST = [
    { id: "last-christmas", title: "Last Christmas", src: "assets/audio/last-christmas.mp3" },
    { id: "jingle-bells", title: "Jingle Bells", src: "assets/audio/jingle-bells.mp3" },
    { id: "we-wish-you", title: "We Wish You a Merry Christmas", src: "assets/audio/we-wish-you.mp3" },
    { id: "silent-night", title: "Silent Night", src: "assets/audio/silent-night.mp3" },
    { id: "deck-the-halls", title: "Deck the Halls", src: "assets/audio/deck-the-halls.mp3" }
];

const YOUTUBE_HOSTS = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtu.be",
    "www.youtu.be"
]);

export function isYouTubeLink(value) {
    try {
        return YOUTUBE_HOSTS.has(new URL(String(value || "").trim()).hostname.toLowerCase());
    } catch {
        return false;
    }
}

export function getYouTubeVideoId(value) {
    const raw = String(value || "").trim();
    const savedId = raw.match(/^youtube:([A-Za-z0-9_-]{11})$/);
    if (savedId) return savedId[1];

    try {
        const url = new URL(raw);
        const host = url.hostname.toLowerCase();
        if (!YOUTUBE_HOSTS.has(host)) return "";

        let id = "";
        if (host === "youtu.be" || host === "www.youtu.be") {
            id = url.pathname.split("/").filter(Boolean)[0] || "";
        } else if (url.pathname === "/watch") {
            id = url.searchParams.get("v") || "";
        } else {
            id = url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] || "";
        }
        return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
    } catch {
        return "";
    }
}

export function normalizeMusicSource(value) {
    const raw = String(value || "").trim();
    const videoId = getYouTubeVideoId(raw);
    return videoId ? `youtube:${videoId}` : raw;
}

// Nhận vào id bài / "random" / đường dẫn / URL → trả về src thật để phát
export function resolveMusicSrc(value, exclude = "") {
    const v = String(value || "").trim();
    if (!v) return PLAYLIST[0].src;
    if (v === RANDOM_MUSIC) {
        const pool = PLAYLIST.filter((t) => t.src !== exclude);
        return pool[Math.floor(Math.random() * pool.length)].src;
    }
    const byId = PLAYLIST.find((t) => t.id === v);
    return byId ? byId.src : v;
}

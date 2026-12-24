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

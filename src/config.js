// ==========================================
// CẤU HÌNH DỰ ÁN MERRY CHRISTMAS 3D
// Chỉnh lời chúc, chữ 3D, bảng màu và nhạc nền tại đây.
// ==========================================

window.CHRISTMAS_CONFIG = {
    // Tên người nhận
    recipientName: "Thu Hiền",

    // Bảng màu bắt đầu: "royal" (Emerald Royal) | "rose" (Silver Rose) | "aurora" (Aurora Gold)
    defaultPalette: "royal",

    // Chu kỳ xoay vòng liên tục giữa 3 bảng màu (giây / màu)
    paletteCycleSeconds: 10,

    // File nhạc nền (Last Christmas - TikTok @.seventhu)
    musicSrc: "assets/audio/last-christmas.mp3",

    // Public URL của Cloudflare Worker upload (secret chỉ được lưu trong Worker)
    imageUploadEndpoint: "https://dhoang.dhoang15.workers.dev/upload",

    // Tiêu đề & phụ đề đổi dần ở phân cảnh Cây thông 3D
    introHeading: "Merry Christmas",
    introSubtitles: [
        "Giáng Sinh an lành nhé!",
        "Mọi ước mơ đều trở thành hiện thực ✨",
        "Ấm áp, bình an và thật nhiều niềm vui!"
    ],

    // Nội dung Thiệp chúc mừng (bùm ra sau khi sao băng đâm vào cây thông)
    letterTitle: "MERRY CHRISTMAS",
    letterMessage: `Chúc bạn một mùa Giáng Sinh thật ấm áp và tràn đầy yêu thương! Mong rằng những ngày lễ này sẽ mang đến cho bạn những khoảnh khắc tuyệt vời bên gia đình và người thương.

Cảm ơn bạn vì đã luôn ở bên và sẻ chia những niềm vui trong năm qua. Chúc bạn năm mới an khang, hạnh phúc, thật nhiều năng lượng và mọi điều ước đều thành hiện thực! ✨🎄`,

    // Các dòng chữ hạt 3D bung ra từ vô số vì sao (dùng \n để xuống dòng)
    morphTexts: [
        "Giáng Sinh an lành\nvà thật ấm áp ✨",
        "Mọi điều ước đều\ntrở thành hiện thực",
        "Một năm mới đầy\nnăng lượng và may mắn"
    ],

    // Thời lượng từng phân cảnh khi bật chế độ Auto (mili-giây)
    autoDurations: {
        tree: 9000,       // Cây thông 3D dựng 6 đợt
        meteor: 2400,     // Mưa sao băng & sao băng lớn đâm vào cây thông
        letter: 9500,     // Hộp thiệp chúc mừng gõ chữ
        starburst: 3000,  // Từ thiệp bung ra vô số vì sao
        textEach: 3200,   // Chữ chúc mừng hạt 3D (mỗi câu)
        heart: 9000       // Trái tim 3D + vành đai Halo giữ nguyên vẹn
    }
};

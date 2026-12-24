# Merry Christmas 3D 🎄

Trải nghiệm web Giáng Sinh 3D tương tác bằng **Three.js + Custom GLSL Micro-Pixel Shader + MediaPipe Hand Tracking AI**, kèm trang tạo link & **Thiệp QR Lá Thư** có tùy chọn mật mã 4 số.

## Điểm nổi bật

- **Trang chính tối giản (`index.html`)** — Mặc định chạy bản của chủ repo (không hỏi mật mã, vào thẳng chế độ **⏸ Tự chọn**):
  - Góc trên phải **chỉ còn 2 nút tròn tinh tế**: **Camera điều khiển tay AI** và **Nốt nhạc SVG** (thay biểu tượng loa).
  - Góc trên trái có nút **`⏸ Tự chọn` / `▶ Auto`**.
  - **Hỗ trợ phóng to/thu nhỏ 2 ngón tay (pinch-to-zoom)** trên điện thoại và cuộn chuột trên máy tính.
- **Kịch bản điện ảnh 5 bước**:
  1. **Cây thông 3D (6 đợt dựng hình)** — 18.000 hạt micro-pixel.
  2. **Mưa sao băng đâm vào cây thông** — Lõi sao băng sắc nét + đuôi lửa 220 hạt, vỡ tan vật lý xuyên tâm, 220 tàn lửa trọng lực & rung camera nhẹ.
  3. **Bùm nở ra Thiệp chúc mừng** — Gõ chữ tiếng Việt kiểu máy đánh chữ.
  4. **Từ thiệp bung ra vô số vì sao → Chữ chúc mừng 3D** — Tự xuống dòng gọn trên điện thoại.
  5. **Trái tim Halo 3D** — Kèm vành đai bụi sao nghiêng kiểu Sao Thổ.
- **Ảnh Polaroid giấy mờ tự nhiên** *(mặc định 0 ảnh mẫu)* — Trôi nhẹ như tuyết ở **2 bên cánh trống** (chỉ hiện ở cảnh **Cây thông** và **Trái tim**, không bao giờ che hình chính).
- **Nhận diện tay AI chuẩn xác (`hand-tracker.js`)** — Dùng `worldLandmarks` 3D tính góc khớp ngón tay + bỏ phiếu đa số 6 khung hình để chống nhầm `✊` với `👌`:
  - `✊` Nắm tay: Cây thông 3D
  - `👍` Ngón cái: Sao băng đâm cây & mở thiệp
  - `🖐️` Xòe tay: Bung vô số vì sao & xoay 3D
  - `✌️` 2 ngón: Chữ chúc mừng 3D
  - `👌` Chụm ngón: Trái tim Halo & phóng to ảnh
- **Trang tạo link & QR riêng tư (`/create.html`)** — Không gắn link từ trang chính; ai được bạn gửi đường dẫn `/create.html` mới mở được:
  - Tự nhập tiêu đề, phụ đề, lời chúc thiệp, câu chữ 3D, chọn nhạc nền và thêm ảnh Polaroid.
  - **Công tắc khóa mật mã 4 số** (bật thì người nhận nhập đúng mật mã mới mở được, tắt thì vào thẳng).
  - Tạo link qua chính domain GitHub Pages / Vercel của bạn (`#d=...`) không cần backend.
  - **Tạo QR trong lá thư Giáng Sinh lãng mạn** (`900×1180 PNG`, có nút tải ảnh về gửi ngay).

## Cấu trúc thư mục

```text
merry-christmas-3d/
├── index.html                # Trang chính 3D (gọn sạch, mặc định của chủ repo)
├── create.html               # Trang riêng tư tạo nội dung, link, mật mã & thiệp QR
├── package.json
├── vercel.json
├── .gitignore
├── README.md
├── scripts/
│   └── dev-server.js         # Local dev server (npm start)
├── assets/
│   └── audio/
│       └── last-christmas.mp3
└── src/
    ├── config.js             # Cấu hình mặc định của chủ repo
    ├── styles/
    │   ├── main.css          # Style trang chính 3D & khóa mật mã
    │   └── create.css        # Style trang tạo thiệp & QR
    └── js/
        ├── palettes.js       # 3 bảng màu xoay vòng liên tục
        ├── shaders.js        # GLSL micro-pixel shader (18.000 hạt)
        ├── shapes.js         # Hình học 3D (Cây thông, Sao, Chữ, Trái tim Halo)
        ├── photos.js         # Thẻ ảnh Polaroid tự nhiên trôi 2 bên cánh
        ├── effects.js        # Sao băng, tàn lửa trọng lực, pháo hoa, tuyết
        ├── hand-tracker.js   # Nhận diện 5 cử chỉ tay AI (3D worldLandmarks)
        ├── share-codec.js    # Nén/giải mã dữ liệu chia sẻ qua URL hash
        ├── create.js         # Logic trang tạo link & vẽ lá thư QR
        └── main.js           # Điều phối cảnh, pinch-to-zoom, mật mã & render
```

## Cách chạy cục bộ

```bash
npm start
```

- Trang chính: **`http://localhost:3000/`**
- Trang tạo link & QR (chỉ chia sẻ cho người bạn muốn): **`http://localhost:3000/create.html`**

## 🌐 GitHub Pages

- Trang chính: https://dhoang15.github.io/merry-christmas-3d/
- Trang tạo link / mật mã / QR: https://dhoang15.github.io/merry-christmas-3d/create.html

## 🎵 Nhạc nền

Chọn từng bài hoặc **🎲 Ngẫu nhiên** (hết bài tự đổi bài khác). Playlist ở `src/js/playlist.js`.

- Last Christmas (TikTok @.seventhu)
- Jingle Bells, We Wish You a Merry Christmas, Silent Night, Deck the Halls — Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0 — http://creativecommons.org/licenses/by/4.0/


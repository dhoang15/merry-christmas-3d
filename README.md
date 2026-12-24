# Merry Christmas 3D 🎄

Trải nghiệm web Giáng Sinh 3D tương tác bằng **Three.js + Custom GLSL Micro-Pixel Shader + MediaPipe Hand Tracking AI**.

## Điểm nổi bật

- **Kịch bản điện ảnh 5 bước** *(mặc định ở chế độ **⏸ Tự chọn** — chạm/nhấn màn hình để qua cảnh, hoặc bấm bật **▶ Auto**)*:
  1. **Cây thông 3D (6 đợt dựng hình)** — 18.000 hạt micro-pixel tạo tán lá 8 tầng, thân gỗ, đế tuyết xanh băng, ngôi sao 5 cánh, ruy-băng xoắn đỏ, 6 hộp quà thắt nơ và 32 quả châu đá quý.
  2. **Mưa sao băng đâm vào cây thông** — Ngôi sao băng lớn có đuôi lửa 220 hạt lao tăng tốc, vỡ tan vật lý xuyên tâm + 220 tàn lửa rơi theo trọng lực + rung camera nhẹ.
  3. **Bùm nở ra Thiệp chúc mừng** — Hộp thiệp nền tối viền nét đứt chạy chữ kiểu máy đánh chữ (nhấn `⊗` hoặc chờ để đóng).
  4. **Từ thiệp bung ra vô số vì sao → Chữ chúc mừng 3D** — Hạt bung tỏa khắp bầu trời rồi hội tụ thành lời chúc tiếng Việt (tự xuống dòng gọn trên điện thoại).
  5. **Trái tim Halo 3D** — Trái tim nổi khối kèm vành đai bụi sao nghiêng kiểu Sao Thổ trên đế tuyết phát sáng.
- **Đổi màu liên tục mượt mà** giữa 3 bảng màu (`Emerald Royal` → `Silver Rose` → `Aurora Gold`).
- **Ảnh Polaroid giấy mờ tự nhiên** *(mặc định 0 ảnh mẫu)* — Người dùng tự thêm qua nút **`📷 Thêm ảnh`**, ảnh trôi nhẹ như tuyết ở **2 bên cánh trống** (chỉ hiện ở cảnh **Cây thông** và **Trái tim**, không che khuất hình chính).
- **Điều khiển bằng tay AI (MediaPipe Webcam)** — Nhấn nút camera tròn nhỏ ở góc trên phải:
  - `✊` Nắm tay: Cây thông 3D
  - `👍` Ngón cái: Sao băng đâm cây & mở thiệp
  - `🖐️` Xòe tay: Bung vô số vì sao & xoay 3D
  - `✌️` 2 ngón: Chữ chúc mừng 3D
  - `👌` Chụm ngón: Trái tim Halo & phóng to ảnh
- **Nhạc nền tích hợp**: `Last Christmas` (`assets/audio/last-christmas.mp3`).

## Cấu trúc thư mục

```text
merry-christmas-3d/
├── index.html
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
    ├── config.js
    ├── styles/
    │   └── main.css
    └── js/
        ├── palettes.js       # 3 bảng màu xoay vòng liên tục
        ├── shaders.js        # GLSL micro-pixel shader (18.000 hạt)
        ├── shapes.js         # Hình học 3D (Cây thông, Sao, Chữ, Trái tim Halo)
        ├── photos.js         # Thẻ ảnh Polaroid tự nhiên trôi 2 bên cánh
        ├── effects.js        # Sao băng, tàn lửa trọng lực, pháo hoa, tuyết
        ├── hand-tracker.js   # Nhận diện 5 cử chỉ tay MediaPipe
        └── main.js           # Điều phối cảnh, Auto/Thủ công & vòng lặp render
```

## Cách chạy trên máy tính

```bash
npm start
```

Sau đó mở trình duyệt vào: **`http://localhost:3000/`**

## Tùy chỉnh nhanh

Mở file [src/config.js](src/config.js) để đổi:
- `recipientName`, `introHeading`, `introSubtitles`
- `letterTitle`, `letterMessage` (lời chúc trên thiệp)
- `morphTexts` (các câu chữ hạt 3D)
- `musicSrc` (nhạc nền)
- `defaultPalette` (`"royal"`, `"rose"`, `"aurora"`) và `paletteCycleSeconds`

## Deploy miễn phí (để dùng Camera AI trên điện thoại)

Trình duyệt điện thoại yêu cầu `https://` để bật camera nhận diện cử chỉ tay:
- **GitHub Pages**: `Settings → Pages → Deploy from branch (main / root)`.
- **Vercel / Netlify**: Import repo trực tiếp là chạy ngay (không cần bước build).

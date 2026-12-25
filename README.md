# Merry Christmas 3D

Trang web Giáng Sinh tương tác dựng bằng Three.js, có hiệu ứng 3D, điều khiển bằng cử chỉ tay và trang tạo link chia sẻ kèm thiệp QR. Ứng dụng chạy tĩnh, không có backend bắt buộc.

## Chạy trên máy

Cần cài Node.js. Tại thư mục dự án, chạy:

```bash
npm start
```

Mở:

- Trang trải nghiệm: `http://localhost:3000/`
- Trang tạo link và QR: `http://localhost:3000/create.html`

Nếu cổng 3000 đang được dùng, đặt biến môi trường `PORT` trước khi chạy server, ví dụ PowerShell:

```powershell
$env:PORT=3107
npm start
```

## Trải nghiệm 3D

Trang chính có năm cảnh: cây thông, sao băng, thiệp chúc mừng, chữ 3D và trái tim Halo. Nút **Tự chọn / Auto** đổi giữa chuyển cảnh thủ công và tự động. Có thể cuộn chuột hoặc chụm hai ngón tay để phóng to/thu nhỏ.

Nút camera bật điều khiển bằng cử chỉ tay và cần quyền sử dụng camera. Nút nốt nhạc bật/tắt nhạc. Trình duyệt có thể chặn tự phát nhạc; khi đó nhạc sẽ thử phát lại sau thao tác đầu tiên của người dùng. Nếu người dùng chủ động tắt nhạc, ứng dụng không tự bật lại trong phiên trang đó.

Khi bật camera, mỗi cử chỉ gọi một lệnh cảnh riêng: nắm tay → cây thông; ngón cái → sao băng; xòe tay → bung sao; hai ngón → chữ 3D; chụm ngón → trái tim. Chạm trực tiếp vào ảnh để phóng to; cử chỉ không còn điều khiển thêm thao tác phụ.

Ảnh Polaroid được thêm qua link chia sẻ sẽ treo trên cây ở cảnh cây thông và trôi ở hai bên khi chuyển sang cảnh trái tim. Nhấn ảnh để phóng to.

## Tạo link chia sẻ và thiệp QR

Mở trực tiếp `/create.html`, nhập nội dung, chọn nhạc và nhấn **TẠO LINK**. Trang chính không hiển thị liên kết tới trang tạo thiệp.

- Để trống mật mã thì link mở thẳng; nhập đủ 4 chữ số thì trang nhận yêu cầu nhập mật mã. Gợi ý là tùy chọn.
- Có thể thêm tối đa 8 ảnh từ máy hoặc dán link ảnh HTTPS. Ảnh từ máy có thumbnail nhẹ cho trang tạo thiệp; link lưu bản nén nét tối đa 1280 px để phóng to xem rõ trên điện thoại. Khi cấu hình Cloudflare Worker, ảnh sẽ được upload lên ImgBB và QR có thể giữ URL ảnh; nếu chưa cấu hình, ảnh được nhúng vào link và QR có thể bỏ ảnh khi link quá dài.
- Chọn **Tạo QR** để tải thiệp PNG kiểu bó hoa (`900×990`) hoặc lá thư (`900×1070`). Mã QR dùng mức sửa lỗi L. Khi link vượt 1.600 ký tự, QR dùng link rút gọn và bỏ ảnh nhúng từ máy; link đầy đủ vẫn giữ ảnh.
- Mã chia sẻ nằm trong URL hash `#d=...`; dữ liệu được nén khi trình duyệt hỗ trợ, không được mã hóa.

### Lưu ý về PIN và ảnh

PIN chỉ là màn hình chặn truy cập thông thường, **không phải bảo mật hay mã hóa**. Nội dung và PIN được chứa trong dữ liệu link và người nhận có thể đọc được. Không dùng tính năng này cho thông tin bí mật.

Không đặt API key bí mật trong mã frontend hoặc commit key lên GitHub: mã chạy trên trình duyệt có thể bị người khác xem. Ảnh tải lên ImgBB là ảnh công khai với người có URL; không tải ảnh riêng tư hoặc nhạy cảm.

### Bật upload ảnh để QR kèm ảnh

GitHub Pages chỉ phục vụ file tĩnh, không thể nhận upload an toàn. Repo có một Cloudflare Worker làm proxy: API key ImgBB được giữ trong secret của Worker, không gửi xuống trình duyệt.

1. Tạo API key ImgBB và đăng nhập Cloudflare bằng `npx wrangler login`; không gửi key qua chat hoặc lưu vào file trong repo.
2. Dùng Wrangler CLI `4.36.0` trở lên. Từ thư mục repo, chạy `npx wrangler deploy` để tạo Worker. Nếu tài khoản chưa có `workers.dev` subdomain, đăng ký một tên trong Cloudflare Dashboard. Nếu Cloudflare báo `namespace_id` đã dùng, đổi giá trị số `namespace_id` trong `wrangler.toml` thành một số duy nhất trong account.
3. Chạy `npx wrangler secret put IMGBB_API_KEY` rồi nhập key tại prompt của Wrangler. Lệnh này triển khai phiên bản Worker mới với secret.
4. Sao chép URL Worker được in sau deploy, rồi đặt `imageUploadEndpoint` trong `src/config.js` thành URL đó kèm `/upload`, ví dụ `https://<worker>.<subdomain>.workers.dev/upload`.
5. Commit/push thay đổi `src/config.js` để GitHub Pages dùng endpoint mới. `ALLOWED_ORIGIN` trong `wrangler.toml` phải khớp với origin của site; nếu dùng domain riêng, thay giá trị này bằng `https://domain-cua-ban`.

Worker giới hạn mỗi ảnh đã nén ở 4 MB và áp dụng rate limit xấp xỉ 10 upload mỗi phút cho mỗi IP. Nếu Worker chưa được cấu hình hoặc upload lỗi, ảnh vẫn nằm trong link đầy đủ; QR rút gọn có thể không chứa ảnh.

Chạy `npm run test:worker` để kiểm tra endpoint cục bộ bằng mock; cần tài khoản Cloudflare và ImgBB để triển khai thật.

## Nhạc

Trang tạo link mặc định chọn Last Christmas; người tạo cũng có thể chọn phát ngẫu nhiên, bài khác trong playlist, hoặc dán link trực tiếp tới file âm thanh hay video YouTube. Link video dạng `youtube.com/watch`, `youtu.be`, `/shorts/`, `/embed/` và `/live/` được hỗ trợ; link playlist chưa hỗ trợ. Thiệp vẫn phát Last Christmas khi có link YouTube; biểu tượng liên kết YouTube mở video ở tab mới, không nhúng player vào thiệp. Link MP3 trực tiếp vẫn có thể phát làm nhạc nền. Nhạc mặc định của trang chính được đặt trong `src/config.js`.

## Tùy chỉnh

Chỉnh `src/config.js` để thay tiêu đề, lời chúc, các câu chữ 3D, bảng màu, nhạc mặc định và thời lượng các cảnh Auto.

## Triển khai

Dự án frontend là các file tĩnh, có thể triển khai lên GitHub Pages hoặc Vercel. Upload ảnh tùy chọn cần triển khai Worker riêng theo hướng dẫn bên trên. Các URL nội bộ được dùng tương đối theo thư mục dự án.

- GitHub Pages: <https://dhoang15.github.io/merry-christmas-3d/>
- Trang tạo link: <https://dhoang15.github.io/merry-christmas-3d/create.html>

Three.js, thư viện QR và MediaPipe được tải từ CDN; cần kết nối internet để dùng các tính năng này. Camera thường chỉ hoạt động trên HTTPS hoặc `localhost`.

## Cấu trúc

```text
merry-christmas-3d/
├── index.html
├── create.html
├── scripts/
│   └── dev-server.js
├── assets/
│   └── audio/
├── src/
│   ├── config.js
│   ├── styles/
│   └── js/
│       ├── main.js
│       ├── create.js
│       ├── share-codec.js
│       ├── image-host.js
│       ├── playlist.js
│       ├── photos.js
│       ├── qr-bouquet.js
│       ├── hand-tracker.js
│       ├── effects.js
│       ├── palettes.js
│       ├── shaders.js
│       └── shapes.js
└── package.json
```

Các bản Jingle Bells, We Wish You a Merry Christmas, Silent Night và Deck the Halls được ghi công Kevin MacLeod theo CC BY 4.0: <https://creativecommons.org/licenses/by/4.0/>. `Last Christmas` là file riêng trong `assets/audio/`.

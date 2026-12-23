# Prism · SoundCloud API
> Worker tùy chọn. Prism hỗ trợ kết nối trực tiếp bằng nút Kết nối API. Nhập Client ID và Client Secret trên thiết bị hoặc nhập access token. Token chỉ tồn tại trong phiên WebView và cần kết nối lại khi hết hạn. Không đưa khóa vào endpoint playlist hoặc repo.


Prism giữ Widget khi thiết bị chưa kết nối. Sau khi kết nối, mọi bài đều đi qua API. Bài bị chặn sẽ báo lỗi, không tự đổi sang iframe. Symphony giữ nguyên.

## Triển khai một lần

Đăng ký ứng dụng tại https://soundcloud.com/you/apps. Chỉ dùng nhạc có quyền phát và đồng bộ hình ảnh. Từ thư mục worker, dùng Wrangler với tài khoản Cloudflare của bạn.

```sh
npx wrangler login
npx wrangler deploy
npx wrangler secret put SC_CLIENT_ID
npx wrangler secret put SC_CLIENT_SECRET
npx wrangler secret put SC_SOURCES
```

Nhập khóa vào lời nhắc riêng của Wrangler. SC_SOURCES là các URL SoundCloud công khai cách nhau bằng dấu cách, trùng với link gốc trong danh sách của Prism. Với playlist chỉ cần URL playlist. Không đưa khóa vào repo, chat hoặc WebView. PRISM_ORIGIN trong wrangler.toml phải khớp origin trang web. Giới hạn tần suất truy cập Worker trên Cloudflare vì kiểm tra Origin không thay thế xác thực.

## Kết nối trên xe

1. Mở https://btm2021.github.io/volvo.app/symphony/index.html?app=prism và chạm **Kết nối API** cạnh tên bài.
2. Nhập URL HTTPS của Worker, chọn **Kiểm tra và kết nối**. Worker kiểm tra OAuth và sự hiện diện của danh sách nguồn. Địa chỉ được lưu trong localStorage của WebView.
3. Phát bài. Nhãn **Phổ âm** cho biết Prism đã gắn bộ phân tích vào thẻ audio. Thử tua, dừng và chuyển bài. Chạm nhãn để đổi địa chỉ hoặc ngắt kết nối.

Cần bật JavaScript, DOM storage và mạng HTTPS trong WebView. Không cần micro hay chia sẻ tab. Thiết bị cần phát được AAC HLS qua hls.js hoặc HLS gốc và CDN phải cho phép CORS. Một số bài không cho phép phát qua API. Worker chuyển URL tạm thời, không lưu tệp âm thanh. Khi gặp lỗi hãy kiểm tra URL nguồn, quyền bài và hạn mức SoundCloud.

Chạy kiểm thử mô phỏng bằng Node.js 22 trở lên với lệnh `node test.mjs`.

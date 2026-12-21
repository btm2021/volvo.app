# Prism trên Android WebView

Worker này chỉ phục vụ các URL SoundCloud công khai được liệt kê. Chỉ dùng các bản nhạc có quyền phát và đồng bộ với hình ảnh. Không cần cấp quyền micro hoặc chia sẻ màn hình.

1. Đăng ký ứng dụng SoundCloud và tạo Cloudflare Worker dạng ES module từ soundcloud.mjs.
2. Trong Settings → Variables and Secrets của Worker, lưu SC_CLIENT_ID và SC_CLIENT_SECRET ở dạng Secret. Không đưa khóa vào JavaScript, Git hay tin nhắn.
3. Đặt SC_SOURCES thành các link SoundCloud gốc trong danh sách của Prism, mỗi dòng một URL HTTPS chính xác. Dùng URL đầy đủ cho playlist. Đặt PRISM_ORIGIN nếu trang chạy ngoài https://btm2021.github.io. Origin không phải cơ chế xác thực. Cấu hình giới hạn tần suất và kiểm soát truy cập cho Worker riêng trước khi mở dịch vụ.
4. Triển khai Worker. Đặt window.prismAPI ở đầu prism/direct.js thành origin HTTPS của Worker, không có đường dẫn. Xuất bản lại trang.
5. Mở Prism trên WebView đã cập nhật, chạm Play. Phổ âm dùng AnalyserNode của thẻ audio. Dạng sóng và Widget là các chế độ dự phòng, không có FFT. Kiểm tra tua, tạm dừng, chuyển bài, đoạn im lặng và lỗi mạng trên xe thật.

HLS AAC cần Media Source Extensions với hls.js hoặc trình phát HLS gốc và CDN cho phép CORS. Không chuyển tiếp dữ liệu nhạc qua Worker. Khi chưa cấu hình, URL chưa được cho phép, API lỗi hoặc luồng không phát được, Prism dùng lại Widget. Chỉ dùng các bài mà API trả về cho playlist, không hỗ trợ nội dung riêng tư. Worker giữ token trong bộ nhớ từng instance, cần theo dõi hạn mức token nếu mở rộng.

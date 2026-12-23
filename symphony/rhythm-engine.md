# Đồng hồ chấm nhịp AppVol Beat

`rhythm-engine.js` chạy trong WebView; không mở nguồn nhạc khác, không sở hữu playlist, không gửi lệnh phát hoặc tạm dừng. Dùng game khi xe đỗ.

```js
const clock = window.FjordRhythm.create({practiceBpm:120, tapOffsetMs:0});
// Mỗi khung: lấy raw đúng một lần vì native sample() tiêu thụ kick.
const nowMs = performance.now();
const raw = window.fjordOutput?.sample() ?? null;
const motion = musicMotion.update(raw, dtSeconds, nowMs / 1000);
const timing = clock.update(raw, motion, nowMs);
const notes = clock.upcoming(8, 150);
const hit = clock.judge(target.timeMs, performance.now(), target.epoch);
```

- **Thời gian:** `nowMs`, `timeMs` và mốc thao tác dùng cùng hệ quy chiếu `performance.now()` (ms) của tài liệu. Đừng dùng bộ đếm frame, `Date.now()`, thời gian hiện diện ở game, hoặc vị trí bài hát để chấm trực tiếp. `timing` được dùng lại mỗi lần cập nhật; nếu cần snapshot, sao chép.
- **Khóa nhịp:** `source` là `waiting`, `live`, `chart` hoặc `practice`. `locked` false → xóa/ẩn cue, không tính miss, không trừ combo. `epoch` đổi khi mất nhịp, tua, pause/buffer, ẩn app, đổi bài/chế độ hoặc reset; xóa cue thuộc epoch cũ. `beatIndex` là index phách đang diễn ra; `anchorMs` có thể hiệu chỉnh nhẹ, không phải mốc bắt đầu bản nhạc. `phase` là phần phách hiện tại, `null` nếu chưa khóa.
- **Lên cue:** `upcoming(n, leadMs)` trả về *tối đa* `n` mốc từ `nowMs + leadMs`; có thể ít hơn vì giới hạn dự đoán hoặc hết chart. Khi `id` còn giống, cùng một cue, chỉ cập nhật thời gian nhẹ hoặc tiếp tục dùng giá trị đã khóa; đừng tạo nốt mới. Accent mỗi bốn phách live/practice là cách trình bày, không xác nhận phách đầu của bài.
- **Chấm:** `judge(timeMs, tapMs, epoch)` trả `{grade, deltaMs, points}`; delta âm là sớm. Mốc demo trong ±58/100/145 ms lần lượt Perfect (100), Great (70), Good (35); xa hơn Miss (0). Grade `null` nghĩa chưa đủ căn cứ chấm, **không phải Miss**. Game tự xử lý đúng làn/chạm đôi/giữ nốt, chống chấm lặp, khi hết cửa sổ và streak. `tapOffsetMs` mặc định 0, giới hạn ±250 ms; dương trừ độ trễ quan sát được khỏi tap, không kéo nốt hình và không làm engine biến thành timestamp loa. Hiệu chỉnh thật trên thiết bị.
- **Tập:** `setPractice(true)` do người dùng chọn; lưới nhìn 120 BPM mặc định, không tạo tiếng, không phụ thuộc FFT và không ngắt nhạc native. Không tự động đổi chế độ mất tín hiệu thành tập. Gọi `setPractice(false)` để học lại từ nhạc.
- **Live:** Quan sát kick/bass thực; cần ít nhất bốn onset, ít nhất ba khoảng nhất quán. Chỉ dự đoán vài phách sắp tới; không dự đoán âm guitar, lời, phách 1 hay beat-map hoàn chỉnh. Nhiều bài có intro trống, nhịp tự do, bass khó nghe hoặc sai half/double time: giữ `waiting` hoặc chơi Tập. Không dùng dự đoán live để xếp hạng nghiêm ngặt.
- **Chart tùy chọn:** `clock.setChart({source:'native', trackId:'ID của đúng bản thu', beats:[350,850,{timeMs:1350,accent:true}]})`. Source mặc định native; muốn chart browser thì khai báo `web`. Mốc ms từ đầu bài phải tăng nghiêm ngặt. Dùng transport chung, chỉ kích hoạt khi đúng ID và đang phát. `setChart(null)` xóa chart. Chưa có bộ chart, chưa chạy phân tích bài nhạc, không tự nhận dạng các bản thu giống tên.

Native v1 cung cấp vị trí media theo giây nguyên và FFT nhận qua WebView. `window.rhythm.transport()` chỉ đọc, không lấy thêm FFT. Mốc FFT là lúc WebView nhận; mốc vị trí bài đang nội suy, **không phải** timestamp loa; tua nhỏ từ bên ngoài game không luôn nhận ra ở độ phân giải này. Chart native v1 là demo, không dùng để xếp hạng chính xác. Để có mode thi đấu chính xác, đo độ lệch hình/loa/thao tác trên xe đỗ và bổ sung timestamp native thực trong lần nâng app sau.

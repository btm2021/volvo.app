# Dùng FFT SoundCloud trong Beat Feel

## Trên xe khi đã đỗ

1. Dùng Volvo Cockpit (AppVol) 2.0.2-internal, mã bản dựng 11. Cần cập nhật cả APK nếu đang dùng 2.0.1. Mã phân tích âm thanh nằm trong APK.
2. Trong WebView của AppVol, mở thư mục **Beat Feel** rồi chọn [Symphony](https://btm2021.github.io/volvo.app/symphony/index.html?app=symphony), [Gạch Nhịp](https://btm2021.github.io/volvo.app/symphony/index.html?app=bricks), [Thủ Thành](https://btm2021.github.io/volvo.app/symphony/index.html?app=defense) hoặc [Prism](https://btm2021.github.io/volvo.app/symphony/index.html?app=prism). Với Symphony, chọn chế độ Chill dùng SoundCloud.
3. Chọn một bài và bấm phát. Bản cài mới tự bật FFT. Nếu nút ghi **Bật FFT**, chạm vào rồi chọn **Bật phổ âm SoundCloud**. Lựa chọn được lưu chung cho hai trang cùng tên miền.
4. Chạm vào **FFT ✓**. Trong hộp **Phổ âm SoundCloud**, xem ba mức trầm, trung, cao và số lượt vẽ có tín hiệu. Thử đoạn có tiếng trống, tạm dừng vài giây rồi phát tiếp. Khi dừng, bộ đếm được đặt lại. Khi phát tiếp, số khung có tín hiệu và lượt vẽ phải cùng tăng.

Đường SoundCloud này không cần quyền micro, chia sẻ màn hình, khóa API riêng hay Artist Pro. Mở URL trong trình duyệt thông thường sẽ thiếu mã tích hợp của AppVol. Nếu thấy **Phổ âm Android** hoặc yêu cầu quyền micro, bạn đang ở đường phân tích đầu ra chung cũ. Kiểm tra phiên bản APK, WebView và URL trước khi đổi quyền.

## Bố cục chung

Mọi app trong Beat Feel đặt nội dung ở trên và thanh phát SoundCloud ở dưới ([music/ui.js](music/ui.js), [music/ui.css](music/ui.css)). Nút ẩn ở góc phải thanh phát cho app chiếm cả màn hình; chạm vào app để hiện lại. Chiều cao thanh được ghi vào biến CSS `--dock`, app mới cần chừa đúng phần này.

## Đọc trạng thái

| Nút | Ý nghĩa và cách kiểm tra |
| --- | --- |
| Bật FFT | Đang tắt. Bật lại trong hộp cài đặt. |
| FFT bật | Đã bật và đang chờ phát nhạc. |
| FFT … | Chờ dữ liệu mới hoặc chờ phần vẽ đọc tín hiệu. Xem hai bộ đếm trong hộp cài đặt. |
| FFT · 0 | Có khung nhưng chưa có tín hiệu hoặc đã im trên 1,2 giây. Thử đoạn khác của bài, tạm dừng và phát tiếp. |
| FFT tĩnh | Có mức âm nhưng chưa thấy thay đổi đủ lớn trong 1,8 giây qua. |
| FFT ✓ | Gần đây đã nhận mức khác 0, có thay đổi và phần vẽ đã đọc tín hiệu. Dấu này không đo độ trễ hình và tiếng. |
| Mất kết nối | Không nhận được trạng thái trong 1,8 giây. Đưa app ra trước và mở lại trang. |

Nếu nhạc vẫn phát nhưng hình chỉ xoay đều, kiểm tra **Lần thay đổi** và **Lượt vẽ có tín hiệu**. Riêng đồng hồ phát, BPM hay đường biên độ của bài đều không chứng minh rằng có FFT.

## Tích hợp vào mã vẽ

- [Script trong APK](https://github.com/btm2021/appvovl/blob/c3217234ff2fd2dbe26ca1db407901a505ddf7cb/app/src/main/assets/fjord-widget.js) chạy từ lúc tạo tài liệu. Trong iframe SoundCloud, Web Audio phân tích phần tử đang phát bằng AnalyserNode với fftSize 2048, smoothingTimeConstant 0,36 và chu kỳ đọc mục tiêu 40 ms.
- Chỉ ba mức 0–1000 được chuyển về trang chính. Các dải lần lượt là 35–180 Hz, 180–2400 Hz và 2400–12500 Hz. [music/android-output.js](music/android-output.js) hiển thị mức đầu vào theo thang 0–100 và điều chỉnh độ nhạy cho bộ vẽ. Không có mẫu âm thanh thô hoặc toàn bộ phổ trong API trang chính.
- [music/player.js](music/player.js) gọi `rhythm.status(true/false)` khi trạng thái phát thay đổi. [apps/prism/signal.js](symphony/apps/prism/signal.js) và [music/rhythm.js](music/rhythm.js) chuyển trạng thái sang `fjordOutput`. Không gọi `status` mỗi khung vì thao tác này đặt lại bộ đo.

Trong vòng vẽ hiện có, đọc đúng một lần rồi chia sẻ kết quả cho mọi hiệu ứng. Ví dụ dưới đây dùng trong chế độ SoundCloud có FFT. Hàm giữ cờ beat từ cùng lần đọc để game dùng cho hiệu ứng theo nhịp.

```js
function readVisuals() {
  const s = window.rhythm.sample()
  return {
    scale: 1 + 0.35 * (s.bass ?? 0),
    rotation: 0.24 * (s.mid ?? 0),
    brightness: 0.55 + 0.45 * (s.high ?? 0),
    kick: Boolean(s.beat)
  }
}
```

Các mức dùng để vẽ nằm trong khoảng 0–1. `beat` là xung khi bass tăng nhanh, được tiêu thụ sau lần đọc đầu tiên. Tránh gọi thêm `sample()` để ghi log vì có thể làm game bỏ mất xung và tăng sai bộ đếm. Xem nơi dùng trong [Prism](symphony/apps/prism/visual.js) và [Symphony](symphony/apps/symphony/game.js).

Nếu hiệu ứng chỉ được phép dùng FFT của widget, thay lần đọc trên bằng `const s = window.fjordWidget ? (window.fjordOutput?.sample() ?? {}) : {}`. Khi dữ liệu cũ hơn 250 ms, tắt FFT, tạm dừng hoặc im kéo dài, hàm có thể trả null. Khi dùng `rhythm.sample()`, Prism có thể chuyển sang biên độ bài hát, Symphony có thể chuyển sang BPM. Không gắn nhãn FFT cho các nguồn dự phòng này.

## Thêm trang nhúng

Mọi app dùng FFT chạy qua `symphony/index.html?app=<id>`. AppVol chỉ kiểm tra đường dẫn, không kiểm tra phần `?app=`, nên thêm app mới không cần build lại APK.

1. Tạo `symphony/apps/<id>/app.js` gọi `beatFeel.app({title, css, html, scripts})`. Xem [mẫu Gạch Nhịp](symphony/apps/bricks/app.js). Đường dẫn trong đó tính từ thư mục `symphony/`.
2. Thêm `<id>` vào nhóm `beat`, `labels` trong `js/catalog.js`, danh sách `pages` trong `js/shell.js` và một biểu tượng trong `js/icons.js`.
3. Giữ thứ tự tải script như app mẫu: `#tempo` và `#host` phải có trước cầu nối, trình phát SoundCloud nằm trong `#host iframe`.

## Kiểm thử

Tại thư mục gốc, chạy `node music/android-output.test.cjs` để kiểm tra xử lý dải tần, khung im, tín hiệu tĩnh, mất kết nối và tạm dừng với dữ liệu thử.

[Kiểm thử trên Android Automotive 13](https://github.com/btm2021/appvovl/actions/runs/51257328508) dùng WebView 123, playlist SoundCloud thật và không cấp RECORD_AUDIO. Trong các khoảng phát và phát lại, Prism có 1006/1022 khung có tín hiệu, Symphony có 840/840. Cả hai nhận 0 khung khi tạm dừng. Đây là phép thử trên giả lập tiêu chuẩn, chưa xác nhận trên phần cứng Volvo S90.

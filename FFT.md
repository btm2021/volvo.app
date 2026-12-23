# Beat Feel và ứng dụng Nhạc của Volvo Cockpit

## Dùng trên xe đã đỗ

1. Mở **Nhạc** trong Volvo Cockpit, chọn playlist và phát một bài.
2. Mở bất kỳ game **Beat Feel** hoặc **Prism**. Bài hát vẫn phát từ ứng dụng Nhạc. Vào game, đổi game hay quay lại Nhạc đều không tự phát, dừng hoặc chuyển bài.
3. Thanh điều khiển dưới game hiển thị tên bài, nghệ sĩ, vị trí và danh sách hiện tại của Nhạc. Dùng ▶/Ⅱ, bài trước/sau, thanh tua hoặc chọn một bài trong danh sách. Nút **Mở Nhạc** đưa bạn về ứng dụng gốc để quản lý nguồn phát.
4. Nút vô-lăng và các nút trong game điều khiển cùng phiên phát trên xe. Beat Feel không tạo iframe SoundCloud, không tải playlist riêng và không mở micro. Symphony cũng không mở nhạc nền tổng hợp hoặc tệp âm thanh riêng trong Volvo Cockpit.

**FFT ✓**: vừa nhận trầm, trung, cao từ nguồn đang phát. **FFT · 0**: đã nhận mẫu nhưng ba dải đều bằng 0. **FFT · dừng**: đang dừng hoặc tải bài. **FFT · chờ / không có**: chưa có dữ liệu mới hoặc nguồn không cung cấp phổ. Nhạc vẫn có thể phát bình thường; game không tạo nhịp giả trong những trường hợp này.

Cần APK Volvo Cockpit hỗ trợ giao thức **FjordMusic v1** và trang Beat Feel tương ứng. APK cũ chỉ hiển thị hướng dẫn cập nhật, không khởi động trình phát thứ hai. Mở trang trong trình duyệt độc lập ngoài Volvo vẫn dùng thanh phát SoundCloud riêng của bản web; trình duyệt đó không truy cập playlist hay FFT trên xe.

## Cách tích hợp

Tất cả game và Prism dùng chung [trang Beat Feel](symphony/index.html) và [thanh nhạc](music/ui.js). Trong Volvo, trang nạp [bộ điều khiển từ xa](music/native-player.js) thay cho trình phát, bộ gõ BPM và bộ thu phổ cũ. Không nghe lệnh nhạc từ `window.postMessage`, iframe hoặc cửa sổ khác.

- Web đặt `FjordMusic.onmessage` rồi gửi JSON `{v:1,cmd:"subscribe"}` qua `FjordMusic.postMessage`. Ứng dụng gốc chỉ trả lời tài liệu chính trên đúng địa chỉ Beat Feel/Prism.
- Bản tin `state` mang metadata, vị trí/thời lượng tính bằng ms, trạng thái phát/tải, bài hiện chọn và phiên bản danh sách. Danh sách đầy đủ gửi khi đăng ký hoặc thay đổi; một bản tin chỉ có tiến độ không xóa danh sách.
- Các lệnh `play`, `pause`, `next`, `previous`, `seek`, `select` và `refresh` do ứng dụng gốc xử lý. Chọn bài bằng ID trong danh sách, không chuyển một URL tùy ý sang app. Khi ẩn hoặc rời trang, `unsubscribe` chỉ ngừng nhận dữ liệu.
- Bản tin `spectrum` chứa ba mức 0–1000 (trầm/trung/cao), không có PCM hoặc URL nguồn nhạc. Trong vòng vẽ, đọc **một lần** bằng `window.rhythm.sample()` và chia sẻ kết quả cho các hiệu ứng. Game cần phân biệt “không có dữ liệu” với im lặng có thể dùng `window.fjordOutput.sample()`: khung cũ hơn 250 ms trả về `null`. Cả hai cách đọc dùng chung xung nên không đọc hai lần để vẽ một khung.

```js
const s = window.fjordOutput.sample();
const scale = 1 + .35 * (s?.bass ?? 0);
const brightness = .55 + .45 * (s?.high ?? 0);
if (s?.beat) showKick();
```

Các game dùng thanh phát vẫn khai báo script như [mẫu Bể cá đêm](symphony/apps/aquarium/app.js). Bộ nạp chọn duy nhất một đường phát trước khi nạp script hay preload. Chức năng độc lập ngoài Volvo nằm ở [player.js](music/player.js), [rhythm.js](music/rhythm.js) và [android-output.js](music/android-output.js). Kết quả thử trước đây của đường SoundCloud cũ không phải kiểm chứng giao thức mới trên xe.

# FlowPOS v1.7.1 — Thông báo thanh toán web/PWA

## Nội dung nâng cấp

- Sau khi API tạo đơn thành công, FlowPOS vẫn mở phiếu xác nhận với hai lựa chọn **Bỏ qua** và **In hóa đơn**.
- Giao dịch vừa hoàn tất được lưu trong chuông thông báo (tối đa 10 giao dịch gần nhất trên từng tài khoản và thiết bị).
- Người dùng có thể bấm **Bật thông báo trên thiết bị** trong chuông thông báo.
- Khi đã cấp quyền, trình duyệt và PWA đã cài trên điện thoại hiển thị thông báo hệ thống gồm mã đơn, khách hàng, số tiền và phương thức thanh toán.
- Bấm thông báo sẽ mở tab **Đơn hàng & hóa đơn** nếu tài khoản có quyền; thu ngân được đưa về tab **Bán hàng**.
- Không phát thông báo nếu API thanh toán lỗi, vì vậy không tạo xác nhận giả khi đơn chưa được lưu hoặc kho chưa được trừ.

## Phạm vi hoạt động

- Thông báo thiết bị chỉ xuất hiện sau khi người dùng chủ động cấp quyền.
- Render phải chạy HTTPS (URL `onrender.com` đã đáp ứng điều kiện này).
- iPhone/iPad nên cài FlowPOS vào Màn hình chính rồi mở từ biểu tượng ứng dụng để có trải nghiệm PWA ổn định.
- Bản này thông báo cho giao dịch được thực hiện trên chính thiết bị đang bán hàng. Thông báo đến thiết bị khác hoặc khi tất cả ứng dụng đều đóng cần hệ thống Web Push riêng và chưa nằm trong v1.7.1.

## Tương thích dữ liệu

v1.7.1 không thay đổi Prisma schema, không thêm migration và không sửa dữ liệu Neon. Có thể cập nhật trực tiếp từ v1.7.0.

## Cập nhật Git an toàn

Tại thư mục repository hiện tại:

```powershell
git status
git switch main
git pull origin main
git tag flowpos-v1.7.0-before-v1.7.1
git branch backup/v1.7.0
git switch -c upgrade/v1.7.1
```

Giải nén gói v1.7.1 và chép đè nội dung vào repository. Không xóa `.git` và không chép đè các file `.env` đang dùng.

Kiểm tra phiên bản:

```powershell
(Get-Content package.json | ConvertFrom-Json).version
(Get-Content server\package.json | ConvertFrom-Json).version
```

Hai kết quả đều phải là `1.7.1`.

Kiểm tra trước khi đẩy:

```powershell
npm ci
npm run build
cd server
npm ci
npm run db:generate
npm test
cd ..
```

Commit và phát hành:

```powershell
git add .
git commit -m "feat: FlowPOS v1.7.1 payment notifications"
git push -u origin upgrade/v1.7.1
git switch main
git pull origin main
git merge --no-ff upgrade/v1.7.1 -m "merge: release FlowPOS v1.7.1"
git push origin main
```

## Render

Không cần đổi biến môi trường hoặc lệnh triển khai. Đợi API và web deploy thành công, sau đó:

1. Mở FlowPOS và nhấn `Ctrl + F5` trên máy tính.
2. Trên điện thoại, đóng rồi mở lại PWA. Nếu phiên bản cũ vẫn còn, xóa ứng dụng khỏi Màn hình chính và cài lại.
3. Mở biểu tượng chuông và bấm **Bật thông báo trên thiết bị**.
4. Bán thử một đơn giá trị nhỏ; xác nhận modal, chuông và thông báo hệ thống đều xuất hiện.

## Kiểm tra đã thực hiện

- 11/11 kiểm thử tự động đạt.
- Frontend production build thành công.
- Prisma schema hợp lệ.
- Service worker có xử lý bấm thông báo và điều hướng về ứng dụng.

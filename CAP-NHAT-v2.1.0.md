# FlowPOS v2.1.0 — hóa đơn A5 theo mẫu cửa hàng

## Nội dung cập nhật

- Mẫu hóa đơn A5 dọc theo bố cục hóa đơn giấy cũ.
- Phần đầu gồm thông tin Đại lý Đặng Hương, QR thanh toán chung và nội dung dịch vụ.
- QR thanh toán chung dùng chính tài khoản VietQR đã cấu hình nhưng không điền số tiền.
- QR VietQR riêng của hóa đơn vẫn điền tổng tiền/mã hóa đơn và có nút ẩn/hiện.
- Bảng gồm TT, tên hàng, ĐVT, số lượng, đơn giá và thành tiền.
- Thêm tổng số lượng, tổng tiền bằng số và bằng chữ.
- Thêm ngày lập, người mua ký và người bán hàng.
- Mẫu dùng chung khi in ngay sau bán hàng và khi in lại trong Đơn hàng & hóa đơn.
- Sửa lỗi A5 mất cột/mất phần cuối; hóa đơn dài tự sang trang và lặp tiêu đề bảng.

## Migration

Migration mới:

```text
20260831000000_a5_invoice_unit
```

Migration chỉ thêm `OrderItem.unit` để giữ đơn vị tính tại thời điểm bán. Hóa đơn cũ được bổ sung ĐVT từ sản phẩm hiện tại nếu sản phẩm còn tồn tại. Không xóa hóa đơn hoặc thay đổi số tiền.

Render Build Command của API phải có:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Health check sau deploy phải trả về:

```json
{
  "status": "ok",
  "database": "connected",
  "schema": "ready",
  "migration": "20260831000000_a5_invoice_unit"
}
```

## In trên tablet

1. Mở hóa đơn trong FlowPOS.
2. Bật **Hiện QR hóa đơn** nếu muốn in thêm QR đã điền sẵn số tiền. QR ở đầu hóa đơn luôn là QR chung.
3. Bấm **In A5**.
4. Chọn máy in, giấy **A5**, hướng **dọc**, tỷ lệ **100%** và lề mặc định/không lề theo khả năng máy.
5. Nếu hộp thoại in chỉ cho chọn A4, cài dịch vụ in của hãng hoặc Mopria/AirPrint rồi chọn lại khổ A5.

## Cập nhật GitHub

```powershell
npm run build

cd server
npm ci
npm run db:generate
npm test
cd ..

git add .
git commit -m "feat: add A5 legacy invoice layout"
git push origin main
```

Deploy API trước để áp dụng migration, sau đó deploy frontend. Trên tablet, đóng hẳn PWA và mở lại; bản đúng hiển thị `v2.1` và `A5 invoice`.

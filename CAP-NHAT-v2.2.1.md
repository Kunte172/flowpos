# FlowPOS v2.2.1 — giao diện chiết khấu thu gọn

## Thay đổi

- Mỗi mặt hàng trong bước **Kiểm tra & chiết khấu** mặc định chỉ hiển thị trên một hàng.
- Nút icon thẻ nằm cạnh thành tiền của từng mặt hàng.
- Bấm icon mới mở lựa chọn **Không / % / VNĐ** và ô nhập giá trị.
- Khi đã có chiết khấu, dòng hàng chỉ hiện số tiền được giảm và thành tiền mới.
- Chiết khấu toàn hóa đơn được thu thành một hàng; bấm icon thẻ mới mở bộ điều khiển.
- Tối ưu chiều cao danh sách trên tablet và điện thoại.
- Kiểm thử API dùng tiện ích chiết khấu riêng trong `server`, tránh lỗi nạp file khi Render build API độc lập.

## Tương thích

- Không có migration mới.
- Giữ nguyên migration mới nhất của v2.2.0: `20260901000000_item_discounts`.
- Không thay đổi API thanh toán, dữ liệu Neon, VietQR, thông báo hoặc hóa đơn A4/A5.

## Deploy

Render API giữ Build Command:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Deploy API trước nếu migration v2.2.0 trước đó chưa thành công. Sau đó deploy frontend, đóng hoàn toàn PWA trên tablet rồi mở lại. Bản đúng hiển thị `v2.2.1` và `SMART DISCOUNT`.

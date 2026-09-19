# FlowPOS v2.13.1 – Hiệu chỉnh chữ thông tin hóa đơn A5

## Thay đổi

- Chỉ giảm cỡ chữ A5 của bốn nội dung: `Khách hàng`, `Thanh toán`, `Mã HĐ` và `Thời gian` xuống khoảng 75% so với v2.13.0.
- Giữ nguyên cỡ chữ của tổng tiền và toàn bộ nội dung khác.
- Cột `Mã HĐ` và `Thời gian` được giữ trên một dòng khi xem trước và khi tạo PDF A5 cho tablet/Canon PRINT.
- Hóa đơn A4 không thay đổi.
- Không có migration và không ảnh hưởng dữ liệu Neon.

## Kiểm tra và cập nhật Git

```powershell
npm run build

cd server
npm run db:generate
npm test
cd ..

git add .
git commit -m "fix: refine A5 invoice metadata typography"
git push origin main
```

Sau khi Render triển khai xong, đóng hoàn toàn PWA/tab FlowPOS rồi mở lại. Phiên bản đúng hiển thị `v2.13.1`.


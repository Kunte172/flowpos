# Cập nhật FlowPOS v2.6.2

## Chế độ A5 trên lệnh in A4

Canon PRINT của LBP6030w trên Android chỉ cung cấp LTR, LGL và A4. Khi chọn mẫu A5 trên tablet, FlowPOS v2.6.2 sẽ:

1. Vẽ hóa đơn A5 ở 300 DPI (`1748 × 2480 px`).
2. Đặt vùng A5 vào chính giữa theo chiều ngang và sát đầu một trang A4 300 DPI (`2480 × 3508 px`).
3. Xuất thành PDF A4 thật, phần còn lại phía dưới để trắng.
4. Chia sẻ PDF sang Canon PRINT.

Trong Canon PRINT chọn `Output Size A4` và `Minimize Margins and Print`, nhưng nạp giấy A5 thật vào chính giữa khay.

Đây là chế độ tương thích thực nghiệm: nếu firmware phát hiện chiều dài giấy không khớp với lệnh A4, máy có thể báo sai khổ giấy. Website không thể tắt kiểm tra này của máy in.

## Cập nhật

```powershell
npm run build
git add .
git commit -m "feat: print centered A5 invoice through A4 carrier PDF"
git push origin main
```

Không có migration Prisma. Sau khi Render triển khai, đóng hoàn toàn Chrome/PWA rồi mở lại và kiểm tra sidebar hiển thị `v2.6.2`.

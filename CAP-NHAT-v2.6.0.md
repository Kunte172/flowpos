# Cập nhật FlowPOS v2.6.0

## In A5 thật từ Android

Ảnh kiểm tra thực tế cho thấy Canon Print Service của LBP6030w chỉ công bố `ISO A4`, `Legal` và `Letter`. Website không thể thêm A5 vào danh sách này. Bản v2.6.0 vì vậy không dùng Canon Print Service cho hóa đơn A5 trên Android.

Luồng mới:

1. Chọn `In hóa đơn` → `Hóa đơn A5`.
2. FlowPOS dựng hóa đơn thành ảnh PNG đúng tỷ lệ A5 ở 300 DPI (`1748 × 2480 px`).
3. FlowPOS giữ nguyên chữ tiếng Việt, bảng và QR trong ảnh.
4. Bảng Chia sẻ Android mở ra; chọn ứng dụng `Canon PRINT`.
5. Trong Canon PRINT chọn `Output Size: A5`, nguồn giấy cassette và in trên giấy A5 đã nạp.

Nếu thiết bị không hỗ trợ chia sẻ tệp từ trình duyệt, FlowPOS tự tải ảnh A5 xuống. Mở Canon PRINT → Document/Photo và chọn ảnh vừa tải.

Hóa đơn A4 và thao tác in trên máy tính vẫn sử dụng tài liệu in độc lập của v2.5.0.

## Cần cài trên tablet

Cài ứng dụng `Canon PRINT` của Canon Inc. Canon PRINT Business đã được Canon hợp nhất vào Canon PRINT. `Canon Print Service` vẫn có thể giữ lại để in A4 từ các ứng dụng khác.

## Dữ liệu

Bản này không có migration Prisma và không thay đổi dữ liệu Neon.

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "feat: share true A5 invoices to Canon PRINT on Android"
git push origin main
```

Sau khi Render triển khai, đóng hoàn toàn Chrome/PWA rồi mở lại để nhận service worker v2.6.0.

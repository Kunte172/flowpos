# Cập nhật FlowPOS v2.5.0

## Sửa in trắng trên Chrome Android

- Không in trực tiếp từ cây giao diện React chính.
- Tạo một tài liệu in độc lập chỉ chứa hóa đơn.
- Sao chép đầy đủ CSS in sang tài liệu mới.
- Chờ stylesheet, phông chữ và tất cả ảnh QR tải xong rồi mới gọi Canon Service.
- Chỉ gọi lệnh in một lần để tránh nhân bản nội dung.

## Tương thích A5 với Canon Print Service

- Khi dùng Android và chọn A5, tùy chọn `Tương thích Canon Android` được bật mặc định.
- Canon Service vẫn dùng `ISO A4`, nhưng FlowPOS đặt nguyên bố cục A5 rộng 132 mm ở giữa trang A4.
- Có thể in trên A4 rồi cắt đôi để nhận hóa đơn A5.
- Nếu dịch vụ in khác có hỗ trợ A5 thật, bỏ chọn tùy chọn tương thích rồi chọn A5 trong hộp thoại máy in.

Lưu ý: website không thể bổ sung một khổ giấy mà driver Android không công bố. Ảnh thực tế cho thấy driver `LBP6030w/6018w` hiện chỉ đưa ra `ISO A4`.

## Dữ liệu

Bản này chỉ thay đổi frontend và kiểm thử, không có migration Prisma và không thay đổi dữ liệu Neon.

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "fix: print invoices reliably through Canon Android service"
git push origin main
```

Sau khi Render triển khai, tải mới trang bằng Chrome. Nếu đang chạy PWA, đóng hoàn toàn rồi mở lại để nhận service worker v2.5.0.
